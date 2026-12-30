import { encode } from "uqr";

export type QrEcc = "L" | "M" | "Q" | "H";

export interface EccSpec {
  level: QrEcc;
  label: string;
  recoveryPct: number;
  /** ISO/IEC 18004 버전 40 바이트(8비트) 모드 최대 용량 */
  maxBytes: number;
  summary: string;
}

export const ECC_SPECS: Record<QrEcc, EccSpec> = {
  L: { level: "L", label: "L · 약 7%", recoveryPct: 7, maxBytes: 2953, summary: "화면 표시·긴 글(가장 단순한 격자)" },
  M: { level: "M", label: "M · 약 15%", recoveryPct: 15, maxBytes: 2331, summary: "일반 인쇄·안내판 기본 권장" },
  Q: { level: "Q", label: "Q · 약 25%", recoveryPct: 25, maxBytes: 1663, summary: "야외 부착·오염 가능 인쇄물" },
  H: { level: "H", label: "H · 약 30%", recoveryPct: 30, maxBytes: 1273, summary: "손상 대비 최우선·중앙 로고용" },
};

export const ECC_LIST: EccSpec[] = [ECC_SPECS.L, ECC_SPECS.M, ECC_SPECS.Q, ECC_SPECS.H];

export type WifiAuth = "WPA" | "WEP" | "nopass";

export interface WifiInput {
  ssid: string;
  password?: string;
  auth: WifiAuth;
  hidden?: boolean;
}

export interface VcardInput {
  name: string;
  phone?: string;
  email?: string;
  org?: string;
  title?: string;
  url?: string;
}

export interface QrMatrix {
  ok: true;
  version: number;
  /** 여백 제외 순수 QR 모듈 수 (21 ~ 177) */
  moduleCount: number;
  /** 여백 포함 전체 격자 크기 */
  totalSize: number;
  border: number;
  ecc: QrEcc;
  byteLength: number;
  data: boolean[][];
  /** SVG <path d="..."> 문자열 (가로 연속 모듈 병합) */
  pathD: string;
  /** 스마트폰 일반 카메라 인식을 위한 권장 최소 인쇄 크기 (mm, 모듈당 0.6mm 기준, 최소 20mm) */
  minPrintMm: number;
}

export interface QrError {
  ok: false;
  error: string;
}

export type QrResult = QrMatrix | QrError;

const encoder = new TextEncoder();

export function utf8ByteLength(text: string): number {
  return encoder.encode(text).length;
}

/** ZXing Wi-Fi QR 규격에 따라 특수문자(\, ;, ,, :, ")를 이스케이프 */
export function escapeWifiField(value: string): string {
  return value.replace(/([\\;,:"])/g, "\\$1");
}

export function buildWifiPayload({ ssid, password = "", auth, hidden = false }: WifiInput): string {
  const cleanSsid = ssid.trim();
  if (!cleanSsid) return "";
  const parts = [`T:${auth}`, `S:${escapeWifiField(cleanSsid)}`];
  if (auth !== "nopass" && password) parts.push(`P:${escapeWifiField(password)}`);
  if (hidden) parts.push("H:true");
  return `WIFI:${parts.join(";")};;`;
}

/** RFC 2426 (vCard 3.0) 텍스트 필드 이스케이프 */
export function escapeVcardField(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

export function buildVcardPayload(input: VcardInput): string {
  const name = input.name.trim();
  if (!name) return "";
  const lines = ["BEGIN:VCARD", "VERSION:3.0", `N:;${escapeVcardField(name)};;;`, `FN:${escapeVcardField(name)}`];
  if (input.org?.trim()) lines.push(`ORG:${escapeVcardField(input.org.trim())}`);
  if (input.title?.trim()) lines.push(`TITLE:${escapeVcardField(input.title.trim())}`);
  if (input.phone?.trim()) lines.push(`TEL;TYPE=CELL:${input.phone.trim().replace(/[^\d+*-]/g, "")}`);
  if (input.email?.trim()) lines.push(`EMAIL:${escapeVcardField(input.email.trim())}`);
  if (input.url?.trim()) lines.push(`URL:${input.url.trim()}`);
  lines.push("END:VCARD");
  return lines.join("\n");
}

export function buildPhonePayload(phone: string): string {
  const cleaned = phone.trim().replace(/[^\d+*#]/g, "");
  return cleaned ? `tel:${cleaned}` : "";
}

/** 2차원 boolean 배열을 가로 런렝스 병합 SVG path 문자열로 변환 */
export function matrixToPathD(data: boolean[][]): string {
  const segments: string[] = [];
  for (let y = 0; y < data.length; y++) {
    const row = data[y];
    let x = 0;
    while (x < row.length) {
      if (!row[x]) {
        x++;
        continue;
      }
      const start = x;
      while (x < row.length && row[x]) x++;
      const len = x - start;
      segments.push(`M${start} ${y}h${len}v1h-${len}z`);
    }
  }
  return segments.join("");
}

export function generateQr(payload: string, options: { ecc?: QrEcc; border?: number } = {}): QrResult {
  const ecc = options.ecc ?? "M";
  const border = Math.max(0, Math.min(8, Math.floor(options.border ?? 4)));
  if (!payload) return { ok: false, error: "QR코드에 담을 내용을 입력해 주세요." };

  const byteLength = utf8ByteLength(payload);
  const maxBytes = ECC_SPECS[ecc].maxBytes;
  if (byteLength > maxBytes) {
    return {
      ok: false,
      error: `입력 용량(${byteLength}바이트)이 오류 복원율 ${ecc} 단계 최대치(${maxBytes}바이트)를 넘었습니다. 내용을 줄이거나 복원율을 낮춰 보세요.`,
    };
  }

  try {
    const encoded = encode(payload, { ecc, border });
    const moduleCount = 21 + (encoded.version - 1) * 4;
    const totalSize = encoded.size;
    const minPrintMm = Math.max(20, Math.ceil(totalSize * 0.6));
    return {
      ok: true,
      version: encoded.version,
      moduleCount,
      totalSize,
      border,
      ecc,
      byteLength,
      data: encoded.data,
      pathD: matrixToPathD(encoded.data),
      minPrintMm,
    };
  } catch {
    return {
      ok: false,
      error: "입력 내용이 너무 길어 QR코드로 만들 수 없습니다. 글자 수를 줄이거나 오류 복원율을 낮춰 주세요.",
    };
  }
}

export function sanitizeHex(hex: string, fallback: string): string {
  return /^#[0-9a-fA-F]{6}$/.test(hex) ? hex.toLowerCase() : fallback;
}

export function qrToSvgString(qr: QrMatrix, options: { fg?: string; bg?: string; sizePx?: number } = {}): string {
  const fg = sanitizeHex(options.fg ?? "#16181c", "#16181c");
  const bg = sanitizeHex(options.bg ?? "#ffffff", "#ffffff");
  const sizePx = Math.max(64, Math.min(4096, Math.round(options.sizePx ?? 512)));
  const n = qr.totalSize;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${sizePx}" height="${sizePx}" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges">`,
    `<rect width="${n}" height="${n}" fill="${bg}"/>`,
    `<path d="${qr.pathD}" fill="${fg}"/>`,
    `</svg>`,
  ].join("");
}

/** WCAG 2.1 상대 휘도 (0 ~ 1) */
export function relativeLuminance(hex: string): number {
  const clean = sanitizeHex(hex, "#000000").slice(1);
  const ch = [0, 2, 4].map((i) => {
    const v = parseInt(clean.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

/** WCAG 2.1 명암비 (1 ~ 21) */
export function hexContrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}
