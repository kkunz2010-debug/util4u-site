import { describe, expect, it } from "vitest";
import { HOLIDAYS_BY_YEAR } from "@/data/rates/holidays";
import { parseYMD, toYMDString } from "@/lib/date";
import { bestBreaks, breakWith } from "./leave-planner";
import { monthBusinessSummary } from "./business-days";

const d = (s: string) => parseYMD(s)!;
const key = (b: ReturnType<typeof breakWith>) => `${toYMDString(b.start)}~${toYMDString(b.end)}/${b.days}`;

describe("연차 붙여 쓰기 (2027년)", () => {
  it("월력요항과 같은 휴일 수: 대체공휴일 7일, 주 5일제 119일", () => {
    expect(HOLIDAYS_BY_YEAR[2027].filter((h) => h.kind === "substitute")).toHaveLength(7);
    const off = Array.from({ length: 12 }, (_, i) => monthBusinessSummary(2027, i + 1).nonBusinessDays).reduce((a, b) => a + b);
    expect(off).toBe(119);
  });
  it("달력으로 센 값과 같다", () => {
    expect(key(breakWith([d("2027-09-13")]))).toBe("2027-09-11~2027-09-16/6");
    expect(key(breakWith([d("2027-09-13"), d("2027-09-17")]))).toBe("2027-09-11~2027-09-19/9");
    expect(key(breakWith([d("2027-05-04")]))).toBe("2027-05-01~2027-05-05/5");
    expect(key(breakWith(["10", "11", "12"].map((x) => d(`2027-02-${x}`))))).toBe("2027-02-06~2027-02-14/9");
    expect(key(breakWith(["28", "29", "30", "31"].map((x) => d(`2027-12-${x}`))))).toBe("2027-12-25~2028-01-02/9");
  });
  it("연차 일수별 가장 긴 기간", () => {
    expect([1, 2, 3, 4, 5, 6, 7].map((k) => key(bestBreaks(2027, k)[0]))).toMatchInlineSnapshot(`
      [
        "2027-09-11~2027-09-16/6",
        "2027-09-11~2027-09-19/9",
        "2027-09-10~2027-09-19/10",
        "2027-09-09~2027-09-19/11",
        "2027-09-08~2027-09-19/12",
        "2027-05-01~2027-05-13/13",
        "2027-05-01~2027-05-16/16",
      ]
    `);
  });
});
