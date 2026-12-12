import Link from "next/link";
import { annualToMonthly, calcSalary } from "@/lib/calc/salary";
import { comma, won } from "@/lib/format";
import type { Guide } from "./types";
import { GTable } from "./ui";

const pay = (annual: number, date: string, family = 1, children = 0) =>
  calcSalary({ monthlyGross: annualToMonthly(annual), nonTaxable: 200_000, family, children, date });
const label = (annual: number) => (annual >= 1e8 ? "1억" : `${comma(annual / 10_000)}만`);
const Y26 = "2026-07-01";
const Y27 = "2027-01-01";
const ANNUALS = [24, 28, 30, 32, 35, 38, 40, 45, 50, 55, 60, 70, 80, 90, 100].map((m) => m * 1_000_000);
const FAMILIES: [string, number, number][] = [
  ["본인만", 1, 0],
  ["본인 + 배우자", 2, 0],
  ["배우자 + 8세 이상 자녀 1명", 3, 1],
  ["배우자 + 8세 이상 자녀 2명", 4, 2],
];

function Body() {
  const a40 = pay(40e6, Y27), a50 = pay(50e6, Y27), a60 = pay(60e6, Y27), a100 = pay(100e6, Y27);
  const solo = pay(50e6, Y27), four = pay(50e6, Y27, 4, 2);
  return (
    <>
      <h2>2027년 연봉별 월 실수령액표</h2>
      <p>연봉을 12로 나눈 월급에서 식대 비과세 20만 원을 빼고, 4대보험과 소득세를 공제한 금액이에요. 공제율은 세전 월급에서 빠지는 돈의 비율입니다.</p>
      <GTable
        caption="본인 1명, 비과세 월 20만 원, 퇴직금 별도 기준 (단위: 원)"
        head={["연봉", "실수령액", "공제율", "세전 월급", "4대보험", "소득세+지방세"]}
        rows={ANNUALS.map((a) => {
          const r = pay(a, Y27), g = annualToMonthly(a);
          return [label(a), <strong key="net">{comma(r.net)}</strong>, `${((r.deductions / g) * 100).toFixed(1)}%`, comma(Math.floor(g)), comma(r.total), comma(r.incomeTax + r.localTax)];
        })}
      />

      <h2>연봉이 올라도 월급은 그만큼 늘지 않는 이유</h2>
      <p>
        연봉 4,000만 원의 실수령액은 월 {won(a40.net)}, 5,000만 원은 {won(a50.net)}이에요. 연봉이 1,000만 원 오르면 세전 월급은 약 83만 원 늘지만 손에 들어오는 돈은 <strong>{won(a50.net - a40.net)}</strong> 늘어나요.
      </p>
      <p>
        4대보험은 월급에 거의 일정한 비율로 붙지만 소득세는 소득이 클수록 세율이 높아져요. 그래서 연봉 4,000만 원의 공제율은 {((a40.deductions / annualToMonthly(40e6)) * 100).toFixed(1)}%인데, 1억 원이 되면 {((a100.deductions / annualToMonthly(100e6)) * 100).toFixed(1)}%까지 올라갑니다. 연봉 협상 때는 세전 인상률보다 실수령액이 얼마나 늘어나는지를 보는 게 정확해요.
      </p>

      <h2>2026년보다 얼마나 줄어드나요?</h2>
      <p>연봉이 그대로라면 2027년 실수령액은 조금 줄어요. 국민연금 근로자 부담이 4.75%에서 5%로, 장기요양보험료율이 0.9448%에서 0.9994%로 오르기 때문이에요.</p>
      <GTable
        caption="같은 연봉의 월 실수령액 비교 (2026년은 7월 이후 기준, 단위: 원)"
        head={["연봉", "2026년", "2027년", "차이(월)", "차이(연)"]}
        rows={[30, 40, 50, 60, 80, 100].map((m) => {
          const b = pay(m * 1e6, Y26).net, n = pay(m * 1e6, Y27).net;
          return [label(m * 1e6), comma(b), comma(n), `−${comma(b - n)}`, `−${comma((b - n) * 12)}`];
        })}
      />
      <p>연봉 8,000만 원을 넘으면 차이가 거의 더 커지지 않아요. 국민연금은 월 659만 원까지만 보험료를 매기는 상한이 있어서예요.</p>

      <h2>부양가족이 있으면 얼마나 달라지나요?</h2>
      <p>매달 떼는 소득세는 부양가족 수에 따라 달라져요. 연봉 5,000만 원을 기준으로 비교했어요.</p>
      <GTable
        caption="연봉 5,000만 원, 2027년 기준 (단위: 원)"
        head={["가족 구성", "월 소득세", "월 실수령액"]}
        rows={FAMILIES.map(([n, f, c]) => { const r = pay(50e6, Y27, f, c); return [n, comma(r.incomeTax), comma(r.net)]; })}
      />
      <p>
        혼자일 때와 자녀가 둘인 4인 가족은 월 {won(four.net - solo.net)} 차이가 나요. 다만 이건 매달 미리 떼는 세금의 차이예요. 1년 세금은 다음 해 2월 연말정산에서 다시 계산하니, 가족 수를 회사에 잘못 알렸더라도 연말정산 때 바로잡을 수 있어요.
      </p>

      <h2>내 월급과 표가 다르다면</h2>
      <ul>
        <li><strong>퇴직금 포함 연봉</strong>이면 12가 아니라 13으로 나눠야 해요. 연봉 6,000만 원의 실수령액은 별도일 때 월 {won(a60.net)}이지만, 포함이면 {won(calcSalary({ monthlyGross: annualToMonthly(60e6, true), nonTaxable: 200_000, family: 1, children: 0, date: Y27 }).net)}으로 줄어요.</li>
        <li><strong>비과세 수당</strong>이 20만 원보다 많거나 적으면 4대보험과 세금이 함께 달라져요.</li>
        <li><strong>상여금이 있는 달</strong>은 세금을 따로 계산해서 평소보다 공제가 많을 수 있어요.</li>
      </ul>
      <p>내 조건을 그대로 넣어 보려면 <Link href="/work/salary/">연봉 실수령액 계산기</Link>를 쓰세요.</p>
    </>
  );
}

export const guide: Guide = {
  slug: "salary-table-2027",
  category: "work",
  short: "2027년 연봉별 실수령액표",
  h1: "2027년 연봉별 실수령액표 (2,400만~1억 원)",
  title: "2027년 연봉 실수령액표 — 2,400만~1억 원, 2026년과 비교",
  description: "연봉 2,400만 원부터 1억 원까지 월 실수령액과 공제율을 표로 정리했습니다. 국민연금 5% 인상으로 2026년보다 얼마나 줄어드는지, 부양가족에 따라 얼마나 달라지는지도 계산했습니다.",
  lead: "연봉에서 실제로 통장에 들어오는 돈이 얼마인지, 2026년과 무엇이 달라지는지 직접 계산했어요.",
  keywords: ["연봉표", "실수령액표", "연봉 실수령액", "월급표", "2027 연봉"],
  assumptions: "본인 1명, 월 비과세 20만 원, 퇴직금 별도, 간이세액표 100%, 2027년 1월 4대보험 요율 기준",
  summary: [
    `연봉 4,000만 원은 월 ${won(pay(40e6, Y27).net)}, 5,000만 원은 월 ${won(pay(50e6, Y27).net)}을 받아요.`,
    `연봉이 그대로면 2027년 실수령액은 4,000만 원 기준 월 ${won(pay(40e6, Y26).net - pay(40e6, Y27).net)} 줄어요.`,
    "연봉이 높을수록 공제율도 올라가서, 인상액이 그대로 월급이 되지는 않아요.",
  ],
  calculators: ["salary", "insurance"],
  sources: [
    { name: "국세청 — 근로소득 간이세액표 (2026.2.27 개정)", url: "https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?mi=6583&cntntsId=7862" },
    { name: "국민연금공단 — 보험료 계산", url: "https://www.nps.or.kr" },
    { name: "국민건강보험공단 — 보험료율", url: "https://www.nhis.or.kr" },
  ],
  publishedAt: "2026-12-13",
  updatedAt: "2026-12-13",
  Body,
};
