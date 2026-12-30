"use client";

import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { MoneyInput, NumberField, ResultActions, Segmented, defaultRateYear, num } from "@/components/ui";
import {
  BENEFIT_DAYS_TABLE,
  TENURE_BANDS,
  UNEMPLOYMENT_RULES,
  type AgeGroup,
  type TenureBand,
  type UnemploymentYear,
} from "@/data/rates/unemployment";
import { unemploymentBenefit } from "@/lib/calc/unemployment";
import { comma, won } from "@/lib/format";

export default function UnemploymentCalculator() {
  const [year, setYear] = useState<"2026" | "2027">("2026");
  const [ageGroup, setAgeGroup] = useState<AgeGroup>("under50");
  const [tenure, setTenure] = useState<TenureBand>("3to5");
  const [monthlyWage, setMonthlyWage] = useState(3_500_000);
  const [dailyHours, setDailyHours] = useState("8");
  const [periodDays, setPeriodDays] = useState("90");
  const [annualBonus, setAnnualBonus] = useState(0);
  const [annualLeavePay, setAnnualLeavePay] = useState(0);
  const [monthlyOrdinary, setMonthlyOrdinary] = useState(0);

  useEffect(() => {
    const y = defaultRateYear(new Date(), [2026, 2027]);
    /* eslint-disable react-hooks/set-state-in-effect -- 방문자의 오늘 날짜는 브라우저에서만 알 수 있음 */
    setYear(y === 2027 ? "2027" : "2026");
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const yearNum: UnemploymentYear = year === "2027" ? 2027 : 2026;
  const hoursNum = num(dailyHours);
  const periodNum = Math.max(1, Math.round(num(periodDays) || 90));

  const r = useMemo(
    () =>
      unemploymentBenefit({
        year: yearNum,
        ageGroup,
        tenure,
        monthlyWage,
        periodDays: periodNum,
        annualBonus,
        annualLeavePay,
        monthlyOrdinary,
        dailyHours: hoursNum,
      }),
    [yearNum, ageGroup, tenure, monthlyWage, periodNum, annualBonus, annualLeavePay, monthlyOrdinary, hoursNum],
  );

  const ready = r.dailyBenefit > 0;
  const tenureLabel = TENURE_BANDS.find((t) => t.key === tenure)?.label ?? "";
  const capBadgeText =
    r.capStatus === "upper"
      ? "상한액 적용"
      : r.capStatus === "lower"
        ? "하한액 적용"
        : r.capStatus === "lower_override_upper"
          ? "하한액 우선 적용"
          : "평균임금 60% 적용";

  return (
    <div>
      <div className="field">
        <span className="field-label">이직 연도 기준</span>
        <Segmented
          label="이직 연도 기준"
          value={year}
          onChange={setYear}
          options={[
            { value: "2026", label: `2026년 (하한 ${comma(UNEMPLOYMENT_RULES[2026].lowerDaily8h)}원)` },
            { value: "2027", label: `2027년 (하한 ${comma(UNEMPLOYMENT_RULES[2027].lowerDaily8h)}원)` },
          ]}
        />
      </div>

      <div className="field">
        <span className="field-label">이직일 기준 만 나이 · 장애 여부</span>
        <Segmented
          label="연령 및 장애인 구분"
          value={ageGroup}
          onChange={setAgeGroup}
          options={[
            { value: "under50", label: "만 50세 미만" },
            { value: "50plusOrDisabled", label: "만 50세 이상 · 장애인" },
          ]}
        />
      </div>

      <div className="field">
        <span className="field-label">고용보험 가입기간 (피보험기간)</span>
        <div className="chips" role="group" aria-label="고용보험 가입기간">
          {TENURE_BANDS.map((band) => (
            <button
              key={band.key}
              type="button"
              className="chip"
              aria-pressed={tenure === band.key}
              style={
                tenure === band.key
                  ? { background: "var(--accent, #2563eb)", color: "#fff", borderColor: "var(--accent, #2563eb)" }
                  : undefined
              }
              onClick={() => setTenure(band.key)}
            >
              {band.short} ({BENEFIT_DAYS_TABLE[ageGroup][band.key]}일)
            </button>
          ))}
        </div>
        <div className="input-help">이전 직장 미수급 이력(이직 전 3년 이내)이 있다면 합산된 총 가입기간을 고르세요.</div>
      </div>

      <MoneyInput
        id="monthly-wage"
        label="퇴직 전 3개월 월평균 급여 (세전)"
        value={monthlyWage}
        onChange={setMonthlyWage}
        quickMode="set"
        quick={[2_236_300, 3_000_000, 3_500_000, 4_000_000, 5_000_000]}
        help="기본급과 매월 지급된 수당을 합한 세전 월급을 입력하세요."
      />

      <NumberField
        id="daily-hours"
        label="1일 소정근로시간"
        value={dailyHours}
        onChange={setDailyHours}
        unit="시간"
        decimals={1}
        help="주 40시간 전일제는 8시간입니다. 단시간 근로자는 계약상 1일 소정근로시간에 비례해 하한액이 달라집니다."
        chips={[
          { label: "8시간(전일제)", value: "8" },
          { label: "7시간", value: "7" },
          { label: "6시간", value: "6" },
          { label: "4시간", value: "4" },
        ]}
      />

      <details className="more">
        <summary>상여금 · 연차수당 · 통상임금 · 3개월 일수 (선택)</summary>
        <div>
          <NumberField
            id="period-days"
            label="퇴직 전 3개월 총 일수"
            value={periodDays}
            onChange={setPeriodDays}
            unit="일"
            decimals={0}
            help="퇴직일 직전 3개월의 실제 달력 일수입니다(월 조합에 따라 89~92일)."
            chips={["89", "90", "91", "92"].map((d) => ({ label: `${d}일`, value: d }))}
          />
          <MoneyInput
            id="annual-bonus"
            label="최근 1년 정기상여금 총액"
            value={annualBonus}
            onChange={setAnnualBonus}
            quickMode="set"
            quick={[0, 3_000_000, 6_000_000, 12_000_000]}
            help="퇴직 전 1년간 받은 상여금의 3/12만 3개월 평균임금에 반영합니다."
          />
          <MoneyInput
            id="annual-leave-pay"
            label="최근 1년 미사용 연차수당 총액"
            value={annualLeavePay}
            onChange={setAnnualLeavePay}
            quickMode="set"
            quick={[0, 500_000, 1_000_000, 2_000_000]}
            help="퇴직 전 1년 내 이미 정산받은 연차수당의 3/12를 합산합니다."
          />
          <MoneyInput
            id="monthly-ordinary"
            label="월 통상임금 (평균임금과 비교할 때)"
            value={monthlyOrdinary}
            onChange={setMonthlyOrdinary}
            help="평균임금이 통상임금보다 낮으면 고용보험법 제45조 제2항에 따라 통상임금을 적용합니다."
          />
        </div>
      </details>

      <div className="result" aria-live="polite">
        {!ready ? (
          <div className="result-sub">퇴직 전 3개월 월급과 1일 소정근로시간을 입력해 주세요.</div>
        ) : (
          <>
            <div className="result-label">총 예상 실업급여 (비과세 · {r.benefitDays}일)</div>
            <div className="result-big">{won(r.totalBenefit)}</div>
            <div className="result-sub">
              1일 <strong>{won(r.dailyBenefit)}</strong> ({capBadgeText}) · 28일 단위 <strong>{won(r.cycle28Payment)}</strong>
            </div>

            <table className="result-table">
              <tbody>
                <tr>
                  <th>1일 평균임금 ({r.periodDays}일 기준)</th>
                  <td>{won(r.averageDailyWage)}</td>
                </tr>
                {monthlyOrdinary > 0 && (
                  <tr>
                    <th>1일 통상임금</th>
                    <td>
                      {won(r.ordinaryDailyWage)}
                      {r.usedOrdinary ? " (적용)" : ""}
                    </td>
                  </tr>
                )}
                <tr>
                  <th>산정 구직급여일액 (60%)</th>
                  <td>{won(r.rawDailyBenefit)}</td>
                </tr>
                <tr>
                  <th>{year}년 법정 하한 · 상한 ({r.appliedDailyHours}시간 기준)</th>
                  <td>
                    하한 {won(r.lowerDaily)} · 상한 {won(r.upperDaily)}
                  </td>
                </tr>
                <tr>
                  <th>최종 1일 구직급여</th>
                  <td>
                    <strong>{won(r.dailyBenefit)}</strong> ({capBadgeText})
                  </td>
                </tr>
                <tr>
                  <th>소정급여일수 ({ageGroup === "under50" ? "만 50세 미만" : "만 50세 이상·장애인"} · {tenureLabel})</th>
                  <td>{r.benefitDays}일</td>
                </tr>
                <tr>
                  <th>1차 실업인정 지급액 (8일분, 대기 7일 제외)</th>
                  <td>{won(r.firstPayment)}</td>
                </tr>
                <tr>
                  <th>2차 이후 지급액 (28일·4주 단위)</th>
                  <td>{won(r.cycle28Payment)}</td>
                </tr>
                <tr>
                  <th>30일 기준 월 환산액</th>
                  <td>{won(r.monthly30)}</td>
                </tr>
                <tr className="total">
                  <th>총 예상 수령액 (세금 공제 없음)</th>
                  <td>{won(r.totalBenefit)}</td>
                </tr>
              </tbody>
            </table>

            {r.capStatus === "lower_override_upper" && (
              <p className="note">
                <Icon name="info" size={16} />
                <span>
                  2027년 최저임금(10,700원) 기준 {r.appliedDailyHours}시간 하한액({won(r.lowerDaily)})이 현행 시행령 제68조 상한액({won(r.upperDaily)})보다 높아, 고용보험법 제46조 제2항에 따라 하한액 <strong>{won(r.lowerDaily)}</strong>이 우선 적용되었습니다. 상한액을 하한액과 연동하는 시행령 개정안(공고 제2026-446호)이 최종 공포·시행되면 상한액이 상향될 수 있습니다.
                </span>
              </p>
            )}

            {r.capStatus === "upper" && (
              <p className="note">
                <Icon name="info" size={16} />
                <span>
                  평균임금의 60%({won(r.rawDailyBenefit)})가 {year}년 1일 상한액({won(r.upperDaily)})을 초과해 상한액으로 계산되었습니다.
                </span>
              </p>
            )}

            {r.capStatus === "lower" && (
              <p className="note">
                <Icon name="info" size={16} />
                <span>
                  평균임금의 60%({won(r.rawDailyBenefit)})가 {year}년 1일 하한액({won(r.lowerDaily)})보다 낮아 최저구직급여일액(하한액)이 적용되었습니다.
                </span>
              </p>
            )}

            {r.usedOrdinary && (
              <p className="note">
                <Icon name="info" size={16} />
                <span>
                  1일 통상임금({won(r.ordinaryDailyWage)})이 1일 평균임금({won(r.averageDailyWage)})보다 높아 고용보험법 제45조 제2항에 따라 통상임금을 기초일액으로 적용했습니다.
                </span>
              </p>
            )}

            <details className="more" style={{ marginTop: 14 }}>
              <summary>회차별 예상 지급 일정 보기 (총 {r.schedule.length}회)</summary>
              <div>
                <table className="result-table">
                  <thead>
                    <tr>
                      <th scope="col">회차</th>
                      <th scope="col">지급일수</th>
                      <td>예상 입금액 (누적)</td>
                    </tr>
                  </thead>
                  <tbody>
                    {r.schedule.map((item) => (
                      <tr key={item.round}>
                        <th>{item.round}차</th>
                        <th>{item.days}일</th>
                        <td>
                          {won(item.amount)} <span className="tiny">({won(item.cumulativeAmount)})</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>

            <details className="more" style={{ marginTop: 10 }}>
              <summary>연령 · 가입기간별 소정급여일수표 보기</summary>
              <div>
                <table className="result-table">
                  <thead>
                    <tr>
                      <th scope="col">가입기간</th>
                      <th scope="col">50세 미만</th>
                      <td>50세 이상 · 장애인</td>
                    </tr>
                  </thead>
                  <tbody>
                    {TENURE_BANDS.map((b) => (
                      <tr key={b.key}>
                        <th>{b.label}</th>
                        <th>
                          {ageGroup === "under50" && tenure === b.key ? (
                            <strong>{BENEFIT_DAYS_TABLE.under50[b.key]}일</strong>
                          ) : (
                            `${BENEFIT_DAYS_TABLE.under50[b.key]}일`
                          )}
                        </th>
                        <td>
                          {ageGroup === "50plusOrDisabled" && tenure === b.key ? (
                            <strong>{BENEFIT_DAYS_TABLE["50plusOrDisabled"][b.key]}일</strong>
                          ) : (
                            `${BENEFIT_DAYS_TABLE["50plusOrDisabled"][b.key]}일`
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>

            <ResultActions
              text={`${year}년 기준 실업급여 1일 ${won(r.dailyBenefit)} × ${r.benefitDays}일 = 총 ${won(r.totalBenefit)} (28일 ${won(r.cycle28Payment)}, 비과세)`}
            />
          </>
        )}
      </div>

      <p className="tiny" style={{ marginTop: 10 }}>
        비자발적 이직 및 이직 전 18개월간 피보험단위기간 180일 이상 충족 시 수급 가능합니다. 실제 지급액은 회사가 제출하는 이직확인서와 관할 고용센터 심사를 거쳐 확정됩니다.
      </p>
    </div>
  );
}
