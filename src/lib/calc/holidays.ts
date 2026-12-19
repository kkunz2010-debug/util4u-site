/** 연도별 공휴일 목록과 연휴(주말·공휴일이 3일 이상 이어지는 기간) 계산 */
import { HOLIDAYS_BY_YEAR, type HolidayEntry, type SupportedHolidayYear } from "@/data/rates/holidays";
import { dayNumber, fromDayNumber, weekday, type YMD } from "@/lib/date";
import { classifyDay } from "./business-days";

export interface HolidayRow {
  entry: HolidayEntry;
  date: YMD;
  weekday: string;
  /** 토·일요일과 겹쳐 평일에 쉬는 날이 늘지 않는 공휴일 */
  onWeekend: boolean;
}

export interface Streak {
  start: YMD;
  end: YMD;
  days: number;
  names: string[];
}

const parse = (s: string): YMD => {
  const [y, m, d] = s.split("-").map(Number);
  return { y, m, d };
};

export function holidayRows(year: SupportedHolidayYear): HolidayRow[] {
  return HOLIDAYS_BY_YEAR[year].map((entry) => {
    const date = parse(entry.date);
    const w = weekday(date);
    return { entry, date, weekday: w, onWeekend: w === "토" || w === "일" };
  });
}

/** 공휴일이 하나라도 낀, 연차 없이 3일 이상 이어 쉬는 기간 (연초·연말은 해를 넘겨 이어짐) */
export function holidayStreaks(year: SupportedHolidayYear): Streak[] {
  const off = (n: number) => !classifyDay(fromDayNumber(n)).isBusinessDay;
  const first = dayNumber({ y: year, m: 1, d: 1 });
  const last = dayNumber({ y: year, m: 12, d: 31 });
  const out: Streak[] = [];
  for (let n = first; n <= last; n++) {
    if (!off(n) || off(n - 1)) continue; // 쉬는 기간의 첫날만
    let e = n;
    while (off(e + 1)) e++;
    const names: string[] = [];
    for (let k = n; k <= e; k++) {
      const h = classifyDay(fromDayNumber(k)).holiday;
      if (h && !names.includes(h.name)) names.push(h.name);
    }
    if (e - n + 1 >= 3 && names.length > 0) out.push({ start: fromDayNumber(n), end: fromDayNumber(e), days: e - n + 1, names });
    n = e;
  }
  return out;
}
