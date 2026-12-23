"use client";

import { useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { Segmented } from "@/components/ui";
import {
  ECC_LIST,
  ECC_SPECS,
  buildPhonePayload,
  buildVcardPayload,
  buildWifiPayload,
  generateQr,
  hexContrastRatio,
  qrToSvgString,
  relativeLuminance,
  sanitizeHex,
  type QrEcc,
  type QrMatrix,
  type WifiAuth,
} from "@/lib/calc/qr-code";

type Mode = "text" | "wifi" | "vcard" | "phone";

const SIZES = [256, 512, 1024, 2048] as const;
const COLOR_PRESETS: { label: string; fg: string; bg: string }[] = [
  { label: "기본 검정", fg: "#16181c", bg: "#ffffff" },
  { label: "남색", fg: "#0b4a8b", bg: "#ffffff" },
  { label: "짙은 녹색", fg: "#0e5135", bg: "#ffffff" },
  { label: "버건디", fg: "#6e1629", bg: "#ffffff" },
];

function renderQrToCanvas(qr: QrMatrix, sizePx: number, fg: string, bg: string): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = sizePx;
  canvas.height = sizePx;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const n = qr.totalSize;
  const safeFg = sanitizeHex(fg, "#16181c");
  const safeBg = sanitizeHex(bg, "#ffffff");

  ctx.fillStyle = safeBg;
  ctx.fillRect(0, 0, sizePx, sizePx);

  // 정수 픽셀 단위로 모듈을 그려 경계 번짐을 방지
  const cell = Math.max(1, Math.floor(sizePx / n));
  const drawn = cell * n;
  const offset = Math.floor((sizePx - drawn) / 2);

  ctx.fillStyle = safeFg;
  for (let y = 0; y < n; y++) {
    const row = qr.data[y];
    for (let x = 0; x < n; x++) {
      if (row[x]) ctx.fillRect(offset + x * cell, offset + y * cell, cell, cell);
    }
  }
  return canvas;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function QrCodeCalculator() {
  const [mode, setMode] = useState<Mode>("text");

  // 링크·글
  const [text, setText] = useState("https://util4u.kr");

  // 와이파이
  const [ssid, setSsid] = useState("");
  const [wifiPass, setWifiPass] = useState("");
  const [wifiAuth, setWifiAuth] = useState<WifiAuth>("WPA");
  const [wifiHidden, setWifiHidden] = useState(false);

  // 명함(vCard)
  const [vcName, setVcName] = useState("");
  const [vcPhone, setVcPhone] = useState("");
  const [vcEmail, setVcEmail] = useState("");
  const [vcOrg, setVcOrg] = useState("");
  const [vcTitle, setVcTitle] = useState("");
  const [vcUrl, setVcUrl] = useState("");

  // 전화
  const [phone, setPhone] = useState("");

  // 옵션
  const [ecc, setEcc] = useState<QrEcc>("M");
  const [sizePx, setSizePx] = useState<number>(512);
  const [border, setBorder] = useState<number>(4);
  const [fg, setFg] = useState("#16181c");
  const [bg, setBg] = useState("#ffffff");

  const [notice, setNotice] = useState("");

  const payload = useMemo(() => {
    if (mode === "text") return text.trim();
    if (mode === "wifi") return buildWifiPayload({ ssid, password: wifiPass, auth: wifiAuth, hidden: wifiHidden });
    if (mode === "vcard") {
      return buildVcardPayload({
        name: vcName,
        phone: vcPhone,
        email: vcEmail,
        org: vcOrg,
        title: vcTitle,
        url: vcUrl,
      });
    }
    return buildPhonePayload(phone);
  }, [mode, text, ssid, wifiPass, wifiAuth, wifiHidden, vcName, vcPhone, vcEmail, vcOrg, vcTitle, vcUrl, phone]);

  const qr = useMemo(() => generateQr(payload, { ecc, border }), [payload, ecc, border]);

  const contrast = useMemo(() => hexContrastRatio(fg, bg), [fg, bg]);
  const inverted = useMemo(() => relativeLuminance(fg) > relativeLuminance(bg), [fg, bg]);

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 1800);
  };

  const handleDownloadPng = () => {
    if (!qr.ok) return;
    const canvas = renderQrToCanvas(qr, sizePx, fg, bg);
    canvas.toBlob((blob) => {
      if (!blob) return;
      downloadBlob(blob, `qr-${mode}-${sizePx}px.png`);
      flash("PNG 저장됨");
    }, "image/png");
  };

  const handleDownloadSvg = () => {
    if (!qr.ok) return;
    const svg = qrToSvgString(qr, { fg, bg, sizePx });
    downloadBlob(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }), `qr-${mode}.svg`);
    flash("SVG 저장됨");
  };

  const handleCopyImage = async () => {
    if (!qr.ok) return;
    try {
      const canvas = renderQrToCanvas(qr, sizePx, fg, bg);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (blob && typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        flash("이미지 복사됨");
        return;
      }
      await navigator.clipboard.writeText(payload);
      flash("내용 복사됨");
    } catch {
      flash("브라우저에서 이미지 복사를 지원하지 않아요");
    }
  };

  const handleCopyPayload = async () => {
    if (!payload) return;
    try {
      await navigator.clipboard.writeText(payload);
      flash("내용 복사됨");
    } catch {}
  };

  return (
    <div>
      <div className="field">
        <span className="field-label">만들 QR 종류</span>
        <Segmented
          label="만들 QR 종류"
          value={mode}
          onChange={setMode}
          options={[
            { value: "text", label: "링크·글" },
            { value: "wifi", label: "와이파이" },
            { value: "vcard", label: "명함" },
            { value: "phone", label: "전화" },
          ]}
        />
      </div>

      {mode === "text" && (
        <div className="field">
          <label className="field-label" htmlFor="qr-text">웹 주소(URL) 또는 글</label>
          <textarea
            id="qr-text"
            className="input"
            style={{ minHeight: 96, height: "auto", padding: 12, lineHeight: 1.5, resize: "vertical", fontSize: 16, fontWeight: 500 }}
            placeholder="https://example.com 또는 안내 문구를 입력하세요"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <div className="chips">
            <button type="button" className="chip" onClick={() => setText("https://")}>https://</button>
            <button type="button" className="chip" onClick={() => setText("https://util4u.kr")}>예시 링크</button>
            {text && <button type="button" className="chip" onClick={() => setText("")}>지우기</button>}
          </div>
        </div>
      )}

      {mode === "wifi" && (
        <div>
          <div className="field">
            <label className="field-label" htmlFor="wifi-ssid">네트워크 이름 (SSID)</label>
            <input
              id="wifi-ssid"
              className="input"
              style={{ fontSize: 16, fontWeight: 500 }}
              autoComplete="off"
              placeholder="예: Cafe_Guest_5G"
              value={ssid}
              onChange={(e) => setSsid(e.target.value)}
            />
          </div>
          <div className="field">
            <span className="field-label">보안 방식</span>
            <Segmented
              label="와이파이 보안 방식"
              value={wifiAuth}
              onChange={setWifiAuth}
              options={[
                { value: "WPA", label: "WPA/WPA2/WPA3" },
                { value: "WEP", label: "WEP" },
                { value: "nopass", label: "비밀번호 없음" },
              ]}
            />
          </div>
          {wifiAuth !== "nopass" && (
            <div className="field">
              <label className="field-label" htmlFor="wifi-pass">비밀번호</label>
              <input
                id="wifi-pass"
                className="input"
                style={{ fontSize: 16, fontWeight: 500 }}
                autoComplete="off"
                placeholder="공유기 비밀번호 입력"
                value={wifiPass}
                onChange={(e) => setWifiPass(e.target.value)}
              />
            </div>
          )}
          <label className="check" style={{ marginBottom: 18 }}>
            <input type="checkbox" checked={wifiHidden} onChange={(e) => setWifiHidden(e.target.checked)} />
            <span>숨겨진 네트워크 (SSID 비공개)</span>
          </label>
        </div>
      )}

      {mode === "vcard" && (
        <div>
          <div className="field-row">
            <div className="field">
              <label className="field-label" htmlFor="vc-name">이름 (필수)</label>
              <input id="vc-name" className="input" style={{ fontSize: 16, fontWeight: 500 }} placeholder="홍길동" value={vcName} onChange={(e) => setVcName(e.target.value)} />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="vc-phone">전화번호</label>
              <input id="vc-phone" className="input" style={{ fontSize: 16, fontWeight: 500 }} inputMode="tel" placeholder="010-1234-5678" value={vcPhone} onChange={(e) => setVcPhone(e.target.value)} />
            </div>
          </div>
          <div className="field-row">
            <div className="field">
              <label className="field-label" htmlFor="vc-org">회사·소속</label>
              <input id="vc-org" className="input" style={{ fontSize: 16, fontWeight: 500 }} placeholder="선택 입력" value={vcOrg} onChange={(e) => setVcOrg(e.target.value)} />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="vc-title">직함</label>
              <input id="vc-title" className="input" style={{ fontSize: 16, fontWeight: 500 }} placeholder="선택 입력" value={vcTitle} onChange={(e) => setVcTitle(e.target.value)} />
            </div>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="vc-email">이메일</label>
            <input id="vc-email" className="input" style={{ fontSize: 16, fontWeight: 500 }} type="email" placeholder="name@example.com" value={vcEmail} onChange={(e) => setVcEmail(e.target.value)} />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="vc-url">웹사이트</label>
            <input id="vc-url" className="input" style={{ fontSize: 16, fontWeight: 500 }} type="url" placeholder="https://" value={vcUrl} onChange={(e) => setVcUrl(e.target.value)} />
          </div>
        </div>
      )}

      {mode === "phone" && (
        <div className="field">
          <label className="field-label" htmlFor="qr-phone">전화번호</label>
          <input
            id="qr-phone"
            className="input"
            inputMode="tel"
            autoComplete="off"
            placeholder="010-1234-5678 또는 02-123-4567"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <div className="input-help">스캔하면 바로 전화 걸기 화면이 열립니다.</div>
        </div>
      )}

      <details className="more">
        <summary>크기·오류 복원율·색상 설정</summary>
        <div>
          <div className="field">
            <span className="field-label">오류 복원율 ({ECC_SPECS[ecc].summary})</span>
            <Segmented
              label="오류 복원율"
              value={ecc}
              onChange={setEcc}
              options={ECC_LIST.map((s) => ({ value: s.level, label: s.label }))}
            />
          </div>

          <div className="field">
            <span className="field-label">PNG 저장 크기</span>
            <div className="chips" style={{ marginTop: 0 }}>
              {SIZES.map((s) => (
                <button
                  key={s}
                  type="button"
                  className="chip"
                  style={sizePx === s ? { borderColor: "var(--primary)", color: "var(--primary)", background: "var(--primary-soft)" } : undefined}
                  onClick={() => setSizePx(s)}
                >
                  {s}×{s}px
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <span className="field-label">바깥 여백 (Quiet Zone)</span>
            <div className="chips" style={{ marginTop: 0 }}>
              {[
                { label: "4칸 (표준 권장)", value: 4 },
                { label: "2칸", value: 2 },
                { label: "1칸", value: 1 },
              ].map((b) => (
                <button
                  key={b.value}
                  type="button"
                  className="chip"
                  style={border === b.value ? { borderColor: "var(--primary)", color: "var(--primary)", background: "var(--primary-soft)" } : undefined}
                  onClick={() => setBorder(b.value)}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <span className="field-label">코드 색 · 배경 색</span>
            <div className="field-row" style={{ marginBottom: 8 }}>
              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, color: "var(--text-2)" }}>
                <input type="color" value={fg} onChange={(e) => setFg(e.target.value)} style={{ width: 36, height: 36, border: "1px solid var(--line-strong)", borderRadius: 8, padding: 2, background: "var(--surface)" }} />
                <span>코드 <strong className="num">{fg}</strong></span>
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, color: "var(--text-2)" }}>
                <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} style={{ width: 36, height: 36, border: "1px solid var(--line-strong)", borderRadius: 8, padding: 2, background: "var(--surface)" }} />
                <span>배경 <strong className="num">{bg}</strong></span>
              </label>
            </div>
            <div className="chips">
              {COLOR_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  className="chip"
                  onClick={() => {
                    setFg(p.fg);
                    setBg(p.bg);
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </details>

      <div className="result" aria-live="polite">
        {!qr.ok ? (
          <div className="result-sub">{qr.error}</div>
        ) : (
          <div>
            <div style={{ display: "flex", justifyContent: "center", padding: "8px 0 14px" }}>
              <div
                style={{
                  width: "min(260px, 100%)",
                  aspectRatio: "1 / 1",
                  borderRadius: "var(--r)",
                  overflow: "hidden",
                  border: "1px solid var(--line)",
                  background: sanitizeHex(bg, "#ffffff"),
                }}
              >
                <svg
                  viewBox={`0 0 ${qr.totalSize} ${qr.totalSize}`}
                  width="100%"
                  height="100%"
                  shapeRendering="crispEdges"
                  role="img"
                  aria-label="생성된 QR코드 미리보기"
                  style={{ display: "block" }}
                >
                  <rect width={qr.totalSize} height={qr.totalSize} fill={sanitizeHex(bg, "#ffffff")} />
                  <path d={qr.pathD} fill={sanitizeHex(fg, "#16181c")} />
                </svg>
              </div>
            </div>

            {(inverted || contrast < 4.5) && (
              <div className="note" style={{ marginTop: 0, marginBottom: 14 }}>
                <Icon name="info" size={16} />
                <span>
                  {inverted
                    ? "코드 색이 배경보다 밝으면 일부 스마트폰이나 스캐너에서 인식이 떨어질 수 있어요. 어두운 코드 + 밝은 배경을 권장합니다."
                    : `코드와 배경의 명암비(${contrast.toFixed(1)}:1)가 낮습니다. 인식 오류를 막으려면 4.5:1 이상 대비를 두세요.`}
                </span>
              </div>
            )}

            <div className="result-sub" style={{ textAlign: "center" }}>
              버전 {qr.version} ({qr.moduleCount}×{qr.moduleCount}) · {qr.byteLength}바이트 · 복원율 {qr.ecc}({ECC_SPECS[qr.ecc].recoveryPct}%) · 권장 인쇄 {qr.minPrintMm}mm 이상
            </div>

            <div className="result-actions" style={{ justifyContent: "center" }}>
              <button type="button" className="btn btn-sm" onClick={handleDownloadPng}>
                <Icon name="download" size={16} />PNG 저장 ({sizePx}px)
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={handleDownloadSvg}>
                <Icon name="download" size={16} />SVG 저장
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={handleCopyImage}>
                <Icon name="copy" size={16} />이미지 복사
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={handleCopyPayload}>
                <Icon name="copy" size={16} />내용 복사
              </button>
            </div>
            {notice && (
              <p className="tiny" style={{ textAlign: "center", marginTop: 8, color: "var(--primary)", fontWeight: 600 }}>
                {notice}
              </p>
            )}
          </div>
        )}
      </div>
      <p className="tiny" style={{ marginTop: 10 }}>
        입력한 링크, 와이파이 비밀번호, 연락처는 이 브라우저 안에서만 처리되며 외부 서버로 전송되지 않습니다.
      </p>
    </div>
  );
}
