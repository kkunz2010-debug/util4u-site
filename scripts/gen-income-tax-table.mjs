/**
 * 근로소득 간이세액표(소득세법 시행령 별표2) → src/data/rates/income-tax-table.ts 생성
 *
 * 사용법: node scripts/gen-income-tax-table.mjs <별표2 PDF에서 추출한 텍스트 파일>
 * 표가 개정되면 law.go.kr 별표2 PDF를 텍스트로 추출해 다시 실행한다.
 * 행 형식: "월급여 이상(천원) 미만(천원) 가족1 … 가족11" ("-"는 0원)
 */
import { readFileSync, writeFileSync } from "node:fs";

const [, , src, revised = "2026-02-27"] = process.argv;
if (!src) {
  console.error("텍스트 파일 경로가 필요합니다.");
  process.exit(1);
}
const re = /^([\d,]+) ([\d,]+)((?: (?:-|[\d,]+)){11})\s*$/;
const num = (s) => (s === "-" ? 0 : Number(s.replace(/,/g, "")));
const rows = [];
for (const line of readFileSync(src, "utf8").split(/\r?\n/)) {
  const m = line.trim().match(re);
  if (!m) continue;
  rows.push([num(m[1]), num(m[2]), ...m[3].trim().split(" ").map(num)]);
}
for (let i = 1; i < rows.length; i++) {
  if (rows[i][0] !== rows[i - 1][1]) throw new Error(`구간 끊김: ${rows[i - 1]} / ${rows[i]}`);
}
const top = (() => {
  const m = readFileSync(src, "utf8").match(/10,000천원 ((?:[\d,]+ ){10}[\d,]+)/);
  if (!m) throw new Error("10,000천원 행을 찾지 못했습니다.");
  return m[1].trim().split(" ").map(num);
})();

const out = `/* 자동 생성 파일 — 직접 고치지 말 것. scripts/gen-income-tax-table.mjs 로 다시 만든다. */
/**
 * 근로소득 간이세액표 (소득세법 시행령 [별표2], 개정 ${revised})
 * 각 행: [월급여 이상(천원), 미만(천원), 공제대상가족 1명 세액, …, 11명 세액] (단위: 원, 소득세만)
 */
export const INCOME_TAX_TABLE_REVISED = "${revised}";
export const INCOME_TAX_TABLE: readonly (readonly number[])[] = ${JSON.stringify(rows)};
/** 월급여 10,000천원인 경우의 세액 (가족 1~11명) */
export const INCOME_TAX_AT_10M: readonly number[] = ${JSON.stringify(top)};
`;
writeFileSync("src/data/rates/income-tax-table.ts", out);
console.log(`[gen-income-tax-table] ${rows.length}행 + 10,000천원 행 생성`);
