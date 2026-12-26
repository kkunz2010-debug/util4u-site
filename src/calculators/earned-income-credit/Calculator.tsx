"use client";

import { useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { MoneyInput, ResultActions, Segmented, Stepper } from "@/components/ui";
import {
  EITC_RULES,
  HOUSEHOLD_OPTIONS,
  type CreditYear,
  type HouseholdType,
} from "@/data/rates/earned-income-credit";
import { earnedIncomeCredit, type EitcPhase } from "@/lib/calc/earned-income-credit";
import { comma, won } from "@/lib/format";

const PHASE_LABEL: Record<EitcPhase, string> = {
  none: "해당 없음",
  increasing: "점증 구간",
  plateau: "평탄 구간 (최대 지급)",
  decreasing: "점감 구간",
};

const manWon = (n: number) => `${comma(Math.round(n / 10_000))}만 원`;

export default function EarnedIncomeCreditCalculator() {
  const [year, setYear] = useState<"2026" | "2027">("2026");
  const [household, setHousehold] = useState<HouseholdType>("single");
  const [earnedIncome, setEarnedIncome] = useState(14_000_000);
  const [childrenCount, setChildrenCount] = useState(0);
  const [assets, setAssets] = useState(80_000_000);
  const [otherIncome, setOtherIncome] = useState(0);
  const [appTiming, setAppTiming] = useState<"regular" | "late">("regular");
  const [childTaxCreditUsed, setChildTaxCreditUsed] = useState(0);

  const yearNum: CreditYear = year === "2027" ? 2027 : 2026;
  const isLate = appTiming === "late";
  const effectiveChildren = household === "single" ? 0 : childrenCount;

  const r = useMemo(
    () =>
      earnedIncomeCredit({
        year: yearNum,
        household,
        earnedIncome,
        otherIncome,
        childrenCount: effectiveChildren,
        assets,
        isLateApplication: isLate,
        childTaxCreditUsed,
      }),
    [yearNum, household, earnedIncome, otherIncome, effectiveChildren, assets, isLate, childTaxCreditUsed],
  );

  const otherYear: CreditYear = yearNum === 2026 ? 2027 : 2026;
  const compare = useMemo(
    () =>
      earnedIncomeCredit({
        year: otherYear,
        household,
        earnedIncome,
        otherIncome,
        childrenCount: effectiveChildren,
        assets,
        isLateApplication: isLate,
        childTaxCreditUsed,
      }),
    [otherYear, household, earnedIncome, otherIncome, effectiveChildren, assets, isLate, childTaxCreditUsed],
  );

  const selectedHousehold = HOUSEHOLD_OPTIONS.find((h) => h.value === household)!;
  const rule = EITC_RULES[yearNum][household];
  const anyEligible = r.eitc.eligible || r.ctc.eligible;
  const diffTo2027 = (yearNum === 2026 ? compare.eitc.finalAmount : r.eitc.finalAmount) - (yearNum === 2026 ? r.eitc.finalAmount : compare.eitc.finalAmount);

  const handleHouseholdChange = (next: HouseholdType) => {
    setHousehold(next);
    if (next === "single") {
      setChildrenCount(0);
    }
  };

  return (
    <div>
      <div className="field">
        <span className="field-label">귀속 연도 기준</span>
        <Segmented
          label="귀속 연도 기준"
          value={year}
          onChange={setYear}
          options={[
            { value: "2026", label: "2026년 귀속 (2027년 5월 신청)" },
            { value: "2027", label: "2027년 귀속 (개정 확대)" },
          ]}
        />
        <div className="input-help">
          2027년 5월 정기신청은 2026년 귀속 기준을 적용합니다. 2027년 귀속 확대 기준은 2027년 소득(2027년 9월 반기·2028년 5월 정기신청)부터 반영됩니다.
        </div>
      </div>

      <div className="field">
        <span className="field-label">가구 유형</span>
        <Segmented
          label="가구 유형"
          value={household}
          onChange={handleHouseholdChange}
          options={HOUSEHOLD_OPTIONS.map((h) => ({ value: h.value, label: h.label }))}
        />
        <div className="input-help">{selectedHousehold.desc}</div>
      </div>

      <MoneyInput
        id="earned-income"
        label={household === "single" ? "연간 총급여액 등 (근로·사업·종교인소득)" : "부부 합산 연간 총급여액 등 (근로·사업·종교인소득)"}
        value={earnedIncome}
        onChange={setEarnedIncome}
        quickMode="set"
        quick={
          household === "single"
            ? [8_000_000, 14_000_000, 18_000_000, 22_000_000, 25_000_000]
            : household === "singleEarner"
              ? [12_000_000, 20_000_000, 28_000_000, 35_000_000, 50_000_000]
              : [15_000_000, 25_000_000, 35_000_000, 45_000_000, 60_000_000]
        }
        help={`세전 연봉(근로소득) 또는 사업소득(수입금액 × 업종별 조정률) 합계를 입력하세요. ${year}년 ${selectedHousehold.label} 근로장려금 상한은 ${manWon(rule.incomeLimit)} 미만입니다.`}
      />

      {household !== "single" ? (
        <Stepper
          id="children-count"
          label="만 18세 미만 부양자녀 수"
          value={childrenCount}
          onChange={setChildrenCount}
          min={0}
          max={10}
          unit="명"
          help="중증장애인 자녀는 연령 제한 없이 포함됩니다. 부양자녀가 1명 이상이면 자녀장려금(총소득 7,000만 원 미만)을 함께 계산합니다."
        />
      ) : (
        <div className="field">
          <div className="input-help">
            만 18세 미만 부양자녀가 있다면 단독 가구가 아니라 홑벌이 또는 맞벌이 가구에 해당합니다.
          </div>
        </div>
      )}

      <MoneyInput
        id="assets"
        label="가구원 합산 재산 합계액 (부채 미차감)"
        value={assets}
        onChange={setAssets}
        quickMode="set"
        quick={[50_000_000, 120_000_000, 170_000_000, 200_000_000, 240_000_000]}
        help="주택·토지·전세보증금·자동차·예금 등을 합산하되 대출 등 부채는 빼지 않습니다. 1억 7,000만 원 이상은 50% 감액, 2억 4,000만 원 이상은 제외됩니다."
      />

      <details className="more">
        <summary>이자·기타소득 · 기한 후 신청 · 자녀세액공제 차감 (선택)</summary>
        <div>
          <MoneyInput
            id="other-income"
            label="이자 · 배당 · 연금 · 기타소득 합계"
            value={otherIncome}
            onChange={setOtherIncome}
            quickMode="set"
            quick={[0, 1_000_000, 3_000_000, 5_000_000]}
            help="장려금 액수 계산에는 들어가지 않지만, 연간 총소득 상한선(자격 판정)에는 합산됩니다."
          />

          <div className="field">
            <span className="field-label">신청 시기</span>
            <Segmented
              label="신청 시기"
              value={appTiming}
              onChange={setAppTiming}
              options={[
                { value: "regular", label: "정기·반기 신청 (감액 없음)" },
                { value: "late", label: "기한 후 신청 (5% 감액)" },
              ]}
            />
          </div>

          {household !== "single" && childrenCount > 0 && (
            <MoneyInput
              id="child-tax-credit"
              label="연말정산 · 종합소득세 자녀세액공제 수령액"
              value={childTaxCreditUsed}
              onChange={setChildTaxCreditUsed}
              quickMode="set"
              quick={[0, 250_000, 550_000, 950_000]}
              help="이미 공제받은 자녀세액공제액이 있으면 자녀장려금에서 그만큼 차감됩니다(조세특례제한법 제100조의29 제2항)."
            />
          )}
        </div>
      </details>

      <div className="result" aria-live="polite">
        {earnedIncome <= 0 ? (
          <div className="result-sub">연간 총급여액 등(근로·사업·종교인소득)을 입력해 주세요.</div>
        ) : (
          <>
            <div className="result-label">
              {year}년 귀속 예상 장려금 합계 ({selectedHousehold.label}
              {effectiveChildren > 0 ? ` · 자녀 ${effectiveChildren}명` : ""})
            </div>
            <div className="result-big">{anyEligible ? won(r.totalFinal) : "지급 대상 아님"}</div>
            <div className="result-sub">
              근로장려금 <strong>{won(r.eitc.finalAmount)}</strong>
              {household !== "single" && (
                <>
                  {" "}
                  · 자녀장려금 <strong>{won(r.ctc.finalAmount)}</strong>
                </>
              )}
            </div>

            {r.dualEarnerUnderMin && (
              <p className="note">
                <Icon name="info" size={16} />
                <span>
                  맞벌이 가구는 부부 각자의 총급여액 등이 300만 원 이상(합산 600만 원 이상)이어야 합니다. 한쪽 소득이 300만 원 미만이라면{" "}
                  <button
                    type="button"
                    className="chip"
                    style={{ display: "inline-flex", marginLeft: 4, verticalAlign: "baseline" }}
                    onClick={() => setHousehold("singleEarner")}
                  >
                    홑벌이 가구로 전환
                  </button>
                  해서 계산하세요.
                </span>
              </p>
            )}

            <table className="result-table">
              <tbody>
                <tr>
                  <th>자격 판정 연간 총소득</th>
                  <td>
                    {won(r.totalIncome)} (기준 {manWon(r.eitc.incomeLimit)} 미만)
                  </td>
                </tr>
                <tr>
                  <th>재산 요건 ({won(r.assets)})</th>
                  <td>
                    {r.assetStatus === "full"
                      ? "1억 7,000만 원 미만 (100% 지급)"
                      : r.assetStatus === "half"
                        ? "1억 7,000만~2억 4,000만 원 미만 (50% 감액)"
                        : "2억 4,000만 원 이상 (지급 제외)"}
                  </td>
                </tr>
                <tr>
                  <th>근로장려금 산정 구간</th>
                  <td>
                    {r.eitc.eligible
                      ? `${PHASE_LABEL[r.eitc.phase]} (최대 ${manWon(r.eitc.maxAmount)})`
                      : r.eitc.ineligibleReason}
                  </td>
                </tr>
                {r.eitc.eligible && (
                  <>
                    <tr>
                      <th>근로장려금 기본 산정액</th>
                      <td>{won(r.eitc.afterMinRule)}</td>
                    </tr>
                    {(r.assetStatus === "half" || isLate) && (
                      <tr>
                        <th>근로장려금 감액 후 최종</th>
                        <td>
                          <strong>{won(r.eitc.finalAmount)}</strong>
                        </td>
                      </tr>
                    )}
                  </>
                )}

                {household !== "single" && (
                  <>
                    <tr>
                      <th>자녀장려금 ({effectiveChildren}명)</th>
                      <td>
                        {r.ctc.eligible
                          ? `${won(r.ctc.perChildAmount)} × ${effectiveChildren}명 = ${won(r.ctc.rawAmount)}`
                          : r.ctc.ineligibleReason}
                      </td>
                    </tr>
                    {r.ctc.eligible && r.ctc.childTaxCreditDeducted > 0 && (
                      <tr>
                        <th>자녀세액공제 중복 차감</th>
                        <td>−{won(r.ctc.childTaxCreditDeducted)}</td>
                      </tr>
                    )}
                    {r.ctc.eligible && (r.assetStatus === "half" || isLate || r.ctc.childTaxCreditDeducted > 0) && (
                      <tr>
                        <th>자녀장려금 최종 예상액</th>
                        <td>
                          <strong>{won(r.ctc.finalAmount)}</strong>
                        </td>
                      </tr>
                    )}
                  </>
                )}

                <tr className="total">
                  <th>최종 예상 수령액 합계</th>
                  <td>{won(r.totalFinal)}</td>
                </tr>
              </tbody>
            </table>

            {diffTo2027 > 0 && r.assetStatus !== "ineligible" && !r.dualEarnerUnderMin && (
              <p className="note">
                <Icon name="info" size={16} />
                <span>
                  {yearNum === 2026 ? (
                    <>
                      같은 소득·재산 조건으로 <strong>2027년 귀속(개정 기준)</strong>을 적용하면 근로장려금이{" "}
                      <strong>{won(compare.eitc.finalAmount)}</strong>으로 2026년 귀속보다 <strong>+{won(diffTo2027)}</strong>{" "}
                      늘어납니다.
                    </>
                  ) : (
                    <>
                      종전 <strong>2026년 귀속 기준</strong>({won(compare.eitc.finalAmount)})보다 개정 확대로 근로장려금이{" "}
                      <strong>+{won(diffTo2027)}</strong> 늘어났습니다. 2027년 5월 정기신청은 2026년 귀속 기준으로 지급됩니다.
                    </>
                  )}
                </span>
              </p>
            )}

            {r.assetStatus === "half" && anyEligible && (
              <p className="note">
                <Icon name="info" size={16} />
                <span>
                  가구원 합산 재산({won(r.assets)})이 1억 7,000만 원 이상 2억 4,000만 원 미만 구간에 해당해 산정액의 50%가 감액되었습니다.
                </span>
              </p>
            )}

            <details className="more" style={{ marginTop: 14 }}>
              <summary>2026년 귀속 vs 2027년 귀속 근로장려금 기준 비교표</summary>
              <div>
                <table className="result-table">
                  <thead>
                    <tr>
                      <th scope="col">가구 유형</th>
                      <th scope="col">2026년 귀속 (상한 · 최대)</th>
                      <td>2027년 귀속 개정 (상한 · 최대)</td>
                    </tr>
                  </thead>
                  <tbody>
                    {(["single", "singleEarner", "dualEarner"] as const).map((h) => {
                      const label = HOUSEHOLD_OPTIONS.find((o) => o.value === h)!.label;
                      const b26 = EITC_RULES[2026][h];
                      const b27 = EITC_RULES[2027][h];
                      return (
                        <tr key={h}>
                          <th>{h === household ? <strong>{label}</strong> : label}</th>
                          <th>
                            {manWon(b26.incomeLimit)} · {manWon(b26.maxAmount)}
                          </th>
                          <td>
                            {manWon(b27.incomeLimit)} · <strong>{manWon(b27.maxAmount)}</strong>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </details>

            <ResultActions
              text={`${year}년 귀속 ${selectedHousehold.label} 근로·자녀장려금 예상 합계 ${won(r.totalFinal)} (근로 ${won(r.eitc.finalAmount)} / 자녀 ${won(r.ctc.finalAmount)}, 총급여 ${won(r.earnedIncome)} · 재산 ${won(r.assets)})`}
            />
          </>
        )}
      </div>

      <p className="tiny" style={{ marginTop: 10 }}>
        조세특례제한법 제100조의5·제100조의29 산정식 기준 참고용 계산입니다. 실제 지급액은 국세청 산정표(구간 중위값)와 체납세액 충당 여부에 따라 일부 차이가 날 수 있습니다.
      </p>
    </div>
  );
}
