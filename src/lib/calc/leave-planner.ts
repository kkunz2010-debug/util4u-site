/** 연차 붙여 쓰기: 주말·공휴일(주 5일제)에 연차를 더했을 때 이어서 쉬는 기간을 구한다. */
import { classifyDay } from "./business-days";
import { dayNumber, fromDayNumber, type YMD } from "@/lib/date";

export interface Break {
  start: YMD;
  end: YMD;
  days: number;
  leaves: YMD[];
}

const isWork = (n: number) => classifyDay(fromDayNumber(n)).isBusinessDay;

/** 주어진 날에 연차를 냈을 때 첫 연차일을 포함해 이어지는 휴식 기간 */
export function breakWith(leaves: YMD[]): Break {
  const taken = new Set(leaves.map(dayNumber));
  const off = (n: number) => taken.has(n) || !isWork(n);
  let s = dayNumber(leaves[0]);
  let e = s;
  while (off(s - 1)) s--;
  while (off(e + 1)) e++;
  return { start: fromDayNumber(s), end: fromDayNumber(e), days: e - s + 1, leaves };
}

/** 그해에 시작하는 휴식 중, 연차 k일로 가장 길게 쉬는 기간 (긴 순서, 같은 길이는 날짜순) */
export function bestBreaks(year: number, k: number): Break[] {
  const first = dayNumber({ y: year, m: 1, d: 1 });
  const last = dayNumber({ y: year, m: 12, d: 31 });
  const found: Break[] = [];
  for (let s = first; s <= last; s++) {
    const leaves: YMD[] = [];
    let e = s - 1;
    while (!isWork(e + 1) || leaves.length < k) {
      e++;
      if (isWork(e)) leaves.push(fromDayNumber(e));
    }
    // 앞날도 쉬는 날이면 더 긴 기간의 일부라서 건너뛴다
    if (isWork(s - 1)) found.push({ start: fromDayNumber(s), end: fromDayNumber(e), days: e - s + 1, leaves });
  }
  return found.sort((a, b) => b.days - a.days);
}
