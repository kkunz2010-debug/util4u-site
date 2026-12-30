import Link from "next/link";
import { DSR_LIMIT, PRICE_CAPS, STRESS_RATE_PCT } from "@/data/rates/loan-limit";
import { loanLimit } from "@/lib/calc/loan-limit";
import { comma } from "@/lib/format";
import type { Guide } from "./types";
import { GTable } from "./ui";

const RATE = 4.0;
const MAN = 10_000;
/** DSR 한도만 보려는 표라 집값은 LTV·가격 상한에 걸리지 않을 만큼 크게 둔다 */
const dsr = (income: number, region: "capital" | "local", years = 30, existingAnnual = 0) =>
  loanLimit({ price: 100_000_000_000, region, firstTime: false, income, existingAnnual, ratePct: RATE, years, bank: true }).dsrLimit;
const eok = (n: number) => `${(n / 100_000_000).toFixed(2).replace(/\.?0+$/, "")}억 원`;

const INCOMES = [3000, 4000, 5000, 6000, 7000, 8000, 10000, 12000].map((m) => m * MAN);
const cap = PRICE_CAPS[0].cap;

const I50 = 5000 * MAN;
const I60 = 6000 * MAN;
const first = INCOMES.find((i) => dsr(i, "capital") >= cap);
const firstLocal = INCOMES.find((i) => dsr(i, "local") >= cap);

function Body() {
  return (
    <>
      <h2>연봉별 주택담보대출 한도표 (DSR 40%, 30년 만기)</h2>
      <p>
        주택담보대출 한도는 LTV, 가격별 상한, DSR 중 가장 작은 값으로 정해지며, 연봉이 한도를 좌우하는 것은 DSR입니다. 은행권 DSR {DSR_LIMIT.bank * 100}% 기준으로 기존 대출이 없고 금리 연 {RATE}%, 원리금균등 30년 만기일 때 연봉별로 받을 수 있는 최대 금액을 계산했습니다.
      </p>
      <GTable
        caption={`연봉별 DSR 한도 (은행권 40%, 금리 연 ${RATE}%, 30년, 기존 대출 없음)`}
        head={["연봉", "수도권·규제지역 (스트레스 3.0%p)", "지방 (스트레스 0.75%p)", "차이"]}
        rows={INCOMES.map((i) => {
          const a = dsr(i, "capital");
          const b = dsr(i, "local");
          return [`${comma(i / MAN)}만 원`, eok(a), eok(b), eok(b - a)];
        })}
        strong={[2, 3]}
      />
      <p>
        스트레스 금리는 한도 계산에만 쓰이고 실제 이자는 늘지 않습니다. 같은 연봉이라도 수도권·규제지역은 {STRESS_RATE_PCT.capital}%p, 지방은 {STRESS_RATE_PCT.local}%p를 더해 심사하므로 지방 한도가 훨씬 큽니다.
        {first && (
          <>
            {" "}수도권에서 가격별 상한 {eok(cap)}을 DSR만으로 채우려면 연봉 <strong>{comma(first / MAN)}만 원</strong> 안팎이 필요하고,
            {firstLocal ? <> 지방은 <strong>{comma(firstLocal / MAN)}만 원</strong>이면 충분합니다.</> : <> 지방은 이보다 낮은 연봉에서도 가능합니다.</>}
          </>
        )}
      </p>

      <h2>대출 기간에 따른 한도 변화</h2>
      <p>
        만기를 늘리면 연간 원리금이 줄어 DSR 한도가 커집니다. 은행 심사는 최대 40년까지만 반영하므로 그 이상은 의미가 없어요.
      </p>
      <GTable
        caption={`연봉 5,000만 원·6,000만 원의 만기별 수도권 DSR 한도 (금리 연 ${RATE}%, 기존 대출 없음)`}
        head={["만기", "연봉 5,000만 원", "연봉 6,000만 원", "40년 대비 5,000만 원 기준"]}
        rows={[20, 30, 35, 40].map((y) => [
          `${y}년`,
          eok(dsr(I50, "capital", y)),
          eok(dsr(I60, "capital", y)),
          `${Math.round((dsr(I50, "capital", y) / dsr(I50, "capital", 40)) * 100)}%`,
        ])}
        strong={[1]}
      />
      <p>
        다만 만기가 길수록 총이자는 크게 늘어납니다. 한도가 모자란 경우에만 만기를 늘리고, 여유가 생기면 <Link href="/money/early-repayment/">중도상환수수료</Link>를 확인해 일부를 갚아 나가는 방식이 일반적이에요.
      </p>

      <h2>기존 대출이 있으면 한도가 얼마나 줄까</h2>
      <p>
        DSR은 신용대출·자동차 할부·카드론의 연간 원리금까지 합산합니다. 연봉 6,000만 원, 30년 만기 기준으로 기존 대출의 연간 원리금에 따라 줄어드는 한도입니다.
      </p>
      <GTable
        caption={`기존 대출 연간 원리금별 수도권 DSR 한도 (연봉 6,000만 원, 금리 연 ${RATE}%, 30년)`}
        head={["기존 대출 연간 원리금", "새 대출 한도", "줄어든 금액"]}
        rows={[0, 300, 600, 1000, 1500].map((e) => {
          const v = dsr(I60, "capital", 30, e * MAN);
          return [e === 0 ? "없음" : `연 ${comma(e)}만 원`, eok(v), eok(dsr(I60, "capital") - v)];
        })}
        strong={[0]}
      />
      <p>
        연 600만 원이면 월 50만 원 수준의 상환입니다. 신용대출을 먼저 갚으면 같은 금액만큼 주담대 한도가 회복되므로, 대출을 알아볼 때는 소액 카드론이나 할부부터 정리하세요.
      </p>

      <h2>한도표를 볼 때 놓치기 쉬운 점</h2>
      <ul>
        <li>
          <strong>가격별 상한이 먼저 걸림:</strong> 수도권·규제지역은 15억 원 이하 주택이 6억 원, 15억 초과 25억 이하는 4억 원, 25억 초과는 2억 원이 상한이라 연봉이 높아도 이를 넘지 못함.
        </li>
        <li>
          <strong>LTV도 함께 확인:</strong> 규제지역은 LTV 40%(생애최초 70%)라 집값이 낮으면 DSR보다 LTV 한도가 더 작을 수 있음.
        </li>
        <li>
          <strong>금리 유형:</strong> 위 표는 가장 보수적인 변동금리 기준이며, 고정·주기형 금리는 스트레스 금리가 줄어 한도가 커질 수 있음.
        </li>
        <li>
          <strong>소득 인정 범위:</strong> 성과급·상여는 은행이 일부만 인정하기도 하고, 사업소득은 증빙 기간에 따라 달라짐.
        </li>
      </ul>
      <p>
        집값, 지역, 생애최초 여부, 기존 대출까지 넣어 세 가지 규제 중 어디에 걸리는지 확인하려면 <Link href="/money/loan-limit/">대출 한도 계산기</Link>에서 직접 계산해 보세요.
      </p>
    </>
  );
}

const CAP_EOK = eok(cap);
const S50 = eok(dsr(I50, "capital"));
const S60L = eok(dsr(I60, "local"));

export const guide: Guide = {
  slug: "loan-limit-by-salary",
  category: "money",
  short: "연봉별 대출 한도표",
  h1: "연봉별 주택담보대출 한도표 — 3,000만 원부터 1억 2,000만 원까지",
  title: "연봉별 대출 한도표 — 스트레스 DSR 반영 주담대 한도 2026",
  description:
    "연봉 3,000만 원부터 1억 2,000만 원까지 스트레스 DSR을 반영한 주택담보대출 한도를 수도권·지방으로 나눠 표로 정리했습니다. 만기별 변화와 기존 대출이 있을 때 줄어드는 한도도 확인하세요.",
  lead: "내 연봉으로 주담대를 얼마까지 받을 수 있는지 DSR 기준으로 한눈에 비교합니다.",
  keywords: ["연봉별 대출한도", "연봉별 주담대 한도", "DSR 한도표", "스트레스 DSR", "연봉 5000만원 대출", "연봉 6000만원 대출한도", "수도권 대출한도", "주택담보대출 한도"],
  assumptions: `은행권 DSR 40%, 변동금리 연 ${RATE}%, 원리금균등상환, 스트레스 금리 수도권·규제지역 ${STRESS_RATE_PCT.capital}%p·지방 ${STRESS_RATE_PCT.local}%p(2026년 하반기), 소득은 세전 연소득, 만 원 미만 버림`,
  summary: [
    `연봉 5,000만 원, 30년, 금리 연 ${RATE}%이면 수도권 DSR 한도는 약 ${S50}이고, 연봉 6,000만 원 지방은 약 ${S60L}입니다.`,
    `수도권·규제지역은 스트레스 금리 ${STRESS_RATE_PCT.capital}%p, 지방은 ${STRESS_RATE_PCT.local}%p를 더해 심사해 같은 연봉에서도 지방 한도가 훨씬 큽니다.`,
    `수도권·규제지역은 15억 원 이하 주택 ${CAP_EOK} 상한이 별도로 있어 DSR이 높아도 이를 넘지 못합니다.`,
  ],
  calculators: ["loan-limit"],
  sources: [
    { name: "금융위원회 — 10·15 대책 금융분야 후속조치 (정책브리핑)", url: "https://www.korea.kr/multi/visualNewsView.do?newsId=148951581" },
    { name: "금융위원회 — 가계부채 관리 보도자료", url: "https://www.fsc.go.kr/" },
    { name: "은행연합회 — 스트레스 DSR 운영방안", url: "https://www.kfb.or.kr/" },
  ],
  publishedAt: "2026-12-21",
  updatedAt: "2026-12-21",
  Body,
};
