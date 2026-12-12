import Link from "next/link";
import { brokerageFee, monthlyRentBase, type DealType } from "@/lib/calc/life";
import { comma, won } from "@/lib/format";
import type { Guide } from "./types";
import { GTable } from "./ui";

const fee = (t: DealType, b: number) => brokerageFee(t, b, false);
const label = (b: number) => (b >= 1e8 ? `${+(b / 1e8).toFixed(2)}억` : `${comma(b / 1e4)}만`);
const row = (t: DealType) => (b: number) => {
  const r = fee(t, b);
  return [label(b), `${(r.rate * 100).toFixed(1)}%`, comma(r.fee), comma(brokerageFee(t, b, true).total)];
};
const EDGES: [string, DealType, number, number][] = [
  ["매매 8.99억 → 9억", "sale", 8.99e8, 9e8],
  ["매매 11.99억 → 12억", "sale", 11.99e8, 12e8],
  ["전세 5.99억 → 6억", "lease", 5.99e8, 6e8],
];
const RENTS: [number, number][] = [[5e6, 4e5], [5e6, 45e4], [1e7, 6e5], [2e7, 8e5], [5e7, 1e6]];
const jump9 = fee("sale", 9e8).fee - fee("sale", 8.99e8).fee;

function Body() {
  return (
    <>
      <h2>매매 가격별 중개보수 상한</h2>
      <p>표의 금액은 한쪽(파는 사람 또는 사는 사람)이 낼 수 있는 최대 금액이에요. 실제 금액은 이 안에서 협의해 정해요.</p>
      <GTable caption="주택 매매 (단위: 원)" head={["매매가", "상한요율", "중개보수", "부가세 10% 포함"]} rows={[1e8, 2e8, 3e8, 5e8, 7e8, 8.9e8, 9e8, 10e8, 12e8, 15e8].map(row("sale"))} strong={[6]} />

      <h2>전세 보증금별 중개보수 상한</h2>
      <GTable caption="주택 전세 (단위: 원)" head={["보증금", "상한요율", "중개보수", "부가세 10% 포함"]} rows={[5e7, 1e8, 2e8, 3e8, 4e8, 5e8, 5.9e8, 6e8, 8e8].map(row("lease"))} strong={[7]} />

      <h2>금액이 조금만 넘어도 껑충 뛰는 구간</h2>
      <p>요율은 거래금액 <strong>전체</strong>에 적용돼요. 소득세처럼 넘는 부분에만 높은 요율이 붙는 게 아니에요. 그래서 경계를 넘는 순간 상한이 크게 올라요.</p>
      <GTable
        caption="경계 바로 아래와 위 비교 (단위: 원)"
        head={["거래", "경계 아래", "경계 위", "차이"]}
        rows={EDGES.map(([name, t, a, b]) => [name, comma(fee(t, a).fee), comma(fee(t, b).fee), `+${comma(fee(t, b).fee - fee(t, a).fee)}`])}
      />
      <p>집값이 100만 원 올라 9억 원이 되면 상한은 {won(jump9)} 더 높아져요. 경계 근처라면 상한을 그대로 내기보다 아래 구간의 금액을 기준으로 협의해 볼 만해요.</p>
      <p>반대로 매매 1억 6,000만 원부터 2억 원 미만은 한도액이 있어서 최대 {won(800_000)}이에요. 2억 원은 요율이 0.4%로 내려가서 똑같이 {won(fee("sale", 2e8).fee)}이고요.</p>

      <h2>월세는 이렇게 바꿔서 계산해요</h2>
      <p>보증금에 월세 100개월 치를 더한 금액을 거래금액으로 봐요. 그 값이 5,000만 원보다 적으면 월세에 100 대신 70을 곱해요.</p>
      <GTable
        caption="월세 사례 (단위: 원)"
        head={["보증금 / 월세", "거래금액", "상한요율", "중개보수"]}
        rows={RENTS.map(([d, r]) => {
          const b = monthlyRentBase(d, r);
          const x = fee("lease", b);
          return [`${comma(d / 1e4)}만 / ${comma(r / 1e4)}만`, comma(b), `${(x.rate * 100).toFixed(1)}%`, comma(x.fee)];
        })}
      />
      <p>보증금 500만 원에 월세가 40만 원이면 70을 곱하지만, 45만 원이면 합계가 딱 5,000만 원이 돼서 100을 곱해요. 월세 5만 원 차이로 거래금액이 {won(monthlyRentBase(5e6, 45e4) - monthlyRentBase(5e6, 4e5))} 달라져요.</p>

      <h2>계약하기 전에 물어볼 것</h2>
      <ol>
        <li><strong>중개보수가 얼마인지, 부가세가 포함인지.</strong> 잔금일이 아니라 계약서를 쓰기 전에 물어보세요. 일반과세 사무소는 부가세 10%를 따로 받을 수 있어요.</li>
        <li><strong>확인·설명서에 적힌 금액과 같은지.</strong> 중개대상물 확인·설명서에는 중개보수와 계산 내역을 적게 돼 있어요. 협의한 금액이 그대로 적혔는지 보세요.</li>
        <li><strong>현금영수증을 발급해 주는지.</strong> 중개보수는 나중에 집을 팔 때 양도세 계산에서 비용으로 인정받을 수 있으니 증빙을 남겨 두세요.</li>
      </ol>
      <p>상한보다 많이 받는 것은 법으로 금지돼 있어요. 이미 더 냈다면 관할 시·군·구청 부동산 담당 부서에 문의할 수 있어요.</p>
      <p>이 글은 주택 기준이에요. 오피스텔이나 상가, 토지는 요율이 달라요. 내 거래금액으로 계산하려면 <Link href="/home/brokerage/">부동산 중개보수 계산기</Link>를 쓰세요.</p>
    </>
  );
}

export const guide: Guide = {
  slug: "brokerage-fee-table",
  category: "home",
  short: "집값·전세금별 복비표와 껑충 뛰는 구간",
  h1: "집값·전세금별 복비표: 9억 원에서 껑충 뛰는 이유",
  title: "부동산 복비표 — 매매·전세·월세 중개수수료 상한 (주택)",
  description: "매매 1억~15억 원, 전세 5천만~8억 원의 중개보수 상한을 표로 정리했습니다. 9억 원과 6억 원 경계에서 복비가 크게 오르는 이유, 월세 환산 방법, 계약 전에 물어볼 것까지 설명합니다.",
  lead: "거래금액별 상한을 한눈에 보고, 경계 구간에서 얼마나 차이가 나는지 확인하세요.",
  keywords: ["복비표", "중개수수료", "중개보수 요율표", "전세 복비", "월세 복비"],
  assumptions: "주택, 2021년 10월 19일 이후 상한요율, 거래 당사자 한쪽 기준",
  summary: [
    `매매 5억 원의 상한은 ${won(fee("sale", 5e8).fee)}, 전세 3억 원은 ${won(fee("lease", 3e8).fee)}이에요.`,
    `매매가가 8억 9,900만 원에서 9억 원이 되면 상한이 ${won(jump9)} 올라요.`,
    "상한은 최대 금액이라 계약 전에 협의할 수 있어요.",
  ],
  calculators: ["brokerage", "area"],
  sources: [
    { name: "공인중개사법 시행규칙 제20조·별표 1 (국가법령정보센터)", url: "https://www.law.go.kr/법령/공인중개사법시행규칙" },
    { name: "한국공인중개사협회 — 중개보수 요율표", url: "https://www.kar.or.kr" },
  ],
  publishedAt: "2026-12-13",
  updatedAt: "2026-12-13",
  Body,
};
