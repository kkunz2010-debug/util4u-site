"use client";

import { useState } from "react";
import { MoneyInput, ResultActions, Segmented } from "@/components/ui";
import { brokerageFee, monthlyRentBase } from "@/lib/calc/life";
import { comma, won, wonKorean } from "@/lib/format";

type Deal = "sale" | "jeonse" | "monthly";

export default function BrokerageCalculator() {
  const [deal, setDeal] = useState<Deal>("sale");
  const [price, setPrice] = useState(500_000_000);
  const [deposit, setDeposit] = useState(10_000_000);
  const [rent, setRent] = useState(700_000);
  const [vat, setVat] = useState(false);

  const base = deal === "monthly" ? monthlyRentBase(deposit, rent) : price;
  const r = brokerageFee(deal === "sale" ? "sale" : "lease", base, vat);

  return (
    <div>
      <Segmented
        label="거래 종류"
        value={deal}
        onChange={(d) => {
          setDeal(d);
          if (d === "sale") setPrice(500_000_000);
          if (d === "jeonse") setPrice(300_000_000);
        }}
        options={[
          { value: "sale", label: "매매" },
          { value: "jeonse", label: "전세" },
          { value: "monthly", label: "월세" },
        ]}
      />
      {deal !== "monthly" ? (
        <MoneyInput id="price" label={deal === "sale" ? "매매 가격" : "전세 보증금"} value={price} onChange={setPrice} quickMode="set" quick={[100_000_000, 300_000_000, 500_000_000, 1_000_000_000]} />
      ) : (
        <>
          <MoneyInput id="deposit" label="보증금" value={deposit} onChange={setDeposit} quickMode="set" quick={[5_000_000, 10_000_000, 30_000_000]} />
          <MoneyInput id="rent" label="월세" value={rent} onChange={setRent} quickMode="set" quick={[500_000, 700_000, 1_000_000]} />
        </>
      )}
      <label className="check" style={{ marginBottom: 14 }}>
        <input type="checkbox" checked={vat} onChange={(e) => setVat(e.target.checked)} />
        부가세 10% 포함 (일반과세자 중개사무소)
      </label>

      <div className="result" aria-live="polite">
        <div className="result-label">중개보수 상한</div>
        <div className="result-big">{won(r.total)}</div>
        <div className="result-sub">
          거래금액 {wonKorean(r.base)} × 상한요율 {(r.rate * 100).toFixed(1)}%{r.cap !== null ? ` (한도 ${comma(r.cap)}원)` : ""}
        </div>
        <table className="result-table">
          <tbody>
            {deal === "monthly" && <tr><th>거래금액 환산</th><td>{comma(r.base)}원</td></tr>}
            <tr><th>중개보수</th><td>{comma(r.fee)}원</td></tr>
            {vat && <tr><th>부가세</th><td>{comma(r.vat)}원</td></tr>}
            <tr className="total"><th>합계 (최대)</th><td>{won(r.total)}</td></tr>
          </tbody>
        </table>
        <ResultActions text={`${deal === "sale" ? "매매" : deal === "jeonse" ? "전세" : "월세"} ${wonKorean(r.base)} 중개보수 상한 ${won(r.total)}`} />
      </div>
      <p className="tiny" style={{ marginTop: 10 }}>주택 기준 법정 상한이에요. 실제 금액은 이 범위 안에서 중개사와 협의해 정해요. 오피스텔·상가·토지는 요율이 달라요.</p>
    </div>
  );
}
