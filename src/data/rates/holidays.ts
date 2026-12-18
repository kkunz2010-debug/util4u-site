/**
 * 대한민국 관공서 공휴일·대체공휴일·선거일·임시공휴일 (2025~2028년)
 *
 * 근거 (2026-12-18 검증):
 * - 「공휴일에 관한 법률」 일부개정:
 *   · 제헌절(7월 17일) 법정공휴일 재지정 (2026.2.10. 공포, 2026.5.11. 시행 — 대체공휴일 적용)
 *   · 노동절(5월 1일) 명칭 변경 및 법정공휴일 지정 (2026.4.9. 공포, 2026.5.1. 시행 — 대체공휴일 적용)
 * - 「관공서의 공휴일에 관한 규정」 제2조(공휴일)·제3조(대체공휴일)
 *   · 설날·추석 연휴는 일요일 또는 다른 공휴일과 겹칠 때 대체공휴일 적용 (토요일 단독 겹침은 미적용)
 *   · 3·1절, 제헌절, 광복절, 개천절, 한글날, 어린이날, 부처님오신날, 노동절, 기독탄신일은 토·일·다른 공휴일과 겹칠 때 대체공휴일 적용
 *   · 신정(1월 1일)과 현충일(6월 6일)은 대체공휴일 제외
 * - 우주항공청 2026년·2027년 월력요항 (우주항공청공고 제2026-0078호: 2027년 관공서 공휴일 72일, 주 5일제 휴일 119일, 대체공휴일 7일)
 * - 2028년은 월력요항 고시 전으로 현행 법령·음력 기준(제23대 국회의원 선거일 4월 12일 포함)
 */

export type HolidayKind = "statutory" | "substitute" | "election" | "temporary";

export interface HolidayEntry {
  /** YYYY-MM-DD */
  date: string;
  name: string;
  kind: HolidayKind;
  note?: string;
}

export const HOLIDAY_YEARS = [2025, 2026, 2027, 2028] as const;
export type SupportedHolidayYear = (typeof HOLIDAY_YEARS)[number];

export const HOLIDAYS_BY_YEAR: Record<SupportedHolidayYear, readonly HolidayEntry[]> = {
  2025: [
    { date: "2025-01-01", name: "신정", kind: "statutory" },
    { date: "2025-01-27", name: "임시공휴일", kind: "temporary", note: "설 연휴 임시공휴일" },
    { date: "2025-01-28", name: "설날 연휴", kind: "statutory" },
    { date: "2025-01-29", name: "설날", kind: "statutory" },
    { date: "2025-01-30", name: "설날 연휴", kind: "statutory" },
    { date: "2025-03-01", name: "3·1절", kind: "statutory" },
    { date: "2025-03-03", name: "대체공휴일(3·1절)", kind: "substitute" },
    { date: "2025-05-05", name: "어린이날·부처님오신날", kind: "statutory" },
    { date: "2025-05-06", name: "대체공휴일(어린이날·부처님오신날)", kind: "substitute" },
    { date: "2025-06-03", name: "제21대 대통령 선거일", kind: "election" },
    { date: "2025-06-06", name: "현충일", kind: "statutory" },
    { date: "2025-08-15", name: "광복절", kind: "statutory" },
    { date: "2025-10-03", name: "개천절", kind: "statutory" },
    { date: "2025-10-05", name: "추석 연휴", kind: "statutory" },
    { date: "2025-10-06", name: "추석", kind: "statutory" },
    { date: "2025-10-07", name: "추석 연휴", kind: "statutory" },
    { date: "2025-10-08", name: "대체공휴일(추석)", kind: "substitute" },
    { date: "2025-10-09", name: "한글날", kind: "statutory" },
    { date: "2025-12-25", name: "기독탄신일", kind: "statutory" },
  ],
  2026: [
    { date: "2026-01-01", name: "신정", kind: "statutory" },
    { date: "2026-02-16", name: "설날 연휴", kind: "statutory" },
    { date: "2026-02-17", name: "설날", kind: "statutory" },
    { date: "2026-02-18", name: "설날 연휴", kind: "statutory" },
    { date: "2026-03-01", name: "3·1절", kind: "statutory" },
    { date: "2026-03-02", name: "대체공휴일(3·1절)", kind: "substitute" },
    { date: "2026-05-01", name: "노동절", kind: "statutory", note: "2026.5.1. 법정공휴일 시행" },
    { date: "2026-05-05", name: "어린이날", kind: "statutory" },
    { date: "2026-05-24", name: "부처님오신날", kind: "statutory" },
    { date: "2026-05-25", name: "대체공휴일(부처님오신날)", kind: "substitute" },
    { date: "2026-06-03", name: "제9회 전국동시지방선거", kind: "election" },
    { date: "2026-06-06", name: "현충일", kind: "statutory" },
    { date: "2026-07-17", name: "제헌절", kind: "statutory", note: "2026.5.11. 법정공휴일 재지정 시행" },
    { date: "2026-08-15", name: "광복절", kind: "statutory" },
    { date: "2026-08-17", name: "대체공휴일(광복절)", kind: "substitute" },
    { date: "2026-09-24", name: "추석 연휴", kind: "statutory" },
    { date: "2026-09-25", name: "추석", kind: "statutory" },
    { date: "2026-09-26", name: "추석 연휴", kind: "statutory" },
    { date: "2026-10-03", name: "개천절", kind: "statutory" },
    { date: "2026-10-05", name: "대체공휴일(개천절)", kind: "substitute" },
    { date: "2026-10-09", name: "한글날", kind: "statutory" },
    { date: "2026-12-25", name: "기독탄신일", kind: "statutory" },
  ],
  2027: [
    { date: "2027-01-01", name: "신정", kind: "statutory" },
    { date: "2027-02-06", name: "설날 연휴", kind: "statutory" },
    { date: "2027-02-07", name: "설날", kind: "statutory" },
    { date: "2027-02-08", name: "설날 연휴", kind: "statutory" },
    { date: "2027-02-09", name: "대체공휴일(설날)", kind: "substitute" },
    { date: "2027-03-01", name: "3·1절", kind: "statutory" },
    { date: "2027-05-01", name: "노동절", kind: "statutory" },
    { date: "2027-05-03", name: "대체공휴일(노동절)", kind: "substitute" },
    { date: "2027-05-05", name: "어린이날", kind: "statutory" },
    { date: "2027-05-13", name: "부처님오신날", kind: "statutory" },
    { date: "2027-06-06", name: "현충일", kind: "statutory" },
    { date: "2027-07-17", name: "제헌절", kind: "statutory" },
    { date: "2027-07-19", name: "대체공휴일(제헌절)", kind: "substitute" },
    { date: "2027-08-15", name: "광복절", kind: "statutory" },
    { date: "2027-08-16", name: "대체공휴일(광복절)", kind: "substitute" },
    { date: "2027-09-14", name: "추석 연휴", kind: "statutory" },
    { date: "2027-09-15", name: "추석", kind: "statutory" },
    { date: "2027-09-16", name: "추석 연휴", kind: "statutory" },
    { date: "2027-10-03", name: "개천절", kind: "statutory" },
    { date: "2027-10-04", name: "대체공휴일(개천절)", kind: "substitute" },
    { date: "2027-10-09", name: "한글날", kind: "statutory" },
    { date: "2027-10-11", name: "대체공휴일(한글날)", kind: "substitute" },
    { date: "2027-12-25", name: "기독탄신일", kind: "statutory" },
    { date: "2027-12-27", name: "대체공휴일(기독탄신일)", kind: "substitute" },
  ],
  2028: [
    { date: "2028-01-01", name: "신정", kind: "statutory" },
    { date: "2028-01-26", name: "설날 연휴", kind: "statutory" },
    { date: "2028-01-27", name: "설날", kind: "statutory" },
    { date: "2028-01-28", name: "설날 연휴", kind: "statutory" },
    { date: "2028-03-01", name: "3·1절", kind: "statutory" },
    { date: "2028-04-12", name: "제23대 국회의원 선거일", kind: "election" },
    { date: "2028-05-01", name: "노동절", kind: "statutory" },
    { date: "2028-05-02", name: "부처님오신날", kind: "statutory" },
    { date: "2028-05-05", name: "어린이날", kind: "statutory" },
    { date: "2028-06-06", name: "현충일", kind: "statutory" },
    { date: "2028-07-17", name: "제헌절", kind: "statutory" },
    { date: "2028-08-15", name: "광복절", kind: "statutory" },
    { date: "2028-10-02", name: "추석 연휴", kind: "statutory" },
    { date: "2028-10-03", name: "추석·개천절", kind: "statutory" },
    { date: "2028-10-04", name: "추석 연휴", kind: "statutory" },
    { date: "2028-10-05", name: "대체공휴일(추석·개천절)", kind: "substitute" },
    { date: "2028-10-09", name: "한글날", kind: "statutory" },
    { date: "2028-12-25", name: "기독탄신일", kind: "statutory" },
  ],
};

/** 빠른 조회용 YYYY-MM-DD → 공휴일 맵 */
export const HOLIDAY_MAP: ReadonlyMap<string, HolidayEntry> = new Map(
  HOLIDAY_YEARS.flatMap((y) => HOLIDAYS_BY_YEAR[y].map((h) => [h.date, h] as const)),
);

export function isSupportedHolidayYear(year: number): year is SupportedHolidayYear {
  return (HOLIDAY_YEARS as readonly number[]).includes(year);
}

export function getHoliday(ymdString: string): HolidayEntry | undefined {
  return HOLIDAY_MAP.get(ymdString);
}

export const HOLIDAYS_META = {
  lastVerified: "2026-12-18",
  supportedRange: { min: 2025, max: 2028 },
  sources: [
    { name: "공휴일에 관한 법률 (국가법령정보센터)", url: "https://www.law.go.kr/법령/공휴일에관한법률" },
    { name: "관공서의 공휴일에 관한 규정 제2조·제3조 (국가법령정보센터)", url: "https://www.law.go.kr/법령/관공서의공휴일에관한규정" },
    { name: "민법 제157조·제161조 기간 계산 (국가법령정보센터)", url: "https://www.law.go.kr/법령/민법/제161조" },
    { name: "우주항공청 — 2027년 월력요항 (공고 제2026-0078호)", url: "https://www.kasa.go.kr" },
    { name: "한국천문연구원 천문우주지식정보 (월력요항)", url: "https://astro.kasi.re.kr" },
  ],
};
