import Link from "next/link";
import {
  GLOBAL_INCOME_TAX_META,
  GLOBAL_PENSION_CREDIT,
  GLOBAL_TAX_CREDITS,
  SIMPLE_EXPENSE_PRESETS,
  SIMPLE_EXPENSE_SPLIT,
  YELLOW_UMBRELLA_CAPS,
} from "@/data/rates/global-income-tax";
import {
  DEFAULT_GLOBAL_TAX_INPUT,
  globalIncomeTax,
  type GlobalIncomeTaxInput,
} from "@/lib/calc/global-income-tax";
import { comma, won } from "@/lib/format";
import type { Guide } from "./types";
import { GTable } from "./ui";

const MAN = 10_000;
const EOK = 100_000_000;

const man = (n: number) => {
  if (n >= EOK) {
    const e = Math.floor(n / EOK);
    const m = Math.round((n % EOK) / MAN);
    return m > 0 ? `${e}억 ${comma(m)}만 원` : `${e}억 원`;
  }
  return `${comma(Math.round(n / MAN))}만 원`;
};

const fmtSettle = (payable: number) => {
  if (payable < 0) return `환급 ${won(Math.abs(payable))}`;
  if (payable > 0) return `납부 ${won(payable)}`;
  return "0원";
};

const pct = (rate: number) => `${(rate * 100).toFixed(1)}%`;

/** 기본 조건(1인·표준세액공제 7만·전자신고 2만)으로 종합소득세 계산 */
const calcTax = (overrides: Partial<GlobalIncomeTaxInput>) =>
  globalIncomeTax({
    ...DEFAULT_GLOBAL_TAX_INPUT,
    ...overrides,
  });

/** 단순경비율(940909) 수입 구간별 비교 행 */
const SIMPLE_REVENUES_MAN = [1200, 1800, 2400, 3000, 3600, 4000, 5000, 6000, 7000] as const;

const SIMPLE_ROWS = SIMPLE_REVENUES_MAN.map((m) => {
  const rev = m * MAN;
  const r33 = calcTax({ mode: "simpleRate", grossRevenue: rev, presetCode: "940909", prepaidMode: "auto33" });
  const r22 = calcTax({ mode: "simpleRate", grossRevenue: rev, presetCode: "940909", prepaidMode: "auto22" });
  return { m, r33, r22 };
});

/** 단순경비율 940909 핵심 샘플 */
const S_2400 = SIMPLE_ROWS.find((x) => x.m === 2400)!;
const S_3600 = SIMPLE_ROWS.find((x) => x.m === 3600)!;
const S_5000 = SIMPLE_ROWS.find((x) => x.m === 5000)!;

/** 940909 기준 3.3% / 2.2% 정산이 '납부'로 돌아서는 최소 연수입(100만 원 단위 탐색) */
const findPayableThreshold = (prepaidMode: "auto33" | "auto22") => {
  for (let m = 1000; m <= 12000; m += 100) {
    const res = calcTax({
      mode: "simpleRate",
      grossRevenue: m * MAN,
      presetCode: "940909",
      prepaidMode,
    });
    if (res.totalPayable > 0) return m * MAN;
  }
  return 0;
};

/** 결정세액이 0원(원천징수 전액 환급)이 되는 최대 연수입(100만 원 단위 탐색) */
const findZeroTaxMax = () => {
  let maxZero = 0;
  for (let m = 100; m <= 4000; m += 100) {
    const res = calcTax({
      mode: "simpleRate",
      grossRevenue: m * MAN,
      presetCode: "940909",
      prepaidMode: "auto33",
    });
    if (res.totalFinalTax === 0) maxZero = m * MAN;
  }
  return maxZero;
};

const ZERO_TAX_MAX = findZeroTaxMax();
const THRESHOLD_33 = findPayableThreshold("auto33");
const THRESHOLD_22 = findPayableThreshold("auto22");

/** 장부 신고(실제 경비율 30%·50%·70%) 연수입별 총 결정세액 비교 */
const ACTUAL_REVENUES_MAN = [3600, 4000, 5000, 6000, 7500, 10000] as const;

const calcActual = (revMan: number, expenseRatio: number, prepaidMode: "auto33" | "auto22" = "auto33") => {
  const rev = revMan * MAN;
  return calcTax({
    mode: "actual",
    grossRevenue: rev,
    actualExpense: Math.round(rev * expenseRatio),
    prepaidMode,
  });
};

const A_6000_30 = calcActual(6000, 0.3);
const A_6000_50 = calcActual(6000, 0.5);
const A_6000_70 = calcActual(6000, 0.7);
const A_10000_50 = calcActual(10000, 0.5);

/** 업종코드별 단순경비율 세금 비교 (연수입 3,000만 / 5,000만 원) */
const PRESET_COMPARE_ROWS = SIMPLE_EXPENSE_PRESETS.map((p) => {
  const r30 = calcTax({ mode: "simpleRate", grossRevenue: 30_000_000, presetCode: p.code, prepaidMode: "auto33" });
  const r50 = calcTax({ mode: "simpleRate", grossRevenue: 50_000_000, presetCode: p.code, prepaidMode: "auto33" });
  return { preset: p, r30, r50 };
});

/** 공제 항목별 절세 비교 (연수입 6,000만 원, 실제 경비 50% → 사업소득금액 3,000만 원 기준) */
const BASE_6000 = calcTax({
  mode: "actual",
  grossRevenue: 60_000_000,
  actualExpense: 30_000_000,
  prepaidMode: "auto33",
});
const WITH_NP = calcTax({
  mode: "actual",
  grossRevenue: 60_000_000,
  actualExpense: 30_000_000,
  nationalPension: 3_000_000,
  prepaidMode: "auto33",
});
const WITH_YU = calcTax({
  mode: "actual",
  grossRevenue: 60_000_000,
  actualExpense: 30_000_000,
  nationalPension: 3_000_000,
  yellowUmbrella: 3_600_000,
  prepaidMode: "auto33",
});
const WITH_PENSION = calcTax({
  mode: "actual",
  grossRevenue: 60_000_000,
  actualExpense: 30_000_000,
  nationalPension: 3_000_000,
  yellowUmbrella: 3_600_000,
  pensionSavings: 6_000_000,
  prepaidMode: "auto33",
});
const WITH_BOOK = calcTax({
  mode: "actual",
  grossRevenue: 60_000_000,
  actualExpense: 30_000_000,
  nationalPension: 3_000_000,
  yellowUmbrella: 3_600_000,
  pensionSavings: 6_000_000,
  bookkeeping: true,
  prepaidMode: "auto33",
});

const DEDUCTION_SCENARIOS = [
  { label: "기본 공제만 적용 (본인 1인 + 표준 7만 + 전자신고 2만)", res: BASE_6000 },
  { label: "+ 국민연금 연 300만 원 납입", res: WITH_NP },
  { label: "+ 노란우산공제 연 360만 원 추가 (월 30만 원)", res: WITH_YU },
  { label: "+ 연금저축 연 600만 원 추가 (15% 세액공제)", res: WITH_PENSION },
  { label: "+ 간편장부대상자 복식부기 기장세액공제 (20%)", res: WITH_BOOK },
];

const P940909 = SIMPLE_EXPENSE_PRESETS[0];

function Body() {
  return (
    <>
      <h2>단순경비율 적용 시 프리랜서 수입별 종합소득세표</h2>
      <p>
        직전 연도 수입이 3,600만 원 미만(또는 신규 사업자)인 프리랜서는 별도 장부 없이 단순경비율로 신고할 수 있습니다. 가장 많이 쓰는 업종코드{" "}
        <strong>940909(기타 자영업·일반 프리랜서)</strong> 기준으로 1인 기본공제와 전자신고만 반영하면, 연수입{" "}
        <strong>{man(S_3600.m * MAN)}</strong>의 총 결정세액(지방소득세 포함)은 <strong>{won(S_3600.r33.totalFinalTax)}</strong>이며, 3.3% 원천징수 정산 시{" "}
        <strong>{fmtSettle(S_3600.r33.totalPayable)}</strong>이 발생합니다.
      </p>
      <GTable
        caption="업종코드 940909 단순경비율 기준 연수입별 종합소득세·지방소득세 및 3.3% vs 2.2% 5월 정산 비교 (본인 1인·추가공제 없음)"
        head={["연간 총수입", "사업소득금액", "총 결정세액", "2026년 3.3% 정산", "2027년 2.2% 정산"]}
        rows={SIMPLE_ROWS.map(({ m, r33, r22 }) => [
          man(m * MAN),
          won(r33.businessIncome),
          won(r33.totalFinalTax),
          fmtSettle(r33.totalPayable),
          fmtSettle(r22.totalPayable),
        ])}
        strong={[4, 6, 7]}
      />
      <p>
        표에서 가장 먼저 볼 지점은 <strong>환급에서 추가 납부로 바뀌는 경계선</strong>입니다. 2026년 귀속(3.3% 원천징수, 2027년 5월 신고)에서는 연수입{" "}
        <strong>{man(THRESHOLD_33)}</strong>부터 추가 납부가 시작되지만, 2027년 귀속(2.2% 원천징수, 2028년 5월 신고)부터는 미리 낸 세금이 수입의 1.1%만큼 줄어들어{" "}
        <strong>{man(THRESHOLD_22)}</strong>부터 바로 추가 납부가 생겨요. 연수입 5,000만 원 프리랜서는 3.3%일 때 {fmtSettle(S_5000.r33.totalPayable)}이지만 2.2%가 되면{" "}
        {fmtSettle(S_5000.r22.totalPayable)}으로 정산 결과가 완전히 뒤바뀝니다.
      </p>
      <p>
        또한 연수입이 {man(SIMPLE_EXPENSE_SPLIT)}을 넘으면 단순경비율이 기본율({pct(P940909.baseRate)})에서 초과율({pct(P940909.excessRate)})로 낮아집니다. 4,000만 원까지는 64.1%를 경비로 인정받고, 4,000만 원을 넘는 금액에만 49.7%가 적용되어 5,000만 원 이후부터 세금 증가 속도가 가팔라지니 구간별 실효세율을 미리 확인해 두세요.
      </p>

      <h2>직전 연도 3,600만 원 초과 시: 장부 실제 경비율별 세금표</h2>
      <p>
        직전 연도 수입이 3,600만 원을 넘었다면 당해 연도 수입과 무관하게 단순경비율을 쓸 수 없고, 실제 지출 증빙을 모아 장부(간편장부·복식부기)로 신고해야 세금 부담을 줄일 수 있습니다. 같은 연수입 6,000만 원이라도 실제 인정받는 경비율이 30%일 때는 총 결정세액이{" "}
        <strong>{won(A_6000_30.totalFinalTax)}</strong>인 반면, 50%일 때는 <strong>{won(A_6000_50.totalFinalTax)}</strong>, 70%일 때는{" "}
        <strong>{won(A_6000_70.totalFinalTax)}</strong>으로 경비 증빙 수준에 따라 세금이 4배 이상 벌어집니다.
      </p>
      <GTable
        caption="장부 신고 시 실제 경비율(30%·50%·70%)별 총 결정세액 (소득세+지방소득세, 1인 기본공제·전자신고 기준)"
        head={["연간 총수입", "경비 30% 세액", "경비 50% 세액", "경비 70% 세액", "3.3% 기납부세액"]}
        rows={ACTUAL_REVENUES_MAN.map((m) => {
          const r30 = calcActual(m, 0.3);
          const r50 = calcActual(m, 0.5);
          const r70 = calcActual(m, 0.7);
          return [
            man(m * MAN),
            won(r30.totalFinalTax),
            won(r50.totalFinalTax),
            won(r70.totalFinalTax),
            won(r50.totalPaidTax),
          ];
        })}
        strong={[2, 3, 5]}
      />
      <p>
        장부 신고에서는 총 결정세액과 맨 오른쪽 열의 3.3% 기납부세액을 바로 비교해 보면 됩니다. 연수입 1억 원 프리랜서가 경비를 50% 인정받으면 총 결정세액은{" "}
        {won(A_10000_50.totalFinalTax)}이고 미리 낸 3.3% 세금({won(A_10000_50.totalPaidTax)})을 빼고도 5월에{" "}
        <strong>{won(A_10000_50.totalPayable)}</strong>을 추가로 내야 합니다. 1인 프리랜서는 인건비나 임차료 비중이 낮아 실제 경비율이 30~40%대에 머무는 경우가 많으므로, 직전 연도 수입이 3,600만 원을 넘는 해부터는 사업용 카드 등록과 영수증 정리를 평소에 챙기는 편이 안전해요.
      </p>

      <h2>프리랜서 주요 업종코드별 단순경비율 세금 비교</h2>
      <p>
        같은 연수입을 벌어도 국세청 업종코드에 따라 고시된 단순경비율이 다르므로 최종 세액이 달라집니다. 인적용역 대표 4개 업종의 연수입 3,000만 원과 5,000만 원 세액을 비교하면, 기본율이 높은 IT·소프트웨어(940926)와 낮은 작가·번역가(940100) 사이에 연수입 5,000만 원 기준{" "}
        <strong>
          {won(PRESET_COMPARE_ROWS[3].r50.totalFinalTax - PRESET_COMPARE_ROWS[1].r50.totalFinalTax)}
        </strong>{" "}
        차이가 발생합니다.
      </p>
      <GTable
        caption="주요 인적용역 업종코드별 단순경비율 및 연수입 3,000만·5,000만 원 총 결정세액 비교"
        head={["업종코드", "기본율 (4천 이하)", "초과율 (4천 초과)", "연 3,000만 세액", "연 5,000만 세액"]}
        rows={PRESET_COMPARE_ROWS.map(({ preset, r30, r50 }) => [
          preset.label,
          pct(preset.baseRate),
          pct(preset.excessRate),
          won(r30.totalFinalTax),
          won(r50.totalFinalTax),
        ])}
        strong={[0]}
      />
      <p>
        업종코드는 거래처가 원천징수영수증(지급명세서)을 제출할 때 입력한 코드를 기준으로 홈택스 신고 안내문에 표시됩니다. 실제 수행한 업무와 다른 업종코드로 신고되어 있다면 세무대리인이나 관할 세무서에 확인해 맞는 코드로 정정할 수 있어요.
      </p>

      <h2>공제 항목을 챙겼을 때 절세 효과 비교 (연수입 6,000만 원 예시)</h2>
      <p>
        프리랜서는 근로소득자와 달리 신용카드·의료비·교육비·월세 공제를 대부분 받을 수 없지만, 국민연금·노란우산공제·연금계좌·복식부기 기장세액공제를 조합하면 세금을 크게 낮출 수 있습니다. 연수입 6,000만 원(실제 경비 50%, 사업소득금액 3,000만 원) 기준으로 네 가지 공제를 순서대로 추가하면 총 결정세액이{" "}
        <strong>{won(BASE_6000.totalFinalTax)}</strong>에서 <strong>{won(WITH_BOOK.totalFinalTax)}</strong>으로{" "}
        <strong>{won(BASE_6000.totalFinalTax - WITH_BOOK.totalFinalTax)}</strong> 줄어듭니다.
      </p>
      <GTable
        caption="연수입 6,000만 원(경비 50% · 3.3% 원천징수) 프리랜서 공제 항목 누적 절세 비교"
        head={["적용 조건", "과세표준", "총 결정세액", "기본 대비 절세액", "5월 정산 (3.3%)"]}
        rows={DEDUCTION_SCENARIOS.map(({ label, res }) => [
          label,
          won(res.taxBase),
          won(res.totalFinalTax),
          res === BASE_6000 ? "-" : `-${won(BASE_6000.totalFinalTax - res.totalFinalTax)}`,
          fmtSettle(res.totalPayable),
        ])}
        strong={[0, 4]}
      />
      <p>
        특히 노란우산공제는 사업소득금액 {man(YELLOW_UMBRELLA_CAPS[0].maxIncome)} 이하 구간에서 연{" "}
        {man(YELLOW_UMBRELLA_CAPS[0].cap)}까지 소득공제가 가능하며, 연금계좌(연금저축·IRP)는 종합소득금액{" "}
        {man(GLOBAL_PENSION_CREDIT.incomeLine)} 이하이면 납입액의 {pct(GLOBAL_PENSION_CREDIT.rateLow)}(지방소득세 포함 16.5%)를 세액에서 직접 깎아 줍니다. 직전 연도 수입 7,500만 원 미만인 간편장부대상자가 스스로 복식부기 장부를 작성해 신고하면 산출세액의 20%(연 {man(GLOBAL_TAX_CREDITS.bookkeepingMax)} 한도)를 추가로 공제받을 수 있으니 소득이 커질수록 장부 기장 이점이 분명해요.
      </p>

      <h2>신고 방식을 가르는 3가지 수입금액 기준과 흔한 실수</h2>
      <p>
        인적용역 프리랜서는 세법상 <strong>3,600만 원 · 4,000만 원 · 7,500만 원</strong> 세 구간에서 신고 방식과 세액 계산 구조가 바뀝니다. 신고 전에 아래 네 가지를 점검하면 예상 밖의 가산세를 피할 수 있습니다.
      </p>
      <ul>
        <li>
          <strong>3,600만 원(직전 연도 기준):</strong> 직전 연도 수입이 3,600만 원 미만이면 단순경비율, 이상이면 기준경비율 대상자(장부 미작성 시 세부담 급증). 단, 당해 연도 신규 개업자는 당해 연도 수입 7,500만 원 미만까지 단순경비율 적용.
        </li>
        <li>
          <strong>4,000만 원(당해 연도 기준):</strong> 단순경비율 대상자라도 당해 연도 수입이 4,000만 원을 넘으면 초과분에는 약 14~16%p 낮은 초과경비율 적용.
        </li>
        <li>
          <strong>7,500만 원(직전 연도 기준):</strong> 직전 연도 수입 7,500만 원 이상이면 복식부기의무자 전환. 추계신고 시 무기장가산세 20% 또는 무신고가산세 중 큰 금액 부과.
        </li>
        <li>
          <strong>지역가입자 건강보험료 처리:</strong> 사업소득자의 지역 건보료·장기요양보험료는 소득공제가 아닌 장부 필요경비 항목. 단순경비율 추계신고 시에는 경비율에 포함되어 중복 공제 불가.
        </li>
      </ul>

      <h2>자주 묻는 질문</h2>
      <h3>프리랜서 연수입이 얼마 이하이면 3.3% 원천징수 세금을 전액 돌려받나요?</h3>
      <p>
        업종코드 940909 단순경비율과 본인 1인 기본공제(150만 원), 표준세액공제(7만 원), 전자신고(2만 원)만 적용했을 때 연수입{" "}
        <strong>{man(ZERO_TAX_MAX)}</strong> 구간까지는 결정세액이 0원이 되어 1년간 뗀 3.3% 세금을 전액 환급받습니다. 연수입 2,400만 원에서도 총 결정세액이{" "}
        {won(S_2400.r33.totalFinalTax)}으로 기납부세액({won(S_2400.r33.totalPaidTax)})보다 적어 {fmtSettle(S_2400.r33.totalPayable)}이 발생해요.
      </p>

      <h3>작년 수입이 3,600만 원을 넘었는데 올해 수입이 2,500만 원이면 단순경비율이 되나요?</h3>
      <p>
        안 됩니다. 소득세법 시행령 제143조에 따라 단순경비율 여부는 올해가 아니라 <strong>직전 과세기간 수입금액</strong>으로 판정합니다. 올해 수입이 줄었더라도 작년에 3,600만 원을 넘었다면 기준경비율 대상자이므로 실제 영수증을 모은 간편장부로 신고하는 편이 유리합니다.
      </p>

      <h3>2027년부터 원천징수가 2.2%로 낮아지면 5월 세금이 더 많아지나요?</h3>
      <p>
        1년 치 최종 결정세액 자체는 2026년과 2027년이 완전히 같습니다. 다만 매달 미리 떼는 기납부세액이 수입의 1.1%만큼 줄어들어 5월 정산 때 환급금이 줄거나 추가 납부로 돌아설 뿐이에요. 940909 단순경비율 기준으로는 3.3% 때 연수입 {man(THRESHOLD_33)}부터 추가 납부였지만, 2.2%에서는 연수입 {man(THRESHOLD_22)}부터 추가 납부가 발생하니 매달 더 받은 1.1%를 세금 통장에 따로 모아 두세요.
      </p>

      <h3>직장인이 프리랜서 부업 수입이 있으면 위 표대로 세금이 나오나요?</h3>
      <p>
        그렇지 않습니다. 종합소득세는 근로소득금액과 프리랜서 사업소득금액을 합산해 누진세율(6%~45%)을 적용하므로, 본업 연봉이 높을수록 부업 소득에 더 높은 한계세율 구간이 붙습니다. 본업 근로소득금액과 합산한 정확한 추가 세액은 계산기에 근로소득금액을 함께 넣어 확인해야 합니다.
      </p>

      <p>
        부양가족 수, 실제 경비, 국민연금·노란우산공제, 겸업 근로소득까지 넣어 내 정확한 5월 정산액을 뽑으려면{" "}
        <Link href="/tax/global-income-tax/">종합소득세 계산기</Link>를 바로 이용해 보세요. 2027년 2.2% 원천징수 변경의 월별 실수령 차이는{" "}
        <Link href="/guide/freelancer-withholding-2027/">프리랜서 3.3%→2.2% 변경 가이드</Link>와{" "}
        <Link href="/tax/freelancer-tax/">프리랜서 3.3%·2.2% 계산기</Link>에서, 부양가족 인적공제 요건은{" "}
        <Link href="/tax/dependent-check/">부양가족 공제 자격 확인</Link>에서 함께 점검할 수 있습니다.
      </p>
    </>
  );
}

export const guide: Guide = {
  slug: "freelancer-income-tax",
  category: "tax",
  short: "프리랜서 수입별 종합소득세",
  h1: "프리랜서 수입별 종합소득세표 — 단순경비율·장부별 세액과 환급 비교",
  title: "프리랜서 수입별 종합소득세표 — 2026·2027년 단순경비율·장부별 예상 세액",
  description:
    "프리랜서 연수입 1,200만 원부터 1억 원까지 단순경비율(940909 등)과 장부 경비율별 종합소득세·지방소득세, 3.3%와 2027년 2.2% 원천징수 5월 환급·추가납부액을 표로 비교했습니다.",
  lead: "프리랜서 연수입에 따라 5월 종합소득세가 얼마 나오고 환급·추가납부가 어디서 갈리는지, 단순경비율과 장부 경비율별로 한눈에 비교합니다.",
  keywords: [
    "프리랜서 수입별 종합소득세",
    "프리랜서 종합소득세 표",
    "프리랜서 종합소득세 환급",
    "단순경비율 종합소득세",
    "940909 단순경비율",
    "프리랜서 3600만원 세금",
    "프리랜서 7500만원 복식부기",
    "프리랜서 2.2% 종합소득세",
  ],
  assumptions:
    "소득세법 제55조 기본세율(6%~45%)·제59조의4(표준세액공제 7만 원)·조특법 제104조의8(전자신고 2만 원), 본인 1인 기본공제(150만 원), 다른 종합소득 없음, 개인지방소득세 10% 포함(10원 미만 절사)",
  summary: [
    `일반 프리랜서(940909) 단순경비율 1인 기준 연수입 ${man(ZERO_TAX_MAX)} 이하까지는 결정세액 0원으로 3.3% 원천징수를 전액 환급받으며, 연수입 3,600만 원의 총 결정세액은 ${won(S_3600.r33.totalFinalTax)}입니다.`,
    `5월 정산에서 추가 납부가 시작되는 구간은 2026년 3.3% 원천징수 기준 연수입 ${man(THRESHOLD_33)}이지만, 2027년 2.2% 원천징수부터는 연수입 ${man(THRESHOLD_22)}으로 낮아집니다.`,
    `직전 연도 수입이 3,600만 원을 넘으면 단순경비율이 불가해 실제 경비 증빙이 중요하며, 연수입 6,000만 원 기준 경비율 30%와 70%의 총 세액 차이는 ${won(A_6000_30.totalFinalTax - A_6000_70.totalFinalTax)}에 달합니다.`,
  ],
  calculators: ["global-income-tax", "freelancer-tax", "dependent-check", "year-end-tax"],
  sources: GLOBAL_INCOME_TAX_META.sources,
  publishedAt: "2026-12-29",
  updatedAt: "2026-12-29",
  Body,
};
