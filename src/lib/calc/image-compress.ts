export type OutputFormat = "image/jpeg" | "image/webp" | "image/png";

export type CompressMode = "quality" | "target-kb";

export interface FormatSpec {
  mime: OutputFormat;
  label: string;
  ext: "jpg" | "webp" | "png";
  lossy: boolean;
  supportsAlpha: boolean;
  summary: string;
}

export const FORMAT_SPECS: Record<OutputFormat, FormatSpec> = {
  "image/jpeg": {
    mime: "image/jpeg",
    label: "JPEG (.jpg)",
    ext: "jpg",
    lossy: true,
    supportsAlpha: false,
    summary: "사진 압축에 가장 널리 쓰이며 모든 사이트·관공서에서 호환됩니다.",
  },
  "image/webp": {
    mime: "image/webp",
    label: "WebP (.webp)",
    ext: "webp",
    lossy: true,
    supportsAlpha: true,
    summary: "구글 웹 표준으로 JPEG보다 25~34% 작고 투명 배경도 유지합니다.",
  },
  "image/png": {
    mime: "image/png",
    label: "PNG (.png)",
    ext: "png",
    lossy: false,
    supportsAlpha: true,
    summary: "무손실 형식으로 투명 배경·문자 선명도가 유지되며 해상도 축소로 용량을 줄입니다.",
  },
};

export const FORMAT_LIST: FormatSpec[] = [
  FORMAT_SPECS["image/jpeg"],
  FORMAT_SPECS["image/webp"],
  FORMAT_SPECS["image/png"],
];

export const TARGET_KB_PRESETS = [
  { label: "100KB", kb: 100 },
  { label: "200KB", kb: 200 },
  { label: "500KB", kb: 500 },
  { label: "1MB", kb: 1024 },
  { label: "2MB", kb: 2048 },
] as const;

export const MAX_WIDTH_PRESETS = [
  { label: "원본 유지", px: 0 },
  { label: "1920px (FHD)", px: 1920 },
  { label: "1280px (웹·블로그)", px: 1280 },
  { label: "800px (문서·첨부)", px: 800 },
] as const;

export const QUALITY_PRESETS = [
  { label: "고화질 90%", value: 90 },
  { label: "균형 80%", value: 80 },
  { label: "가볍게 65%", value: 65 },
  { label: "최소 용량 45%", value: 45 },
] as const;

export const MAX_FILES_PER_BATCH = 20;

const SUPPORTED_EXT_RE = /\.(jpe?g|png|webp|gif|bmp|avif|svg)$/i;

export function isSupportedImageFile(mimeType: string, fileName: string): boolean {
  if (mimeType && mimeType.toLowerCase().startsWith("image/")) {
    // HEIC/HEIF는 대부분 데스크톱 브라우저 Canvas에서 기본 디코딩 미지원
    if (/heic|heif/i.test(mimeType)) return false;
    return true;
  }
  return SUPPORTED_EXT_RE.test(fileName);
}

export interface Dimensions {
  width: number;
  height: number;
  resized: boolean;
}

/**
 * 종횡비를 유지하면서 maxWidth / maxHeight 이하의 정수 픽셀 크기를 계산한다.
 * maxWidth <= 0이면 원본 크기를 유지하며, 원본보다 크게 확대(업스케일)하지 않는다.
 */
export function fitDimensions(
  srcWidth: number,
  srcHeight: number,
  maxWidth: number,
  maxHeight = 0,
): Dimensions {
  const w = Math.max(1, Math.round(srcWidth));
  const h = Math.max(1, Math.round(srcHeight));
  let scale = 1;

  if (maxWidth > 0 && w > maxWidth) {
    scale = Math.min(scale, maxWidth / w);
  }
  if (maxHeight > 0 && h > maxHeight) {
    scale = Math.min(scale, maxHeight / h);
  }

  if (scale >= 1) {
    return { width: w, height: h, resized: false };
  }

  return {
    width: Math.max(1, Math.round(w * scale)),
    height: Math.max(1, Math.round(h * scale)),
    resized: true,
  };
}

/** 바이트 수를 사람이 읽기 쉬운 B / KB / MB 문자열로 변환한다 (1024 기준). */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb >= 100 ? Math.round(kb) : kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

export interface ReductionSummary {
  savedBytes: number;
  /** 절감률 (%, 양수면 축소, 음수면 증가) */
  savedPct: number;
  increased: boolean;
}

/** 원본 대비 압축 후 절감 바이트와 절감률(%)을 계산한다. */
export function calcReduction(originalBytes: number, compressedBytes: number): ReductionSummary {
  if (originalBytes <= 0) {
    return { savedBytes: 0, savedPct: 0, increased: false };
  }
  const savedBytes = originalBytes - compressedBytes;
  const savedPct = Math.round((savedBytes / originalBytes) * 1000) / 10;
  return {
    savedBytes,
    savedPct,
    increased: compressedBytes > originalBytes,
  };
}

/** 출력 파일명 생성 (확장자 교체 + 접미사 부여). */
export function buildOutputFilename(
  originalName: string,
  format: OutputFormat,
  suffix = "-compressed",
): string {
  const ext = FORMAT_SPECS[format].ext;
  const trimmed = originalName.trim() || "image";
  const dotIdx = trimmed.lastIndexOf(".");
  const base = (dotIdx > 0 ? trimmed.slice(0, dotIdx) : trimmed).replace(/[\\/:*?"<>|]+/g, "_");
  const cleanBase = base || "image";
  return `${cleanBase}${suffix}.${ext}`;
}

export interface QualitySearchResult<T> {
  quality: number;
  size: number;
  payload: T;
  metTarget: boolean;
  attempts: number;
}

/**
 * 목표 바이트(targetBytes) 이하를 만족하면서 가장 높은 화질(quality)을 이진 탐색으로 찾는다.
 * encodeAt(q)는 quality(0.05~0.95)에 해당하는 { size, payload }를 반환하는 콜백이다.
 */
export async function searchQualityForTarget<T>(
  encodeAt: (quality: number) => Promise<{ size: number; payload: T }>,
  targetBytes: number,
  options: { minQuality?: number; maxQuality?: number; iterations?: number } = {},
): Promise<QualitySearchResult<T>> {
  const minQ = Math.max(0.05, options.minQuality ?? 0.12);
  const maxQ = Math.min(0.98, options.maxQuality ?? 0.92);
  const iterations = Math.max(1, Math.min(12, options.iterations ?? 7));

  let attempts = 0;

  // 1) 최고 화질부터 시도해 이미 목표 이하라면 추가 탐색 없이 반환
  const top = await encodeAt(maxQ);
  attempts++;
  if (top.size <= targetBytes) {
    return { quality: maxQ, size: top.size, payload: top.payload, metTarget: true, attempts };
  }

  // 2) 최저 화질에서도 목표 초과라면 최저 화질 결과 반환 (호출측에서 해상도 축소 검토)
  const bottom = await encodeAt(minQ);
  attempts++;
  if (bottom.size > targetBytes) {
    return { quality: minQ, size: bottom.size, payload: bottom.payload, metTarget: false, attempts };
  }

  let low = minQ;
  let high = maxQ;
  let best = { quality: minQ, size: bottom.size, payload: bottom.payload };

  for (let i = 0; i < iterations; i++) {
    const mid = Math.round(((low + high) / 2) * 100) / 100;
    if (mid <= low || mid >= high) break;
    const res = await encodeAt(mid);
    attempts++;
    if (res.size <= targetBytes) {
      best = { quality: mid, size: res.size, payload: res.payload };
      low = mid;
    } else {
      high = mid;
    }
  }

  return { ...best, metTarget: true, attempts };
}

/**
 * 화질만으로 목표 용량에 도달하지 못할 때(또는 무손실 PNG) 순차적으로 시도할 축소 크기 목록을 만든다.
 */
export function buildDownscaleSteps(
  baseWidth: number,
  baseHeight: number,
  ratios: readonly number[] = [0.82, 0.66, 0.52, 0.4, 0.3, 0.22],
  minSide = 160,
): { width: number; height: number }[] {
  const steps: { width: number; height: number }[] = [];
  let prevW = baseWidth;
  let prevH = baseHeight;

  for (const r of ratios) {
    const w = Math.max(1, Math.round(baseWidth * r));
    const h = Math.max(1, Math.round(baseHeight * r));
    if (Math.max(w, h) < minSide && Math.max(baseWidth, baseHeight) >= minSide) break;
    if (w < prevW || h < prevH) {
      steps.push({ width: w, height: h });
      prevW = w;
      prevH = h;
    }
  }
  return steps;
}

/** PNG 용량이 커질 수 있는 상황인지 안내용 판별 */
export function sanitizeQualityPct(value: number): number {
  if (!Number.isFinite(value)) return 80;
  return Math.max(10, Math.min(95, Math.round(value)));
}

export function sanitizeTargetKb(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 200;
  return Math.max(10, Math.min(51200, Math.round(value)));
}
