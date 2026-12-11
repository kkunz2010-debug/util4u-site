"use client";

import { useState } from "react";
import { MoneyInput, ResultActions, Segmented } from "@/components/ui";
import { vatFromSupply, vatFromTotal } from "@/lib/calc/money";
import { comma, won } from "@/lib/format";

type Mode = "supply" | "total";

export default function VatCalculator() {
  const [mode, setMode] = useState<Mode>("total");
  const [amount, setAmount] = useState(110_000);
  const r = mode === "supply" ? vatFromSupply(amount) : vatFromTotal(amount);

  return (
    <div>
      <Segmented
        label="입력 금액 종류"
        value={mode}
        onChange={setMode}
        options={[
          { value: "total", label: "합계금액(부가세 포함)" },
          { value: "supply", label: "공급가액(부가세 별도)" },
        ]}
      />
      <MoneyInput id="amount" label={mode === "total" ? "부가세 포함 합계금액" : "공급가액"} value={amount} onChange={setAmount} quick={[10_000, 100_000, 1_000_000]} />

      <div className="result" aria-live="polite">
        <div className="result-label">부가가치세 (10%)</div>
        <div className="result-big">{won(r.vat)}</div>
        <table className="result-table">
          <tbody>
            <tr><th>공급가액</th><td>{comma(r.supply)}원</td></tr>
            <tr><th>부가세</th><td>{comma(r.vat)}원</td></tr>
            <tr className="total"><th>합계금액</th><td>{won(r.total)}</td></tr>
          </tbody>
        </table>
        <ResultActions text={`공급가액 ${won(r.supply)} + 부가세 ${won(r.vat)} = 합계 ${won(r.total)}`} />
      </div>
      <p className="tiny" style={{ marginTop: 10 }}>합계금액에서 역산할 때 부가세는 합계 ÷ 11(원 미만 버림)로 계산해요.</p>
    </div>
  );
}
