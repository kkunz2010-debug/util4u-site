"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { Segmented } from "@/components/ui";
import {
  FORMAT_LIST,
  FORMAT_SPECS,
  MAX_FILES_PER_BATCH,
  MAX_WIDTH_PRESETS,
  QUALITY_PRESETS,
  TARGET_KB_PRESETS,
  buildDownscaleSteps,
  buildOutputFilename,
  calcReduction,
  fitDimensions,
  formatBytes,
  isSupportedImageFile,
  sanitizeQualityPct,
  sanitizeTargetKb,
  searchQualityForTarget,
  type CompressMode,
  type OutputFormat,
} from "@/lib/calc/image-compress";

interface SourceImage {
  id: string;
  file: File;
  previewUrl: string;
  width: number;
  height: number;
}

interface CompressedEntry {
  sourceId: string;
  status: "processing" | "done" | "error";
  blob?: Blob;
  outputUrl?: string;
  outputName: string;
  actualMime?: string;
  width: number;
  height: number;
  qualityPct: number | null;
  metTarget: boolean;
  error?: string;
}

interface CompressSettings {
  mode: CompressMode;
  format: OutputFormat;
  qualityPct: number;
  targetKb: number;
  maxWidth: number;
  matteBg: string;
}

const MATTE_PRESETS = [
  { label: "흰색", color: "#ffffff" },
  { label: "연회색", color: "#f5f5f7" },
  { label: "검정", color: "#16181c" },
] as const;

function loadHtmlImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("이미지를 불러올 수 없습니다."));
    img.src = url;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: OutputFormat, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) reject(new Error("이미지 인코딩에 실패했습니다."));
        else resolve(blob);
      },
      mime,
      quality,
    );
  });
}

function drawOnCanvas(
  img: HTMLImageElement,
  width: number,
  height: number,
  fillBg: string | null,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("브라우저 캔버스를 초기화하지 못했습니다.");
  if (fillBg) {
    ctx.fillStyle = fillBg;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, width, height);
  return canvas;
}

async function compressSingleImage(
  source: SourceImage,
  settings: CompressSettings,
): Promise<Omit<CompressedEntry, "sourceId" | "status" | "outputUrl">> {
  const img = await loadHtmlImage(source.previewUrl);
  const spec = FORMAT_SPECS[settings.format];
  const fillBg = spec.supportsAlpha ? null : settings.matteBg;
  const initial = fitDimensions(source.width, source.height, settings.maxWidth);
  const outputName = buildOutputFilename(source.file.name, settings.format);

  if (settings.mode === "quality") {
    const q = sanitizeQualityPct(settings.qualityPct);
    const canvas = drawOnCanvas(img, initial.width, initial.height, fillBg);
    const blob = await canvasToBlob(canvas, settings.format, spec.lossy ? q / 100 : undefined);
    return {
      blob,
      outputName,
      actualMime: blob.type || settings.format,
      width: initial.width,
      height: initial.height,
      qualityPct: spec.lossy ? q : null,
      metTarget: true,
    };
  }

  // 목표 용량(KB) 모드
  const targetBytes = sanitizeTargetKb(settings.targetKb) * 1024;

  // 무손실(PNG): 품질 조절이 없으므로 원본 크기 → 단계 축소로 목표 이하 탐색
  if (!spec.lossy) {
    const candidates = [{ width: initial.width, height: initial.height }, ...buildDownscaleSteps(initial.width, initial.height)];
    let lastBlob: Blob | null = null;
    let lastDim = candidates[0];
    for (const dim of candidates) {
      const canvas = drawOnCanvas(img, dim.width, dim.height, fillBg);
      const blob = await canvasToBlob(canvas, settings.format);
      lastBlob = blob;
      lastDim = dim;
      if (blob.size <= targetBytes) {
        return {
          blob,
          outputName,
          actualMime: blob.type || settings.format,
          width: dim.width,
          height: dim.height,
          qualityPct: null,
          metTarget: true,
        };
      }
    }
    return {
      blob: lastBlob ?? undefined,
      outputName,
      actualMime: lastBlob?.type || settings.format,
      width: lastDim.width,
      height: lastDim.height,
      qualityPct: null,
      metTarget: false,
    };
  }

  // 손실(JPEG / WebP): 현재 해상도에서 이진 탐색 후, 최저 화질에서도 초과하면 해상도 단계 축소
  const tryAtSize = async (w: number, h: number) => {
    const canvas = drawOnCanvas(img, w, h, fillBg);
    const searched = await searchQualityForTarget<Blob>(
      async (q) => {
        const blob = await canvasToBlob(canvas, settings.format, q);
        return { size: blob.size, payload: blob };
      },
      targetBytes,
    );
    return { ...searched, width: w, height: h };
  };

  let best = await tryAtSize(initial.width, initial.height);
  if (!best.metTarget) {
    for (const step of buildDownscaleSteps(initial.width, initial.height)) {
      const next = await tryAtSize(step.width, step.height);
      best = next;
      if (next.metTarget) break;
    }
  }

  return {
    blob: best.payload,
    outputName,
    actualMime: best.payload.type || settings.format,
    width: best.width,
    height: best.height,
    qualityPct: Math.round(best.quality * 100),
    metTarget: best.metTarget,
  };
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/** 사용자가 파일 없이도 바로 체험해 볼 수 있는 1600×1000 PNG 샘플 이미지 생성 */
async function createSampleFile(): Promise<File> {
  const w = 1600;
  const h = 1000;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("샘플 이미지를 만들지 못했습니다.");

  // 부드러운 하늘·산·격자 패턴을 그려 실제 사진과 비슷한 압축 특성을 유도
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#1c4b82");
  sky.addColorStop(0.55, "#5c9ce6");
  sky.addColorStop(1, "#e7f1fb");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
  for (let i = 0; i < 42; i++) {
    const cx = ((i * 197) % w);
    const cy = ((i * 131) % Math.round(h * 0.65));
    const r = 24 + ((i * 37) % 70);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#245c4f";
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, 680);
  ctx.lineTo(420, 480);
  ctx.lineTo(860, 640);
  ctx.lineTo(1260, 430);
  ctx.lineTo(w, 610);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#163b33";
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, 780);
  ctx.lineTo(540, 620);
  ctx.lineTo(1060, 760);
  ctx.lineTo(w, 660);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // 세부 텍스처(미세 노이즈 점)를 일부 추가해 원본 PNG 용량을 현실적인 수준(~300~500KB)으로 만듦
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  let seed = 1337;
  for (let i = 0; i < d.length; i += 4) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const delta = ((seed >>> 24) % 13) - 6;
    d[i] = Math.max(0, Math.min(255, d[i] + delta));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + delta));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + delta));
  }
  ctx.putImageData(imgData, 0, 0);

  ctx.fillStyle = "#ffffff";
  ctx.font = "700 44px Pretendard, sans-serif";
  ctx.fillText("util4u Sample 1600 x 1000", 72, 112);

  const blob = await canvasToBlob(canvas, "image/png");
  return new File([blob], "sample-landscape.png", { type: "image/png" });
}

export default function ImageCompressCalculator() {
  const [mode, setMode] = useState<CompressMode>("quality");
  const [format, setFormat] = useState<OutputFormat>("image/jpeg");
  const [qualityPct, setQualityPct] = useState<number>(80);
  const [targetKbText, setTargetKbText] = useState<string>("200");
  const [maxWidth, setMaxWidth] = useState<number>(0);
  const [customMaxWidth, setCustomMaxWidth] = useState<string>("");
  const [matteBg, setMatteBg] = useState<string>("#ffffff");

  const [sources, setSources] = useState<SourceImage[]>([]);
  const [results, setResults] = useState<Record<string, CompressedEntry>>({});
  const [compareId, setCompareId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [notice, setNotice] = useState("");
  const [warning, setWarning] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const runIdRef = useRef(0);
  const outputUrlsRef = useRef<string[]>([]);
  const previewUrlsRef = useRef<string[]>([]);

  const effectiveMaxWidth = useMemo(() => {
    if (customMaxWidth.trim()) {
      const n = Number(customMaxWidth);
      return Number.isFinite(n) && n >= 64 ? Math.min(12000, Math.round(n)) : maxWidth;
    }
    return maxWidth;
  }, [customMaxWidth, maxWidth]);

  const targetKb = useMemo(() => sanitizeTargetKb(Number(targetKbText)), [targetKbText]);

  const settings = useMemo<CompressSettings>(
    () => ({
      mode,
      format,
      qualityPct: sanitizeQualityPct(qualityPct),
      targetKb,
      maxWidth: effectiveMaxWidth,
      matteBg,
    }),
    [mode, format, qualityPct, targetKb, effectiveMaxWidth, matteBg],
  );

  // 언마운트 시 생성된 모든 Object URL 해제
  useEffect(() => {
    return () => {
      for (const u of outputUrlsRef.current) URL.revokeObjectURL(u);
      for (const u of previewUrlsRef.current) URL.revokeObjectURL(u);
    };
  }, []);

  const flash = useCallback((msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 2200);
  }, []);

  const addFiles = useCallback(async (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    if (!incoming.length) return;
    setWarning("");

    const valid: File[] = [];
    let skipped = 0;
    for (const f of incoming) {
      if (isSupportedImageFile(f.type, f.name)) valid.push(f);
      else skipped++;
    }

    if (skipped > 0) {
      setWarning(`지원하지 않는 형식 ${skipped}건(HEIC·문서 등)은 제외했습니다. JPG, PNG, WebP 이미지를 올려 주세요.`);
    }
    if (!valid.length) return;

    const loaded: SourceImage[] = [];
    for (const f of valid) {
      const url = URL.createObjectURL(f);
      try {
        const img = await loadHtmlImage(url);
        previewUrlsRef.current.push(url);
        loaded.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          file: f,
          previewUrl: url,
          width: img.naturalWidth || img.width,
          height: img.naturalHeight || img.height,
        });
      } catch {
        URL.revokeObjectURL(url);
        setWarning("일부 이미지를 읽지 못했습니다. 손상되었거나 브라우저가 지원하지 않는 파일일 수 있어요.");
      }
    }

    if (!loaded.length) return;
    setSources((prev) => {
      const combined = [...prev, ...loaded];
      if (combined.length > MAX_FILES_PER_BATCH) {
        const overflow = combined.slice(MAX_FILES_PER_BATCH);
        for (const o of overflow) URL.revokeObjectURL(o.previewUrl);
        setWarning(`한 번에 최대 ${MAX_FILES_PER_BATCH}장까지 처리할 수 있습니다.`);
        return combined.slice(0, MAX_FILES_PER_BATCH);
      }
      return combined;
    });
  }, []);

  // 소스 목록이나 설정이 바뀔 때마다 모든 이미지 재압축
  useEffect(() => {
    if (!sources.length) {
      for (const u of outputUrlsRef.current) URL.revokeObjectURL(u);
      outputUrlsRef.current = [];
      setResults({});
      return;
    }

    const myRun = ++runIdRef.current;

    // 기존 결과 URL 정리
    for (const u of outputUrlsRef.current) URL.revokeObjectURL(u);
    outputUrlsRef.current = [];

    // 처리 중 상태 초기화
    const initialMap: Record<string, CompressedEntry> = {};
    for (const s of sources) {
      initialMap[s.id] = {
        sourceId: s.id,
        status: "processing",
        outputName: buildOutputFilename(s.file.name, settings.format),
        width: s.width,
        height: s.height,
        qualityPct: null,
        metTarget: true,
      };
    }
    setResults(initialMap);

    let cancelled = false;
    (async () => {
      for (const s of sources) {
        if (cancelled || runIdRef.current !== myRun) return;
        try {
          const out = await compressSingleImage(s, settings);
          if (cancelled || runIdRef.current !== myRun) return;
          const outputUrl = out.blob ? URL.createObjectURL(out.blob) : undefined;
          if (outputUrl) outputUrlsRef.current.push(outputUrl);
          setResults((prev) => ({
            ...prev,
            [s.id]: {
              sourceId: s.id,
              status: "done",
              ...out,
              outputUrl,
            },
          }));
        } catch (err) {
          if (cancelled || runIdRef.current !== myRun) return;
          setResults((prev) => ({
            ...prev,
            [s.id]: {
              sourceId: s.id,
              status: "error",
              outputName: buildOutputFilename(s.file.name, settings.format),
              width: s.width,
              height: s.height,
              qualityPct: null,
              metTarget: false,
              error: err instanceof Error ? err.message : "압축 중 오류가 발생했습니다.",
            },
          }));
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [sources, settings]);

  const handleSample = async () => {
    try {
      const sample = await createSampleFile();
      await addFiles([sample]);
      flash("샘플 이미지가 추가되었습니다");
    } catch {
      setWarning("샘플 이미지를 만들지 못했습니다.");
    }
  };

  const handleRemove = (id: string) => {
    setSources((prev) => {
      const target = prev.find((s) => s.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((s) => s.id !== id);
    });
    if (compareId === id) setCompareId(null);
  };

  const handleClearAll = () => {
    for (const s of sources) URL.revokeObjectURL(s.previewUrl);
    for (const u of outputUrlsRef.current) URL.revokeObjectURL(u);
    outputUrlsRef.current = [];
    previewUrlsRef.current = [];
    setSources([]);
    setResults({});
    setCompareId(null);
    setWarning("");
  };

  const handleDownloadAll = () => {
    const ready = sources
      .map((s) => results[s.id])
      .filter((r): r is CompressedEntry => Boolean(r && r.status === "done" && r.blob));
    if (!ready.length) return;
    ready.forEach((item, idx) => {
      setTimeout(() => {
        if (item.blob) downloadBlob(item.blob, item.outputName);
      }, idx * 180);
    });
    flash(`${ready.length}개 파일 저장을 시작했습니다`);
  };

  const summary = useMemo(() => {
    let totalOrig = 0;
    let totalComp = 0;
    let doneCount = 0;
    let webpFallback = false;

    for (const s of sources) {
      totalOrig += s.file.size;
      const r = results[s.id];
      if (r?.status === "done" && r.blob) {
        totalComp += r.blob.size;
        doneCount++;
        if (format === "image/webp" && r.actualMime && r.actualMime !== "image/webp") {
          webpFallback = true;
        }
      }
    }
    const red = calcReduction(totalOrig, totalComp);
    return { totalOrig, totalComp, doneCount, red, webpFallback };
  }, [sources, results, format]);

  const formatSpec = FORMAT_SPECS[format];

  return (
    <div>
      {/* 1. 압축 방식 */}
      <div className="field">
        <span className="field-label">압축 방식</span>
        <Segmented
          label="압축 방식"
          value={mode}
          onChange={setMode}
          options={[
            { value: "quality", label: "화질 지정" },
            { value: "target-kb", label: "목표 용량 (KB)" },
          ]}
        />
      </div>

      {/* 2. 저장 형식 */}
      <div className="field">
        <span className="field-label">저장 형식</span>
        <Segmented
          label="저장 형식"
          value={format}
          onChange={setFormat}
          options={FORMAT_LIST.map((f) => ({ value: f.mime, label: f.label }))}
        />
        <div className="input-help">{formatSpec.summary}</div>
      </div>

      {/* 3. 모드별 세부 옵션 */}
      {mode === "quality" ? (
        <div className="field">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6 }}>
            <label className="field-label" htmlFor="img-quality" style={{ marginBottom: 0 }}>
              압축 화질
            </label>
            <strong className="num" style={{ fontSize: 16, color: "var(--primary)" }}>
              {formatSpec.lossy ? `${qualityPct}%` : "PNG 무손실"}
            </strong>
          </div>
          {formatSpec.lossy ? (
            <>
              <input
                id="img-quality"
                type="range"
                min={10}
                max={95}
                step={1}
                value={qualityPct}
                onChange={(e) => setQualityPct(Number(e.target.value))}
                style={{ width: "100%", accentColor: "var(--primary)", height: 32, cursor: "pointer" }}
              />
              <div className="chips">
                {QUALITY_PRESETS.map((p) => (
                  <button
                    key={p.value}
                    type="button"
                    className="chip"
                    style={
                      qualityPct === p.value
                        ? { borderColor: "var(--primary)", color: "var(--primary)", background: "var(--primary-soft)" }
                        : undefined
                    }
                    onClick={() => setQualityPct(p.value)}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="input-help">
              PNG는 무손실 형식이라 화질 슬라이더가 적용되지 않습니다. 아래 크기 조절에서 가로 픽셀을 줄이거나 JPEG·WebP로 전환하세요.
            </div>
          )}
        </div>
      ) : (
        <div className="field">
          <label className="field-label" htmlFor="target-kb">
            목표 최대 용량
          </label>
          <div className="input-wrap">
            <input
              id="target-kb"
              className="input input-has-suffix"
              inputMode="numeric"
              autoComplete="off"
              value={targetKbText}
              onChange={(e) => setTargetKbText(e.target.value.replace(/[^0-9]/g, ""))}
              placeholder="200"
            />
            <span className="input-suffix">KB</span>
          </div>
          <div className="chips">
            {TARGET_KB_PRESETS.map((p) => (
              <button
                key={p.kb}
                type="button"
                className="chip"
                style={
                  targetKb === p.kb
                    ? { borderColor: "var(--primary)", color: "var(--primary)", background: "var(--primary-soft)" }
                    : undefined
                }
                onClick={() => setTargetKbText(String(p.kb))}
              >
                {p.label} 이하
              </button>
            ))}
          </div>
          <div className="input-help">
            목표 이하에서 가장 높은 화질을 자동 탐색하며, 그래도 초과하면 해상도를 단계적으로 줄입니다.
          </div>
        </div>
      )}

      {/* 4. 고급 설정 (리사이즈 · 투명 배경) */}
      <details className="more">
        <summary>해상도(가로 크기)·투명 배경 설정</summary>
        <div>
          <div className="field">
            <span className="field-label">최대 가로 크기 (비율 유지 · 확대 안 함)</span>
            <div className="chips" style={{ marginTop: 0 }}>
              {MAX_WIDTH_PRESETS.map((p) => {
                const active = !customMaxWidth && maxWidth === p.px;
                return (
                  <button
                    key={p.px}
                    type="button"
                    className="chip"
                    style={
                      active
                        ? { borderColor: "var(--primary)", color: "var(--primary)", background: "var(--primary-soft)" }
                        : undefined
                    }
                    onClick={() => {
                      setMaxWidth(p.px);
                      setCustomMaxWidth("");
                    }}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
            <div className="input-wrap" style={{ marginTop: 10 }}>
              <input
                aria-label="직접 입력 최대 가로 픽셀"
                className="input input-has-suffix"
                inputMode="numeric"
                placeholder="직접 입력 (예: 1000)"
                value={customMaxWidth}
                onChange={(e) => setCustomMaxWidth(e.target.value.replace(/[^0-9]/g, ""))}
              />
              <span className="input-suffix">px</span>
            </div>
          </div>

          {!formatSpec.supportsAlpha && (
            <div className="field">
              <span className="field-label">투명 배경 채우기 색 (PNG → JPEG 변환 시)</span>
              <div className="chips" style={{ marginTop: 0 }}>
                {MATTE_PRESETS.map((m) => (
                  <button
                    key={m.color}
                    type="button"
                    className="chip"
                    style={
                      matteBg === m.color
                        ? { borderColor: "var(--primary)", color: "var(--primary)", background: "var(--primary-soft)" }
                        : undefined
                    }
                    onClick={() => setMatteBg(m.color)}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        width: 12,
                        height: 12,
                        borderRadius: 3,
                        background: m.color,
                        border: "1px solid var(--line-strong)",
                        display: "inline-block",
                      }}
                    />
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </details>

      {/* 5. 파일 업로드 영역 */}
      <div
        role="button"
        tabIndex={0}
        aria-label="압축할 이미지 선택 또는 끌어다 놓기"
        onClick={() => fileInputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (e.dataTransfer.files?.length) void addFiles(e.dataTransfer.files);
        }}
        style={{
          marginTop: 14,
          padding: "28px 16px",
          border: `1.5px dashed ${isDragging ? "var(--primary)" : "var(--line-strong)"}`,
          borderRadius: "var(--r)",
          background: isDragging ? "var(--primary-soft)" : "var(--surface-2)",
          textAlign: "center",
          cursor: "pointer",
          transition: "border-color .15s var(--ease), background .15s var(--ease)",
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/bmp,image/avif"
          multiple
          style={{ display: "none" }}
          onChange={(e) => {
            if (e.target.files?.length) void addFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 44, height: 44, borderRadius: "var(--r)", background: "var(--surface)", border: "1px solid var(--line)", color: "var(--primary)", marginBottom: 10 }}>
          <Icon name="upload" size={22} />
        </div>
        <div style={{ fontWeight: 700, fontSize: 16 }}>
          사진을 클릭해 고르거나 여기로 끌어다 놓으세요
        </div>
        <div className="tiny" style={{ marginTop: 4 }}>
          JPG · PNG · WebP · GIF · BMP 지원 · 한 번에 최대 {MAX_FILES_PER_BATCH}장 · 서버 전송 없음
        </div>
        <div style={{ marginTop: 12 }}>
          <button
            type="button"
            className="chip"
            onClick={(e) => {
              e.stopPropagation();
              void handleSample();
            }}
          >
            샘플 이미지(1600×1000)로 먼저 시험해 보기
          </button>
        </div>
      </div>

      {warning && (
        <div className="note" role="alert">
          <Icon name="info" size={16} />
          <span>{warning}</span>
        </div>
      )}

      {/* 6. 결과 영역 */}
      {sources.length > 0 && (
        <div className="result" aria-live="polite">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <span className="result-label">
              압축 결과 ({summary.doneCount}/{sources.length}장 완료)
            </span>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <button
                type="button"
                className="btn btn-sm"
                disabled={summary.doneCount === 0}
                onClick={handleDownloadAll}
              >
                <Icon name="download" size={16} />
                {sources.length > 1 ? `전체 저장 (${summary.doneCount}장)` : "저장하기"}
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={handleClearAll}>
                모두 지우기
              </button>
            </div>
          </div>

          <div className="stat-grid">
            <div className="stat">
              <div className="stat-k">원본 합계</div>
              <div className="stat-v num">{formatBytes(summary.totalOrig)}</div>
            </div>
            <div className="stat">
              <div className="stat-k">압축 후</div>
              <div className="stat-v num" style={{ color: "var(--primary)" }}>
                {summary.doneCount > 0 ? formatBytes(summary.totalComp) : "처리 중"}
              </div>
            </div>
            <div className="stat">
              <div className="stat-k">줄어든 용량</div>
              <div className="stat-v num">
                {summary.doneCount > 0
                  ? summary.red.increased
                    ? `+${formatBytes(-summary.red.savedBytes)}`
                    : `-${formatBytes(summary.red.savedBytes)}`
                  : "-"}
              </div>
            </div>
            <div className="stat">
              <div className="stat-k">절감률</div>
              <div
                className="stat-v num"
                style={{ color: summary.red.increased ? "var(--bad)" : "var(--good)" }}
              >
                {summary.doneCount > 0
                  ? summary.red.increased
                    ? `+${Math.abs(summary.red.savedPct)}%`
                    : `-${summary.red.savedPct}%`
                  : "-"}
              </div>
            </div>
          </div>

          {summary.webpFallback && (
            <div className="note">
              <Icon name="info" size={16} />
              <span>
                현재 브라우저가 WebP 인코딩을 지원하지 않아 PNG로 대체되었습니다. 용량을 줄이려면 JPEG 형식을 선택하세요.
              </span>
            </div>
          )}

          <ul style={{ listStyle: "none", padding: 0, margin: "18px 0 0", borderTop: "1px solid var(--line)" }}>
            {sources.map((src) => {
              const entry = results[src.id];
              const compBytes = entry?.blob?.size ?? 0;
              const red = entry?.status === "done" && entry.blob ? calcReduction(src.file.size, compBytes) : null;
              const isComparing = compareId === src.id;

              return (
                <li
                  key={src.id}
                  style={{
                    padding: "14px 0",
                    borderBottom: "1px solid var(--line)",
                  }}
                >
                  <div style={{ display: "flex", gap: 12, alignItems: "flex-start", flexWrap: "wrap" }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={entry?.outputUrl || src.previewUrl}
                      alt={`${src.file.name} 미리보기`}
                      style={{
                        width: 56,
                        height: 56,
                        objectFit: "cover",
                        borderRadius: "var(--r-sm)",
                        border: "1px solid var(--line)",
                        flex: "none",
                        background: "var(--surface-2)",
                      }}
                    />

                    <div style={{ flex: "1 1 200px", minWidth: 0 }}>
                      <div
                        style={{
                          fontWeight: 700,
                          fontSize: 15,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                        title={entry?.outputName || src.file.name}
                      >
                        {entry?.outputName || src.file.name}
                      </div>

                      {entry?.status === "processing" && (
                        <div className="tiny" style={{ marginTop: 4 }}>
                          압축하는 중...
                        </div>
                      )}

                      {entry?.status === "error" && (
                        <div className="tiny" style={{ marginTop: 4, color: "var(--bad)" }}>
                          {entry.error}
                        </div>
                      )}

                      {entry?.status === "done" && red && (
                        <div style={{ marginTop: 4 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", fontSize: 14 }}>
                            <span className="num muted">{formatBytes(src.file.size)}</span>
                            <span className="muted">→</span>
                            <strong className="num" style={{ color: "var(--primary)" }}>
                              {formatBytes(compBytes)}
                            </strong>
                            {red.increased ? (
                              <span className="badge badge-accent">
                                원본보다 +{Math.abs(red.savedPct)}% 큼
                              </span>
                            ) : (
                              <span className="badge badge-good">-{red.savedPct}%</span>
                            )}
                            {mode === "target-kb" && !entry.metTarget && (
                              <span className="badge badge-accent">목표 초과</span>
                            )}
                          </div>
                          <div className="tiny num" style={{ marginTop: 4 }}>
                            {src.width}×{src.height}
                            {(entry.width !== src.width || entry.height !== src.height) &&
                              ` → ${entry.width}×${entry.height}`}
                            {entry.qualityPct !== null ? ` · 화질 ${entry.qualityPct}%` : " · 무손실"}
                          </div>
                        </div>
                      )}
                    </div>

                    <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                      {entry?.status === "done" && entry.outputUrl && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => setCompareId(isComparing ? null : src.id)}
                        >
                          {isComparing ? "비교 닫기" : "화질 비교"}
                        </button>
                      )}
                      {entry?.status === "done" && entry.blob && (
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => {
                            if (entry.blob) downloadBlob(entry.blob, entry.outputName);
                          }}
                        >
                          <Icon name="download" size={15} />저장
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        aria-label={`${src.file.name} 목록에서 제거`}
                        onClick={() => handleRemove(src.id)}
                        style={{ padding: "0 10px" }}
                      >
                        <Icon name="close" size={15} />
                      </button>
                    </div>
                  </div>

                  {isComparing && entry?.outputUrl && (
                    <div
                      style={{
                        marginTop: 12,
                        padding: 12,
                        borderRadius: "var(--r)",
                        background: "var(--surface-2)",
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                        gap: 12,
                      }}
                    >
                      <div>
                        <div className="tiny" style={{ fontWeight: 600, marginBottom: 6 }}>
                          원본 ({formatBytes(src.file.size)} · {src.width}×{src.height})
                        </div>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={src.previewUrl}
                          alt="원본 이미지"
                          style={{
                            width: "100%",
                            maxHeight: 260,
                            objectFit: "contain",
                            borderRadius: "var(--r-sm)",
                            border: "1px solid var(--line)",
                            background: "var(--surface)",
                          }}
                        />
                      </div>
                      <div>
                        <div className="tiny" style={{ fontWeight: 600, marginBottom: 6, color: "var(--primary)" }}>
                          압축 후 ({formatBytes(compBytes)} · {entry.width}×{entry.height})
                        </div>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={entry.outputUrl}
                          alt="압축된 이미지"
                          style={{
                            width: "100%",
                            maxHeight: 260,
                            objectFit: "contain",
                            borderRadius: "var(--r-sm)",
                            border: "1px solid var(--line)",
                            background: "var(--surface)",
                          }}
                        />
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          {notice && (
            <p className="tiny" style={{ textAlign: "center", marginTop: 10, color: "var(--primary)", fontWeight: 600 }}>
              {notice}
            </p>
          )}
        </div>
      )}

      <p className="tiny" style={{ marginTop: 12 }}>
        선택한 사진은 이 브라우저 안에서만 압축되며 외부 서버로 전송·저장되지 않습니다. 재인코딩 시 EXIF(촬영 위치·기기 정보)도 함께 제거됩니다.
      </p>
    </div>
  );
}
