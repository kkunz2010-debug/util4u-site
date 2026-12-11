/** 숫자를 1,234,567 형태로 */
export function comma(n: number): string {
  if (!Number.isFinite(n)) return "0";
  return Math.round(n).toLocaleString("ko-KR");
}

/** 1234567 → "1,234,567원" */
export function won(n: number): string {
  return `${comma(n)}원`;
}

/**
 * 금액을 한글 단위로 읽기 쉽게: 123456789 → "1억 2,345만 6,789원"
 * 0이거나 음수면 빈 문자열.
 */
export function wonKorean(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "";
  const units = ["", "만", "억", "조", "경"];
  let rest = Math.floor(n);
  const parts: string[] = [];
  let i = 0;
  while (rest > 0 && i < units.length) {
    const chunk = rest % 10000;
    if (chunk > 0) parts.unshift(`${chunk.toLocaleString("ko-KR")}${units[i]}`);
    rest = Math.floor(rest / 10000);
    i++;
  }
  return `${parts.join(" ")}원`;
}

/** "1,234,567" 같은 입력 문자열을 숫자로 (숫자 외 문자 제거) */
export function parseAmount(input: string): number {
  const digits = input.replace(/[^0-9]/g, "");
  if (!digits) return 0;
  // 안전 범위 제한 (1경 미만)
  return Math.min(Number(digits), 9_999_999_999_999_999);
}

/** 10원 미만 절사 (국고금 관리법상 끝수 처리) */
export function floor10(n: number): number {
  // 0.009 같은 소수 곱셈의 부동소수점 오차(25199.9999…)로 10원이 깎이지 않게 보정
  return Math.floor(n / 10 + 1e-9) * 10;
}

/** 원 미만 절사 (부동소수점 오차 보정) */
export function floor1(n: number): number {
  return Math.floor(n + 1e-9);
}
