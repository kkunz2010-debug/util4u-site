import Link from "next/link";
import {
  BASE_MAX_MONTHS,
  EXTENDED_MAX_MONTHS,
  EXTENSION_MIN_EACH_MONTHS,
  GENERAL_TIERS,
  PARENTAL_LEAVE_FLOOR,
  PARENTAL_LEAVE_META,
  PARENTS_66_CAPS,
  PARENTS_66_MAX_MONTHS,
  SINGLE_PARENT_FIRST3,
} from "@/data/rates/parental-leave";
import { parentalLeaveBenefit, type ParentalLeaveInput } from "@/lib/calc/parental-leave";
import { comma, won } from "@/lib/format";
import type { Guide } from "./types";
import { GTable } from "./ui";

const MAN = 10_000;

const man = (n: number) => {
  const m = n / MAN;
  return Number.isInteger(m) ? `${comma(m)}만 원` : `${comma(Math.round(m))}만 원`;
};

const manExact = (n: number) => {
  const m = n / MAN;
  if (Number.isInteger(m)) return `${comma(m)}만 원`;
  const rounded1 = Math.round(m * 10) / 10;
  return `${rounded1.toLocaleString("ko-KR")}만 원`;
};

const calc = (input: ParentalLeaveInput) => parentalLeaveBenefit(input);

/** 일반 육아휴직 월 통상임금 구간 (만 원) */
const GENERAL_WAGES_MAN = [150, 180, 200, 220, 250, 300, 400] as const;

const GENERAL_ROWS = GENERAL_WAGES_MAN.map((m) => {
  const r12 = calc({ mode: "general", monthlyOrdinary: m * MAN, months: BASE_MAX_MONTHS });
  const r18 = calc({ mode: "general", monthlyOrdinary: m * MAN, months: EXTENDED_MAX_MONTHS });
  return { m, r12, r18 };
});

/** 일반 핵심 샘플 */
const GEN_150 = GENERAL_ROWS.find((x) => x.m === 150)!;
const GEN_200 = GENERAL_ROWS.find((x) => x.m === 200)!;
const GEN_250 = GENERAL_ROWS.find((x) => x.m === 250)!;

/** 6+6 부모육아휴직 월 통상임금 구간 (만 원) */
const P66_WAGES_MAN = [200, 250, 300, 350, 400, 450] as const;

const P66_ROWS = P66_WAGES_MAN.map((m) => {
  const wage = m * MAN;
  const r6 = calc({
    mode: "parents66",
    monthlyOrdinary: wage,
    months: PARENTS_66_MAX_MONTHS,
    spouseMonths: PARENTS_66_MAX_MONTHS,
    spouseMonthlyOrdinary: wage,
  });
  const r12 = calc({
    mode: "parents66",
    monthlyOrdinary: wage,
    months: BASE_MAX_MONTHS,
    spouseMonths: BASE_MAX_MONTHS,
    spouseMonthlyOrdinary: wage,
  });
  return { m, r6, r12 };
});

const P66_250 = P66_ROWS.find((x) => x.m === 250)!;
const P66_300 = P66_ROWS.find((x) => x.m === 300)!;
const P66_450 = P66_ROWS.find((x) => x.m === 450)!;

/** 제도·공통 사용기간별 비교 시나리오 (통상임금 300만 원 · 450만 원) */
const SCENARIOS = [
  {
    label: "일반 육아휴직 (12개월)",
    r300: calc({ mode: "general", monthlyOrdinary: 300 * MAN, months: 12 }),
    r450: calc({ mode: "general", monthlyOrdinary: 450 * MAN, months: 12 }),
  },
  {
    label: "한부모 특례 (12개월)",
    r300: calc({ mode: "singleParent", monthlyOrdinary: 300 * MAN, months: 12 }),
    r450: calc({ mode: "singleParent", monthlyOrdinary: 450 * MAN, months: 12 }),
  },
  {
    label: "6+6 공통 3개월 + 일반 9개월 (총 12개월)",
    r300: calc({ mode: "parents66", monthlyOrdinary: 300 * MAN, months: 12, spouseMonths: 3 }),
    r450: calc({ mode: "parents66", monthlyOrdinary: 450 * MAN, months: 12, spouseMonths: 3 }),
  },
  {
    label: "6+6 공통 6개월 + 일반 6개월 (총 12개월)",
    r300: calc({ mode: "parents66", monthlyOrdinary: 300 * MAN, months: 12, spouseMonths: 6 }),
    r450: calc({ mode: "parents66", monthlyOrdinary: 450 * MAN, months: 12, spouseMonths: 6 }),
  },
  {
    label: "한부모 특례 1년 6개월 연장 (18개월)",
    r300: calc({ mode: "singleParent", monthlyOrdinary: 300 * MAN, months: 18 }),
    r450: calc({ mode: "singleParent", monthlyOrdinary: 450 * MAN, months: 18 }),
  },
  {
    label: "6+6 공통 6개월 + 1년 6개월 연장 (18개월)",
    r300: calc({ mode: "parents66", monthlyOrdinary: 300 * MAN, months: 18, spouseMonths: 6 }),
    r450: calc({ mode: "parents66", monthlyOrdinary: 450 * MAN, months: 18, spouseMonths: 6 }),
  },
] as const;

const SCEN_SINGLE_12 = SCENARIOS[1];
const SCEN_P66_3_12 = SCENARIOS[2];
const SCEN_P66_6_18 = SCENARIOS[5];

/** 개월차별 실제 월 입금액 비교용 스케줄 (18개월 기준) */
const FLOW_GEN_300 = calc({ mode: "general", monthlyOrdinary: 300 * MAN, months: 18 });
const FLOW_P66_300 = calc({ mode: "parents66", monthlyOrdinary: 300 * MAN, months: 18, spouseMonths: 6 });
const FLOW_P66_450 = calc({ mode: "parents66", monthlyOrdinary: 450 * MAN, months: 18, spouseMonths: 6 });
const FLOW_SINGLE_300 = calc({ mode: "singleParent", monthlyOrdinary: 300 * MAN, months: 18 });

const FLOW_MONTH_ROWS = [
  { label: "1개월차", idx: 0 },
  { label: "2개월차", idx: 1 },
  { label: "3개월차", idx: 2 },
  { label: "4개월차", idx: 3 },
  { label: "5개월차", idx: 4 },
  { label: "6개월차", idx: 5 },
  { label: "7~12개월차 (월)", idx: 6 },
  { label: "13~18개월차 (월)", idx: 12 },
] as const;

function Body() {
  return (
    <>
      <h2>2026·2027년 월 통상임금별 일반 육아휴직 급여표</h2>
      <p>
        일반 육아휴직 급여는 휴직 개시일 기준 월 통상임금이 <strong>250만 원 이상</strong>이면 1~12개월 전 구간이 상한액에 도달해 12개월 총{" "}
        <strong>{man(GEN_250.r12.totalBenefit)}</strong>(월평균 {manExact(GEN_250.r12.averageMonthly)}), 1년 6개월(18개월) 연장 시 총{" "}
        <strong>{man(GEN_250.r18.totalBenefit)}</strong>으로 금액이 동일합니다. 사후지급금(25% 유보) 제도가 폐지되어 휴직 기간 중 매월 전액을 비과세로 수령합니다.
      </p>
      <GTable
        caption="고용보험법 시행령 제95조 기준 월 통상임금별 일반 육아휴직 급여표 (비과세·매월 전액 지급)"
        head={["월 통상임금", "1~3개월 (월)", "4~6개월 (월)", "7~18개월 (월)", "12개월 총액", "18개월 총액"]}
        rows={GENERAL_ROWS.map(({ m, r12, r18 }) => [
          m === 400 ? "400만 원 이상" : `${comma(m)}만 원`,
          man(r12.schedule[0].amount),
          man(r12.schedule[3].amount),
          man(r12.schedule[6].amount),
          `${man(r12.totalBenefit)}`,
          `${man(r18.totalBenefit)}`,
        ])}
        strong={[2, 4]}
      />
      <p>
        표에서 상한선이 걸리는 경계는 두 지점입니다. 월 통상임금 <strong>200만 원</strong>에서 4~6개월차 상한({man(GENERAL_TIERS.months4to6.cap)})과 7개월차 이후 상한(200만 원의 80% = {man(GENERAL_TIERS.months7plus.cap)})에 동시에 도달하며, <strong>250만 원</strong>에서 1~3개월차 상한({man(GENERAL_TIERS.months1to3.cap)})까지 모두 채워집니다. 따라서 통상임금이 150만 원인 근로자는 12개월 총 {man(GEN_150.r12.totalBenefit)}, 200만 원은 {man(GEN_200.r12.totalBenefit)}을 받고, 250만 원 이상은 월급이 300만·500만 원이어도 일반 급여 총액은 {man(GEN_250.r12.totalBenefit)}으로 같아요.
      </p>

      <h2>6+6 부모육아휴직제 월급별 수령액표 (1인·부부 합산)</h2>
      <p>
        생후 18개월 이내 자녀를 위해 부모가 모두 육아휴직을 사용하면 공통 사용기간(최대 {PARENTS_66_MAX_MONTHS}개월) 동안 6+6 부모육아휴직제 특례가 적용됩니다. 월 통상임금이 <strong>450만 원 이상</strong>인 맞벌이 부부가 각자 6개월씩 사용하면 1인{" "}
        <strong>{man(P66_450.r6.totalBenefit)}</strong>, 부부 합산{" "}
        <strong>{man(P66_450.r6.coupleTotalBenefit)}</strong>을 받으며, 각자 12개월씩 사용하면 부부 합산 최대{" "}
        <strong>{man(P66_450.r12.coupleTotalBenefit)}</strong>까지 수령합니다.
      </p>
      <GTable
        caption="고용보험법 시행령 제95조의3 기준 6+6 부모육아휴직제(공통 6개월) 월 통상임금별 1인·부부 합산 수령액"
        head={["월 통상임금", "6+6 6개월 (1인)", "일반 대비 추가 (1인)", "12개월 총액 (1인)", "부부 6개월 합산", "부부 12개월 합산"]}
        rows={P66_ROWS.map(({ m, r6, r12 }) => [
          m === 450 ? "450만 원 이상" : `${comma(m)}만 원`,
          man(r6.totalBenefit),
          r6.extraOverGeneral > 0 ? `+${man(r6.extraOverGeneral)}` : "0원",
          man(r12.totalBenefit),
          man(r6.coupleTotalBenefit),
          man(r12.coupleTotalBenefit),
        ])}
        strong={[2, 5]}
      />
      <p>
        6+6 특례는 월 통상임금이 <strong>250만 원 이상</strong>인 구간부터 효과가 본격적으로 커집니다. 통상임금 250만 원은 4~6개월차 상한이 200만 원에서 250만 원으로 올라 1인당 {man(P66_250.r6.extraOverGeneral)} 더 받고, 300만 원은 1인 {man(P66_300.r6.extraOverGeneral)}(부부 합산 {man(P66_300.r6.coupleExtraOverGeneral)}), 450만 원 이상은 1인 {man(P66_450.r6.extraOverGeneral)}(부부 합산 {man(P66_450.r6.coupleExtraOverGeneral)})을 일반 육아휴직보다 추가로 수령합니다. 반면 통상임금 200만 원 이하는 일반 육아휴직 1~6개월차에서도 이미 통상임금의 100%를 전액 받으므로 6+6 추가 차액이 없어요.
      </p>

      <h2>공통 기간(3개월·6개월) · 한부모 · 18개월 연장 비교표</h2>
      <p>
        현실에서는 부부가 똑같이 6개월을 쓰기 어려워 엄마 12개월·아빠 3개월처럼 기간을 나누어 쓰는 경우가 많습니다. 6+6 특례는 두 사람 중 <strong>짧게 사용한 기간(공통 사용기간)</strong>까지만 적용되며, 동시에 부모가 각 {EXTENSION_MIN_EACH_MONTHS}개월 이상 사용하면 두 사람 모두 최대 {EXTENDED_MAX_MONTHS}개월(1년 6개월) 연장 자격을 얻습니다.
      </p>
      <GTable
        caption="월 통상임금 300만 원 · 450만 원 기준 육아휴직 유형 및 기간별 1인 총 수령액 비교"
        head={["유형 · 휴직 기간", "통상임금 300만 총액", "일반 대비 추가", "통상임금 450만 총액", "일반 대비 추가"]}
        rows={SCENARIOS.map(({ label, r300, r450 }) => [
          label,
          man(r300.totalBenefit),
          r300.extraOverGeneral > 0 ? `+${man(r300.extraOverGeneral)}` : "-",
          man(r450.totalBenefit),
          r450.extraOverGeneral > 0 ? `+${man(r450.extraOverGeneral)}` : "-",
        ])}
        strong={[1, 2, 5]}
      />
      <p>
        아빠가 3개월만 육아휴직을 써도 3개월차 상한액이 {man(PARENTS_66_CAPS[2])}으로 올라 통상임금 300만 원 이상인 부모 각자에게{" "}
        <strong>+{man(SCEN_P66_3_12.r300.extraOverGeneral)}</strong>씩(부부 합산 +{man(SCEN_P66_3_12.r300.extraOverGeneral * 2)}) 추가 지급되고, 18개월 연장 요건까지 충족됩니다. 한부모 근로자는 1~3개월차 상한액이 월 {man(SINGLE_PARENT_FIRST3.cap)}으로 일반보다 50만 원 높아 12개월 기준 총{" "}
        <strong>{man(SCEN_SINGLE_12.r300.totalBenefit)}</strong>(일반 대비 +{man(SCEN_SINGLE_12.r300.extraOverGeneral)})을 받으며, 별도 조건 없이 바로 18개월까지 연장할 수 있어요. 6+6 공통 6개월을 채우고 18개월을 모두 쓰면 통상임금 450만 원 기준 1인 최대{" "}
        <strong>{man(SCEN_P66_6_18.r450.totalBenefit)}</strong>에 이릅니다.
      </p>

      <h2>개월차별 실제 월 입금액 흐름 (1개월차~18개월차)</h2>
      <p>
        육아휴직 급여는 매달 일정하게 들어오지 않고 1~3개월, 4~6개월, 7개월 이후로 구간이 바뀔 때마다 입금액이 달라집니다. 통상임금 300만 원과 450만 원 이상 근로자가 실제로 통장에 받게 되는 개월차별 비과세 입금액 흐름입니다.
      </p>
      <GTable
        caption="유형·통상임금별 개월차 월 입금액 비교 (고용보험법 시행령 제95조·제95조의2·제95조의3)"
        head={["휴직 개월차", "일반 (300만+)", "한부모 (300만+)", "6+6 (300만)", "6+6 (450만+)"]}
        rows={FLOW_MONTH_ROWS.map(({ label, idx }) => [
          label,
          won(FLOW_GEN_300.schedule[idx].amount),
          won(FLOW_SINGLE_300.schedule[idx].amount),
          won(FLOW_P66_300.schedule[idx].amount),
          won(FLOW_P66_450.schedule[idx].amount),
        ])}
        strong={[0, 5, 6]}
      />
      <p>
        예전 기준(2024년)을 다룬 글 중에는 6+6 1개월차 상한을 200만 원으로 적거나 4~6개월 지급률을 80%로 안내하는 경우가 남아 있습니다. 현행 시행령(2025년 1월 개정 이후 2026~2027년 동일 적용)에서는 6+6 1~2개월차 상한이 모두 <strong>{man(PARENTS_66_CAPS[0])}</strong>이고 일반 4~6개월차도 통상임금의 <strong>100%(상한 {man(GENERAL_TIERS.months4to6.cap)})</strong>를 적용하므로 위 표의 금액으로 자금 계획을 세우면 됩니다. 특히 7개월차부터 월 입금액이 최대 {man(GENERAL_TIERS.months7plus.cap)}으로 줄어드니, 1~6개월차 여유분을 후반 생활비로 일부 남겨 두세요.
      </p>

      <h2>월급표만 보고 계획할 때 놓치기 쉬운 4가지</h2>
      <p>
        위 표는 휴직 개시일 월 통상임금을 기준으로 산출한 값입니다. 실제 수급 신청 전에는 아래 네 가지 요건을 반드시 함께 확인하세요.
      </p>
      <ul>
        <li>
          <strong>기준 임금은 세전 월급이 아닌 월 통상임금:</strong> 기본급과 정기적·일률적 고정수당(직책수당·정기 식대 등)은 포함되나, 연장·야간·휴일수당과 실적 성과급은 제외. 세전 총급여보다 통상임금이 낮게 잡히는 사례 다수.
        </li>
        <li>
          <strong>고용보험 피보험단위기간 통산 180일 요건:</strong> 육아휴직 개시일 이전에 보수 지급 기초일수(유급 주휴일 포함)가 180일 이상이어야 수급 가능. 주 5일 근로자 기준 통상 7~8개월 이상 재직 필요(이전 직장 합산 가능).
        </li>
        <li>
          <strong>비과세 전액 입금과 4대보험 정산 분리:</strong> 급여 자체에는 소득세·지방소득세가 없으며 국민연금은 납부예외 신청 가능. 다만 건강보험료는 휴직 중 납부유예 후 복직 시 정산(최대 60% 경감, 분할 납부 가능).
        </li>
        <li>
          <strong>자녀 연령·분할 횟수·18개월 연장 요건:</strong> 만 8세 이하 또는 초등학교 2학년 이하 자녀 대상, 총 3회 분할(최대 4번 나누어 사용). 18개월 연장은 부모 각 3개월 이상 사용·한부모·중증 장애아동 부모 중 해당 시 적용(전 구간 월 하한액 {man(PARENTAL_LEAVE_FLOOR)}).
        </li>
      </ul>

      <h2>자주 묻는 질문</h2>
      <h3>세전 월급이 400만 원인데 일반 육아휴직 급여는 왜 250만·200만·160만 원만 나오나요?</h3>
      <p>
        일반 육아휴직 급여에는 고용보험법 시행령 제95조에 따른 구간별 월 상한액이 정해져 있기 때문입니다. 1~3개월 250만 원, 4~6개월 200만 원, 7개월 이후 160만 원이 최대치이므로 월 통상임금이 250만 원을 넘으면 월급이 400만 원이든 600만 원이든 일반 급여액은 같습니다. 생후 18개월 이내 자녀라면 배우자와 함께 6+6 부모육아휴직제를 활용해야 월 최대 450만 원까지 상한을 높일 수 있어요.
      </p>

      <h3>6+6 부모육아휴직제는 부부가 꼭 같은 달에 동시에 쉬어야 적용되나요?</h3>
      <p>
        아닙니다. 부모가 동시에 쓰지 않고 엄마가 먼저 사용한 뒤 아빠가 이어서 순차적으로 사용해도 적용됩니다. 먼저 휴직한 부모는 우선 일반 육아휴직 급여로 받고, 이후 두 번째 부모가 생후 18개월 이내에 육아휴직을 시작해 급여를 신청하면 공통 사용기간만큼의 차액이 첫 번째 부모에게 소급 지급됩니다.
      </p>

      <h3>2026년·2027년 육아휴직에도 복직 후 6개월 사후지급금(25%)이 남아 있나요?</h3>
      <p>
        없습니다. 2025년 1월 1일 시행된 고용보험법 시행령 개정으로 사후지급금 제도가 완전히 폐지되어, 현재는 휴직 기간 중 매월 산정된 급여의 100%가 바로 입금됩니다. 복직 여부나 복직 후 6개월 근속 여부에 따라 25%가 보류되지 않아요.
      </p>

      <h3>육아휴직 기간 중에 회사에서 명절 상여금이나 수당을 받으면 급여가 깎이나요?</h3>
      <p>
        고용보험법 시행령 제98조에 따라 휴직 기간 중 사업주로부터 지급받은 금품과 육아휴직 급여를 합한 금액이 휴직 개시일 기준 월 통상임금을 넘으면 초과분만큼 육아휴직 급여에서 감액됩니다. 반대로 합계액이 월 통상임금 이하라면 감액되지 않으며, 휴직 전 근무 성과에 대한 정산 상여금 등은 기준이 달라질 수 있으니 인사팀과 관할 고용센터에 사전 확인해 두세요.
      </p>

      <p>
        본인과 배우자의 월 통상임금, 휴직 개월 수, 1개월 미만 잔여일수까지 넣어 정확한 월별 지급표를 뽑으려면{" "}
        <Link href="/work/parental-leave/">육아휴직 급여 계산기</Link>를 바로 이용해 보세요. 내 월급에서 통상임금만 먼저 가려내려면{" "}
        <Link href="/work/ordinary-wage/">통상임금 계산기</Link>를, 복직 후 세후 월급과 비교하려면{" "}
        <Link href="/work/salary/">연봉 실수령액 계산기</Link>와{" "}
        <Link href="/guide/salary-table-2027/">2027년 연봉별 실수령액표</Link>, 퇴사 시 구직급여 기준은{" "}
        <Link href="/guide/unemployment-table/">월급별 실업급여표</Link>를 함께 참고하면 좋습니다.
      </p>
    </>
  );
}

export const guide: Guide = {
  slug: "parental-leave-table",
  category: "work",
  short: "월급별 육아휴직 급여표",
  h1: "월급별 육아휴직 급여표 — 2026·2027년 일반·6+6·한부모·18개월 총 수령액",
  title: "월급별 육아휴직 급여표 — 2026·2027년 일반·6+6·한부모 수령액 비교",
  description:
    "월 통상임금 150만 원부터 450만 원 이상까지 일반·6+6 부모육아휴직·한부모 특례·1년 6개월 연장 월별 수령액과 부부 합산 총액을 표로 정리했습니다. 사후지급금 폐지 기준을 바로 확인하세요.",
  lead: "월 통상임금과 휴직 유형(일반·6+6 부모육아휴직·한부모), 휴직 기간(12개월·18개월)에 따라 매달 얼마씩 총 얼마를 받는지 2026·2027년 현행 기준으로 비교합니다.",
  keywords: [
    "월급별 육아휴직 급여표",
    "육아휴직 급여표",
    "2026 육아휴직 급여표",
    "2027 육아휴직 급여표",
    "6+6 부모육아휴직제 금액표",
    "육아휴직 18개월 수령액",
    "한부모 육아휴직 급여",
    "육아휴직 상한액",
  ],
  assumptions: `고용보험법 제70조 · 시행령 제95조·제95조의2·제95조의3(사후지급금 폐지, 매월 전액 비과세 지급), 남녀고용평등법 제19조(기본 ${BASE_MAX_MONTHS}개월 · 연장 최대 ${EXTENDED_MAX_MONTHS}개월), 휴직 개시일 월 통상임금 기준, 전 구간 월 하한액 ${man(PARENTAL_LEAVE_FLOOR)}`,
  summary: [
    `일반 육아휴직은 월 통상임금 250만 원 이상이면 전 구간 상한액(250만·200만·160만 원)에 걸려 12개월 총 ${man(GEN_250.r12.totalBenefit)}(월평균 ${manExact(GEN_250.r12.averageMonthly)}), 18개월 연장 시 총 ${man(GEN_250.r18.totalBenefit)}을 받습니다.`,
    `생후 18개월 이내 자녀 대상 6+6 부모육아휴직제는 공통 6개월간 상한이 250만~450만 원으로 올라 통상임금 450만 원 이상 기준 1인 최대 ${man(P66_450.r6.totalBenefit)}(부부 합산 ${man(P66_450.r6.coupleTotalBenefit)}), 12개월씩 쓰면 부부 합산 ${man(P66_450.r12.coupleTotalBenefit)}까지 수령합니다.`,
    `사후지급금(25% 유보) 폐지로 매월 산정액 100%가 비과세 전액 입금되며, 부모 각 ${EXTENSION_MIN_EACH_MONTHS}개월 이상 사용·한부모·중증 장애아동 부모는 최대 ${EXTENDED_MAX_MONTHS}개월까지 연장 가능합니다.`,
  ],
  calculators: ["parental-leave", "ordinary-wage", "salary", "unemployment"],
  sources: PARENTAL_LEAVE_META.sources,
  publishedAt: "2026-12-30",
  updatedAt: "2026-12-30",
  Body,
};
