import Link from "next/link";
import {
  BENEFIT_DAYS_TABLE,
  TENURE_BANDS,
  UNEMPLOYMENT_META,
  UNEMPLOYMENT_RULES,
  type AgeGroup,
  type TenureBand,
  type UnemploymentYear,
} from "@/data/rates/unemployment";
import { unemploymentBenefit } from "@/lib/calc/unemployment";
import { comma, won } from "@/lib/format";
import type { Guide } from "./types";
import { GTable } from "./ui";

const MAN = 10_000;
const PERIOD_DAYS = 90;

const calc = (
  year: UnemploymentYear,
  monthlyWage: number,
  options?: { ageGroup?: AgeGroup; tenure?: TenureBand; dailyHours?: number },
) =>
  unemploymentBenefit({
    year,
    ageGroup: options?.ageGroup ?? "under50",
    tenure: options?.tenure ?? "1to3",
    monthlyWage,
    periodDays: PERIOD_DAYS,
    dailyHours: options?.dailyHours ?? 8,
  });

const man = (n: number) => `${comma(Math.round(n / MAN))}만 원`;

const R26 = UNEMPLOYMENT_RULES[2026];
const R27 = UNEMPLOYMENT_RULES[2027];

/** 2026년 8시간 근로자 기준 하한·상한 경계 세전 월급 (90일 기준) */
const LOWER_BOUND_WAGE_26 = Math.floor((R26.lowerDaily8h / 0.6) * (PERIOD_DAYS / 3));
const UPPER_BOUND_WAGE_26 = Math.ceil((R26.upperDaily / 0.6) * (PERIOD_DAYS / 3));

const WAGES_MAN = [210, 250, 300, 330, 335, 340, 350, 400, 500, 600] as const;
const DAILY_HOURS = [4, 5, 6, 7, 8] as const;

const CAP_LABEL_26: Record<string, string> = {
  lower: "하한액",
  normal: "평균임금 60%",
  upper: "상한액",
  lower_override_upper: "하한액 우선",
};

const SAMPLE_26_LOW = calc(2026, 250 * MAN);
const SAMPLE_26_HIGH = calc(2026, 500 * MAN);
const SAMPLE_27_8H = calc(2027, 300 * MAN);

/** 2026년 상한액·만 50세 미만·가입 1~3년(150일) 회차별 예시 */
const SCHEDULE_EXAMPLE = calc(2026, 400 * MAN, { ageGroup: "under50", tenure: "1to3" });

/** 만 50세 미만 vs 만 50세 이상 10년 이상 총액 비교 */
const MAX_UNDER50_26 = calc(2026, 400 * MAN, { ageGroup: "under50", tenure: "10plus" });
const MAX_50PLUS_26 = calc(2026, 400 * MAN, { ageGroup: "50plusOrDisabled", tenure: "10plus" });
const MIN_UNDER50_26 = calc(2026, 250 * MAN, { ageGroup: "under50", tenure: "under1" });

function Body() {
  return (
    <>
      <h2>2026·2027년 세전 월급별 실업급여표 (1일 8시간 기준)</h2>
      <p>
        1일 8시간 근무자가 2026년에 퇴사하면 세전 월급 약 <strong>{man(LOWER_BOUND_WAGE_26)}</strong> 이하는 모두 1일 하한액{" "}
        <strong>{won(R26.lowerDaily8h)}</strong>을, 약 <strong>{man(UPPER_BOUND_WAGE_26)}</strong> 이상은 모두 1일 상한액{" "}
        <strong>{won(R26.upperDaily)}</strong>을 받습니다. 두 금액의 격차는 하루 {won(R26.upperDaily - R26.lowerDaily8h)}(30일 기준{" "}
        {won((R26.upperDaily - R26.lowerDaily8h) * 30)})에 불과합니다.
      </p>
      <GTable
        caption="퇴직 전 3개월 평균 세전 월급별 1일 구직급여 및 30일 환산액 (90일·1일 8시간·상여 미포함 기준)"
        head={["세전 월급", "2026년 1일 (30일)", "2026 적용", "2027년 1일 (30일)"]}
        rows={WAGES_MAN.map((m) => {
          const r26 = calc(2026, m * MAN);
          const r27 = calc(2027, m * MAN);
          return [
            m === 600 ? "600만 원 이상" : `${comma(m)}만 원`,
            `${won(r26.dailyBenefit)} (${man(r26.monthly30)})`,
            CAP_LABEL_26[r26.capStatus],
            `${won(r27.dailyBenefit)} (${man(r27.monthly30)})`,
          ];
        })}
        strong={[3, 6]}
      />
      <p>
        2027년 이직자는 최저임금이 시간당 {won(R27.minWage)}으로 오르면서 8시간 기준 하한액이{" "}
        <strong>{won(R27.lowerDaily8h)}</strong>(30일 약 {man(SAMPLE_27_8H.monthly30)})으로 상승합니다. 현행 고용보험법 시행령 제68조의 상한액(
        {won(R27.upperDaily)})보다 하한액이 380원 높아지므로 법 제46조 제2항에 따라 하한액이 우선 적용됩니다. 다만 고용노동부가 상한액을 하한액에 연동하는 시행령 개정안(공고 제2026-446호)을 추진하고 있어 최종 공포 시 2027년 상한액은 달라질 수 있으니, 퇴사 전 고용24 공지를 함께 확인하세요.
      </p>

      <h2>나이·고용보험 가입기간별 총 예상 수령액표</h2>
      <p>
        실업급여 총액은 퇴사 전 월급보다 <strong>이직일 현재 만 나이</strong>와 <strong>고용보험 피보험기간</strong>이 훨씬 크게 좌우합니다. 2026년 기준 최소 {MIN_UNDER50_26.benefitDays}일({man(MIN_UNDER50_26.totalBenefit)})부터 최대 {MAX_50PLUS_26.benefitDays}일(
        {man(MAX_50PLUS_26.totalBenefit)})까지 2배 넘게 차이가 벌어집니다.
      </p>
      <GTable
        caption="고용보험법 별표 1 소정급여일수 및 2026년 하한~상한 총 수령액 (비과세, 1일 8시간 기준)"
        head={["가입기간", "만 50세 미만 (일수)", "2026 총액 (만 50세 미만)", "만 50세 이상·장애인 (일수)", "2026 총액 (50세 이상)"]}
        rows={TENURE_BANDS.map(({ key, short }) => {
          const uLow = calc(2026, 250 * MAN, { ageGroup: "under50", tenure: key });
          const uHigh = calc(2026, 500 * MAN, { ageGroup: "under50", tenure: key });
          const oLow = calc(2026, 250 * MAN, { ageGroup: "50plusOrDisabled", tenure: key });
          const oHigh = calc(2026, 500 * MAN, { ageGroup: "50plusOrDisabled", tenure: key });
          return [
            short,
            `${BENEFIT_DAYS_TABLE.under50[key]}일`,
            `${man(uLow.totalBenefit)} ~ ${man(uHigh.totalBenefit)}`,
            `${BENEFIT_DAYS_TABLE["50plusOrDisabled"][key]}일`,
            `${man(oLow.totalBenefit)} ~ ${man(oHigh.totalBenefit)}`,
          ];
        })}
        strong={[1, 4]}
      />
      <p>
        2027년 이직자(8시간 기준 1일 {won(R27.lowerDaily8h)})는 같은 일수라도 총액이 늘어납니다. 만 50세 미만 1~3년(150일)은{" "}
        <strong>{won(calc(2027, 300 * MAN, { ageGroup: "under50", tenure: "1to3" }).totalBenefit)}</strong>, 만 50세 이상·장애인 10년 이상(270일)은{" "}
        <strong>{won(calc(2027, 300 * MAN, { ageGroup: "50plusOrDisabled", tenure: "10plus" }).totalBenefit)}</strong>입니다. 이전 직장 퇴사 후 3년 이내에 재취업했고 과거 실업급여를 받지 않았다면 이전 가입기간도 합산되니, 고용24에서 누적 피보험기간을 먼저 조회해 보세요.
      </p>

      <h2>단시간(파트타임·알바) 근로자 1일 소정근로시간별 하한액</h2>
      <p>
        하루 8시간 미만으로 일한 단시간 근로자는 근로계약서상 <strong>1일 소정근로시간</strong>에 비례해 하한액이 정해집니다. 2023년 12월 1일 법 개정으로 &ldquo;3시간 이하 4시간 간주&rdquo; 규정이 폐지되어, 현재는 1~8시간 범위에서 실제 계약 시간을 그대로 곱합니다.
      </p>
      <GTable
        caption="1일 소정근로시간별 구직급여 하한액 및 30일 환산액 (2026년 10,320원 · 2027년 10,700원 기준)"
        head={["1일 소정근로시간", "2026년 1일 하한액", "2026년 30일", "2027년 1일 하한액", "2027년 30일"]}
        rows={DAILY_HOURS.map((h) => {
          const r26 = calc(2026, 100 * MAN, { dailyHours: h });
          const r27 = calc(2027, 100 * MAN, { dailyHours: h });
          return [
            `${h}시간`,
            won(r26.lowerDaily),
            man(r26.monthly30),
            won(r27.lowerDaily),
            man(r27.monthly30),
          ];
        })}
        strong={[0, 4]}
      />
      <p>
        하루 4시간 일하는 근로자의 2026년 하한액은 1일 {won(calc(2026, 100 * MAN, { dailyHours: 4 }).lowerDaily)}으로 8시간 근로자의 정확히 절반입니다. 단시간 근로자라도 퇴직 전 3개월 평균임금의 60%가 본인 시간 비례 하한액보다 높다면 평균임금 60%(상한 {won(R26.upperDaily)})가 적용돼요.
      </p>

      <h2>회차별 실제 입금 일정과 금액 (150일 수급 예시)</h2>
      <p>
        실업급여는 한 달에 한 번 고정 금액으로 들어오지 않고, 실업신고 후 <strong>7일 대기기간</strong>을 지나 <strong>1차 8일분</strong>을 먼저 받은 뒤 <strong>2차부터 28일(4주) 단위</strong>로 입금됩니다. 2026년 상한액({won(R26.upperDaily)}) 적용, 만 50세 미만·가입기간 1~3년(150일) 수급자의 회차별 지급 내역입니다.
      </p>
      <GTable
        caption={`2026년 1일 ${won(SCHEDULE_EXAMPLE.dailyBenefit)} · 소정급여일수 ${SCHEDULE_EXAMPLE.benefitDays}일 수급자의 회차별 지급 일정`}
        head={["실업인정 회차", "인정 일수", "회차 지급액", "누적 일수", "누적 수령액"]}
        rows={SCHEDULE_EXAMPLE.schedule.map((s) => [
          `${s.round}차`,
          `${s.days}일`,
          won(s.amount),
          `${s.cumulativeDays}일`,
          won(s.cumulativeAmount),
        ])}
        strong={[0, 1]}
      />
      <p>
        1차 지급액({won(SCHEDULE_EXAMPLE.firstPayment)})은 8일분이라 적게 느껴지지만, 대기기간 7일은 전체 수급일수({SCHEDULE_EXAMPLE.benefitDays}일)에서 빠지지 않습니다. 2차부터는 4주마다 {won(SCHEDULE_EXAMPLE.cycle28Payment)}씩 들어오며 마지막 회차에 남은 일수만큼 정산되니 생활비 일정을 28일 주기로 잡아 두세요.
      </p>

      <h2>월급표만 보고 계산할 때 흔히 놓치는 4가지</h2>
      <p>
        위 표는 기본 월급만으로 단순 산출한 기준값입니다. 실제 수급 자격과 금액을 확인할 때는 아래 네 가지를 반드시 함께 점검하세요.
      </p>
      <ul>
        <li>
          <strong>상여금·연차수당 3/12 합산:</strong> 퇴직 전 3개월 기본급이 330만 원 미만이어도 최근 1년간 받은 정기상여금과 미사용 연차수당의 3/12(25%)가 평균임금에 더해져 상한액에 도달하는 경우 다수.
        </li>
        <li>
          <strong>피보험단위기간 180일은 달력 6개월이 아님:</strong> 주 5일 근로자는 유급 주휴일을 포함해 월 약 25~26일씩 쌓이므로, 이직 전 18개월 내 통산 180일을 채우려면 통상 7~8개월 이상 재직 필요.
        </li>
        <li>
          <strong>연도 적용 기준은 신청일이 아닌 이직일:</strong> 마지막 근무일이 2026년 12월 31일이면 법정 이직일(마지막 근무일의 다음 날)은 2027년 1월 1일이 되어 2027년 기준 적용.
        </li>
        <li>
          <strong>비과세 전액 입금:</strong> 구직급여는 소득세법 제12조 제3호 마목 비과세 소득으로, 근로소득세와 4대보험료를 떼지 않고 표의 금액 그대로 입금.
        </li>
      </ul>

      <h2>자주 묻는 질문</h2>
      <h3>월급 250만 원과 500만 원의 실업급여가 왜 거의 비슷한가요?</h3>
      <p>
        2026년 8시간 근로자 기준 1일 하한액({won(SAMPLE_26_LOW.dailyBenefit)})과 상한액({won(SAMPLE_26_HIGH.dailyBenefit)})의 간격이 {won(SAMPLE_26_HIGH.dailyBenefit - SAMPLE_26_LOW.dailyBenefit)}밖에 되지 않기 때문입니다. 월급 250만 원은 하한액으로 끌어올려지고 500만 원은 상한액에 막혀 30일 기준 차이가 약 {won(SAMPLE_26_HIGH.monthly30 - SAMPLE_26_LOW.monthly30)} 수준에 그칩니다.
      </p>

      <h3>12월 31일에 퇴사하면 2026년과 2027년 중 어느 기준을 적용받나요?</h3>
      <p>
        고용보험법상 이직일은 마지막 근무일의 다음 날입니다. 2026년 12월 31일까지 근무하고 퇴사하면 이직일이 2027년 1월 1일이므로 2027년 하한액({won(R27.lowerDaily8h)}) 기준이 적용돼요. 반면 12월 30일이 마지막 근무일이면 이직일이 12월 31일이 되어 2026년 기준을 적용받습니다.
      </p>

      <h3>퇴직 전 3개월 중 무급휴가나 병가로 월급이 줄었으면 손해를 보나요?</h3>
      <p>
        업무 외 부상·질병이나 출산전후휴가, 육아휴직 등으로 임금이 줄어든 기간은 근로기준법 시행령에 따라 평균임금 산정 기간에서 제외됩니다. 또한 산출된 1일 평균임금이 1일 통상임금보다 낮으면 고용보험법 제45조 제2항에 따라 통상임금을 기초일액으로 적용하므로 일시적 급여 감소로 불이익을 받지 않아요.
      </p>

      <h3>실업급여를 받는 동안 국민연금과 건강보험료는 어떻게 되나요?</h3>
      <p>
        실업급여 자체에서는 보험료를 공제하지 않지만, 퇴사 후 지역가입자로 전환되면 건강보험료가 부과됩니다. 퇴사 직전 직장 보험료 수준으로 최대 36개월간 유지하는 건강보험 임의계속가입제도와 국민연금 실업크레딧(보험료 75% 지원, 최대 12개월)을 신청하면 부담을 크게 줄일 수 있습니다.
      </p>

      <p>
        상여금·연차수당·통상임금과 단시간 근로시간까지 넣어 내 정확한 금액을 확인하려면{" "}
        <Link href="/work/unemployment/">실업급여 계산기</Link>를 이용해 보세요. 퇴사 정산에 필요한{" "}
        <Link href="/work/severance/">퇴직금 계산기</Link>,{" "}
        <Link href="/work/ordinary-wage/">통상임금 계산기</Link>, 그리고 재직 시 실수령액과 비교할 수 있는{" "}
        <Link href="/guide/salary-table-2027/">2027년 연봉별 실수령액표</Link>도 함께 참고하면 좋습니다.
      </p>
    </>
  );
}

export const guide: Guide = {
  slug: "unemployment-table",
  category: "work",
  short: "월급별 실업급여표",
  h1: "월급별 실업급여표 — 2026·2027년 세전 월급·가입기간별 총 수령액",
  title: "월급별 실업급여표 — 2026·2027년 월급·나이·가입기간별 수령액",
  description:
    "세전 월급 210만 원부터 600만 원 이상까지 2026·2027년 1일 실업급여와 30일 환산액, 나이·가입기간별 총 수령액을 표로 정리했습니다. 단시간 근로자 하한액과 회차별 입금 일정까지 확인하세요.",
  lead: "퇴직 전 월급과 고용보험 가입기간, 나이에 따라 실업급여를 하루 얼마씩 총 얼마까지 받는지 2026·2027년 기준으로 한눈에 비교합니다.",
  keywords: [
    "월급별 실업급여표",
    "실업급여 수령액 표",
    "실업급여 월급별",
    "2026 실업급여표",
    "2027 실업급여표",
    "실업급여 상한액 하한액",
    "소정급여일수표",
    "구직급여 수령액",
  ],
  assumptions: `퇴직 전 3개월 일수 ${PERIOD_DAYS}일, 상여금·연차수당 미포함, 주 5일·1일 8시간(단시간 표는 4~8시간), 고용보험법 제45~50조·시행령 제68조(2026년 최저임금 ${comma(R26.minWage)}원, 2027년 최저임금 ${comma(R27.minWage)}원) 기준, 비과세 전액 수령`,
  summary: [
    `2026년 8시간 근로자는 세전 월급 약 ${man(LOWER_BOUND_WAGE_26)} 이하가 하한액(${won(R26.lowerDaily8h)}), 약 ${man(UPPER_BOUND_WAGE_26)} 이상이 상한액(${won(R26.upperDaily)})으로 30일 환산 약 ${man(SAMPLE_26_LOW.monthly30)}~${man(SAMPLE_26_HIGH.monthly30)}입니다.`,
    `2027년 이직자는 최저임금(${won(R27.minWage)}) 연동으로 8시간 하한액이 1일 ${won(R27.lowerDaily8h)}(30일 약 ${man(SAMPLE_27_8H.monthly30)})으로 올라 현행 상한액보다 하한액이 우선 적용됩니다.`,
    `총 수령액은 월급보다 나이와 가입기간 영향이 커 2026년 기준 최소 ${MIN_UNDER50_26.benefitDays}일(${man(MIN_UNDER50_26.totalBenefit)})부터 최대 ${MAX_50PLUS_26.benefitDays}일(${man(MAX_50PLUS_26.totalBenefit)})까지 벌어지며, 만 50세 미만 최대는 ${MAX_UNDER50_26.benefitDays}일(${man(MAX_UNDER50_26.totalBenefit)})입니다.`,
  ],
  calculators: ["unemployment", "severance", "ordinary-wage"],
  sources: UNEMPLOYMENT_META.sources,
  publishedAt: "2026-12-26",
  updatedAt: "2026-12-26",
  Body,
};
