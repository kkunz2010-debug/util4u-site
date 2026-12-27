import Link from "next/link";
import {
  ASSET_LIMITS,
  CTC_RULES,
  DUAL_EARNER_COMBINED_MIN,
  DUAL_EARNER_EACH_MIN,
  EARNED_INCOME_CREDIT_META,
  EITC_MIN_RULES,
  EITC_RULES,
  type CreditYear,
  type HouseholdType,
} from "@/data/rates/earned-income-credit";
import { earnedIncomeCredit } from "@/lib/calc/earned-income-credit";
import { comma, won } from "@/lib/format";
import type { Guide } from "./types";
import { GTable } from "./ui";

const MAN = 10_000;
const EOK = 100_000_000;

const man = (n: number) => `${comma(Math.round(n / MAN))}만 원`;
const eokMan = (n: number) => {
  const e = Math.floor(n / EOK);
  const m = Math.round((n % EOK) / MAN);
  if (e > 0 && m > 0) return `${e}억 ${comma(m)}만 원`;
  if (e > 0) return `${e}억 원`;
  return `${comma(m)}만 원`;
};

const calcEitc = (
  year: CreditYear,
  household: HouseholdType,
  incomeMan: number,
  options?: { assets?: number; isLateApplication?: boolean },
) =>
  earnedIncomeCredit({
    year,
    household,
    earnedIncome: incomeMan * MAN,
    assets: options?.assets ?? 100_000_000,
    isLateApplication: options?.isLateApplication ?? false,
  });

const calcCtc = (
  household: Exclude<HouseholdType, "single">,
  incomeMan: number,
  childrenCount: number,
  options?: { assets?: number; isLateApplication?: boolean },
) =>
  earnedIncomeCredit({
    year: 2026,
    household,
    earnedIncome: incomeMan * MAN,
    childrenCount,
    assets: options?.assets ?? 100_000_000,
    isLateApplication: options?.isLateApplication ?? false,
  });

const fmtEitcCell = (year: CreditYear, household: HouseholdType, incomeMan: number) => {
  if (household === "dualEarner" && incomeMan * MAN < DUAL_EARNER_COMBINED_MIN) {
    return "기준 미만";
  }
  const r = calcEitc(year, household, incomeMan);
  return r.eitc.eligible ? won(r.eitc.finalAmount) : "제외";
};

const R26 = EITC_RULES[2026];
const R27 = EITC_RULES[2027];

const INCOMES_2026 = [400, 700, 800, 1000, 1400, 1700, 2000, 2500, 3000, 3500, 4000, 4200] as const;
const INCOMES_2027 = [400, 700, 800, 1400, 1800, 2000, 2400, 3000, 3500, 4000, 4500, 5000] as const;
const CTC_INCOMES = [2000, 2500, 3000, 3500, 4000, 5000, 6000, 6800] as const;

/** 연소득 2,000만 원 비교용 샘플 */
const S26_SINGLE_2000 = calcEitc(2026, "single", 2000).eitc.finalAmount;
const S26_ONE_2000 = calcEitc(2026, "singleEarner", 2000).eitc.finalAmount;
const S26_DUAL_2000 = calcEitc(2026, "dualEarner", 2000).eitc.finalAmount;
const S27_SINGLE_2000 = calcEitc(2027, "single", 2000).eitc.finalAmount;
const S27_ONE_2000 = calcEitc(2027, "singleEarner", 2000).eitc.finalAmount;
const S27_DUAL_2000 = calcEitc(2027, "dualEarner", 2000).eitc.finalAmount;

/** 자녀장려금 비교 샘플 */
const CTC_ONE_3500 = calcCtc("singleEarner", 3500, 1).ctc.finalAmount;
const CTC_DUAL_3500 = calcCtc("dualEarner", 3500, 1).ctc.finalAmount;
const CTC_DUAL_4500 = calcCtc("dualEarner", 4500, 1).ctc.finalAmount;

/** 재산·기한 감액 비교 행 (2026년 귀속 최대 구간 기준) */
const REDUCTION_SCENARIOS: { label: string; assets: number; isLate: boolean }[] = [
  { label: `재산 ${eokMan(ASSET_LIMITS.reductionStart)} 미만 · 정기신청 (100%)`, assets: 100_000_000, isLate: false },
  { label: `재산 ${eokMan(ASSET_LIMITS.reductionStart)} 미만 · 기한 후 신청 (95%)`, assets: 100_000_000, isLate: true },
  {
    label: `재산 ${eokMan(ASSET_LIMITS.reductionStart)}~${eokMan(ASSET_LIMITS.maxLimit)} 미만 · 정기 (50%)`,
    assets: 200_000_000,
    isLate: false,
  },
  {
    label: `재산 ${eokMan(ASSET_LIMITS.reductionStart)}~${eokMan(ASSET_LIMITS.maxLimit)} 미만 · 기한 후 (47.5%)`,
    assets: 200_000_000,
    isLate: true,
  },
  { label: `재산 ${eokMan(ASSET_LIMITS.maxLimit)} 이상 (대상 제외)`, assets: 240_000_000, isLate: false },
];

const HOUSEHOLD_SUMMARY_ROWS: { label: string; key: HouseholdType }[] = [
  { label: "단독 가구", key: "single" },
  { label: "홑벌이 가구", key: "singleEarner" },
  { label: "맞벌이 가구", key: "dualEarner" },
];

function Body() {
  return (
    <>
      <h2>가구 유형별 소득 기준과 최대 지급액 (2026·2027년 비교)</h2>
      <p>
        근로장려금은 가구 유형에 따라 소득 상한선과 최대 지급액이 크게 다릅니다. 2026년 귀속(2027년 5월 정기신청)은 단독{" "}
        <strong>{man(R26.single.incomeLimit)} 미만·최대 {man(R26.single.maxAmount)}</strong>, 홑벌이{" "}
        <strong>{man(R26.singleEarner.incomeLimit)} 미만·최대 {man(R26.singleEarner.maxAmount)}</strong>, 맞벌이{" "}
        <strong>{man(R26.dualEarner.incomeLimit)} 미만·최대 {man(R26.dualEarner.maxAmount)}</strong> 기준을 적용합니다.
      </p>
      <GTable
        caption="조세특례제한법 제100조의5 가구 유형별 근로장려금 소득 상한·최대 구간·최대 지급액 비교"
        head={["가구 유형", "2026년 소득 상한", "2026년 최대 (평탄구간)", "2027년 소득 상한", "2027년 최대 (평탄구간)"]}
        rows={HOUSEHOLD_SUMMARY_ROWS.map(({ label, key }) => {
          const r26 = R26[key];
          const r27 = R27[key];
          return [
            label,
            `${man(r26.incomeLimit)} 미만`,
            `${man(r26.maxAmount)} (${comma(r26.plateauStart / MAN)}~${comma(r26.plateauEnd / MAN)}만)`,
            `${man(r27.incomeLimit)} 미만`,
            `${man(r27.maxAmount)} (${comma(r27.plateauStart / MAN)}~${comma(r27.plateauEnd / MAN)}만)`,
          ];
        })}
        strong={[2]}
      />
      <p>
        2026년 12월 국회를 통과한 조세특례제한법 개정안으로 2027년 귀속부터는 소득 기준이 단독 {man(R27.single.incomeLimit)}, 홑벌이{" "}
        {man(R27.singleEarner.incomeLimit)}, 맞벌이 {man(R27.dualEarner.incomeLimit)} 미만으로 넓어지고 최대 지급액도 각각{" "}
        {man(R27.single.maxAmount)}, {man(R27.singleEarner.maxAmount)}, {man(R27.dualEarner.maxAmount)}으로 인상됩니다. 맞벌이 가구의 최대 지급 평탄구간도 기존 1,700만 원에서 1,800만 원으로 100만 원 확대돼요. 다만 확대 기준은 2027년 1월 1일 이후 발생한 소득분(2027년 9월 반기신청·2028년 5월 정기신청)부터 적용되니, 2027년 5월 정기신청 대상자라면 반드시 2026년 귀속표를 기준으로 확인하세요.
      </p>

      <h2>2026년 귀속 연소득별 근로장려금표 (2027년 5월 정기신청)</h2>
      <p>
        근로장려금은 소득이 늘수록 지급액이 커지는 <strong>점증 구간</strong>, 최대 금액을 받는 <strong>평탄 구간</strong>, 상한선까지 줄어드는{" "}
        <strong>점감 구간</strong>으로 나뉩니다. 같은 연소득 2,000만 원이라도 2026년 귀속 기준으로 단독 가구는{" "}
        <strong>{won(S26_SINGLE_2000)}</strong>, 홑벌이 가구는 <strong>{won(S26_ONE_2000)}</strong>, 맞벌이 가구는{" "}
        <strong>{won(S26_DUAL_2000)}</strong>으로 가구 유형에 따라 10배 이상 차이가 벌어집니다.
      </p>
      <GTable
        caption="2026년 귀속 연간 총급여액 등 구간별 근로장려금 예상액 (재산 1억 7,000만 원 미만 · 정기신청 기준)"
        head={["연간 총급여액 등", "단독 가구", "홑벌이 가구", "맞벌이 가구"]}
        rows={INCOMES_2026.map((m) => [
          `${comma(m)}만 원`,
          fmtEitcCell(2026, "single", m),
          fmtEitcCell(2026, "singleEarner", m),
          fmtEitcCell(2026, "dualEarner", m),
        ])}
        strong={[0, 2, 6]}
      />
      <p>
        표에서 맞벌이 가구의 400만 원 구간이 &ldquo;기준 미만&rdquo;으로 표시된 이유는 법령상 맞벌이 가구 요건 때문입니다. 신청인과 배우자 각각의 총급여액 등이 {man(DUAL_EARNER_EACH_MIN)} 이상(합산 {man(DUAL_EARNER_COMBINED_MIN)} 이상)이어야 맞벌이로 인정되며, 한쪽 소득이 {man(DUAL_EARNER_EACH_MIN)} 미만이라면 홑벌이 가구 열을 확인하면 됩니다.
      </p>

      <h2>2027년 귀속 연소득별 근로장려금표 (개정 확대 기준)</h2>
      <p>
        2027년 귀속분부터는 소득 상한선과 최대 지급액이 모두 상향되어 점감 구간의 수령액도 전반적으로 늘어납니다. 연소득 2,000만 원 기준 단독 가구는 {won(S27_SINGLE_2000)}(+{won(S27_SINGLE_2000 - S26_SINGLE_2000)}), 홑벌이 가구는 {won(S27_ONE_2000)}(+{won(S27_ONE_2000 - S26_ONE_2000)}), 맞벌이 가구는 {won(S27_DUAL_2000)}(+{won(S27_DUAL_2000 - S26_DUAL_2000)})으로 오릅니다.
      </p>
      <GTable
        caption="2027년 귀속 연간 총급여액 등 구간별 근로장려금 예상액 (2026년 12월 개정법 · 재산 1억 7,000만 원 미만)"
        head={["연간 총급여액 등", "단독 가구", "홑벌이 가구", "맞벌이 가구"]}
        rows={INCOMES_2027.map((m) => [
          `${comma(m)}만 원`,
          fmtEitcCell(2027, "single", m),
          fmtEitcCell(2027, "singleEarner", m),
          fmtEitcCell(2027, "dualEarner", m),
        ])}
        strong={[2, 4, 5]}
      />
      <p>
        단독 가구 연소득 2,400만 원, 홑벌이 가구 3,500만 원, 맞벌이 가구 4,500만~5,000만 원 구간은 2026년 귀속 기준에서는 대상 제외였지만 2027년 귀속부터 새로 수급 대상에 포함됩니다. 근로소득만 있는 가구라면 2027년 9월 상반기 반기신청 때부터 바뀐 기준이 적용되니 신청 일정을 미리 챙겨 두세요.
      </p>

      <h2>연소득별 자녀장려금 지급액표 (2026·2027년 공통)</h2>
      <p>
        자녀장려금은 만 18세 미만 부양자녀(중증장애인은 연령 무관)가 있는 홑벌이·맞벌이 가구에 지급하며, 2026년과 2027년 기준이 동일합니다. 부부 합산 총소득이 <strong>{man(CTC_RULES.singleEarner.incomeLimit)} 미만</strong>이면 자녀 1명당 최소 {man(CTC_RULES.singleEarner.minPerChild)}에서 최대 {man(CTC_RULES.singleEarner.maxPerChild)}까지 받을 수 있습니다.
      </p>
      <GTable
        caption="연간 총급여액 등 구간별 자녀장려금 예상액 (재산 1억 7,000만 원 미만 · 자녀세액공제 차감 전)"
        head={["연간 총급여액 등", "홑벌이 (자녀 1명)", "홑벌이 (자녀 2명)", "맞벌이 (자녀 1명)", "맞벌이 (자녀 2명)"]}
        rows={CTC_INCOMES.map((m) => [
          `${comma(m)}만 원`,
          won(calcCtc("singleEarner", m, 1).ctc.finalAmount),
          won(calcCtc("singleEarner", m, 2).ctc.finalAmount),
          won(calcCtc("dualEarner", m, 1).ctc.finalAmount),
          won(calcCtc("dualEarner", m, 2).ctc.finalAmount),
        ])}
        strong={[0, 1]}
      />
      <p>
        홑벌이는 연소득 {man(CTC_RULES.singleEarner.plateauEnd)} 미만, 맞벌이는 {man(CTC_RULES.dualEarner.plateauEnd)} 미만까지 자녀 1명당 100만 원 전액을 받습니다. 연소득 3,500만 원이면 홑벌이 자녀 1명은 {won(CTC_ONE_3500)}, 맞벌이 자녀 1명은 {won(CTC_DUAL_3500)}이며 자녀가 3명이라면 1명 금액의 3배로 계산돼요. 다만 연말정산이나 종합소득세 신고에서 이미 받은 자녀세액공제액은 자녀장려금에서 차감하고 차액만 지급됩니다.
      </p>

      <h2>재산 50% 감액 및 기한 후 5% 감액 비교표</h2>
      <p>
        소득 기준을 통과해도 가구원 합산 재산이 <strong>{eokMan(ASSET_LIMITS.reductionStart)} 이상 {eokMan(ASSET_LIMITS.maxLimit)} 미만</strong>이면 산정액의 50%가 감액되고, {eokMan(ASSET_LIMITS.maxLimit)} 이상이면 지급 대상에서 제외됩니다. 정기 신청(5월)을 놓쳐 6~11월에 기한 후 신청을 하면 결정액의 5%가 추가로 줄어듭니다.
      </p>
      <GTable
        caption="2026년 귀속 최대 지급 구간 기준 재산·신청 시기별 실제 수령액 비교"
        head={["재산 및 신청 조건", "단독 (근로)", "홑벌이 (근로)", "맞벌이 (근로)", "자녀 1명 (자녀)"]}
        rows={REDUCTION_SCENARIOS.map(({ label, assets, isLate }) => {
          const opt = { assets, isLateApplication: isLate };
          const s = calcEitc(2026, "single", 700, opt).eitc;
          const o = calcEitc(2026, "singleEarner", 1000, opt).eitc;
          const d = calcEitc(2026, "dualEarner", 1200, opt).eitc;
          const c = calcCtc("singleEarner", 2000, 1, opt).ctc;
          return [
            label,
            s.eligible ? won(s.finalAmount) : "0원 (제외)",
            o.eligible ? won(o.finalAmount) : "0원 (제외)",
            d.eligible ? won(d.finalAmount) : "0원 (제외)",
            c.eligible ? won(c.finalAmount) : "0원 (제외)",
          ];
        })}
        strong={[0, 2]}
      />
      <p>
        2027년 귀속에서도 재산 상한선({eokMan(ASSET_LIMITS.maxLimit)} 미만)과 50% 감액 기준({eokMan(ASSET_LIMITS.reductionStart)} 이상)은 그대로 유지됩니다. 재산 합계액은 6월 1일 기준으로 평가하며 주택담보대출이나 전세자금대출 같은 부채는 빼지 않으니, 본인의 보증금·예금·차량 가액을 미리 합산해 보세요.
      </p>

      <h2>장려금표를 볼 때 놓치기 쉬운 4가지 예외 조건</h2>
      <p>
        위 표는 근로·사업·종교인소득만으로 산출한 표준 금액입니다. 실제 신청 전에 아래 네 가지 예외를 함께 점검하세요.
      </p>
      <ul>
        <li>
          <strong>연간 총소득과 총급여액 등의 차이:</strong> 이자·배당·연금·기타소득은 자격 판정용 총소득 상한선에는 합산되지만, 표의 지급액을 구하는 총급여액 등에서는 제외.
        </li>
        <li>
          <strong>소액 지급·미지급 기준:</strong> 근로장려금 산정액이 {won(EITC_MIN_RULES.cutoff)} 미만이면 미지급, 점증 구간 {man(EITC_MIN_RULES.increasingFloor)} 미만은 {man(EITC_MIN_RULES.increasingFloor)}, 점감 구간 {man(EITC_MIN_RULES.decreasingFloor)} 미만은 {man(EITC_MIN_RULES.decreasingFloor)} 지급.
        </li>
        <li>
          <strong>사업소득 업종별 조정률 적용:</strong> 개인사업자·프리랜서는 매출액 전체가 아니라 국세청 업종별 조정률(20%~90%)을 곱한 금액을 총급여액 등으로 대입.
        </li>
        <li>
          <strong>임차 주택 간주전세금 기준:</strong> 전세보증금은 실제 계약서 금액과 주택 기준시가의 55% 중 적은 금액을 재산 합계액에 반영(직계존비속 임차 주택은 기준시가 100%).
        </li>
      </ul>

      <h2>자주 묻는 질문</h2>
      <h3>2027년 5월 정기신청에도 2027년 확대 기준표가 적용되나요?</h3>
      <p>
        아닙니다. 매년 5월 정기신청은 직전 연도 소득을 심사하므로 2027년 5월 신청은 2026년 귀속 기준표(단독 2,200만·홑벌이 3,200만·맞벌이 4,400만 원 미만)를 적용합니다. 확대된 2027년 귀속표는 2027년 소득에 대한 2027년 9월 상반기 반기신청과 2028년 5월 정기신청부터 적용돼요.
      </p>

      <h3>맞벌이 부부 합산 연소득이 4,500만 원이면 어떤 장려금을 받나요?</h3>
      <p>
        2026년 귀속 기준으로는 맞벌이 근로장려금 상한선(4,400만 원 미만)을 넘어 근로장려금은 제외되지만, 만 18세 미만 자녀가 있다면 자녀장려금은 수급할 수 있습니다. 연소득 4,500만 원 맞벌이 가구의 자녀장려금은 자녀 1명당 {won(CTC_DUAL_4500)}입니다. 2027년 귀속부터는 맞벌이 상한선이 5,200만 원으로 올라 근로장려금도 함께 받을 수 있어요.
      </p>

      <h3>재산 합계액이 2억 원이고 전세대출이 1억 원이면 전액 받을 수 있나요?</h3>
      <p>
        전액 수령은 어렵습니다. 장려금 재산 요건은 부채를 차감하지 않으므로 대출이 있어도 합산 재산 2억 원이 그대로 반영돼요. 다만 2억 4,000만 원 미만 구간에 해당하므로 탈락하지 않고 산정액의 50%를 감액해 지급받습니다.
      </p>

      <h3>표의 금액과 홈택스 실제 지급액이 몇만 원 다를 수 있나요?</h3>
      <p>
        국세청은 조세특례제한법 시행령 별표 11에 따라 소득 구간별 중위값을 기준으로 산정표를 운영합니다. 또한 체납된 국세가 있으면 지급액의 30% 한도 안에서 충당하고, 연말정산 자녀세액공제액은 자녀장려금에서 차감하므로 개인별 실제 입금액은 표와 다소 차이가 날 수 있습니다.
      </p>

      <p>
        이자·배당소득, 부양자녀 수, 자녀세액공제 차감액까지 넣어 내 정확한 금액을 확인하려면{" "}
        <Link href="/benefit/earned-income-credit/">근로·자녀장려금 계산기</Link>를 이용해 보세요. 다른 복지 제도 수급 자격을 함께 점검하는{" "}
        <Link href="/benefit/median-income/">기준 중위소득 계산기</Link>, 연말정산 공제 중복 여부를 따져 볼 수 있는{" "}
        <Link href="/tax/dependent-check/">부양가족 공제 자격 확인</Link>,{" "}
        <Link href="/tax/year-end-tax/">연말정산 환급금 계산기</Link>와{" "}
        <Link href="/guide/dual-income-child-deduction/">맞벌이 부부 자녀 공제 가이드</Link>도 함께 참고하면 좋습니다.
      </p>
    </>
  );
}

export const guide: Guide = {
  slug: "earned-income-credit-table",
  category: "benefit",
  short: "가구 유형별 장려금표",
  h1: "가구 유형별 근로·자녀장려금표 — 2026·2027년 소득구간별 지급액",
  title: "가구 유형별 근로·자녀장려금표 — 2026·2027년 소득별 예상 지급액",
  description:
    "단독·홑벌이·맞벌이 가구 유형별 2026·2027년 귀속 근로장려금과 자녀장려금 지급액을 연소득 구간별 표로 정리했습니다. 재산 50% 감액과 기한 후 신청 기준까지 한눈에 확인하세요.",
  lead: "단독·홑벌이·맞벌이 가구의 연소득에 따라 근로장려금과 자녀장려금을 얼마씩 받는지 2026·2027년 귀속 기준으로 한눈에 비교합니다.",
  keywords: [
    "가구 유형별 장려금표",
    "근로장려금 산정표",
    "근로장려금 지급액표",
    "자녀장려금 지급액표",
    "2026 근로장려금 표",
    "2027 근로장려금 표",
    "단독 홑벌이 맞벌이 장려금",
    "근로장려금 소득구간",
  ],
  assumptions: `조세특례제한법 제100조의5·제100조의29 산정식 기준(2026년 귀속 및 2026년 12월 개정 2027년 귀속), 이자·배당·연금·기타소득 없음, 재산 ${eokMan(ASSET_LIMITS.reductionStart)} 미만(감액 비교표 제외), 자녀세액공제 중복 차감 전, 1,000원 미만 절사`,
  summary: [
    `2026년 귀속(2027년 5월 정기신청) 근로장려금 최대 지급액은 단독 ${man(R26.single.maxAmount)}, 홑벌이 ${man(R26.singleEarner.maxAmount)}, 맞벌이 ${man(R26.dualEarner.maxAmount)}이며, 2027년 귀속부터는 각각 ${man(R27.single.maxAmount)}, ${man(R27.singleEarner.maxAmount)}, ${man(R27.dualEarner.maxAmount)}으로 확대됩니다.`,
    `연소득 2,000만 원 기준 2026년 근로장려금은 단독 ${won(S26_SINGLE_2000)}, 홑벌이 ${won(S26_ONE_2000)}, 맞벌이 ${won(S26_DUAL_2000)}으로 가구 유형에 따라 큰 차이가 납니다.`,
    `자녀장려금은 2026·2027년 공통 부부 합산 ${man(CTC_RULES.singleEarner.incomeLimit)} 미만 가구에 자녀 1명당 50만~100만 원을 지급하며, 재산 ${eokMan(ASSET_LIMITS.reductionStart)} 이상이면 50% 감액됩니다.`,
  ],
  calculators: ["earned-income-credit", "median-income", "dependent-check", "year-end-tax"],
  sources: EARNED_INCOME_CREDIT_META.sources,
  publishedAt: "2026-12-27",
  updatedAt: "2026-12-27",
  Body,
};
