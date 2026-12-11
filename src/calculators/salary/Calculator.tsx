"use client";

import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { MoneyInput, ResultActions, Segmented, Stepper, defaultRateYear } from "@/components/ui";
import { annualToMonthly, calcSalary } from "@/lib/calc/salary";
import { comma, won } from "@/lib/format";

type Mode = "annual" | "monthly";
type Year = "2026" | "2027";
/** 연도별 대표 기준일 (국민연금 상·하한은 7월에 바뀜) */
const YEAR_DATE: Record<Year, string> = { "2026": "2026-07-01", "2027": "2027-01-01" };

export default function SalaryCalculator() {
  const [mode, setMode] = useState<Mode>("annual");
  const [amount, setAmount] = useState(40_000_000);
  const [severanceIncluded, setSeveranceIncluded] = useState(false);
  const [nonTaxable, setNonTaxable] = useState(200_000);
  const [family, setFamily] = useState(1);
  const [children, setChildren] = useState(0);
  const [ratio, setRatio] = useState<"0.8" | "1" | "1.2">("1");
  const [year, setYear] = useState<Year>("2027");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 방문자의 오늘 날짜는 브라우저에서만 알 수 있음
    setYear(String(defaultRateYear(new Date(), [2026, 2027])) as Year);
  }, []);

  const monthlyGross = mode === "annual" ? annualToMonthly(amount, severanceIncluded) : amount;
  const r = useMemo(
    () => calcSalary({ monthlyGross, nonTaxable, family, children: Math.min(children, family - 1), ratio: Number(ratio), date: YEAR_DATE[year] }),
    [monthlyGross, nonTaxable, family, children, ratio, year],
  );
  const other = useMemo(() => {
    const y: Year = year === "2027" ? "2026" : "2027";
    return { year: y, r: calcSalary({ monthlyGross, nonTaxable, family, children: Math.min(children, family - 1), ratio: Number(ratio), date: YEAR_DATE[y] }) };
  }, [monthlyGross, nonTaxable, family, children, ratio, year]);
  const diff = other.r.net - r.net;

  const summary = `${mode === "annual" ? `연봉 ${won(amount)}` : `월급 ${won(amount)}`} → 월 실수령액 ${won(r.net)} (${year}년 기준)`;

  return (
    <div>
      <Segmented
        label="입력 방식"
        value={mode}
        onChange={(m) => {
          setMode(m);
          setAmount(m === "annual" ? 40_000_000 : 3_000_000);
        }}
        options={[
          { value: "annual", label: "연봉으로 계산" },
          { value: "monthly", label: "월급으로 계산" },
        ]}
      />

      <MoneyInput
        id="amount"
        label={mode === "annual" ? "연봉 (세전)" : "월급 (세전, 비과세 포함)"}
        value={amount}
        onChange={setAmount}
        quickMode="set"
        quick={mode === "annual" ? [30_000_000, 40_000_000, 50_000_000, 60_000_000, 80_000_000] : [2_500_000, 3_000_000, 4_000_000, 5_000_000]}
      />
      {mode === "annual" && (
        <label className="check" style={{ marginTop: -6, marginBottom: 16 }}>
          <input type="checkbox" checked={severanceIncluded} onChange={(e) => setSeveranceIncluded(e.target.checked)} />
          퇴직금이 연봉에 포함돼 있어요 (13으로 나눠 계산)
        </label>
      )}

      <MoneyInput id="non-taxable" label="월 비과세액" value={nonTaxable} onChange={setNonTaxable} quickMode="set" quick={[100_000, 200_000, 400_000]} />

      <div className="field-row">
        <Stepper id="family" label="부양가족 수 (본인 포함)" value={family} onChange={(n) => { setFamily(n); if (children > n - 1) setChildren(Math.max(0, n - 1)); }} min={1} max={20} unit="명" />
        <Stepper id="children" label="8~20세 자녀 수" value={children} onChange={setChildren} min={0} max={Math.max(0, family - 1)} unit="명" />
      </div>

      <div className="field">
        <span className="field-label">적용 연도</span>
        <Segmented
          label="적용 연도"
          value={year}
          onChange={setYear}
          options={[
            { value: "2026", label: "2026년 요율" },
            { value: "2027", label: "2027년 요율" },
          ]}
        />
      </div>

      <details className="more">
        <summary>세부 설정</summary>
        <div className="field">
          <span className="field-label">소득세 원천징수 비율</span>
          <Segmented
            label="원천징수 비율"
            value={ratio}
            onChange={setRatio}
            options={[
              { value: "0.8", label: "80%" },
              { value: "1", label: "100% (기본)" },
              { value: "1.2", label: "120%" },
            ]}
          />
          <div className="input-help">80%를 고르면 매달 덜 떼고 연말정산 때 더 낼 수 있고, 120%는 그 반대예요.</div>
        </div>
      </details>

      <div className="result" aria-live="polite">
        <div className="result-label">월 실수령액</div>
        <div className="result-big">{won(r.net)}</div>
        <div className="result-sub">
          연 환산 {won(r.net * 12)} · 공제 합계 월 {won(r.deductions)}
          {mode === "annual" && ` · 세전 월급 ${won(monthlyGross)}`}
        </div>

        <table className="result-table">
          <tbody>
            <tr><th>국민연금 ({(r.rates.pension * 100).toFixed(2).replace(/0$/, "")}%)</th><td>−{comma(r.pension)}원</td></tr>
            <tr><th>건강보험 ({(r.rates.health * 100).toFixed(3)}%)</th><td>−{comma(r.health)}원</td></tr>
            <tr><th>장기요양보험</th><td>−{comma(r.ltc)}원</td></tr>
            <tr><th>고용보험 ({(r.rates.employment * 100).toFixed(1)}%)</th><td>−{comma(r.employment)}원</td></tr>
            <tr><th>소득세 (간이세액표)</th><td>−{comma(r.incomeTax)}원</td></tr>
            <tr><th>지방소득세</th><td>−{comma(r.localTax)}원</td></tr>
            <tr className="total"><th>실수령액</th><td>{won(r.net)}</td></tr>
          </tbody>
        </table>

        {diff !== 0 && (
          <p className="note">
            <Icon name="info" size={16} />
            <span>
              {other.year}년 요율로 계산하면 월 <strong>{won(Math.abs(diff))} {diff > 0 ? "더 받아요" : "덜 받아요"}</strong>
              {year === "2027" ? " (2027년 국민연금 5%로 인상, 장기요양보험료 인상 반영)." : "."}
            </span>
          </p>
        )}
        <ResultActions text={summary} />
      </div>
      <p className="tiny" style={{ marginTop: 10 }}>
        소득세는 국세청 근로소득 간이세액표(2026.2.27 개정)를 그대로 적용했어요. 실제 회사 급여와는 비과세 항목·상여·회사 정책에 따라 다를 수 있어요.
      </p>
    </div>
  );
}
