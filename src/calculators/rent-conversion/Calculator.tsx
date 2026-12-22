"use client";

import { useState } from "react";
import { MoneyInput, NumberField, ResultActions, Segmented, num } from "@/components/ui";
import { depositToMonthly, legalCapPct, monthlyToDeposit } from "@/lib/calc/rent-conversion";
import { won } from "@/lib/format";

export default function RentConversionCalculator() {
  const cap = legalCapPct();
  const [mode, setMode] = useState<"toMonthly" | "toDeposit">("toMonthly");
  const [amount, setAmount] = useState(100_000_000);
  const [monthly, setMonthly] = useState(500_000);
  const [rate, setRate] = useState(String(cap));

  const r = num(rate);
  const ok = r > 0;
  const over = r > cap;
  const toMonthly = mode === "toMonthly";

  return (
    <div>
      <div className="field">
        <span className="field-label">무엇을 바꾸나요?</span>
        <Segmented label="전환 방향" value={mode} onChange={setMode} options={[{ value: "toMonthly", label: "보증금 → 월세" }, { value: "toDeposit", label: "월세 → 보증금" }]} />
      </div>
      {toMonthly ? (
        <MoneyInput id="amount" label="월세로 바꿀 보증금(줄이는 금액)" value={amount} onChange={setAmount} quickMode="set" quick={[50_000_000, 100_000_000, 200_000_000, 300_000_000]} />
      ) : (
        <MoneyInput id="monthly" label="줄이고 싶은 월세" value={monthly} onChange={setMonthly} quickMode="set" quick={[300_000, 500_000, 700_000, 1_000_000]} />
      )}
      <NumberField id="rate" label="적용할 전환율" value={rate} onChange={setRate} unit="%" decimals={2} chips={[{ label: `법정 상한 ${cap}%`, value: String(cap) }, { label: "4%", value: "4" }, { label: "3%", value: "3" }]} />

      <div className="result" aria-live="polite">
        {!ok ? (
          <div className="result-sub">전환율을 넣어 주세요.</div>
        ) : toMonthly ? (
          <>
            <div className="result-label">받을 수 있는 월세</div>
            <div className="result-big">{won(depositToMonthly(amount, r))}</div>
            <div className="result-sub">보증금 {won(amount)}을 줄이고 연 {r}%로 바꾼 월세입니다.</div>
            <ResultActions text={`보증금 ${won(amount)} 감액, 전환율 ${r}% → 월세 ${won(depositToMonthly(amount, r))}`} />
          </>
        ) : (
          <>
            <div className="result-label">늘려야 할 보증금</div>
            <div className="result-big">{won(monthlyToDeposit(monthly, r))}</div>
            <div className="result-sub">월세 {won(monthly)}을 없애려면 연 {r}% 기준으로 이만큼 보증금을 더 내야 해요.</div>
            <ResultActions text={`월세 ${won(monthly)} 감액, 전환율 ${r}% → 보증금 ${won(monthlyToDeposit(monthly, r))} 증가`} />
          </>
        )}
        {ok && over && <div className="result-sub">입력한 전환율이 법정 상한 {cap}%보다 높습니다. 초과분은 돌려받을 수 있어요.</div>}
      </div>
      <p className="tiny" style={{ marginTop: 10 }}>주택 기준입니다. 상가는 상한이 달라요. 기준금리 3.25%(2026년 11월 26일), 상한 {cap}%를 적용했습니다. 내 계약이 상한 안인지는 위 값과 비교해 보세요.</p>
    </div>
  );
}
