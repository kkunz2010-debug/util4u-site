import Link from "next/link";
import { MINIMUM_WAGE, MINIMUM_WAGE_META } from "@/data/rates/minimum-wage";
import { hourlyPay } from "@/lib/calc/work";
import { comma, won } from "@/lib/format";
import type { Guide } from "./types";
import { GTable } from "./ui";

const W = MINIMUM_WAGE[2027];
const p = (h: number) => hourlyPay(W, h);

function Body() {
  return (
    <>
      <h2>주 근무시간별 주휴수당과 월급</h2>
      <p>2027년 최저임금 {won(W)}으로 일한다고 보고 계산했어요. 개근한 주에 받는 금액이고, 세금과 4대보험을 빼기 전이에요.</p>
      <GTable
        caption={`시급 ${won(W)} 기준 (단위: 원)`}
        head={["주 근무", "주휴시간", "주휴수당(주)", "주급 합계", "월 환산"]}
        rows={[10, 14, 15, 20, 25, 30, 35, 40].map((h) => { const r = p(h); return [`${h}시간`, r.holidayHours ? `${r.holidayHours}시간` : "없음", comma(r.holidayPay), comma(r.weeklyTotal), comma(r.monthly)]; })}
        strong={[2]}
      />

      <h2>14시간과 15시간은 1시간 차이가 아니에요</h2>
      <p>
        주 14시간을 일하면 주급이 {won(p(14).weeklyTotal)}이고, 15시간이면 {won(p(15).weeklyTotal)}이에요. 한 시간을 더 일했을 뿐인데 주급은 <strong>{won(p(15).weeklyTotal - p(14).weeklyTotal)}</strong> 늘어요. 한 시간 시급 {won(W)}에 주휴수당 {won(p(15).holidayPay)}이 더해지기 때문이에요.
      </p>
      <p>한 달로 바꾸면 {won(p(14).monthly)}과 {won(p(15).monthly)}으로 {won(p(15).monthly - p(14).monthly)} 차이가 나요. 근무표를 짤 때 주 15시간이 중요한 기준이 되는 이유예요.</p>

      <h2>주휴수당을 넣으면 시급은 실제로 얼마인가요?</h2>
      <p>
        주 15시간 이상 40시간 이하로 일하면 일한 시간의 20%만큼 주휴시간이 붙어요. 그래서 실제 일한 1시간당 받는 돈은 {won(W)}이 아니라 <strong>{won(Math.round(W * 1.2))}</strong>이에요. 구인 공고에 &ldquo;주휴수당 포함 시급&rdquo;이라고 적혀 있으면, 그 금액을 1.2로 나눠 최저임금보다 낮지 않은지 확인해 보세요.
      </p>
      <p>예를 들어 공고 시급이 12,000원이고 주휴수당이 포함돼 있다면 실제 기본 시급은 12,000 ÷ 1.2 = {won(12000 / 1.2)}이라, 2027년 최저임금보다 낮아요.</p>

      <h2>자주 헷갈리는 상황</h2>
      <ul>
        <li><strong>15시간 기준은 실제로 일한 시간이 아니라 약속한 시간</strong>이에요. 계약서가 주 14시간인데 바쁜 주에 하루 더 일해 16시간이 됐다고 해서 바로 주휴수당이 생기지는 않아요. 반대로 계약보다 길게 일하는 주가 계속되면 실제 약속한 시간이 얼마인지 다툼이 생길 수 있으니 근무 기록을 남겨 두세요.</li>
        <li><strong>지각이나 조퇴는 결근이 아니에요.</strong> 약속한 날에 모두 출근했다면 개근으로 봐요. 늦은 시간만큼의 시급은 빠질 수 있어요.</li>
        <li><strong>휴게시간은 근무시간에서 빼요.</strong> 하루 4시간 일하고 30분을 쉬면 3시간 30분으로 세요. 주 4일이면 14시간이라 주휴수당 기준에 못 미쳐요.</li>
        <li><strong>주 40시간을 넘겨도</strong> 주휴시간은 8시간이 최대예요.</li>
      </ul>

      <h2>2027년에 함께 달라지는 것</h2>
      <p>
        고용보험은 2027년 1월 1일부터 가입 기준이 근로시간에서 월 보수로 바뀌어요. 기준액은 월 80만 원으로 예고됐고 최종 금액은 시행령을 확인해야 해요. 최저임금으로 주 15시간을 일하면 월 {won(p(15).monthly)}이라 이 기준을 조금 넘어요.
      </p>
      <p>주 15시간 미만 근로자에게도 주휴수당을 주는 방안이 논의됐지만, 이 글을 쓰는 시점에는 법으로 확정되지 않았어요.</p>
      <p>내 시급과 근무시간으로 계산하려면 <Link href="/work/hourly-wage/">시급·주휴수당 계산기</Link>를 쓰세요.</p>
    </>
  );
}

export const guide: Guide = {
  slug: "weekly-holiday-pay",
  category: "work",
  short: "주휴수당, 주 14시간과 15시간의 차이",
  h1: "주휴수당 계산: 주 14시간과 15시간은 얼마나 다를까",
  title: "주휴수당 계산 — 주 15·20·30·40시간 비교표 (2027 최저임금)",
  description: "2027년 최저임금 10,700원으로 주 10~40시간 주휴수당과 월급을 표로 비교했습니다. 주 14시간과 15시간의 차이, 주휴수당 포함 시급이 최저임금 위반인지 확인하는 방법까지 정리했습니다.",
  lead: "한 시간 차이로 주급이 크게 달라지는 이유와, 공고의 시급이 최저임금보다 낮은지 확인하는 방법을 정리했어요.",
  keywords: ["주휴수당", "주 15시간", "알바", "주휴수당 포함 시급", "최저임금"],
  assumptions: `시급 ${comma(W)}원, 매주 개근, 휴게시간 제외, 세전 기준. 월 환산은 1주 시간 × 4.345주를 반올림한 시간으로 계산`,
  summary: [
    `주 14시간에서 15시간으로 늘면 주급이 ${won(p(15).weeklyTotal - p(14).weeklyTotal)} 늘어요.`,
    `주 15~40시간 근무자의 실제 시급은 주휴수당을 포함해 ${won(Math.round(W * 1.2))}이에요.`,
    "공고에 '주휴수당 포함'이라고 적혀 있으면 1.2로 나눠 최저임금과 비교하세요.",
  ],
  calculators: ["hourly-wage", "salary"],
  sources: [...MINIMUM_WAGE_META.sources, { name: "근로기준법 제18조·제55조 (국가법령정보센터)", url: "https://www.law.go.kr/법령/근로기준법" }],
  publishedAt: "2026-12-13",
  updatedAt: "2026-12-13",
  Body,
};
