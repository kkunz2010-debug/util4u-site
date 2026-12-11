import { describe, expect, it } from "vitest";
import { addMonths, parseYMD, toYMDString } from "@/lib/date";
import { calcAge } from "./age";
import { daysSince, dday, nthDay } from "./dday";

const d = (s: string) => {
  const v = parseYMD(s);
  if (!v) throw new Error(s);
  return v;
};

describe("parseYMD", () => {
  it("유효하지 않은 날짜는 null", () => {
    expect(parseYMD("2026-02-30")).toBeNull();
    expect(parseYMD("2026-13-01")).toBeNull();
    expect(parseYMD("abc")).toBeNull();
  });
  it("윤년 2/29는 유효", () => {
    expect(parseYMD("2028-02-29")).not.toBeNull();
  });
});

describe("dday", () => {
  it("목표가 미래면 D-n", () => {
    expect(dday(d("2026-12-11"), d("2026-12-25")).label).toBe("D-14");
  });
  it("같은 날이면 D-Day", () => {
    expect(dday(d("2026-12-11"), d("2026-12-11")).label).toBe("D-Day");
  });
  it("지났으면 D+n", () => {
    expect(dday(d("2026-12-11"), d("2026-12-01")).label).toBe("D+10");
  });
  it("연도를 넘어가도 정확", () => {
    expect(dday(d("2026-12-31"), d("2027-01-01")).diff).toBe(1);
    expect(dday(d("2027-12-31"), d("2028-03-01")).diff).toBe(61); // 2028 윤년
  });
});

describe("daysSince / nthDay", () => {
  it("시작일 포함이면 당일이 1일째", () => {
    expect(daysSince(d("2026-12-11"), d("2026-12-11"), true)).toBe(1);
    expect(daysSince(d("2026-12-11"), d("2026-12-11"), false)).toBe(0);
  });
  it("100일 (시작일 포함) = 시작일 + 99일", () => {
    expect(toYMDString(nthDay(d("2026-01-01"), 100, true))).toBe("2026-04-10");
    expect(toYMDString(nthDay(d("2026-01-01"), 100, false))).toBe("2026-04-11");
  });
});

describe("addMonths", () => {
  it("말일 보정", () => {
    expect(toYMDString(addMonths(d("2026-01-31"), 1))).toBe("2026-02-28");
    expect(toYMDString(addMonths(d("2026-11-15"), 18))).toBe("2028-05-15");
  });
});

describe("calcAge", () => {
  it("생일 전이면 만 나이 = 연 나이 - 1", () => {
    const r = calcAge(d("1990-12-25"), d("2026-12-11"))!;
    expect(r.international).toBe(35);
    expect(r.yearAge).toBe(36);
    expect(r.countingAge).toBe(37);
    expect(r.daysToNextBirthday).toBe(14);
  });
  it("생일 당일에 한 살 증가", () => {
    const r = calcAge(d("1990-12-11"), d("2026-12-11"))!;
    expect(r.international).toBe(36);
    expect(r.daysToNextBirthday).toBe(0);
  });
  it("2/29생: 평년에는 3/1에 한 살 증가", () => {
    expect(calcAge(d("2004-02-29"), d("2027-02-28"))!.international).toBe(22);
    expect(calcAge(d("2004-02-29"), d("2027-03-01"))!.international).toBe(23);
    expect(calcAge(d("2004-02-29"), d("2028-02-29"))!.international).toBe(24);
  });
  it("띠와 간지", () => {
    expect(calcAge(d("2024-05-01"), d("2026-12-11"))!.zodiac).toBe("용");
    expect(calcAge(d("2024-05-01"), d("2026-12-11"))!.ganji).toBe("갑진년");
    expect(calcAge(d("1990-05-01"), d("2026-12-11"))!.zodiac).toBe("말");
    expect(calcAge(d("1990-05-01"), d("2026-12-11"))!.ganji).toBe("경오년");
  });
  it("미래 생년월일은 null", () => {
    expect(calcAge(d("2027-01-01"), d("2026-12-11"))).toBeNull();
  });
});
