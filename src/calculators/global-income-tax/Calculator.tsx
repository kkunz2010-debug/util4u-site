"use client";

import { useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { MoneyInput, NumberField, ResultActions, Segmented, Stepper, num } from "@/components/ui";
import {
  GLOBAL_TAX_BRACKETS,
  SIMPLE_EXPENSE_PRESETS,
} from "@/data/rates/global-income-tax";
import {
  DEFAULT_GLOBAL_TAX_INPUT,
  globalIncomeTax,
  type GlobalIncomeTaxInput,
  type IncomeMode,
  type PrepaidMode,
  type StandardCreditMode,
} from "@/lib/calc/global-income-tax";
import { comma, won } from "@/lib/format";

const REVENUE_QUICK = [20_000_000, 36_000_000, 50_000_000, 80_000_000];

export default function GlobalIncomeTaxCalculator() {
  const [f, setF] = useState<GlobalIncomeTaxInput>(DEFAULT_GLOBAL_TAX_INPUT);
  const [customRateStr, setCustomRateStr] = useState("64.1");

  const set = <K extends keyof GlobalIncomeTaxInput>(k: K) => (v: GlobalIncomeTaxInput[K]) =>
    setF((p) => ({ ...p, [k]: v }));

  const handleModeChange = (next: IncomeMode) => {
    setF((p) => {
      const nextPrepaid: PrepaidMode =
        next === "direct" && (p.prepaidMode === "auto33" || p.prepaidMode === "auto22")
          ? "none"
          : p.prepaidMode;
      return { ...p, mode: next, prepaidMode: nextPrepaid };
    });
  };

  const handleCustomRate = (v: string) => {
    setCustomRateStr(v);
    setF((p) => ({ ...p, customExpenseRatePct: Math.min(100, Math.max(0, num(v))) }));
  };

  const r = useMemo(() => globalIncomeTax(f), [f]);

  const compare22 = useMemo(
    () =>
      f.mode !== "direct" && (f.prepaidMode === "auto33" || f.prepaidMode === "auto22")
        ? globalIncomeTax({
            ...f,
            prepaidMode: f.prepaidMode === "auto33" ? "auto22" : "auto33",
          })
        : null,
    [f],
  );

  const selectedPreset = SIMPLE_EXPENSE_PRESETS.find((p) => p.code === f.presetCode);
  const isRefund = f.prepaidMode !== "none" && r.totalPayable < 0;
  const isAdditional = f.prepaidMode !== "none" && r.totalPayable > 0;

  const prepaidOptions: { value: PrepaidMode; label: string }[] =
    f.mode === "direct"
      ? [
          { value: "none", label: "없음" },
          { value: "manual", label: "직접 입력" },
        ]
      : [
          { value: "auto33", label: "3.3% (2026)" },
          { value: "auto22", label: "2.2% (2027)" },
          { value: "manual", label: "직접 입력" },
          { value: "none", label: "없음" },
        ];

  const copySummary =
    f.prepaidMode === "none"
      ? `종합소득금액 ${won(r.totalIncome)} · 과세표준 ${won(r.taxBase)} → 총 결정세액 ${won(r.totalFinalTax)} (소득세 ${won(r.finalIncomeTax)} + 지방소득세 ${won(r.localIncomeTax)})`
      : `종합소득금액 ${won(r.totalIncome)} → 총 결정세액 ${won(r.totalFinalTax)} / 기납부 ${won(r.totalPaidTax)} → ${
          r.totalPayable < 0
            ? `${won(-r.totalPayable)} 환급`
            : r.totalPayable > 0
              ? `${won(r.totalPayable)} 추가 납부`
              : "정산액 0원"
        }`;

  return (
    <div>
      <div className="field">
        <span className="field-label">소득 산출 방식</span>
        <Segmented
          label="소득 산출 방식"
          value={f.mode}
          onChange={handleModeChange}
          options={[
            { value: "simpleRate", label: "단순경비율 (프리랜서)" },
            { value: "actual", label: "장부 (실제 경비)" },
            { value: "direct", label: "소득금액 직접 입력" },
          ]}
        />
      </div>

      {f.mode !== "direct" ? (
        <>
          <MoneyInput
            id="gross-revenue"
            label="연간 총수입금액 (매출 · 계약금액 합계)"
            value={f.grossRevenue}
            onChange={set("grossRevenue")}
            quickMode="set"
            quick={REVENUE_QUICK}
            help="3.3% 또는 2.2%를 떼기 전 세전 계약금액(연 매출) 합계를 입력하세요."
          />

          {f.mode === "simpleRate" ? (
            <>
              <div className="field">
                <label className="field-label" htmlFor="preset-code">
                  업종 단순경비율 선택
                </label>
                <select
                  id="preset-code"
                  className="input"
                  style={{ fontSize: 16 }}
                  value={f.presetCode}
                  onChange={(e) => set("presetCode")(e.target.value)}
                >
                  {SIMPLE_EXPENSE_PRESETS.map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.label} — 기본 {(p.baseRate * 100).toFixed(1)}% / 4천 초과{" "}
                      {(p.excessRate * 100).toFixed(1)}%
                    </option>
                  ))}
                  <option value="custom">직접 경비율(%) 입력</option>
                </select>
                {selectedPreset && (
                  <div className="input-help">
                    연 수입 4,000만 원까지 {(selectedPreset.baseRate * 100).toFixed(1)}%, 초과분은{" "}
                    {(selectedPreset.excessRate * 100).toFixed(1)}%를 적용해 필요경비{" "}
                    <strong>{won(r.expense)}</strong>을 계산했습니다.
                  </div>
                )}
              </div>

              {f.presetCode === "custom" && (
                <NumberField
                  id="custom-expense-rate"
                  label="적용 경비율"
                  value={customRateStr}
                  onChange={handleCustomRate}
                  unit="%"
                  decimals={1}
                  chips={[
                    { label: "50%", value: "50" },
                    { label: "60%", value: "60" },
                    { label: "64.1%", value: "64.1" },
                    { label: "70%", value: "70" },
                    { label: "80%", value: "80" },
                  ]}
                  help="홈택스 '기준·단순경비율 조회'에서 확인한 본인 업종 경비율을 입력하세요."
                />
              )}
            </>
          ) : (
            <>
              <MoneyInput
                id="actual-expense"
                label="연간 실제 필요경비 (인건비·임차료·재료비·지역 건보료 등)"
                value={f.actualExpense}
                onChange={set("actualExpense")}
                quickMode="set"
                quick={[10_000_000, 18_000_000, 30_000_000, 50_000_000]}
                help="세금계산서·카드영수증·현금영수증 등 증빙이 있는 사업 지출과 지역가입자 건강보험료를 합산하세요."
              />
              <label className="check" style={{ marginTop: 0, marginBottom: 16 }}>
                <input
                  type="checkbox"
                  checked={f.bookkeeping}
                  onChange={(e) => set("bookkeeping")(e.target.checked)}
                />
                간편장부대상자 복식부기 기장세액공제 적용 (산출세액 20%, 한도 100만 원)
              </label>
            </>
          )}
        </>
      ) : (
        <MoneyInput
          id="direct-income"
          label="사업소득금액 (총수입금액 − 필요경비)"
          value={f.directIncome}
          onChange={set("directIncome")}
          quickMode="set"
          quick={[15_000_000, 30_000_000, 50_000_000, 100_000_000]}
          help="이미 필요경비를 뺀 순수 사업소득금액을 입력하세요."
        />
      )}

      <div className="field">
        <span className="field-label">기납부세액 (미리 낸 원천징수·중간예납 세액)</span>
        <Segmented
          label="기납부세액 방식"
          value={f.prepaidMode}
          onChange={set("prepaidMode")}
          options={prepaidOptions}
        />
        {f.prepaidMode === "auto33" && (
          <div className="input-help">
            2026년 지급분 프리랜서 원천징수 3.3% 자동 계산: 소득세 {won(r.paidIncomeTax)} + 지방소득세{" "}
            {won(r.paidLocalTax)}
          </div>
        )}
        {f.prepaidMode === "auto22" && (
          <div className="input-help">
            2027년 1월 이후 지급분 원천징수 2.2% 자동 계산: 소득세 {won(r.paidIncomeTax)} + 지방소득세{" "}
            {won(r.paidLocalTax)}
          </div>
        )}
      </div>

      {f.prepaidMode === "manual" && (
        <MoneyInput
          id="manual-paid-tax"
          label="기납부 소득세 합계 (지방소득세 제외)"
          value={f.manualPaidIncomeTax}
          onChange={set("manualPaidIncomeTax")}
          help="원천징수된 소득세·11월 중간예납세액·근로소득 결정세액 합계를 입력하세요. 지방소득세 10%는 자동 반영됩니다."
        />
      )}

      <details className="more" open>
        <summary>인적공제 · 국민연금 · 노란우산 · 합산 소득</summary>
        <div>
          <Stepper
            id="dependents"
            label="기본공제 대상자 수 (본인 포함)"
            value={f.dependents}
            onChange={(n) =>
              setF((p) => ({
                ...p,
                dependents: n,
                seniors: Math.min(p.seniors, n),
                disabled: Math.min(p.disabled, n),
              }))
            }
            min={1}
            max={15}
            unit="명"
            help="본인과 연간 소득금액 100만 원 이하(근로소득만 있으면 총급여 500만 원 이하) 부양가족 1인당 150만 원 공제됩니다."
          />
          <div className="field-row">
            <Stepper
              id="seniors"
              label="경로우대 (만 70세 이상)"
              value={f.seniors}
              onChange={set("seniors")}
              max={f.dependents}
              unit="명"
            />
            <Stepper
              id="disabled"
              label="장애인 (본인 포함)"
              value={f.disabled}
              onChange={set("disabled")}
              max={f.dependents}
              unit="명"
            />
          </div>
          <div className="field">
            <span className="field-label">추가 인적공제</span>
            <Segmented
              label="추가 인적공제"
              value={f.single}
              onChange={set("single")}
              options={[
                { value: "none", label: "없음" },
                { value: "parent", label: "한부모 (100만)" },
                { value: "woman", label: "부녀자 (50만)" },
              ]}
            />
            {f.single === "woman" && (
              <div className="input-help">
                종합소득금액 3,000만 원 이하일 때 적용됩니다. 현재 종합소득금액은 {won(r.totalIncome)}입니다.
              </div>
            )}
          </div>
          <MoneyInput
            id="national-pension"
            label="국민연금 연간 납입액 (전액 소득공제)"
            value={f.nationalPension}
            onChange={set("nationalPension")}
            quickMode="set"
            quick={[1_200_000, 2_400_000, 3_600_000, 4_800_000]}
          />
          <MoneyInput
            id="yellow-umbrella"
            label="노란우산공제 연간 납입액"
            value={f.yellowUmbrella}
            onChange={set("yellowUmbrella")}
            quickMode="set"
            quick={[2_000_000, 4_000_000, 5_000_000, 6_000_000]}
            help={`현재 사업소득금액(${won(r.businessIncome)}) 기준 최대 공제 한도는 연 ${won(r.yellowUmbrellaCap)}입니다(조세특례제한법 제86조의3).`}
          />
          <MoneyInput
            id="other-income"
            label="합산할 다른 종합소득금액 (직장인 겸업 · 임대 · 기타소득)"
            value={f.otherIncome}
            onChange={set("otherIncome")}
            help="근로소득이 함께 있다면 연봉이 아니라 원천징수영수증의 '근로소득금액(총급여 − 근로소득공제)'을 입력하세요."
          />
          <MoneyInput
            id="other-deduction"
            label="기타 소득공제"
            value={f.otherDeduction}
            onChange={set("otherDeduction")}
          />
        </div>
      </details>

      <details className="more">
        <summary>세액공제 (자녀 · 연금저축·IRP · 표준 · 전자신고)</summary>
        <div>
          <Stepper
            id="credit-kids"
            label="자녀세액공제 대상 자녀 수"
            value={f.creditKids}
            onChange={set("creditKids")}
            max={10}
            unit="명"
            help="1명 25만 원, 2명 55만 원, 3명째부터 1명당 40만 원 공제됩니다(2026년 귀속 기준 2016년 이전 출생)."
          />
          <MoneyInput
            id="pension-savings"
            label="연금저축 납입액 (연 600만 원 한도)"
            value={f.pensionSavings}
            onChange={set("pensionSavings")}
            quickMode="set"
            quick={[3_000_000, 6_000_000]}
          />
          <MoneyInput
            id="irp"
            label="퇴직연금(IRP) 본인 납입액 (연금저축 합산 900만 원 한도)"
            value={f.irp}
            onChange={set("irp")}
            quickMode="set"
            quick={[3_000_000, 9_000_000]}
            help={`종합소득금액 4,500만 원 이하는 15%, 초과는 12%가 적용됩니다(현재 ${r.totalIncome <= 45_000_000 ? "15%" : "12%"}).`}
          />
          <div className="field">
            <span className="field-label">표준세액공제</span>
            <Segmented<StandardCreditMode>
              label="표준세액공제"
              value={f.standardCredit}
              onChange={set("standardCredit")}
              options={[
                { value: "business", label: "사업자 (7만 원)" },
                { value: "wage", label: "근로 합산 (13만 원)" },
                { value: "none", label: "미적용" },
              ]}
            />
          </div>
          <label className="check" style={{ marginTop: 0, marginBottom: 16 }}>
            <input
              type="checkbox"
              checked={f.eFiling}
              onChange={(e) => set("eFiling")(e.target.checked)}
            />
            홈택스 직접 전자신고 세액공제 적용 (2만 원)
          </label>
        </div>
      </details>

      <div className="result" aria-live="polite">
        <div className="result-label">
          {f.prepaidMode === "none"
            ? "최종 납부할 세금 (소득세 + 지방소득세)"
            : isRefund
              ? "5월 정산 예상 환급액 (지방소득세 포함)"
              : isAdditional
                ? "5월 정산 추가 납부액 (지방소득세 포함)"
                : "5월 정산 추가 납부·환급 없음"}
        </div>
        <div className="result-big">
          {f.prepaidMode === "none" ? won(r.totalFinalTax) : won(Math.abs(r.totalPayable))}
        </div>
        <div className="result-sub">
          총 결정세액 <strong>{won(r.totalFinalTax)}</strong> (소득세 {won(r.finalIncomeTax)} +
          지방소득세 {won(r.localIncomeTax)}) · 적용 세율{" "}
          <strong>{Math.round(r.marginalRate * 100)}%</strong> · 소득 대비 실효세율{" "}
          <strong>{r.effectiveRateOnIncome.toFixed(1)}%</strong>
        </div>

        {compare22 && f.grossRevenue > 0 && (
          <p className="note">
            <Icon name="info" size={16} />
            <span>
              {f.prepaidMode === "auto33" ? (
                <>
                  <strong>2027년 2.2% 원천징수</strong>로 같은 수입을 받으면 최종 결정세액(
                  {won(r.totalFinalTax)})은 같고, 미리 뗀 세금이{" "}
                  <strong>{won(r.totalPaidTax - compare22.totalPaidTax)}</strong> 줄어 5월 정산은{" "}
                  <strong>
                    {compare22.totalPayable < 0
                      ? `${won(-compare22.totalPayable)} 환급`
                      : `${won(compare22.totalPayable)} 추가 납부`}
                  </strong>
                  로 바뀝니다.
                </>
              ) : (
                <>
                  종전 <strong>2026년 3.3% 원천징수</strong> 기준과 최종 결정세액(
                  {won(r.totalFinalTax)})은 동일하며, 미리 뗀 세금이{" "}
                  <strong>{won(compare22.totalPaidTax - r.totalPaidTax)}</strong> 줄어든 만큼 5월
                  정산 부담이 달라집니다(3.3% 기준:{" "}
                  <strong>
                    {compare22.totalPayable < 0
                      ? `${won(-compare22.totalPayable)} 환급`
                      : `${won(compare22.totalPayable)} 추가 납부`}
                  </strong>
                  ).
                </>
              )}
            </span>
          </p>
        )}

        <table className="result-table">
          <tbody>
            {f.mode !== "direct" && (
              <>
                <tr>
                  <th>연간 총수입금액</th>
                  <td>{won(r.grossRevenue)}</td>
                </tr>
                <tr>
                  <th>필요경비 (실효 {r.effectiveExpenseRatePct.toFixed(1)}%)</th>
                  <td>−{won(r.expense)}</td>
                </tr>
              </>
            )}
            <tr>
              <th>사업소득금액</th>
              <td>{won(r.businessIncome)}</td>
            </tr>
            {r.otherIncome > 0 && (
              <tr>
                <th>합산한 다른 종합소득금액</th>
                <td>+{won(r.otherIncome)}</td>
              </tr>
            )}
            <tr>
              <th>종합소득금액 합계</th>
              <td>
                <strong>{won(r.totalIncome)}</strong>
              </td>
            </tr>
            {r.incomeDeductions.map((d) => (
              <tr key={d.label}>
                <th>{d.label}</th>
                <td>−{won(d.amount)}</td>
              </tr>
            ))}
            <tr>
              <th>과세표준</th>
              <td>
                <strong>{won(r.taxBase)}</strong>
              </td>
            </tr>
            <tr>
              <th>
                산출세액 (세율 {Math.round(r.marginalRate * 100)}%
                {r.progressiveDeduction > 0
                  ? ` · 누진공제 ${comma(r.progressiveDeduction / 10_000)}만 원`
                  : ""}
                )
              </th>
              <td>{won(r.computedTax)}</td>
            </tr>
            {r.credits.map((c) => (
              <tr key={c.label}>
                <th>{c.label}</th>
                <td>−{won(c.amount)}</td>
              </tr>
            ))}
            <tr>
              <th>결정세액 (국세 소득세)</th>
              <td>{won(r.finalIncomeTax)}</td>
            </tr>
            <tr>
              <th>개인지방소득세 (10%)</th>
              <td>{won(r.localIncomeTax)}</td>
            </tr>
            <tr className={f.prepaidMode === "none" ? "total" : undefined}>
              <th>총 결정세액 (소득세 + 지방소득세)</th>
              <td>
                <strong>{won(r.totalFinalTax)}</strong>
              </td>
            </tr>
            {f.prepaidMode !== "none" && (
              <>
                <tr>
                  <th>기납부세액 (소득세 + 지방소득세)</th>
                  <td>−{won(r.totalPaidTax)}</td>
                </tr>
                <tr className="total">
                  <th>{isRefund ? "최종 예상 환급액" : "최종 추가 납부액"}</th>
                  <td>
                    <strong>
                      {isRefund
                        ? `${won(-r.totalPayable)} 환급`
                        : isAdditional
                          ? `${won(r.totalPayable)} 납부`
                          : "0원"}
                    </strong>
                  </td>
                </tr>
              </>
            )}
          </tbody>
        </table>

        <details className="more" style={{ marginTop: 14 }}>
          <summary>종합소득세 8단계 세율표 (소득세법 제55조)</summary>
          <div>
            <table className="result-table">
              <thead>
                <tr>
                  <th scope="col">과세표준 구간</th>
                  <th scope="col">세율</th>
                  <td>누진공제액</td>
                </tr>
              </thead>
              <tbody>
                {GLOBAL_TAX_BRACKETS.map((b) => {
                  const active = r.taxBase > b.over && r.taxBase <= b.upTo;
                  return (
                    <tr key={b.label} className={active ? "total" : undefined}>
                      <th>{active ? <strong>{b.label}</strong> : b.label}</th>
                      <th>{Math.round(b.rate * 100)}%</th>
                      <td>
                        {b.progressiveDeduction > 0
                          ? `${comma(b.progressiveDeduction / 10_000)}만 원`
                          : "없음"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </details>

        <ResultActions text={copySummary} />
      </div>

      <p className="tiny" style={{ marginTop: 10 }}>
        소득세법 제55조·조세특례제한법 기준 참고용 모의계산입니다. 중소기업 특별세액감면·창업중소기업 감면·가산세·이월결손금 등은 반영되지 않으므로 최종 신고액은 국세청 홈택스 안내를 확인하세요.
      </p>
    </div>
  );
}
