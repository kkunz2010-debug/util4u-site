"use client";

import { useMemo, useState } from "react";
import { MoneyInput, NumberField, ResultActions, Segmented, num } from "@/components/ui";
import { deposit, installment, type InterestTax } from "@/lib/calc/money";
import { comma, won } from "@/lib/format";

type Kind = "deposit" | "installment";

export default function SavingsCalculator() {
  const [kind, setKind] = useState<Kind>("installment");
  const [amount, setAmount] = useState(500_000);
  const [rate, setRate] = useState("3.5");
  const [months, setMonths] = useState("12");
  const [compound, setCompound] = useState(false);
  const [tax, setTax] = useState<InterestTax>("normal");

  const n = Math.min(600, Math.max(1, Math.round(num(months))));
  const r = useMemo(
    () => (kind === "deposit" ? deposit(amount, num(rate) / 100, n, compound, tax) : installment(amount, num(rate) / 100, n, tax)),
    [kind, amount, rate, n, compound, tax],
  );

  return (
    <div>
      <Segmented
        label="상품 종류"
        value={kind}
        onChange={(k) => {
          setKind(k);
          setAmount(k === "deposit" ? 10_000_000 : 500_000);
        }}
        options={[
          { value: "installment", label: "적금 (매달 납입)" },
          { value: "deposit", label: "예금 (한 번에 예치)" },
        ]}
      />
      <MoneyInput
        id="amount"
        label={kind === "deposit" ? "예치 금액" : "월 납입액"}
        value={amount}
        onChange={setAmount}
        quickMode="set"
        quick={kind === "deposit" ? [5_000_000, 10_000_000, 50_000_000] : [100_000, 300_000, 500_000, 1_000_000]}
      />
      <div className="field-row">
        <NumberField id="rate" label="연 이자율 (세전)" value={rate} onChange={setRate} unit="%" decimals={3} />
        <NumberField id="months" label="기간" value={months} onChange={setMonths} unit="개월" decimals={0} chips={[{ label: "6개월", value: "6" }, { label: "1년", value: "12" }, { label: "2년", value: "24" }]} />
      </div>
      {kind === "deposit" && (
        <label className="check" style={{ marginBottom: 14 }}>
          <input type="checkbox" checked={compound} onChange={(e) => setCompound(e.target.checked)} />
          월복리로 계산
        </label>
      )}
      <div className="field">
        <span className="field-label">이자 과세</span>
        <Segmented
          label="이자 과세"
          value={tax}
          onChange={setTax}
          options={[
            { value: "normal", label: "일반 15.4%" },
            { value: "preferential", label: "세금우대 9.9%" },
            { value: "free", label: "비과세" },
          ]}
        />
      </div>

      <div className="result" aria-live="polite">
        <div className="result-label">만기 수령액 (세후)</div>
        <div className="result-big">{won(r.maturity)}</div>
        <div className="result-sub">원금 {won(r.principal)} + 세후 이자 {won(r.net)}</div>
        <table className="result-table">
          <tbody>
            <tr><th>원금 합계</th><td>{comma(r.principal)}원</td></tr>
            <tr><th>세전 이자</th><td>{comma(r.interest)}원</td></tr>
            <tr><th>이자 과세</th><td>−{comma(r.tax)}원</td></tr>
            <tr className="total"><th>만기 수령액</th><td>{won(r.maturity)}</td></tr>
          </tbody>
        </table>
        <ResultActions text={`${kind === "deposit" ? "예금" : "적금"} ${won(amount)}, 연 ${rate}%, ${n}개월 → 만기 ${won(r.maturity)} (세후 이자 ${won(r.net)})`} />
      </div>
      <p className="tiny" style={{ marginTop: 10 }}>적금은 매달 같은 날 납입한다고 보고 단리로 계산했어요. 실제 금액은 은행별 일할 계산·우대금리에 따라 조금 다를 수 있어요.</p>
    </div>
  );
}
