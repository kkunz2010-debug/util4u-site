"use client";

import { useMemo, useState } from "react";
import { MoneyInput, NumberField, ResultActions, Segmented, num } from "@/components/ui";
import { loanSchedule, type RepayMethod } from "@/lib/calc/money";
import { comma, won } from "@/lib/format";

export default function LoanCalculator() {
  const [principal, setPrincipal] = useState(100_000_000);
  const [rate, setRate] = useState("4.5");
  const [years, setYears] = useState("30");
  const [method, setMethod] = useState<RepayMethod>("equal-payment");

  const months = Math.min(600, Math.max(1, Math.round(num(years) * 12)));
  const r = useMemo(() => loanSchedule(principal, num(rate) / 100, months, method), [principal, rate, months, method]);
  const [showAll, setShowAll] = useState(false);
  const rows = showAll ? r.rows : r.rows.slice(0, 12);

  return (
    <div>
      <MoneyInput id="principal" label="대출 금액" value={principal} onChange={setPrincipal} quickMode="set" quick={[50_000_000, 100_000_000, 200_000_000, 300_000_000]} />
      <div className="field-row">
        <NumberField id="rate" label="연 이자율" value={rate} onChange={setRate} unit="%" decimals={3} />
        <NumberField id="years" label="대출 기간" value={years} onChange={setYears} unit="년" decimals={1} chips={[{ label: "1년", value: "1" }, { label: "5년", value: "5" }, { label: "30년", value: "30" }]} />
      </div>
      <Segmented
        label="상환 방식"
        value={method}
        onChange={setMethod}
        options={[
          { value: "equal-payment", label: "원리금균등" },
          { value: "equal-principal", label: "원금균등" },
          { value: "bullet", label: "만기일시" },
        ]}
      />

      <div className="result" aria-live="polite">
        <div className="result-label">{method === "equal-payment" ? "매달 상환액" : "첫 달 상환액"}</div>
        <div className="result-big">{won(r.firstPayment)}</div>
        <div className="result-sub">총 이자 {won(r.totalInterest)} · 총 상환액 {won(r.totalPayment)} · {months}개월</div>
        <div style={{ overflowX: "auto" }}>
          <table className="result-table" style={{ minWidth: 400, fontSize: 13 }}>
            <thead>
              <tr><th>회차</th><td className="tiny">상환액</td><td className="tiny">원금</td><td className="tiny">이자</td><td className="tiny">잔액</td></tr>
            </thead>
            <tbody>
              {rows.map((x) => (
                <tr key={x.month}><th>{x.month}</th><td>{comma(x.payment)}</td><td>{comma(x.principal)}</td><td>{comma(x.interest)}</td><td>{comma(x.balance)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        {r.rows.length > 12 && (
          <button type="button" className="btn btn-ghost btn-sm" style={{ marginTop: 12 }} onClick={() => setShowAll(!showAll)}>
            {showAll ? "12회차까지만 보기" : `전체 ${r.rows.length}회차 보기`}
          </button>
        )}
        <ResultActions text={`대출 ${won(principal)}, 연 ${rate}%, ${months}개월 → 월 ${won(r.firstPayment)}, 총 이자 ${won(r.totalInterest)}`} />
      </div>
      <p className="tiny" style={{ marginTop: 10 }}>매달 이자는 남은 원금 × 연이율 ÷ 12로 계산하고 원 미만은 버렸어요. 실제 은행 금액은 일할 계산·우대금리에 따라 조금 다를 수 있어요.</p>
    </div>
  );
}
