import { diffDays, type YMD } from "@/lib/date";

const ZODIAC = ["원숭이", "닭", "개", "돼지", "쥐", "소", "호랑이", "토끼", "용", "뱀", "말", "양"];
const STEMS = ["경", "신", "임", "계", "갑", "을", "병", "정", "무", "기"];
const BRANCHES = ["신", "유", "술", "해", "자", "축", "인", "묘", "진", "사", "오", "미"];

function isLeap(y: number): boolean {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

/**
 * 해당 연도에 나이가 한 살 늘어나는 날.
 * 2월 29일생은 평년에는 3월 1일에 나이가 늘어난다
 * (민법 제160조 제3항: 최종 월에 해당일이 없으면 그 월 말일로 기간 만료 → 다음 날부터 한 살 증가).
 */
export function birthdayInYear(birth: YMD, year: number): YMD {
  if (birth.m === 2 && birth.d === 29 && !isLeap(year)) return { y: year, m: 3, d: 1 };
  return { y: year, m: birth.m, d: birth.d };
}

export interface AgeResult {
  /** 만 나이 */
  international: number;
  /** 연 나이 (현재 연도 - 출생 연도) */
  yearAge: number;
  /** 세는 나이 (예전 한국식) */
  countingAge: number;
  /** 띠 (양력 출생 연도 기준) */
  zodiac: string;
  /** 육십갑자 (예: 갑진년) */
  ganji: string;
  /** 다음 생일까지 남은 일수 (오늘이 생일이면 0) */
  daysToNextBirthday: number;
  /** 태어난 날부터 오늘까지 (태어난 날 = 1일째) */
  daysLived: number;
}

export function calcAge(birth: YMD, today: YMD): AgeResult | null {
  if (diffDays(birth, today) < 0) return null;
  const thisYearBirthday = birthdayInYear(birth, today.y);
  const passed = diffDays(thisYearBirthday, today) >= 0;
  const international = today.y - birth.y - (passed ? 0 : 1);

  const nextBirthday = passed ? birthdayInYear(birth, today.y + 1) : thisYearBirthday;
  const idx = ((birth.y % 12) + 12) % 12;
  return {
    international,
    yearAge: today.y - birth.y,
    countingAge: today.y - birth.y + 1,
    zodiac: ZODIAC[idx],
    ganji: `${STEMS[((birth.y % 10) + 10) % 10]}${BRANCHES[idx]}년`,
    daysToNextBirthday: diffDays(today, thisYearBirthday) === 0 ? 0 : diffDays(today, nextBirthday),
    daysLived: diffDays(birth, today) + 1,
  };
}
