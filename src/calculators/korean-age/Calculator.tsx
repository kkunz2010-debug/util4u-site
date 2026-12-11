"use client";

import { useEffect, useState } from "react";
import { DateField, ResultActions } from "@/components/ui";
import { calcAge } from "@/lib/calc/age";
import { parseYMD, todayLocal, toYMDString } from "@/lib/date";
import { comma } from "@/lib/format";

export default function KoreanAgeCalculator() {
  const [birth, setBirth] = useState("");
  const [today, setToday] = useState("");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 방문자의 오늘 날짜는 브라우저에서만 알 수 있음
    setToday(toYMDString(todayLocal()));
  }, []);

  const b = parseYMD(birth);
  const t = parseYMD(today);
  const r = b && t ? calcAge(b, t) : null;

  return (
    <div>
      <DateField id="birth" label="생년월일 (양력)" value={birth} onChange={setBirth} help="달력 아이콘을 누르거나 숫자로 입력하세요." />
      <DateField id="today" label="기준일 (보통 오늘)" value={today} onChange={setToday} />

      {!b && <p className="muted small">생년월일을 입력하면 바로 계산돼요.</p>}
      {b && t && !r && <p className="small" style={{ color: "var(--bad)" }}>생년월일이 기준일보다 뒤예요.</p>}

      {r && (
        <div className="result" aria-live="polite">
          <div className="result-label">만 나이</div>
          <div className="result-big">만 {r.international}세</div>
          <div className="result-sub">
            {r.daysToNextBirthday === 0 ? "오늘이 생일이에요. 축하합니다!" : `다음 생일까지 ${comma(r.daysToNextBirthday)}일`}
          </div>
          <div className="stat-grid">
            <div className="stat"><div className="stat-k">연 나이</div><div className="stat-v">{r.yearAge}세</div></div>
            <div className="stat"><div className="stat-k">세는 나이</div><div className="stat-v">{r.countingAge}세</div></div>
            <div className="stat"><div className="stat-k">띠</div><div className="stat-v">{r.zodiac}띠</div></div>
            <div className="stat"><div className="stat-k">간지</div><div className="stat-v">{r.ganji}</div></div>
          </div>
          <p className="small" style={{ marginTop: 12 }}>태어난 지 <strong>{comma(r.daysLived)}일째</strong>예요.</p>
          <ResultActions text={`만 ${r.international}세 (연 나이 ${r.yearAge}세, ${r.zodiac}띠)`} />
        </div>
      )}
    </div>
  );
}
