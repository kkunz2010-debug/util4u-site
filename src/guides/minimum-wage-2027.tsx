import Link from "next/link";
import { MINIMUM_WAGE, MINIMUM_WAGE_META, MONTHLY_HOURS_40 } from "@/data/rates/minimum-wage";
import { calcSalary } from "@/lib/calc/salary";
import { hourlyPay, insuranceBoth } from "@/lib/calc/work";
import { comma, won } from "@/lib/format";
import type { Guide } from "./types";
import { GTable } from "./ui";

const g26 = MINIMUM_WAGE[2026] * MONTHLY_HOURS_40;
const g27 = MINIMUM_WAGE[2027] * MONTHLY_HOURS_40;
const net = (g: number, date: string, nonTaxable = 0) => calcSalary({ monthlyGross: g, nonTaxable, family: 1, children: 0, date });
const a = net(g26, "2026-07-01");
const b = net(g27, "2027-01-01");

function Body() {
  const meal = net(g27, "2027-01-01", 200_000);
  const boss = insuranceBoth(g27, "2027-01-01");
  return (
    <>
      <h2>2026년과 2027년 비교</h2>
      <p>주 40시간 일하는 사람은 주휴시간을 포함해 한 달을 209시간으로 계산해요. 4대보험과 소득세까지 빼면 이렇게 달라져요.</p>
      <GTable
        caption="주 40시간, 본인 1명, 비과세 수당 없음 (단위: 원)"
        head={["항목", "2026년", "2027년", "차이"]}
        rows={[
          ["시급", comma(MINIMUM_WAGE[2026]), comma(MINIMUM_WAGE[2027]), `+${comma(MINIMUM_WAGE[2027] - MINIMUM_WAGE[2026])}`],
          ["세전 월급 (209시간)", comma(g26), comma(g27), `+${comma(g27 - g26)}`],
          ["국민연금", comma(a.pension), comma(b.pension), `+${comma(b.pension - a.pension)}`],
          ["건강·장기요양", comma(a.health + a.ltc), comma(b.health + b.ltc), `+${comma(b.health + b.ltc - a.health - a.ltc)}`],
          ["고용보험", comma(a.employment), comma(b.employment), `+${comma(b.employment - a.employment)}`],
          ["소득세·지방세", comma(a.incomeTax + a.localTax), comma(b.incomeTax + b.localTax), `+${comma(b.incomeTax + b.localTax - a.incomeTax - a.localTax)}`],
          ["월 실수령액", comma(a.net), comma(b.net), `+${comma(b.net - a.net)}`],
        ]}
        strong={[6]}
      />
      <p>
        세전 월급은 {won(g27 - g26)} 오르지만 통장에 더 들어오는 돈은 <strong>{won(b.net - a.net)}</strong>이에요. 오른 월급에 보험료와 세금이 붙고, 국민연금 요율도 함께 올랐기 때문이에요.
      </p>

      <h2>식대가 따로 있으면 실수령액이 늘어요</h2>
      <p>
        같은 세전 {won(g27)}이라도 그중 20만 원이 식대로 나뉘어 있으면 비과세라 보험료와 세금이 줄어요. 이때 실수령액은 {won(meal.net)}으로, 식대가 없을 때보다 월 <strong>{won(meal.net - b.net)}</strong> 많아요. 매달 현금으로 주는 식대는 최저임금을 계산할 때도 포함되니, 급여명세서에서 식대가 어떻게 적혀 있는지 확인해 보세요.
      </p>

      <h2>근무시간별 최저 월급</h2>
      <p>주 40시간이 아니어도 주 15시간 이상이면 주휴수당을 포함해 계산해요.</p>
      <GTable
        caption="2027년 최저임금 기준 세전 월급 (단위: 원)"
        head={["주 근무", "월 환산 시간", "월급"]}
        rows={[15, 20, 25, 30, 35, 40].map((h) => { const r = hourlyPay(MINIMUM_WAGE[2027], h); return [`${h}시간`, `${r.monthlyHours}시간`, comma(r.monthly)]; })}
      />

      <h2>사장님이 실제로 쓰는 돈</h2>
      <p>
        직원 한 명에게 최저임금을 주면 월급 {won(g27)} 외에 사업주 몫 4대보험으로 약 {won(boss.employer.total)}이 더 들어요. 150명 미만 회사에 산재보험 평균 요율을 적용한 값이고, 업종에 따라 달라져요. 1년 이상 일하면 퇴직금도 준비해야 하니 한 달에 월급의 12분의 1 정도를 따로 생각해 두는 게 안전해요.
      </p>

      <h2>내 월급이 최저임금보다 낮은지 확인하는 순서</h2>
      <ol>
        <li>월급에서 실제 연장·야간근로로 받은 수당을 빼요. 최저임금과 비교할 때 들어가지 않는 돈이에요.</li>
        <li>남은 금액을 209로 나눠요(주 40시간 기준). 근무시간이 다르면 위 표의 월 환산 시간으로 나누세요.</li>
        <li>나온 금액이 {won(MINIMUM_WAGE[2027])}보다 낮으면 최저임금 미달일 수 있어요.</li>
      </ol>
      <p>수습 기간에는 1년 이상 계약한 경우 최대 3개월 동안 최저임금의 90%까지 줄 수 있어요. 단순노무 업무는 수습이라도 줄일 수 없어요.</p>
      <p>근무시간이 다르면 <Link href="/work/hourly-wage/">시급·주휴수당 계산기</Link>로, 공제 후 금액은 <Link href="/work/salary/">연봉 실수령액 계산기</Link>로 확인하세요.</p>
    </>
  );
}

export const guide: Guide = {
  slug: "minimum-wage-2027",
  category: "work",
  short: "2027년 최저임금 월급과 실수령액",
  h1: "2027년 최저임금 10,700원, 월급과 실수령액은?",
  title: "2027년 최저임금 월급 — 세전 2,236,300원, 실수령액 계산",
  description: "2027년 최저임금 10,700원의 월급과 실수령액을 2026년과 비교했습니다. 4대보험 인상을 반영한 실제 증가액, 식대 비과세 효과, 근무시간별 최저 월급, 사업주 부담까지 계산했습니다.",
  lead: "시급이 380원 오르면 통장에는 실제로 얼마가 더 들어오는지 공제 항목별로 계산했어요.",
  keywords: ["최저임금", "2027 최저임금", "최저임금 월급", "최저임금 실수령액", "10700"],
  assumptions: "주 40시간(월 209시간), 본인 1명, 간이세액표 100%, 2026년은 7월 이후 요율 기준",
  summary: [
    `2027년 최저 월급은 세전 ${won(g27)}이고, 실수령액은 약 ${won(b.net)}이에요.`,
    `세전으로는 ${won(g27 - g26)} 오르지만 실수령액은 ${won(b.net - a.net)} 늘어요.`,
    "식대 20만 원이 비과세로 나뉘어 있으면 같은 월급이라도 더 받아요.",
  ],
  calculators: ["hourly-wage", "ordinary-wage", "salary", "insurance"],
  sources: [...MINIMUM_WAGE_META.sources, { name: "최저임금법 제5조·제6조 (국가법령정보센터)", url: "https://www.law.go.kr/법령/최저임금법" }],
  publishedAt: "2026-12-13",
  updatedAt: "2026-12-13",
  Body,
};
