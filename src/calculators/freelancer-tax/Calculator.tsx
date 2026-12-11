"use client";

import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { MoneyInput, ResultActions, Segmented } from "@/components/ui";
import { comma, won } from "@/lib/format";
import { fromGross, fromNet, incomeTaxRateFor } from "@/lib/calc/withholding";
import { todayLocal, toYMDString } from "@/lib/date";

type Mode = "gross" | "net";
type Period = "2026" | "2027";

const PAY_DATE: Record<Period, string> = { "2026": "2026-12-31", "2027": "2027-01-01" };

export default function FreelancerTaxCalculator() {
  const [mode, setMode] = useState<Mode>("gross");
  const [amount, setAmount] = useState(1_000_000);
  const [period, setPeriod] = useState<Period>("2027");
  const [exception, setException] = useState(false);

  // 오늘 날짜 기준으로 기본 지급 시기 선택 (빌드 시점이 아니라 방문 시점 기준)
  useEffect(() => {
    const t = toYMDString(todayLocal());
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 방문자의 오늘 날짜는 브라우저에서만 알 수 있음
    setPeriod(t >= PAY_DATE["2027"] ? "2027" : "2026");
  }, []);

  const rate = incomeTaxRateFor(PAY_DATE[period], exception);
  const r = useMemo(() => (mode === "gross" ? fromGross(amount, rate) : fromNet(amount, rate)), [mode, amount, rate]);
  const pct = (r.totalRate * 100).toFixed(1);

  // 같은 계약금액을 다른 세율로 비교 (해석 문장)
  const other = useMemo(() => {
    if (exception || r.gross === 0) return null;
    const otherRate = period === "2026" ? incomeTaxRateFor(PAY_DATE["2027"]) : incomeTaxRateFor(PAY_DATE["2026"]);
    const o = fromGross(r.gross, otherRate);
    return { diff: Math.abs(o.totalTax - r.totalTax), otherPct: (o.totalRate * 100).toFixed(1) };
  }, [exception, r, period]);

  const summary =
    mode === "gross"
      ? `계약금액 ${won(r.gross)} → 원천징수 ${pct}% ${won(r.totalTax)} → 실수령액 ${won(r.net)}`
      : `실수령액 ${won(amount)}을 받으려면 계약금액 ${won(r.gross)} (원천징수 ${pct}% ${won(r.totalTax)})`;

  return (
    <div>
      <Segmented
        label="계산 방향"
        value={mode}
        onChange={setMode}
        options={[
          { value: "gross", label: "계약금액으로 계산" },
          { value: "net", label: "받은 금액으로 역산" },
        ]}
      />

      <MoneyInput
        id="amount"
        label={mode === "gross" ? "계약금액 (세전)" : "받고 싶은 금액 (실수령액)"}
        value={amount}
        onChange={setAmount}
        quick={[100_000, 1_000_000, 10_000_000]}
      />

      <div className="field">
        <span className="field-label">돈을 받는 날 (지급일)</span>
        <Segmented
          label="지급 시기"
          value={period}
          onChange={setPeriod}
          options={[
            { value: "2026", label: "~2026.12.31 (3.3%)" },
            { value: "2027", label: "2027.1.1~ (2.2%)" },
          ]}
        />
        <label className="check">
          <input type="checkbox" checked={exception} onChange={(e) => setException(e.target.checked)} />
          보험설계사·방문판매원·음료 배달원 등 (3.3% 유지 대상)
        </label>
      </div>

      <div className="result" aria-live="polite">
        <div className="result-label">{mode === "gross" ? "실제로 받는 금액" : "필요한 계약금액 (세전)"}</div>
        <div className="result-big">{won(mode === "gross" ? r.net : r.gross)}</div>
        <div className="result-sub">원천징수 {pct}% 적용 · 떼는 세금 {won(r.totalTax)}</div>

        <table className="result-table">
          <tbody>
            <tr><th>계약금액 (세전)</th><td>{won(r.gross)}</td></tr>
            <tr><th>소득세 ({Math.round(r.incomeTaxRate * 100)}%)</th><td>−{comma(r.incomeTax)}원</td></tr>
            <tr><th>지방소득세 (소득세의 10%)</th><td>−{comma(r.localTax)}원</td></tr>
            <tr className="total"><th>실수령액</th><td>{won(r.net)}</td></tr>
          </tbody>
        </table>

        {other && other.diff > 0 && (
          <p className="note">
            <Icon name="info" size={16} />
            {period === "2026"
              ? <span>같은 금액을 <strong>2027년 1월 이후</strong>에 받으면 {other.otherPct}%만 떼서 <strong>{won(other.diff)} 더</strong> 받아요.</span>
              : <span>2026년까지 받았다면 {other.otherPct}%로 {won(other.diff)}을 더 뗐을 거예요.</span>}
          </p>
        )}
        <ResultActions text={summary} />
      </div>
      <p className="tiny" style={{ marginTop: 10 }}>
        소득세·지방소득세는 각각 10원 미만을 절사했어요. 원천징수액은 다음 해 5월 종합소득세 신고 때 정산됩니다.
      </p>
    </div>
  );
}
