"use client";

import { useState } from "react";
import { ResultActions, Segmented } from "@/components/ui";
import { HOLIDAY_YEARS, type SupportedHolidayYear } from "@/data/rates/holidays";
import { holidayRows, holidayStreaks } from "@/lib/calc/holidays";
import { weekday } from "@/lib/date";

const md = (d: { m: number; d: number }) => `${d.m}월 ${d.d}일`;

export default function HolidaysCalculator() {
  const [year, setYear] = useState<`${SupportedHolidayYear}`>("2027");
  const y = Number(year) as SupportedHolidayYear;
  const rows = holidayRows(y);
  const streaks = holidayStreaks(y);
  const weekdayOff = rows.filter((r) => !r.onWeekend).length;
  const subs = rows.filter((r) => r.entry.kind === "substitute").length;
  const longest = streaks.reduce((a, b) => (b.days > a.days ? b : a), streaks[0]);
  const text = `${y}년 공휴일 ${rows.length}일(평일 ${weekdayOff}일), 최장 연휴 ${longest ? `${md(longest.start)}~${md(longest.end)} ${longest.days}일` : "없음"}`;

  return (
    <div>
      <Segmented
        label="연도"
        value={year}
        onChange={setYear}
        options={HOLIDAY_YEARS.map((v) => ({ value: `${v}` as `${SupportedHolidayYear}`, label: `${v}년` }))}
      />

      <div className="result" aria-live="polite">
        <div className="result-label">{y}년 평일에 쉬는 공휴일</div>
        <div className="result-big">{weekdayOff}일</div>
        <div className="result-sub">
          공휴일 {rows.length}일 중 주말과 겹친 {rows.length - weekdayOff}일 제외 · 대체공휴일 {subs}일 포함
          {longest ? ` · 가장 긴 연휴 ${longest.days}일` : ""}
        </div>
        <ResultActions text={text} />
      </div>

      <h3 style={{ marginTop: 24 }}>{y}년 공휴일 목록</h3>
      <table className="result-table">
        <tbody>
          {rows.map(({ entry, date, weekday: w, onWeekend }) => (
            <tr key={entry.date}>
              <th>
                {md(date)} ({w})
              </th>
              <td>
                {entry.name}
                {onWeekend ? " · 주말과 겹침" : ""}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3 style={{ marginTop: 24 }}>연차 없이 3일 이상 쉬는 기간</h3>
      {streaks.length === 0 ? (
        <p>해당하는 기간이 없습니다.</p>
      ) : (
        <table className="result-table">
          <tbody>
            {streaks.map((s) => (
              <tr key={`${s.start.m}-${s.start.d}`}>
                <th>
                  {md(s.start)}({weekday(s.start)}) ~ {md(s.end)}({weekday(s.end)})
                </th>
                <td>
                  {s.days}일 · {s.names.join(", ")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
