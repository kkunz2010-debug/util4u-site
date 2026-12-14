import Link from "next/link";
import { DEPENDENT_META } from "@/data/rates/dependent";
import { EMPTY_YEAR_END, medicalCredit, yearEndTax } from "@/lib/calc/year-end";
import { comma, won } from "@/lib/format";
import type { Guide } from "./types";
import { GTable } from "./ui";

const S = DEPENDENT_META.sources;

/** 본인 공제와 4대보험만 있는 사람의 1년 세금 (지방소득세 포함). kids 모두 자녀세액공제 대상 */
const run = (gross: number, kids: number) => yearEndTax({ ...EMPTY_YEAR_END, gross: gross * 1e4, kids, creditKids: kids });
const tax = (gross: number, kids: number) => Math.floor(run(gross, kids).finalTax * 1.1);
/** 부부 합계 세금. a 가 연봉이 높은 쪽 */
const pair = (a: number, b: number, kidsA: number, kids: number) => tax(a, kidsA) + tax(b, kids - kidsA);
const rate = (gross: number) => `${Math.round(run(gross, 0).marginalRate * 100)}%`;
const man = (n: number) => (n % 10_000 ? `${comma(n)}만` : `${n / 10_000}억`);

const ONE: [number, number][] = [[10_000, 5_000], [9_000, 3_000], [8_000, 6_000], [7_000, 4_000], [6_000, 5_000], [4_500, 3_000], [3_500, 2_500]];
const gain = (a: number, b: number) => pair(a, b, 0, 1) - pair(a, b, 1, 1);
const TWO: [number, number][] = [[8_000, 6_000], [7_000, 4_000], [6_000, 5_000]];
const split = pair(7_000, 4_000, 1, 2) - pair(7_000, 4_000, 2, 2);
const more = (n: number) => (n ? `+${comma(n)}` : "같음");
const LOW = [0, 1, 2, 3].map((n) => pair(3_500, 2_500, n, 3));
const med = (gross: number) => medicalCredit(gross * 1e4, 2_000_000, 0, 0);

function Body() {
  return (
    <>
      <h2>월급이 아니라 세율 구간을 비교하세요</h2>
      <p>자녀 한 명을 올리면 소득에서 150만 원을 빼 줘요. 세율이 15%인 사람은 지방소득세까지 24만 7,500원, 24%인 사람은 39만 6,000원이 줄어요. 그래서 세율이 다르면 높은 쪽이 유리하고, 같으면 차이가 작거나 없어요.</p>
      <p>초등학생 자녀 한 명을 두 사람 중 누구에게 올리는지만 바꿔서 부부의 1년 세금을 더해 봤어요.</p>
      <GTable
        caption="자녀 1명 (2016년 이전 출생), 총급여 기준 (단위: 원)"
        head={["부부 총급여", "두 사람 세율", "높은 쪽이 유리한 금액"]}
        rows={ONE.map(([a, b]) => [`${man(a)} / ${man(b)}`, `${rate(a)} / ${rate(b)}`, gain(a, b) ? comma(gain(a, b)) : "차이 없음"])}
      />
      <p>7,000만 원과 4,000만 원은 연봉이 3,000만 원이나 차이 나지만 둘 다 15% 구간이라 결과가 같아요. 반대로 4,500만 원과 3,000만 원은 세율이 같아 보여도 차이가 나요. 3,000만 원인 쪽은 낼 세금이 적어서, 자녀 공제로 세금이 줄면 근로자가 기본으로 받는 근로소득세액공제도 함께 줄어요. 그만큼 효과가 작아지는 거예요.</p>

      <h2>둘째부터는 한쪽에 몰아주는 게 유리할 때가 많아요</h2>
      <p>자녀세액공제는 한 사람이 올린 자녀 수로 계산해요. 1명이면 25만 원, 2명이면 55만 원, 3명이면 95만 원이에요. 두 자녀를 한 명씩 나누면 25만 원씩 모두 50만 원이라 5만 원을 덜 받아요.</p>
      <GTable
        caption="자녀 2명, 높은 쪽에 모두 올린 세금과 비교 (단위: 원)"
        head={["부부 총급여", "높은 쪽 2명", "1명씩", "낮은 쪽 2명"]}
        rows={TWO.map(([a, b]) => [`${man(a)} / ${man(b)}`, comma(pair(a, b, 2, 2)), more(pair(a, b, 1, 2) - pair(a, b, 2, 2)), more(pair(a, b, 0, 2) - pair(a, b, 2, 2))])}
      />
      <p>세율이 같은 7,000만·4,000만 원 부부는 나눴을 때 세금이 {won(split)} 늘어요. 이 5만 원 차이는 9세 이상으로 자녀세액공제를 받는 자녀에게만 생겨요. 2017년 이후 태어난 자녀는 이번에 자녀세액공제 대상이 아니라서 나눠 올려도 이 5만 원 손해는 없어요.</p>

      <h2>몰아주면 오히려 손해인 경우</h2>
      <p>공제는 낼 세금까지만 줄여 줘요. 한쪽에 다 올렸더니 세금이 0원이 되고도 공제가 남으면, 남은 만큼은 사라져요. 총급여 3,500만 원과 2,500만 원인 부부가 세 자녀를 나누는 네 가지 방법을 모두 계산했어요.</p>
      <GTable
        caption="자녀 3명, 총급여 3,500만 / 2,500만 원 (단위: 원)"
        head={["3,500만 쪽", "2,500만 쪽", "부부 세금 합계"]}
        rows={LOW.map((t, n) => [`${n}명`, `${3 - n}명`, comma(t)])}
        strong={[LOW.indexOf(Math.min(...LOW))]}
      />
      <p>세 명을 모두 3,500만 원 쪽에 올리면 세금이 {won(LOW[3])}인데, 두 명과 한 명으로 나누면 {won(LOW[2])}까지 줄어요. 월세나 연금저축 공제가 있다면 세금이 더 빨리 0원에 닿으니, 연봉이 이보다 높아도 같은 일이 생길 수 있어요.</p>

      <h2>자녀를 올리면 따라가는 공제들</h2>
      <p>기본공제를 받는 사람이 정해지면 그 자녀에 관한 다른 공제도 함께 정해져요. 특히 의료비와 보험료는 <strong>돈을 낸 사람과 자녀를 올린 사람이 다르면 둘 다 못 받아요.</strong></p>
      <ul>
        <li><strong>의료비:</strong> 자녀를 올린 사람이 직접 낸 금액만 공제돼요. 배우자의 의료비는 예외라서, 맞벌이라도 실제로 낸 사람이 받아요.</li>
        <li><strong>교육비:</strong> 자녀를 올린 사람만 받아요.</li>
        <li><strong>보장성 보험료:</strong> 자녀를 올린 사람이 계약하고 낸 보험이어야 해요. 엄마가 자녀 보험을 들고 아빠가 자녀를 올렸다면 아무도 못 받아요.</li>
        <li><strong>자녀 카드 사용액:</strong> 자녀를 올린 사람의 사용액에 더해요. 카드 공제 한도도 그 사람만 늘어나요.</li>
        <li><strong>출산·입양 공제:</strong> 자녀를 올린 사람이 받아요. 2026년에 태어났다면 첫째 30만, 둘째 50만, 셋째부터 70만 원이에요.</li>
      </ul>

      <h2>병원비가 많았다면 순서가 바뀔 수 있어요</h2>
      <p>의료비는 총급여의 3%를 넘는 금액만 공제돼요. 자녀 병원비로 200만 원을 썼고 다른 의료비가 없다면, 총급여 7,000만 원인 사람은 210만 원을 넘지 못해 공제액이 {med(7_000) ? won(med(7_000)) : "0원"}이에요. 4,000만 원인 사람이 냈다면 120만 원을 넘긴 80만 원의 15%인 {won(med(4_000))}을 세금에서 빼요.</p>
      <p>앞의 표에서 7,000만·4,000만 원 부부는 자녀를 누가 올려도 같았어요. 이 경우라면 병원비를 낸 4,000만 원 쪽이 자녀도 함께 올리는 게 유리해요.</p>

      <h2>정하는 순서</h2>
      <ol>
        <li>두 사람의 과세표준을 확인해요. 5,000만 원을 넘으면 세율이 24%로 올라가니, 한 사람만 넘는다면 그쪽이 먼저예요.</li>
        <li>둘 다 같은 구간이면 자녀 병원비와 보험료를 주로 낸 사람에게 맞춰요.</li>
        <li>자녀세액공제를 받는 자녀가 둘 이상이면 한 사람에게 모아서 계산해 봐요.</li>
        <li>한쪽 결정세액이 0원이 되면 자녀를 한 명씩 옮겨 가며 합계를 비교해요.</li>
        <li>정한 뒤에는 회사에 내는 공제신고서에 한쪽만 적어요. 둘 다 적으면 나중에 세금과 가산세를 내야 해요.</li>
      </ol>
      <p>이미 잘못 냈더라도 5월 종합소득세 신고 때 고칠 수 있어요. 두 사람의 조건을 <Link href="/tax/year-end-tax/">연말정산 환급금 계산기</Link>에 각각 넣고 결정세액을 더해 보세요. 자녀에게 소득이 있다면 <Link href="/tax/dependent-check/">부양가족 공제 자격</Link>부터 확인하는 게 좋아요.</p>
    </>
  );
}

export const guide: Guide = {
  slug: "dual-income-child-deduction",
  category: "tax",
  short: "맞벌이 부부, 자녀 공제는 누구에게 올릴까",
  h1: "맞벌이 부부, 자녀 공제는 누구에게 올려야 유리할까",
  title: "맞벌이 부부 자녀 공제, 누가 받을까 — 연봉별 세금 비교 (2026년 귀속)",
  description: "연말정산에서 자녀를 남편과 아내 중 누구에게 올리면 세금이 줄어드는지 연봉 조합별로 계산했습니다. 세율이 같으면 차이가 없는 이유, 몰아주면 손해인 경우, 의료비와 보험료까지 정리했습니다.",
  lead: "연봉이 높은 쪽이 늘 정답은 아니에요. 부부 합계 세금을 경우마다 계산해서 비교했어요.",
  keywords: ["맞벌이 연말정산", "자녀 공제 누구에게", "맞벌이 부양가족", "자녀세액공제 몰아주기", "부부 인적공제"],
  assumptions: "2026년 귀속, 두 사람 모두 본인 공제와 4대보험만 있고 자녀는 2016년 이전 출생, 4대보험료는 총급여로 추정, 지방소득세 포함",
  summary: [
    "둘 다 세율이 같고 낼 세금이 넉넉하면, 자녀 한 명을 누가 올려도 부부 세금은 같아요.",
    `총급여 1억 원과 5,000만 원처럼 세율이 다르면 높은 쪽이 올릴 때 ${won(gain(10_000, 5_000))} 더 줄어요.`,
    "자녀 의료비와 보험료는 자녀를 올린 사람이 직접 낸 것만 공제돼요.",
  ],
  calculators: ["year-end-tax", "dependent-check", "card-deduction"],
  sources: [S.law, S.special, S.childAge, S.ntsMedical, S.ntsEducation, S.ntsInsurance, S.ntsCard],
  publishedAt: "2026-12-15",
  updatedAt: "2026-12-14",
  Body,
};
