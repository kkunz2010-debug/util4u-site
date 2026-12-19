import { describe, expect, it } from "vitest";
import { toYMDString } from "@/lib/date";
import { holidayRows, holidayStreaks } from "./holidays";

const s = (y: 2025 | 2026 | 2027 | 2028) => holidayStreaks(y).map((x) => `${toYMDString(x.start)}~${toYMDString(x.end)}/${x.days}`);

describe("공휴일 달력", () => {
  it("2027년 공휴일 72일 중 날짜 목록이 월력요항과 같다", () => {
    const rows = holidayRows(2027);
    expect(rows).toHaveLength(24); // 설·추석 연휴 3일씩 포함한 항목 수
    expect(rows.filter((r) => r.entry.kind === "substitute")).toHaveLength(7);
    expect(rows[0].weekday).toBe("금");
  });
  it("2027년 연휴", () => {
    expect(s(2027)).toEqual([
      "2027-01-01~2027-01-03/3",
      "2027-02-06~2027-02-09/4",
      "2027-02-27~2027-03-01/3",
      "2027-05-01~2027-05-03/3",
      "2027-07-17~2027-07-19/3",
      "2027-08-14~2027-08-16/3",
      "2027-09-14~2027-09-16/3",
      "2027-10-02~2027-10-04/3",
      "2027-10-09~2027-10-11/3",
      "2027-12-25~2027-12-27/3",
    ]);
  });
});
