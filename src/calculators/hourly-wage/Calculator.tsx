"use client";

import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { MoneyInput, NumberField, ResultActions, defaultRateYear, num } from "@/components/ui";
import { MINIMUM_WAGE } from "@/data/rates/minimum-wage";
import { hourlyPay } from "@/lib/calc/work";
import { comma, won } from "@/lib/format";

export default function HourlyWageCalculator() {
  const [wage, setWage] = useState(MINIMUM_WAGE[2027]);
  const [hours, setHours] = useState("40");
  const [year, setYear] = useState(2027);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 방문자의 오늘 날짜는 브라우저에서만 알 수 있음
    setYear(defaultRateYear(new Date(), [2026, 2027]));
  }, []);

  const r = useMemo(() => hourlyPay(wage, num(hours)), [wage, hours]);
  const min = MINIMUM_WAGE[year];
  const below = wage > 0 && wage < min;

  return (
    <div>
      <MoneyInput
        id="wage"
        label="시급"
        value={wage}
        onChange={setWage}
        quickMode="set"
        quick={[MINIMUM_WAGE[2026], MINIMUM_WAGE[2027], 12_000, 15_000]}
      />
      <NumberField
        id="hours"
        label="1주 근무시간 (휴게시간 제외)"
        value={hours}
        onChange={setHours}
        unit="시간"
        decimals={1}
        chips={[{ label: "주 15시간", value: "15" }, { label: "주 20시간", value: "20" }, { label: "주 30시간", value: "30" }, { label: "주 40시간", value: "40" }]}
      />

      <div className="result" aria-live="polite">
        <div className="result-label">월 예상 급여 (주휴수당 포함)</div>
        <div className="result-big">{won(r.monthly)}</div>
        <div className="result-sub">월 {r.monthlyHours}시간 기준 · 주 {won(r.weeklyTotal)}</div>
        <table className="result-table">
          <tbody>
            <tr><th>주 근무수당 ({r.weeklyHours}시간)</th><td>{comma(r.weeklyPay)}원</td></tr>
            <tr><th>주휴수당 ({+r.holidayHours.toFixed(2)}시간)</th><td>{comma(r.holidayPay)}원</td></tr>
            <tr className="total"><th>1주 합계</th><td>{won(r.weeklyTotal)}</td></tr>
          </tbody>
        </table>
        {r.weeklyHours > 0 && r.weeklyHours < 15 && (
          <p className="note"><Icon name="info" size={16} /><span>주 15시간 미만이면 주휴수당이 없어요.</span></p>
        )}
        {below && (
          <p className="note"><Icon name="info" size={16} /><span>{year}년 최저임금 시급 <strong>{won(min)}</strong>보다 낮아요.</span></p>
        )}
        <ResultActions text={`시급 ${won(wage)}, 주 ${r.weeklyHours}시간 → 주휴수당 ${won(r.holidayPay)}, 월 ${won(r.monthly)}`} />
      </div>
      <p className="tiny" style={{ marginTop: 10 }}>월 환산은 1주 근무·주휴시간 × 4.345주(365일 ÷ 7 ÷ 12)로 계산하고, 세금·4대보험 공제 전 금액이에요.</p>
    </div>
  );
}
