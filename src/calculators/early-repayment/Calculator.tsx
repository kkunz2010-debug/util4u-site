"use client";

import { useState } from "react";
import { DateField, MoneyInput, NumberField, ResultActions, Segmented, num } from "@/components/ui";
import { earlyRepaymentFee } from "@/lib/calc/early-repayment";
import { formatKoreanDate, parseYMD, todayLocal, toYMDString, addMonths } from "@/lib/date";
import { comma, won } from "@/lib/format";

export default function EarlyRepaymentCalculator() {
  const today = todayLocal();
  const [amount, setAmount] = useState(100_000_000);
  const [rate, setRate] = useState("0.7");
  const [period, setPeriod] = useState<"3" | "2" | "1">("3");
  const [start, setStart] = useState(toYMDString(addMonths(today, -12)));
  const [maturity, setMaturity] = useState(toYMDString(addMonths(today, 12 * 29)));
  const [repay, setRepay] = useState(toYMDString(today));

  const s = parseYMD(start), m = parseYMD(maturity), p = parseYMD(repay);
  const ok = !!s && !!m && !!p && amount > 0 && num(rate) > 0;
  const r = ok ? earlyRepaymentFee({ amount, ratePct: num(rate), start: s, maturity: m, repay: p, periodYears: Number(period) }) : null;

  return (
    <div>
      <MoneyInput id="amount" label="이번에 갚는 원금" value={amount} onChange={setAmount} quickMode="set" quick={[10_000_000, 50_000_000, 100_000_000, 300_000_000]} />
      <NumberField id="rate" label="중도상환수수료율" value={rate} onChange={setRate} unit="%" help="약정서에 적힌 숫자를 넣으세요. 2025년 1월 12일까지 받은 대출은 요율이 더 높은 편이에요." chips={["0.6", "0.7", "0.95", "1.2", "1.4"].map((v) => ({ label: `${v}%`, value: v }))} />
      <div className="field">
        <span className="field-label">수수료 부과기간</span>
        <Segmented label="부과기간" value={period} onChange={setPeriod} options={[{ value: "3", label: "3년" }, { value: "2", label: "2년" }, { value: "1", label: "1년" }]} />
      </div>
      <DateField id="start" label="대출 실행일" value={start} onChange={setStart} />
      <DateField id="maturity" label="대출 만기일" value={maturity} onChange={setMaturity} />
      <DateField id="repay" label="갚을 날" value={repay} onChange={setRepay} />

      <div className="result" aria-live="polite">
        {!r ? (
          <div className="result-sub">금액, 수수료율, 날짜를 모두 넣어 주세요.</div>
        ) : (
          <>
            <div className="result-label">중도상환수수료</div>
            <div className="result-big">{won(r.fee)}</div>
            <div className="result-sub">{r.remainDays === 0 ? "부과기간이 끝나서 수수료가 없어요." : `${formatKoreanDate(r.feeEnd)}까지 ${comma(r.remainDays)}일 남았어요.`}</div>
            <table className="result-table">
              <tbody>
                <tr><th>수수료가 붙는 마지막 날</th><td>{formatKoreanDate(r.feeEnd)}</td></tr>
                <tr><th>부과기간 전체</th><td>{comma(r.totalDays)}일</td></tr>
                <tr><th>남은 일수</th><td>{comma(r.remainDays)}일</td></tr>
                <tr><th>실제로 내는 비율</th><td>{r.totalDays ? ((num(rate) * r.remainDays) / r.totalDays).toFixed(3) : 0}%</td></tr>
              </tbody>
            </table>
            <ResultActions text={`중도상환수수료 ${won(r.fee)} (원금 ${won(amount)}, 수수료율 ${rate}%)`} />
          </>
        )}
      </div>
      <p className="tiny" style={{ marginTop: 10 }}>일수 비례 방식으로 계산했어요. 은행별 면제 한도와 면제 사유는 반영하지 않았어요. 최종 금액은 은행에서 확인하세요.</p>
    </div>
  );
}
