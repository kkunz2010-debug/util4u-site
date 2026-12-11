import { describe, expect, it } from "vitest";
import { comma, wonKorean, parseAmount, floor10 } from "./format";
import { matchScore, toChosung } from "./hangul";

describe("hangul", () => {
  it("초성 추출", () => {
    expect(toChosung("만 나이")).toBe("ㅁ ㄴㅇ");
    expect(toChosung("D-day 계산기")).toBe("D-day ㄱㅅㄱ");
  });
  it("초성 검색", () => {
    expect(matchScore("ㅁㄴㅇ", "만 나이 계산기")).toBeGreaterThan(0);
    expect(matchScore("ㅍㄹㄹㅅ", "프리랜서 3.3% 계산기")).toBeGreaterThan(0);
    expect(matchScore("ㅇㅂ", "만 나이 계산기")).toBe(0);
  });
  it("일반 검색은 공백·대소문자 무시", () => {
    expect(matchScore("디 데이", "디데이")).toBeGreaterThan(0);
    expect(matchScore("DDAY", "dday")).toBeGreaterThan(0);
  });
});

describe("format", () => {
  it("comma / wonKorean", () => {
    expect(comma(1234567)).toBe("1,234,567");
    expect(wonKorean(123456789)).toBe("1억 2,345만 6,789원");
    expect(wonKorean(30000000)).toBe("3,000만원");
    expect(wonKorean(0)).toBe("");
  });
  it("parseAmount / floor10", () => {
    expect(parseAmount("1,000,000원")).toBe(1_000_000);
    expect(parseAmount("")).toBe(0);
    expect(floor10(3703.68)).toBe(3700);
  });
});
