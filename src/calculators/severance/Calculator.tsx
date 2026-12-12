"use client";

import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { DateField, MoneyInput, ResultActions } from "@/components/ui";
import { severancePay } from "@/lib/calc/work";
import { addMonths, parseYMD, todayLocal, toYMDString } from "@/lib/date";
import { comma, won } from "@/lib/format";

export default function SeveranceCalculator() {
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [monthly, setMonthly] = useState(3_000_000);
  const [ordinary, setOrdinary] = useState(0);
  const [bonus, setBonus] = useState(0);
  const [leavePay, setLeavePay] = useState(0);

  useEffect(() => {
    const t = todayLocal();
    /* eslint-disable react-hooks/set-state-in-effect -- 방문자의 오늘 날짜는 브라우저에서만 알 수 있음 */
    setEnd(toYMDString(t));
    setStart(toYMDString(addMonths(t, -36)));
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const s = parseYMD(start);
  const e = parseYMD(end);
  const r = useMemo(
    () => (s && e && toYMDString(s) < toYMDString(e) ? severancePay({ start: s, end: e, wages3m: monthly * 3, annualBonus: bonus, annualLeavePay: leavePay, monthlyOrdinary: ordinary }) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [start, end, monthly, ordinary, bonus, leavePay],
  );
  const years = r ? (r.serviceDays / 365).toFixed(1) : "0";

  return (
    <div>
      <div className="field-row">
        <DateField id="start" label="입사일" value={start} onChange={setStart} />
        <DateField id="end" label="퇴직일" value={end} onChange={setEnd} help="마지막 근무일의 다음 날" />
      </div>
      <MoneyInput id="monthly" label="퇴직 전 3개월 월평균 급여 (세전)" value={monthly} onChange={setMonthly} quickMode="set" quick={[2_500_000, 3_000_000, 4_000_000, 5_000_000]} />
      <MoneyInput id="ordinary" label="월 통상임금 (기본급 + 매달 고정으로 받는 수당)" value={ordinary} onChange={setOrdinary} />
      <button type="button" className="chip" style={{ margin: "-32px 0 18px" }} onClick={() => setOrdinary(monthly)}>월급이 전부 고정급이에요</button>
      <details className="more">
        <summary>상여금·연차수당 (있으면 입력)</summary>
        <div>
          <MoneyInput id="bonus" label="최근 1년 상여금 총액" value={bonus} onChange={setBonus} />
          <MoneyInput id="leave" label="최근 1년 연차수당 총액" value={leavePay} onChange={setLeavePay} />
        </div>
      </details>

      {!r && <p className="muted small">입사일과 퇴직일을 확인해 주세요.</p>}
      {r && (
        <div className="result" aria-live="polite">
          <div className="result-label">예상 퇴직금 (세전)</div>
          <div className="result-big">{r.eligible ? won(r.severance) : "대상 아님"}</div>
          <div className="result-sub">재직 {comma(r.serviceDays)}일 (약 {years}년)</div>
          <table className="result-table">
            <tbody>
              <tr><th>1일 평균임금</th><td>{comma(Math.floor(r.averageDailyWage))}원</td></tr>
              {ordinary > 0 && <tr><th>1일 통상임금 (÷ 209시간 × 8)</th><td>{comma(Math.floor(r.ordinaryDailyWage))}원</td></tr>}
              <tr><th>평균임금 산정 기간</th><td>{r.periodDays}일</td></tr>
              <tr><th>재직일수</th><td>{comma(r.serviceDays)}일</td></tr>
              <tr className="total"><th>퇴직금 = 1일 임금 × 30 × 재직일수 ÷ 365</th><td>{won(r.severance)}</td></tr>
            </tbody>
          </table>
          {r.eligible && ordinary > 0 && r.ordinaryDailyWage > r.averageDailyWage && (
            <p className="note"><Icon name="info" size={16} /><span>통상임금이 평균임금보다 높아서 <strong>통상임금으로 계산</strong>했어요 (근로기준법 제2조 제2항).</span></p>
          )}
          {r.eligible && ordinary === 0 && (
            <p className="note"><Icon name="info" size={16} /><span>월 통상임금도 넣어 보세요. 고정급 비중이 크면 퇴직금이 <strong>더 많아질 수 있어요</strong>.</span></p>
          )}
          {!r.eligible && (
            <p className="note"><Icon name="info" size={16} /><span>계속 근로기간이 1년 이상이어야 퇴직금이 생겨요. 지금은 {comma(r.serviceDays)}일이에요.</span></p>
          )}
          <ResultActions text={`재직 ${comma(r.serviceDays)}일, 월평균 ${won(monthly)} → 예상 퇴직금 ${won(r.severance)}`} />
        </div>
      )}
      <p className="tiny" style={{ marginTop: 10 }}>퇴직소득세를 빼기 전 금액이에요. 통상임금은 주 40시간(월 209시간) 근무를 기준으로 1일 금액을 구해요.</p>
    </div>
  );
}
