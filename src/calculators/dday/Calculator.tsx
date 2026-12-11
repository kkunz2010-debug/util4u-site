"use client";

import { useEffect, useState } from "react";
import { DateField, ResultActions, Segmented } from "@/components/ui";
import { daysSince, dday, nthDay } from "@/lib/calc/dday";
import { addMonths, formatKoreanDate, parseYMD, todayLocal, toYMDString } from "@/lib/date";
import { comma } from "@/lib/format";

type Tab = "dday" | "since" | "nth";

export default function DdayCalculator() {
  const [tab, setTab] = useState<Tab>("dday");
  const [today, setToday] = useState("");
  const [target, setTarget] = useState("");
  const [start, setStart] = useState("");
  const [n, setN] = useState(100);
  const [includeStart, setIncludeStart] = useState(true);

  useEffect(() => {
    const t = todayLocal();
    /* eslint-disable react-hooks/set-state-in-effect -- 방문자의 오늘 날짜는 브라우저에서만 알 수 있음 */
    setToday(toYMDString(t));
    setTarget(`${t.y}-12-25` > toYMDString(t) ? `${t.y}-12-25` : `${t.y + 1}-12-25`);
    setStart(toYMDString(addMonths(t, -3)));
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const base = parseYMD(today);
  const tgt = parseYMD(target);
  const st = parseYMD(start);

  return (
    <div>
      <Segmented
        label="계산 종류"
        value={tab}
        onChange={setTab}
        options={[
          { value: "dday", label: "D-day" },
          { value: "since", label: "며칠째" },
          { value: "nth", label: "N일째 날짜" },
        ]}
      />

      {tab === "dday" && (
        <>
          <DateField id="target" label="목표 날짜" value={target} onChange={setTarget} />
          <DateField id="base" label="기준일 (보통 오늘)" value={today} onChange={setToday} />
          {base && tgt && (() => {
            const r = dday(base, tgt);
            const text = `${formatKoreanDate(tgt)}까지 ${r.label}`;
            return (
              <div className="result" aria-live="polite">
                <div className="result-label">{formatKoreanDate(tgt)}까지</div>
                <div className="result-big">{r.label}</div>
                <div className="result-sub">
                  {r.diff > 0 ? `${comma(r.diff)}일 남았어요 (약 ${(r.diff / 7).toFixed(1)}주)` : r.diff === 0 ? "바로 오늘이에요!" : `${comma(-r.diff)}일 지났어요`}
                </div>
                <ResultActions text={text} />
              </div>
            );
          })()}
        </>
      )}

      {tab === "since" && (
        <>
          <DateField id="start" label="시작일" value={start} onChange={setStart} />
          <DateField id="base2" label="기준일 (보통 오늘)" value={today} onChange={setToday} />
          <label className="check" style={{ marginBottom: 8 }}>
            <input type="checkbox" checked={includeStart} onChange={(e) => setIncludeStart(e.target.checked)} />
            시작일을 1일째로 세기 (연애·기념일·아기 방식)
          </label>
          {base && st && (() => {
            const days = daysSince(st, base, includeStart);
            const text = `${formatKoreanDate(st)}부터 ${comma(days)}일째`;
            return (
              <div className="result" aria-live="polite">
                <div className="result-label">{formatKoreanDate(st)}부터</div>
                <div className="result-big">{days >= 0 ? `${comma(days)}일째` : "아직 시작 전"}</div>
                <ResultActions text={text} />
              </div>
            );
          })()}
        </>
      )}

      {tab === "nth" && (
        <>
          <DateField id="start2" label="시작일" value={start} onChange={setStart} />
          <div className="field">
            <label className="field-label" htmlFor="n">며칠째 날짜를 볼까요?</label>
            <div className="input-wrap">
              <input id="n" className="input input-has-suffix" inputMode="numeric" value={n || ""}
                onChange={(e) => setN(Math.min(100000, Number(e.target.value.replace(/[^0-9]/g, "")) || 0))} />
              <span className="input-suffix">일</span>
            </div>
            <div className="chips">
              {[100, 200, 300, 365, 500, 1000, 2000, 3000].map((v) => (
                <button key={v} type="button" className="chip" onClick={() => setN(v)}>{comma(v)}일</button>
              ))}
            </div>
          </div>
          <label className="check" style={{ marginBottom: 8 }}>
            <input type="checkbox" checked={includeStart} onChange={(e) => setIncludeStart(e.target.checked)} />
            시작일을 1일째로 세기
          </label>
          {st && n > 0 && (() => {
            const d = nthDay(st, n, includeStart);
            const left = base ? dday(base, d) : null;
            const text = `${formatKoreanDate(st)}부터 ${comma(n)}일째: ${formatKoreanDate(d)}`;
            return (
              <div className="result" aria-live="polite">
                <div className="result-label">{comma(n)}일째 되는 날</div>
                <div className="result-big">{formatKoreanDate(d)}</div>
                {left && <div className="result-sub">오늘 기준 {left.label}</div>}
                <ResultActions text={text} />
              </div>
            );
          })()}
        </>
      )}
    </div>
  );
}
