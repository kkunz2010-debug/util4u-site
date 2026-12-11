import { floor1 } from "@/lib/format";

/* ───────── 부동산 중개보수 (주택) ───────── */

export type DealType = "sale" | "lease";

interface Bracket {
  /** 이 금액 미만까지 */
  below: number;
  rate: number;
  /** 한도액 (없으면 null) */
  cap: number | null;
}

/** 주택 중개보수 상한요율 (공인중개사법 시행규칙 별표1, 2021.10.19 시행 / 시·도 조례) */
export const BROKERAGE_RATES: Record<DealType, Bracket[]> = {
  sale: [
    { below: 50_000_000, rate: 0.006, cap: 250_000 },
    { below: 200_000_000, rate: 0.005, cap: 800_000 },
    { below: 900_000_000, rate: 0.004, cap: null },
    { below: 1_200_000_000, rate: 0.005, cap: null },
    { below: 1_500_000_000, rate: 0.006, cap: null },
    { below: Infinity, rate: 0.007, cap: null },
  ],
  lease: [
    { below: 50_000_000, rate: 0.005, cap: 200_000 },
    { below: 100_000_000, rate: 0.004, cap: 300_000 },
    { below: 600_000_000, rate: 0.003, cap: null },
    { below: 1_200_000_000, rate: 0.004, cap: null },
    { below: 1_500_000_000, rate: 0.005, cap: null },
    { below: Infinity, rate: 0.006, cap: null },
  ],
};

/** 월세 거래금액 = 보증금 + 월세 × 100. 그 결과가 5천만 원 미만이면 보증금 + 월세 × 70 */
export function monthlyRentBase(deposit: number, rent: number): number {
  const a = deposit + rent * 100;
  return a < 50_000_000 ? deposit + rent * 70 : a;
}

export interface BrokerageResult {
  base: number;
  rate: number;
  cap: number | null;
  fee: number;
  vat: number;
  total: number;
}

export function brokerageFee(type: DealType, base: number, withVat: boolean): BrokerageResult {
  const b = Math.max(0, Math.floor(base));
  const br = BROKERAGE_RATES[type].find((x) => b < x.below)!;
  let fee = floor1(b * br.rate);
  if (br.cap !== null) fee = Math.min(fee, br.cap);
  const vat = withVat ? floor1(fee * 0.1) : 0;
  return { base: b, rate: br.rate, cap: br.cap, fee, vat, total: fee + vat };
}

/* ───────── BMI (대한비만학회 2022 기준) ───────── */

export interface BmiResult {
  bmi: number;
  level: string;
  /** 정상 체중 범위 (BMI 18.5~22.9) */
  normalMin: number;
  normalMax: number;
}

export const BMI_LEVELS = [
  { max: 18.5, label: "저체중" },
  { max: 23, label: "정상" },
  { max: 25, label: "비만 전 단계 (과체중)" },
  { max: 30, label: "1단계 비만" },
  { max: 35, label: "2단계 비만" },
  { max: Infinity, label: "3단계 비만 (고도비만)" },
];

export function bmi(heightCm: number, weightKg: number): BmiResult | null {
  if (heightCm <= 0 || weightKg <= 0) return null;
  const m = heightCm / 100;
  const v = weightKg / (m * m);
  const level = BMI_LEVELS.find((l) => v < l.max)!.label;
  return { bmi: Math.round(v * 10) / 10, level, normalMin: Math.round(18.5 * m * m * 10) / 10, normalMax: Math.round(22.9 * m * m * 10) / 10 };
}

/* ───────── 평수 ───────── */

/** 1평 = 400/121 ㎡ (약 3.3058㎡) */
export const SQM_PER_PYEONG = 400 / 121;

export function sqmToPyeong(sqm: number): number {
  return sqm / SQM_PER_PYEONG;
}
export function pyeongToSqm(p: number): number {
  return p * SQM_PER_PYEONG;
}

/* ───────── 퍼센트 ───────── */

export const percent = {
  /** A의 B%는? */
  of: (a: number, b: number) => (a * b) / 100,
  /** A는 B의 몇 %? */
  ratio: (a: number, b: number) => (b === 0 ? NaN : (a / b) * 100),
  /** A에서 B로 바뀌면 몇 % 증감? */
  change: (a: number, b: number) => (a === 0 ? NaN : ((b - a) / a) * 100),
  /** A를 B% 올리면 / 내리면 */
  up: (a: number, b: number) => a * (1 + b / 100),
  down: (a: number, b: number) => a * (1 - b / 100),
};

/* ───────── 글자 수 ───────── */

export interface TextStats {
  withSpaces: number;
  withoutSpaces: number;
  words: number;
  lines: number;
  /** UTF-8 바이트 */
  bytesUtf8: number;
  /** 한글 2바이트 기준 (EUC-KR, 자기소개서·문자 기준) */
  bytesKorean2: number;
}

export function textStats(s: string): TextStats {
  const chars = [...s];
  const withoutSpaces = chars.filter((c) => !/\s/.test(c)).length;
  const words = s.trim() ? s.trim().split(/\s+/).length : 0;
  const lines = s ? s.split(/\r\n|\r|\n/).length : 0;
  const bytesUtf8 = new TextEncoder().encode(s).length;
  const bytesKorean2 = chars.reduce((n, c) => n + (c.charCodeAt(0) > 127 ? 2 : 1), 0);
  return { withSpaces: chars.length, withoutSpaces, words, lines, bytesUtf8, bytesKorean2 };
}
