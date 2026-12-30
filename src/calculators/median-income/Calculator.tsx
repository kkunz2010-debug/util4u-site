"use client";

import { useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { MoneyInput, NumberField, ResultActions, Segmented, Stepper, num } from "@/components/ui";
import {
  COMMON_RATIOS,
  MEDIAN_INCOME_TABLE,
  type MedianIncomeYear,
} from "@/data/rates/median-income";
import {
  calcMedianIncome,
  medianBase100,
  medianThreshold,
  type IncomeInputMode,
} from "@/lib/calc/median-income";
import { comma, won } from "@/lib/format";

type CalcTab = "check" | "lookup";

const QUICK_MONTHLY: Record<number, number[]> = {
  1: [1_000_000, 1_500_000, 2_500_000, 3_500_000],
  2: [2_000_000, 3_000_000, 4_500_000, 6_000_000],
  3: [2_500_000, 4_000_000, 5_700_000, 8_000_000],
  4: [3_000_000, 5_000_000, 7_000_000, 10_000_000],
};

function quickFor(mode: IncomeInputMode, size: number): number[] {
  if (mode === "nhis") {
    return size <= 1
      ? [50_000, 100_000, 150_000, 200_000]
      : [100_000, 180_000, 250_000, 350_000];
  }
  const monthly = QUICK_MONTHLY[Math.min(4, Math.max(1, size))] ?? QUICK_MONTHLY[4];
  return mode === "annual" ? monthly.map((m) => m * 12) : monthly;
}

export default function MedianIncomeCalculator() {
  const [tab, setTab] = useState<CalcTab>("check");
  const [year, setYear] = useState<"2027" | "2026">("2027");
  const [householdSize, setHouseholdSize] = useState(1);
  const [inputMode, setInputMode] = useState<IncomeInputMode>("monthly");
  const [amount, setAmount] = useState(2_500_000);
  const [targetRatioStr, setTargetRatioStr] = useState("100");

  const yearNum: MedianIncomeYear = year === "2026" ? 2026 : 2027;
  const otherYear: MedianIncomeYear = yearNum === 2027 ? 2026 : 2027;

  const handleModeChange = (next: IncomeInputMode) => {
    if (next === inputMode) return;
    if (next === "monthly") setAmount(householdSize <= 1 ? 2_500_000 : 4_500_000);
    else if (next === "annual") setAmount(householdSize <= 1 ? 30_000_000 : 54_000_000);
    else setAmount(householdSize <= 1 ? 90_000 : 160_000);
    setInputMode(next);
  };

  const r = useMemo(
    () => calcMedianIncome({ year: yearNum, householdSize, amount, inputMode }),
    [yearNum, householdSize, amount, inputMode],
  );

  const compare = useMemo(
    () => calcMedianIncome({ year: otherYear, householdSize, amount, inputMode }),
    [otherYear, householdSize, amount, inputMode],
  );

  const targetRatio = Math.max(0, Math.min(500, num(targetRatioStr)));
  const lookupMonthly = medianThreshold(yearNum, householdSize, targetRatio);
  const lookupCompare = medianThreshold(otherYear, householdSize, targetRatio);
  const lookupDiff27 =
    (yearNum === 2027 ? lookupMonthly : lookupCompare) - (yearNum === 2027 ? lookupCompare : lookupMonthly);

  const ratioDelta27 =
    Math.round(((yearNum === 2027 ? r.ratioPct : compare.ratioPct) - (yearNum === 2027 ? compare.ratioPct : r.ratioPct)) * 100) / 100;

  return (
    <div>
      <div className="field">
        <span className="field-label">계산 방식</span>
        <Segmented
          label="계산 방식"
          value={tab}
          onChange={setTab}
          options={[
            { value: "check", label: "내 소득 중위소득 % 확인" },
            { value: "lookup", label: "비율별 기준 금액 찾기" },
          ]}
        />
      </div>

      <div className="field">
        <span className="field-label">적용 연도</span>
        <Segmented
          label="적용 연도"
          value={year}
          onChange={setYear}
          options={[
            { value: "2027", label: "2027년 (+6.70% 인상)" },
            { value: "2026", label: "2026년 기준" },
          ]}
        />
        <div className="input-help">{MEDIAN_INCOME_TABLE[yearNum].notice}</div>
      </div>

      <Stepper
        id="household-size"
        label="가구원 수"
        value={householdSize}
        onChange={setHouseholdSize}
        min={1}
        max={10}
        unit="인 가구"
        help={
          householdSize <= 7
            ? `${year}년 ${householdSize}인 가구 기준 중위소득 100%는 월 ${won(medianBase100(yearNum, householdSize))}입니다.`
            : `8인 이상은 7인 기준에 1명당 ${won(MEDIAN_INCOME_TABLE[yearNum].extraPerPerson)}을 가산합니다.`
        }
      />

      {tab === "check" ? (
        <>
          <div className="field">
            <span className="field-label">소득 입력 방식</span>
            <Segmented
              label="소득 입력 방식"
              value={inputMode}
              onChange={handleModeChange}
              options={[
                { value: "monthly", label: "월 소득" },
                { value: "annual", label: "연봉·연소득" },
                { value: "nhis", label: "직장 건보료 (참고)" },
              ]}
            />
          </div>

          <MoneyInput
            id="income-amount"
            label={
              inputMode === "monthly"
                ? "가구 합산 월 소득 (또는 소득인정액)"
                : inputMode === "annual"
                  ? "가구 합산 세전 연 소득"
                  : "가구 합산 직장 건강보험료 본인부담금 (월)"
            }
            value={amount}
            onChange={setAmount}
            quickMode="set"
            quick={quickFor(inputMode, householdSize)}
            help={
              inputMode === "monthly"
                ? "세전 월 소득 합계를 입력하세요. 기초생활보장·한부모가족 심사는 재산 환산액을 합친 소득인정액 기준입니다."
                : inputMode === "annual"
                  ? "연 소득을 12로 나누어 월 기준 중위소득과 비교합니다."
                  : "노인장기요양보험료를 제외한 순수 건강보험료 본인부담금을 입력하세요(직장 요율 3.595% 역산 참고)."
            }
          />

          <div className="result" aria-live="polite">
            <div className="result-label">
              {year}년 {householdSize}인 가구 기준 중위소득 비율
            </div>
            <div className="result-big">{r.ratioPct.toFixed(1)}%</div>
            <div className="result-sub">
              환산 월 소득 <strong>{won(r.monthlyIncome)}</strong> ÷ 기준 중위소득 100%{" "}
              <strong>{won(r.base100)}</strong>
              {r.strictestEligible ? (
                <>
                  {" "}
                  · <strong>{r.strictestEligible.spec.name}</strong> 기준 이하
                </>
              ) : (
                <> · 주요 복지 기준(200%) 초과</>
              )}
            </div>

            {amount > 0 && ratioDelta27 < 0 && (
              <p className="note">
                <Icon name="info" size={16} />
                <span>
                  {yearNum === 2027 ? (
                    <>
                      2027년 기준 중위소득이 6.70% 오르면서 같은 소득 기준 비율이 2026년(
                      <strong>{compare.ratioPct.toFixed(1)}%</strong>)보다{" "}
                      <strong>{Math.abs(ratioDelta27).toFixed(2)}%p</strong> 낮아졌습니다.
                    </>
                  ) : (
                    <>
                      같은 소득으로 <strong>2027년 기준</strong>을 적용하면 비율이{" "}
                      <strong>{compare.ratioPct.toFixed(1)}%</strong>로{" "}
                      <strong>{Math.abs(ratioDelta27).toFixed(2)}%p</strong> 낮아져 지원 문턱이 넓어집니다.
                    </>
                  )}
                </span>
              </p>
            )}

            {inputMode === "nhis" && amount > 0 && (
              <p className="note">
                <Icon name="info" size={16} />
                <span>
                  직장가입자 본인부담 요율(3.595%)로 역산한 추정 월 보수월액은 <strong>{won(r.monthlyIncome)}</strong>
                  입니다. 지역가입자·혼합가구 및 개별 사업의 공식 건강보험료 기준표와 차이가 있을 수 있습니다.
                </span>
              </p>
            )}

            <table className="result-table">
              <thead>
                <tr>
                  <th scope="col">주요 복지사업 (기준 비율)</th>
                  <th scope="col">월 기준액</th>
                  <td>판정 (여유·초과)</td>
                </tr>
              </thead>
              <tbody>
                {r.programs.map((p) => (
                  <tr key={p.spec.id} className={p.spec.id === r.strictestEligible?.spec.id ? "total" : undefined}>
                    <th>
                      {p.spec.name} ({p.spec.ratioPct}%)
                    </th>
                    <th>{won(p.threshold)}</th>
                    <td>
                      {p.eligible ? (
                        <strong>충족 (여유 {won(p.margin)})</strong>
                      ) : (
                        <>초과 (+{won(Math.abs(p.margin))})</>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {r.programs[0]?.eligible && r.programs[0].estimatedBenefit !== null && (
              <p className="note">
                <Icon name="info" size={16} />
                <span>
                  생계급여 선정기준(32%, {won(r.programs[0].threshold)}) 이하입니다. 입력한 금액이 실제 소득인정액이라면
                  월 예상 생계급여(차액 지급)는 <strong>{won(r.programs[0].estimatedBenefit)}</strong>입니다.
                </span>
              </p>
            )}

            <details className="more" style={{ marginTop: 14 }}>
              <summary>{year}년 1~8인 가구 기준 중위소득 100% 및 4대 급여 전체표</summary>
              <div>
                <table className="result-table">
                  <thead>
                    <tr>
                      <th scope="col">가구</th>
                      <th scope="col">100% (중위소득)</th>
                      <td>생계 32% / 교육 50%</td>
                    </tr>
                  </thead>
                  <tbody>
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((sz) => (
                      <tr key={sz}>
                        <th>{sz === householdSize ? <strong>{sz}인</strong> : `${sz}인`}</th>
                        <th>{won(medianBase100(yearNum, sz))}</th>
                        <td>
                          {comma(medianThreshold(yearNum, sz, 32))} / {comma(medianThreshold(yearNum, sz, 50))}원
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>

            <ResultActions
              text={`${year}년 ${householdSize}인 가구 월 ${won(r.monthlyIncome)} → 기준 중위소득 ${r.ratioPct.toFixed(1)}% (100% 기준 ${won(r.base100)})`}
            />
          </div>
        </>
      ) : (
        <>
          <NumberField
            id="target-ratio"
            label="조회할 기준 중위소득 비율"
            value={targetRatioStr}
            onChange={setTargetRatioStr}
            unit="%"
            decimals={1}
            chips={COMMON_RATIOS.map((pct) => ({ label: `${pct}%`, value: String(pct) }))}
            help="복지사업 공고에 적힌 비율(예: 32%, 50%, 66%, 120%, 150%, 200%)을 고르거나 직접 입력하세요."
          />

          <div className="result" aria-live="polite">
            <div className="result-label">
              {year}년 {householdSize}인 가구 기준 중위소득 {targetRatio}%
            </div>
            <div className="result-big">월 {won(lookupMonthly)}</div>
            <div className="result-sub">
              연 환산 <strong>{won(lookupMonthly * 12)}</strong> · 100% 기준{" "}
              <strong>{won(medianBase100(yearNum, householdSize))}</strong>
            </div>

            {lookupDiff27 > 0 && (
              <p className="note">
                <Icon name="info" size={16} />
                <span>
                  2026년 기준({won(yearNum === 2027 ? lookupCompare : lookupMonthly)})보다 2027년 기준(
                  {won(yearNum === 2027 ? lookupMonthly : lookupCompare)})이 월 <strong>+{won(lookupDiff27)}</strong>{" "}
                  높습니다.
                </span>
              </p>
            )}

            <table className="result-table">
              <thead>
                <tr>
                  <th scope="col">가구원 수</th>
                  <th scope="col">2026년 ({targetRatio}%)</th>
                  <td>2027년 ({targetRatio}%)</td>
                </tr>
              </thead>
              <tbody>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((sz) => {
                  const v26 = medianThreshold(2026, sz, targetRatio);
                  const v27 = medianThreshold(2027, sz, targetRatio);
                  return (
                    <tr key={sz} className={sz === householdSize ? "total" : undefined}>
                      <th>{sz}인 가구</th>
                      <th>{won(v26)}</th>
                      <td>
                        <strong>{won(v27)}</strong>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <ResultActions
              text={`${year}년 ${householdSize}인 가구 기준 중위소득 ${targetRatio}% = 월 ${won(lookupMonthly)} (연 ${won(lookupMonthly * 12)})`}
            />
          </div>
        </>
      )}

      <p className="tiny" style={{ marginTop: 10 }}>
        보건복지부 고시(2026년 제2025-135호 · 2027년 제2026-157호) 기준 참고용 계산입니다. 실제 복지 수급 자격은 소득인정액·재산·부양의무자 기준에 따라 관할 기관에서 최종 판정합니다.
      </p>
    </div>
  );
}
