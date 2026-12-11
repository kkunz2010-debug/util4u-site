"use client";

import { useEffect, useState } from "react";
import { DateField, ResultActions } from "@/components/ui";
import { annualLeave } from "@/lib/calc/work";
import { addMonths, parseYMD, todayLocal, toYMDString } from "@/lib/date";

export default function AnnualLeaveCalculator() {
  const [start, setStart] = useState("");
  const [base, setBase] = useState("");

  useEffect(() => {
    const t = todayLocal();
    /* eslint-disable react-hooks/set-state-in-effect -- 방문자의 오늘 날짜는 브라우저에서만 알 수 있음 */
    setBase(toYMDString(t));
    setStart(toYMDString(addMonths(t, -14)));
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const s = parseYMD(start);
  const b = parseYMD(base);
  const r = s && b && start <= base ? annualLeave(s, b) : null;
  const table = [1, 2, 3, 5, 7, 10, 15, 21].map((y) => ({ y, d: Math.min(25, 15 + Math.floor((y - 1) / 2)) }));

  return (
    <div>
      <div className="field-row">
        <DateField id="start" label="입사일" value={start} onChange={setStart} />
        <DateField id="base" label="기준일 (보통 오늘)" value={base} onChange={setBase} />
      </div>
      {!r && <p className="muted small">입사일이 기준일보다 앞이어야 해요.</p>}
      {r && (
        <div className="result" aria-live="polite">
          <div className="result-label">{r.years < 1 ? "지금까지 생긴 연차" : "올해 연차 (근속 " + r.years + "년)"}</div>
          <div className="result-big">{r.days}일</div>
          <div className="result-sub">{r.explain}</div>
          <table className="result-table">
            <tbody>
              {table.map((x) => (
                <tr key={x.y} className={x.y === r.years ? "total" : undefined}><th>근속 {x.y}년</th><td>{x.d}일</td></tr>
              ))}
            </tbody>
          </table>
          <ResultActions text={`입사 ${start} 기준 ${base}: 연차 ${r.days}일`} />
        </div>
      )}
      <p className="tiny" style={{ marginTop: 10 }}>입사일 기준이에요. 회사가 회계연도(1월 1일) 기준으로 관리하면 첫해 일수가 다를 수 있어요. 5인 미만 사업장은 연차휴가 규정이 적용되지 않아요.</p>
    </div>
  );
}
