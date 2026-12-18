import { describe, expect, it } from "vitest";
import { HOLIDAYS_BY_YEAR } from "@/data/rates/holidays";
import {
  addBusinessDays,
  civilDeadline,
  classifyDay,
  countBusinessDays,
  monthBusinessSummary,
} from "./business-days";
import { parseYMD, toYMDString, weekday } from "@/lib/date";

const d = (s: string) => parseYMD(s)!;

describe("대한민국 법정공휴일 데이터 검증 (2025~2028)", () => {
  it("2027년 우주항공청 월력요항 공식 수치와 일치한다 (관공서 공휴일 72일, 주5일제 휴일 119일, 영업일 246일, 대체공휴일 7일)", () => {
    const y2027 = countBusinessDays(d("2027-01-01"), d("2027-12-31"), {
      includeStart: true,
      excludeHolidays: true,
      excludeSaturday: true,
    });
    expect(y2027.totalDays).toBe(365);
    expect(y2027.nonBusinessDays).toBe(119);
    expect(y2027.businessDays).toBe(246);
    expect(y2027.unsupportedYears).toEqual([]);

    // 토요일 제외를 끄면 일요일 + 관공서 공휴일 합계 = 72일
    const statutoryOnly = countBusinessDays(d("2027-01-01"), d("2027-12-31"), {
      includeStart: true,
      excludeHolidays: true,
      excludeSaturday: false,
    });
    expect(statutoryOnly.nonBusinessDays).toBe(72);

    // 대체공휴일 7일 검증
    const substitutes = HOLIDAYS_BY_YEAR[2027].filter((h) => h.kind === "substitute");
    expect(substitutes).toHaveLength(7);
    expect(substitutes.map((h) => h.date)).toEqual([
      "2027-02-09",
      "2027-05-03",
      "2027-07-19",
      "2027-08-16",
      "2027-10-04",
      "2027-10-11",
      "2027-12-27",
    ]);
  });

  it("2026년 노동절·제헌절·지방선거일 및 추석 토요일 미대체 규칙이 정확하다", () => {
    // 노동절(2026.5.1. 시행) · 제헌절(2026.5.11. 시행) · 제9회 지방선거(6.3.)
    expect(classifyDay(d("2026-05-01")).isBusinessDay).toBe(false);
    expect(classifyDay(d("2026-05-01")).holiday?.name).toBe("노동절");
    expect(classifyDay(d("2026-07-17")).isBusinessDay).toBe(false);
    expect(classifyDay(d("2026-07-17")).holiday?.name).toBe("제헌절");
    expect(classifyDay(d("2026-06-03")).isBusinessDay).toBe(false);
    expect(classifyDay(d("2026-06-03")).holiday?.name).toBe("제9회 전국동시지방선거");

    // 2026년 추석 연휴는 9/24(목)~9/26(토)이며, 토요일 겹침은 대체공휴일 없음 → 9/28(월)은 영업일
    expect(weekday(d("2026-09-26"))).toBe("토");
    expect(classifyDay(d("2026-09-28")).isBusinessDay).toBe(true);
  });

  it("2025년 임시공휴일·대선일과 2028년 총선일·추석개천절 대체공휴일이 정확하다", () => {
    expect(classifyDay(d("2025-01-27")).isBusinessDay).toBe(false);
    expect(classifyDay(d("2025-06-03")).isBusinessDay).toBe(false);
    // 2025년 5월 1일은 법 개정 전이므로 관공서 공휴일 목록에는 없음
    expect(classifyDay(d("2025-05-01")).isBusinessDay).toBe(true);

    // 2028년 윤년·총선·추석+개천절 대체공휴일
    expect(classifyDay(d("2028-02-29")).isBusinessDay).toBe(true);
    expect(classifyDay(d("2028-04-12")).holiday?.name).toBe("제23대 국회의원 선거일");
    expect(classifyDay(d("2028-10-05")).holiday?.kind).toBe("substitute");
  });
});

describe("두 날짜 사이 영업일 수 계산 (countBusinessDays)", () => {
  it("2027년 2월(설 연휴 2/6~2/9 포함) 영업일은 18일이다", () => {
    const feb = monthBusinessSummary(2027, 2);
    expect(feb.totalDays).toBe(28);
    expect(feb.weekendDays).toBe(8);
    expect(feb.weekdayHolidayDays).toBe(2); // 2/8(월) 설날 연휴, 2/9(화) 대체공휴일
    expect(feb.businessDays).toBe(18);
  });

  it("시작일 제외 옵션과 시작·종료일 역순 입력을 처리한다", () => {
    // 2026-12-21(월) ~ 2026-12-25(금, 크리스마스): 월·화·수·목 4영업일
    const inc = countBusinessDays(d("2026-12-21"), d("2026-12-25"), { includeStart: true });
    expect(inc.businessDays).toBe(4);
    expect(inc.weekdayHolidayDays).toBe(1);

    // 시작일 제외 시 화·수·목 3영업일
    const exc = countBusinessDays(d("2026-12-21"), d("2026-12-25"), { includeStart: false });
    expect(exc.businessDays).toBe(3);

    // 역순 입력 시 자동 정렬
    const rev = countBusinessDays(d("2026-12-25"), d("2026-12-21"), { includeStart: true });
    expect(rev.swapped).toBe(true);
    expect(rev.businessDays).toBe(4);
  });

  it("사용자 지정 휴무일과 토요일 근무(토요일 제외 해제) 옵션을 반영한다", () => {
    const withCustom = countBusinessDays(d("2027-03-01"), d("2027-03-07"), {
      includeStart: true,
      customHolidays: ["2027-03-04"],
    });
    // 3/1(월, 삼일절), 3/2(화), 3/3(수), 3/4(목, 추가휴무), 3/5(금), 3/6(토), 3/7(일)
    expect(withCustom.businessDays).toBe(3);
    expect(withCustom.customHolidayDays).toBe(1);

    const satWork = countBusinessDays(d("2027-03-01"), d("2027-03-07"), {
      includeStart: true,
      excludeSaturday: false,
    });
    // 화·수·목·금·토 = 5영업일
    expect(satWork.businessDays).toBe(5);
  });

  it("지원 범위(2025~2028) 밖 연도가 포함되면 unsupportedYears에 기록한다", () => {
    const r = countBusinessDays(d("2028-12-28"), d("2029-01-05"));
    expect(r.unsupportedYears).toEqual([2029]);
  });
});

describe("N영업일 후·전 계산 (addBusinessDays)", () => {
  it("2027년 설 연휴 직전 금요일(2/5)에서 3영업일 뒤는 2월 12일(금)이다", () => {
    // 2/6(토)~2/9(화) 모두 휴일 → 2/10(수, 1), 2/11(목, 2), 2/12(금, 3)
    const r = addBusinessDays(d("2027-02-05"), 3);
    expect(toYMDString(r.target)).toBe("2027-02-12");
    expect(r.calendarDays).toBe(7);
    expect(r.skippedWeekends).toBe(2);
    expect(r.skippedWeekdayHolidays).toBe(2);
  });

  it("금요일(2026-12-18)에서 5영업일 뒤(크리스마스 12/25 포함)는 12월 28일(월)이다", () => {
    // 12/21(월,1), 12/22(화,2), 12/23(수,3), 12/24(목,4), 12/25(금,성탄절 제외), 12/26(토), 12/27(일), 12/28(월,5)
    const r = addBusinessDays(d("2026-12-18"), 5);
    expect(toYMDString(r.target)).toBe("2026-12-28");
    expect(r.calendarDays).toBe(10);
    expect(r.holidays.map((h) => h.name)).toContain("기독탄신일");
  });

  it("음수 영업일(N영업일 전)을 정확히 계산한다", () => {
    // 2027-02-12(금)에서 3영업일 전: 2/11(목,-1), 2/10(수,-2), [2/9~2/6 휴일], 2/5(금,-3)
    const r = addBusinessDays(d("2027-02-12"), -3);
    expect(toYMDString(r.target)).toBe("2027-02-05");
    expect(r.calendarDays).toBe(-7);
  });

  it("includeStart=true이면 영업일 당일을 1영업일째로 센다", () => {
    // 2027-03-02(화)부터 당일 포함 3영업일 → 화(1), 수(2), 목(3) = 2027-03-04
    const r = addBusinessDays(d("2027-03-02"), 3, { includeStart: true });
    expect(toYMDString(r.target)).toBe("2027-03-04");
    expect(r.calendarDays).toBe(2);
  });
});

describe("민법 제157조·제161조 법정 기한 계산 (civilDeadline)", () => {
  it("말일이 평일이면 초일 불산입(제157조) 날짜가 그대로 만료일이다", () => {
    // 2027-03-02(화)로부터 3일 → 2027-03-05(금)
    const r = civilDeadline(d("2027-03-02"), 3);
    expect(toYMDString(r.rawEnd)).toBe("2027-03-05");
    expect(toYMDString(r.finalEnd)).toBe("2027-03-05");
    expect(r.extendedDays).toBe(0);
  });

  it("말일이 설 연휴(토~화)에 걸리면 민법 제161조에 따라 다음 영업일(2/10 수)로 연장된다", () => {
    // 2027-02-03(수)로부터 3일 → 원래 말일 2027-02-06(토, 설 연휴) → 2/7(일), 2/8(월), 2/9(화) 지나 2/10(수) 만료
    const r = civilDeadline(d("2027-02-03"), 3);
    expect(toYMDString(r.rawEnd)).toBe("2027-02-06");
    expect(toYMDString(r.finalEnd)).toBe("2027-02-10");
    expect(r.extendedDays).toBe(4);
    expect(r.extendedReasons).toHaveLength(4);
  });

  it("말일이 토요일(평상시)이면 월요일로 2일 연장된다", () => {
    // 2027-03-03(수)로부터 3일 → 3/6(토) → 3/8(월)
    const r = civilDeadline(d("2027-03-03"), 3);
    expect(toYMDString(r.rawEnd)).toBe("2027-03-06");
    expect(toYMDString(r.finalEnd)).toBe("2027-03-08");
    expect(r.extendedDays).toBe(2);
  });
});
