import Link from "next/link";
import { loanSchedule, type RepayMethod } from "@/lib/calc/money";
import { comma, won } from "@/lib/format";
import type { Guide } from "./types";
import { GTable } from "./ui";

const P = 300_000_000;
const L = (rate: number, years: number, m: RepayMethod) => loanSchedule(P, rate, years * 12, m);
const ep = L(0.045, 30, "equal-payment");
const ep20 = L(0.045, 20, "equal-payment");
const ep55 = L(0.055, 30, "equal-payment");
const pr = L(0.045, 30, "equal-principal");
const bu = L(0.045, 30, "bullet");
/** 247,219,745 → "2억 4,722만" */
const man = (n: number) => {
  const m = Math.round(n / 10_000);
  return m >= 10_000 ? `${Math.floor(m / 10_000)}억 ${comma(m % 10_000)}만` : `${comma(m)}만`;
};
const ym = (m: number) => (m % 12 ? `${Math.floor(m / 12)}년 ${m % 12}개월` : `${m / 12}년`);
const cross = pr.rows.find((x, i) => x.payment < ep.rows[i].payment)!.month;
const half = ep.rows.find((x) => x.balance <= P / 2)!.month;
const flip = ep.rows.find((x) => x.principal > x.interest)!.month;
const METHODS = [["원리금균등", ep], ["원금균등", pr], ["만기일시", bu]] as const;

function Body() {
  return (
    <>
      <h2>3억 원을 30년 동안 빌리면</h2>
      <p>연 4.5% 고정금리로 3억 원을 빌렸을 때 상환 방식에 따라 이렇게 달라져요.</p>
      <GTable
        caption="3억 원, 연 4.5%, 30년"
        head={["방식", "첫 달", "마지막 달", "총 이자"]}
        rows={METHODS.map(([name, r]) => [name, `${comma(r.firstPayment)}원`, `${comma(r.rows.at(-1)!.payment)}원`, `${man(r.totalInterest)} 원`])}
      />
      <p>
        원금균등은 원리금균등보다 총 이자가 약 <strong>{man(ep.totalInterest - pr.totalInterest)} 원</strong> 적어요. 대신 첫 달에 {won(pr.firstPayment - ep.firstPayment)}을 더 내야 해요. 원금균등의 월 상환액은 조금씩 줄어서 {ym(cross)}째부터 원리금균등보다 적어져요.
      </p>

      <h2>원리금균등은 처음에 원금이 잘 줄지 않아요</h2>
      <p>매달 내는 돈은 같아도 안에 든 이자와 원금의 비율은 계속 바뀌어요.</p>
      <GTable
        caption="원리금균등, 3억 원, 연 4.5%, 30년 (단위: 원)"
        head={["시점", "이자", "원금", "남은 대출"]}
        rows={[1, 60, 120, 180, 240, 300, 360].map((m) => {
          const x = ep.rows[m - 1];
          return [m === 1 ? "첫 달" : `${m / 12}년`, comma(x.interest), comma(x.principal), comma(x.balance)];
        })}
      />
      <p>
        처음에는 상환액의 {Math.round((ep.rows[0].interest / ep.rows[0].payment) * 100)}%가 이자예요. 원금이 이자보다 많아지는 때는 {ym(flip)}째이고, 대출이 절반으로 줄기까지는 {ym(half)}이 걸려요. 10년을 갚아도 남은 대출이 {man(ep.rows[119].balance)} 원이에요. 중간에 집을 팔거나 대출을 갈아탈 계획이라면 이 점을 꼭 생각해야 해요.
      </p>

      <h2>기간을 줄이면 이자가 크게 줄어요</h2>
      <GTable
        caption="3억 원, 원리금균등"
        head={["금리", "10년", "20년", "30년"]}
        rows={[0.035, 0.045, 0.055].flatMap((r) => [
          [`연 ${(r * 100).toFixed(1)}% 월 상환액`, ...[10, 20, 30].map((y) => `${comma(L(r, y, "equal-payment").firstPayment)}원`)],
          [`연 ${(r * 100).toFixed(1)}% 총 이자`, ...[10, 20, 30].map((y) => `${man(L(r, y, "equal-payment").totalInterest)} 원`)],
        ])}
      />
      <p>
        연 4.5%에서 30년을 20년으로 줄이면 매달 {won(ep20.firstPayment - ep.firstPayment)}을 더 내는 대신 총 이자가 {man(ep.totalInterest - ep20.totalInterest)} 원 줄어요. 30년 대출에서 금리가 1%포인트 오르면 월 상환액은 {won(ep55.firstPayment - ep.firstPayment)}, 총 이자는 {man(ep55.totalInterest - ep.totalInterest)} 원 늘어나요.
      </p>

      <h2>어떤 방식을 고르면 좋을까요?</h2>
      <ul>
        <li><strong>매달 생활비를 일정하게 맞추고 싶다면</strong> 원리금균등이 관리하기 쉬워요.</li>
        <li><strong>지금 소득에 여유가 있고 앞으로 줄어들 것 같다면</strong> 원금균등이 잘 맞아요. 초반 부담이 크지만 갈수록 가벼워져요.</li>
        <li><strong>만기일시</strong>는 매달 내는 돈이 가장 적지만 원금이 그대로 남아요. 만기에 갚을 돈이 어디서 나올지 먼저 정해야 해요.</li>
      </ul>
      <p>여윳돈이 생겼을 때 미리 갚는 방법도 있어요. 은행마다 중도상환수수료와 면제 조건이 다르니, 줄어드는 이자와 수수료를 비교한 뒤 결정하세요.</p>
      <p>이 계산은 금리가 끝까지 그대로라고 본 값이에요. 변동금리라면 금리가 1%포인트 높을 때의 상환액도 감당할 수 있는지 함께 확인하는 게 안전해요. <Link href="/money/loan/">대출 이자 계산기</Link>에서 금액과 금리를 바꿔 가며 비교해 보세요.</p>
    </>
  );
}

export const guide: Guide = {
  slug: "loan-repayment-compare",
  category: "money",
  short: "대출 상환 방식 비교, 3억 30년이면",
  h1: "원리금균등과 원금균등, 3억 원 30년이면 이자가 얼마나 다를까",
  title: "원리금균등 원금균등 비교 — 3억 30년 이자 차이 계산",
  description: "3억 원을 연 4.5%로 30년 빌렸을 때 원리금균등, 원금균등, 만기일시의 월 상환액과 총 이자를 비교했습니다. 남은 대출이 줄어드는 속도, 기간과 금리에 따른 차이도 표로 정리했습니다.",
  lead: "상환 방식, 기간, 금리가 각각 이자를 얼마나 바꾸는지 같은 조건으로 계산했어요.",
  keywords: ["원리금균등", "원금균등", "대출 이자 비교", "주택담보대출", "상환 방식"],
  assumptions: "고정금리, 거치기간 없음, 매달 이자는 남은 원금 × 연이율 ÷ 12 (원 미만 버림), 중도상환 없음",
  summary: [
    `원금균등이 원리금균등보다 총 이자가 약 ${man(ep.totalInterest - pr.totalInterest)} 원 적어요.`,
    `대신 첫 달 상환액은 ${won(pr.firstPayment - ep.firstPayment)} 더 많아요.`,
    `원리금균등으로 10년을 갚아도 3억 원 중 ${man(ep.rows[119].balance)} 원이 남아요.`,
  ],
  calculators: ["loan", "savings"],
  sources: [{ name: "금융감독원 금융상품통합비교공시 — 대출", url: "https://finlife.fss.or.kr" }],
  publishedAt: "2026-12-13",
  updatedAt: "2026-12-13",
  Body,
};
