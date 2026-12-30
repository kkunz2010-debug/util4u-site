"use client";

import { useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { MoneyInput, NumberField, ResultActions, Segmented, num } from "@/components/ui";
import {
  BASE_MAX_MONTHS,
  EXTENDED_MAX_MONTHS,
  PARENTAL_LEAVE_SUMMARY_TABLE,
  type ParentalLeaveMode,
} from "@/data/rates/parental-leave";
import { needsExtensionEligibility, parentalLeaveBenefit } from "@/lib/calc/parental-leave";
import { won } from "@/lib/format";

const MODE_LABELS: Record<ParentalLeaveMode, string> = {
  general: "일반 육아휴직",
  parents66: "6+6 부모육아휴직",
  singleParent: "한부모 특례",
};

export default function ParentalLeaveCalculator() {
  const [mode, setMode] = useState<ParentalLeaveMode>("general");
  const [monthlyOrdinary, setMonthlyOrdinary] = useState(3_500_000);
  const [monthsText, setMonthsText] = useState("12");
  const [extraDaysText, setExtraDaysText] = useState("0");
  const [spouseMonthsText, setSpouseMonthsText] = useState("6");
  const [spouseMonthlyOrdinary, setSpouseMonthlyOrdinary] = useState(3_500_000);

  const months = Math.max(1, Math.min(EXTENDED_MAX_MONTHS, Math.floor(num(monthsText) || 0)));
  const extraDays = Math.max(0, Math.min(29, Math.floor(num(extraDaysText) || 0)));
  const spouseMonths = Math.max(1, Math.min(EXTENDED_MAX_MONTHS, Math.floor(num(spouseMonthsText) || 0)));

  const r = useMemo(
    () =>
      parentalLeaveBenefit({
        mode,
        monthlyOrdinary,
        months,
        extraDays,
        spouseMonths: mode === "parents66" ? spouseMonths : 0,
        spouseMonthlyOrdinary: mode === "parents66" ? spouseMonthlyOrdinary : 0,
      }),
    [mode, monthlyOrdinary, months, extraDays, spouseMonths, spouseMonthlyOrdinary],
  );

  const ready = r.totalBenefit > 0;
  const isExtendedPeriod = needsExtensionEligibility(r.months, r.extraDays);
  const periodLabel = r.extraDays > 0 ? `${r.months}개월 ${r.extraDays}일` : `${r.months}개월`;

  const copyText =
    mode === "parents66" && r.spouse
      ? `6+6 부모육아휴직 급여 (공통 ${r.appliedParents66Months}개월 특례): 본인(${periodLabel}) ${won(r.totalBenefit)} + 배우자(${r.spouse.months}개월) ${won(r.spouse.totalBenefit)} = 부부 합산 ${won(r.coupleTotalBenefit)} (일반 대비 +${won(r.coupleExtraOverGeneral)}, 비과세)`
      : `${MODE_LABELS[mode]} 급여 (${periodLabel}, 월 통상임금 ${won(r.monthlyOrdinary)}): 총 ${won(r.totalBenefit)} (월평균 ${won(r.averageMonthly)}, 비과세·사후지급금 없음)`;

  return (
    <div>
      <div className="field">
        <span className="field-label">육아휴직 급여 유형</span>
        <Segmented
          label="육아휴직 급여 유형"
          value={mode}
          onChange={setMode}
          options={[
            { value: "general", label: "일반 육아휴직" },
            { value: "parents66", label: "6+6 부모함께" },
            { value: "singleParent", label: "한부모 특례" },
          ]}
        />
        <div className="input-help">
          {mode === "general" && "1~3개월 상한 250만 · 4~6개월 상한 200만 · 7개월~ 상한 160만 원 (매월 전액 지급)"}
          {mode === "parents66" && "생후 18개월 이내 자녀, 부모 모두 사용 시 공통 기간(최대 6개월) 월 250만~450만 원 상한"}
          {mode === "singleParent" && "한부모가족 근로자는 1~3개월 월 상한 300만 원 적용, 최대 18개월(1년 6개월) 사용 가능"}
        </div>
      </div>

      <MoneyInput
        id="monthly-ordinary"
        label={mode === "parents66" ? "본인 월 통상임금 (세전)" : "월 통상임금 (세전)"}
        value={monthlyOrdinary}
        onChange={setMonthlyOrdinary}
        quickMode="set"
        quick={[2_000_000, 2_500_000, 3_000_000, 3_500_000, 4_500_000]}
        help="휴직 개시일 기준 기본급과 고정수당 합계를 입력하세요(연장수당·성과급 제외)."
      />

      <NumberField
        id="leave-months"
        label={mode === "parents66" ? "본인 육아휴직 기간" : "육아휴직 기간"}
        value={monthsText}
        onChange={setMonthsText}
        unit="개월"
        decimals={0}
        help="기본 최대 12개월이며, 부모 각 3개월 이상 사용·한부모·장애아동 부모는 최대 18개월까지 가능합니다."
        chips={[
          { label: "3개월", value: "3" },
          { label: "6개월", value: "6" },
          { label: "12개월(1년)", value: "12" },
          { label: "18개월(연장)", value: "18" },
        ]}
      />

      {mode === "parents66" && (
        <>
          <NumberField
            id="spouse-months"
            label="배우자 육아휴직 기간"
            value={spouseMonthsText}
            onChange={setSpouseMonthsText}
            unit="개월"
            decimals={0}
            help="본인과 배우자 중 적은 개월 수(최대 6개월)까지만 6+6 특례 상한이 적용됩니다."
            chips={[
              { label: "3개월", value: "3" },
              { label: "6개월", value: "6" },
              { label: "12개월", value: "12" },
              { label: "18개월", value: "18" },
            ]}
          />
          <MoneyInput
            id="spouse-ordinary"
            label="배우자 월 통상임금 (선택 · 부부 합산용)"
            value={spouseMonthlyOrdinary}
            onChange={setSpouseMonthlyOrdinary}
            quickMode="set"
            quick={[0, 2_500_000, 3_500_000, 4_500_000]}
            help="0원으로 두면 본인 수령액만 계산하고, 금액을 넣으면 배우자 급여와 부부 합산액까지 함께 보여줍니다."
          />
        </>
      )}

      <details className="more">
        <summary>1개월 미만 추가 잔여일수 일할 계산 (선택)</summary>
        <div>
          <NumberField
            id="extra-days"
            label="추가 잔여일수 (0~29일)"
            value={extraDaysText}
            onChange={setExtraDaysText}
            unit="일"
            decimals={0}
            help="예: 3개월 15일 휴직 시 15일을 입력하면 다음 달 기준액의 15/30을 일할 계산합니다(18개월 도달 시 미적용)."
            chips={[
              { label: "0일", value: "0" },
              { label: "10일", value: "10" },
              { label: "15일", value: "15" },
              { label: "20일", value: "20" },
            ]}
          />
        </div>
      </details>

      <div className="result" aria-live="polite">
        {!ready ? (
          <div className="result-sub">월 통상임금과 육아휴직 개월 수를 입력해 주세요.</div>
        ) : (
          <>
            <div className="result-label">
              {mode === "parents66" && r.spouse
                ? `본인 예상 수령액 (${periodLabel} · 비과세)`
                : `총 예상 육아휴직 급여 (${periodLabel} · 비과세)`}
            </div>
            <div className="result-big">{won(r.totalBenefit)}</div>
            <div className="result-sub">
              월평균 <strong>{won(r.averageMonthly)}</strong> · 1개월차 <strong>{won(r.firstMonthAmount)}</strong>
              {r.extraOverGeneral > 0 && (
                <>
                  {" "}
                  · 일반 대비 <strong>+{won(r.extraOverGeneral)}</strong>
                </>
              )}
            </div>

            {mode === "parents66" && r.spouse && (
              <div
                style={{
                  marginTop: 12,
                  padding: "12px 14px",
                  borderRadius: 10,
                  background: "var(--surface-2, rgba(37, 99, 235, 0.06))",
                  border: "1px solid var(--border, #e2e8f0)",
                }}
              >
                <div className="result-label" style={{ marginBottom: 4 }}>
                  부부 합산 예상 수령액 (6+6 공통 {r.appliedParents66Months}개월 적용)
                </div>
                <div style={{ fontSize: "1.35rem", fontWeight: 700 }}>{won(r.coupleTotalBenefit)}</div>
                <div className="tiny" style={{ marginTop: 4 }}>
                  본인 {won(r.totalBenefit)} ({periodLabel}) + 배우자 {won(r.spouse.totalBenefit)} ({r.spouse.months}개월)
                  {r.coupleExtraOverGeneral > 0 ? ` · 일반 대비 부부 합산 +${won(r.coupleExtraOverGeneral)}` : ""}
                </div>
              </div>
            )}

            <table className="result-table">
              <tbody>
                <tr>
                  <th>적용 유형</th>
                  <td>
                    {MODE_LABELS[mode]}
                    {mode === "parents66" ? ` (공통 ${r.appliedParents66Months}개월 특례)` : ""}
                  </td>
                </tr>
                <tr>
                  <th>휴직 기간</th>
                  <td>{periodLabel} (사후지급금 없음 · 매월 100% 지급)</td>
                </tr>
                <tr>
                  <th>본인 월 통상임금</th>
                  <td>{won(r.monthlyOrdinary)}</td>
                </tr>
                <tr>
                  <th>1개월차 예상 입금액</th>
                  <td>{won(r.firstMonthAmount)}</td>
                </tr>
                <tr>
                  <th>월평균 예상 입금액</th>
                  <td>{won(r.averageMonthly)}</td>
                </tr>
                {mode !== "general" && (
                  <tr>
                    <th>일반 육아휴직 대비 추가액 (본인)</th>
                    <td>
                      {r.extraOverGeneral > 0 ? <strong>+{won(r.extraOverGeneral)}</strong> : "차이 없음 (0원)"}
                    </td>
                  </tr>
                )}
                {mode === "parents66" && r.spouse && (
                  <>
                    <tr>
                      <th>배우자 예상 수령액 ({r.spouse.months}개월)</th>
                      <td>
                        {won(r.spouse.totalBenefit)} (월평균 {won(r.spouse.averageMonthly)})
                      </td>
                    </tr>
                    <tr className="total">
                      <th>부부 합산 총 수령액 (비과세)</th>
                      <td>{won(r.coupleTotalBenefit)}</td>
                    </tr>
                  </>
                )}
                {!(mode === "parents66" && r.spouse) && (
                  <tr className="total">
                    <th>총 예상 수령액 (세금 공제 없음)</th>
                    <td>{won(r.totalBenefit)}</td>
                  </tr>
                )}
              </tbody>
            </table>

            {isExtendedPeriod && (
              <p className="note">
                <Icon name="info" size={16} />
                <span>
                  {r.canExtendTo18 ? (
                    <>
                      <strong>1년 6개월(18개월) 연장 요건 충족</strong> —{" "}
                      {mode === "singleParent"
                        ? "한부모 근로자는"
                        : "부모 모두 각 3개월 이상 사용 조건을 채워"}{" "}
                      13~18개월차도 통상임금 80%(월 상한 160만 원)로 계산되었습니다.
                    </>
                  ) : (
                    <>
                      기본 육아휴직은 최대 {BASE_MAX_MONTHS}개월입니다. {periodLabel}을 사용하려면{" "}
                      <strong>부모 모두 각 3개월 이상 육아휴직 사용, 한부모가족, 또는 장애아동 부모</strong> 중 하나에 해당해야 합니다.
                    </>
                  )}
                </span>
              </p>
            )}

            {mode === "parents66" && (
              <p className="note">
                <Icon name="info" size={16} />
                <span>
                  6+6 특례는 부모 공통 사용기간(<strong>{r.appliedParents66Months}개월</strong>)까지만 적용되고 이후 달은 일반 기준으로 전환됩니다.
                  {r.appliedParents66Months <= 2
                    ? " 1~2개월차 6+6 상한(250만 원)은 일반 1~2개월차 상한과 같아, 부모가 각 3개월 이상 쓸 때부터 6+6 추가 혜택이 커집니다."
                    : " 부모가 순차적으로 쓰면 먼저 쓴 사람은 일반 급여를 받은 뒤 배우자 신청 시 차액을 소급 지급받아요."}
                </span>
              </p>
            )}

            <details className="more" style={{ marginTop: 14 }}>
              <summary>본인 월별 예상 지급 내역 보기 ({r.schedule.length}개월)</summary>
              <div>
                <table className="result-table">
                  <thead>
                    <tr>
                      <th scope="col">개월차</th>
                      <th scope="col">적용 기준 (상한)</th>
                      <td>입금액 (누적)</td>
                    </tr>
                  </thead>
                  <tbody>
                    {r.schedule.map((item) => (
                      <tr key={item.month}>
                        <th>{item.isPartial ? `${item.month}개월 (${item.partialDays}일)` : `${item.month}개월차`}</th>
                        <th>
                          {item.ruleLabel} · {Math.round(item.rate * 100)}%{" "}
                          <span className="tiny">
                            ({item.capState === "upper" ? `상한 ${won(item.cap)}` : item.capState === "lower" ? "하한 70만 원" : "비율 적용"})
                          </span>
                        </th>
                        <td>
                          <strong>{won(item.amount)}</strong> <span className="tiny">({won(item.cumulative)})</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>

            {mode === "parents66" && r.spouse && (
              <details className="more" style={{ marginTop: 10 }}>
                <summary>배우자 월별 예상 지급 내역 보기 ({r.spouse.schedule.length}개월)</summary>
                <div>
                  <table className="result-table">
                    <thead>
                      <tr>
                        <th scope="col">개월차</th>
                        <th scope="col">적용 기준</th>
                        <td>입금액 (누적)</td>
                      </tr>
                    </thead>
                    <tbody>
                      {r.spouse.schedule.map((item) => (
                        <tr key={item.month}>
                          <th>{item.month}개월차</th>
                          <th>
                            {item.ruleLabel} · {Math.round(item.rate * 100)}%
                          </th>
                          <td>
                            <strong>{won(item.amount)}</strong> <span className="tiny">({won(item.cumulative)})</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            )}

            <details className="more" style={{ marginTop: 10 }}>
              <summary>일반 · 6+6 · 한부모 월 상한액 비교표 보기</summary>
              <div>
                <table className="result-table">
                  <thead>
                    <tr>
                      <th scope="col">기간</th>
                      <th scope="col">일반</th>
                      <th scope="col">6+6 부모</th>
                      <td>한부모</td>
                    </tr>
                  </thead>
                  <tbody>
                    {PARENTAL_LEAVE_SUMMARY_TABLE.map((row) => (
                      <tr key={row.period}>
                        <th>{row.period}</th>
                        <th>{row.general}</th>
                        <th>{row.parents66}</th>
                        <td>{row.singleParent}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>

            <ResultActions text={copyText} />
          </>
        )}
      </div>

      <p className="tiny" style={{ marginTop: 10 }}>
        휴직 개시일 전 고용보험 피보험단위기간 180일 이상 충족 시 수급 가능합니다. 실제 지급액은 회사가 제출하는 육아휴직 확인서와 관할 고용센터 심사를 거쳐 확정됩니다.
      </p>
    </div>
  );
}
