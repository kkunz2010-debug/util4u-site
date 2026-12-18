"use client";

import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { DateField, NumberField, ResultActions, Segmented, num } from "@/components/ui";
import {
  addBusinessDays,
  civilDeadline,
  countBusinessDays,
  type HolidayHit,
} from "@/lib/calc/business-days";
import { addMonths, daysInMonth, formatKoreanDate, parseYMD, todayLocal, toYMDString, type YMD } from "@/lib/date";
import { comma } from "@/lib/format";

type Tab = "add" | "between" | "deadline";
type Direction = "after" | "before";

function monthBounds(y: number, m: number): [string, string] {
  const last = daysInMonth(y, m);
  return [toYMDString({ y, m, d: 1 }), toYMDString({ y, m, d: last })];
}

function HolidayList({ holidays, title }: { holidays: HolidayHit[]; title: string }) {
  if (holidays.length === 0) return null;
  return (
    <details className="more" style={{ marginTop: 14 }}>
      <summary>
        {title} ({holidays.length}일)
      </summary>
      <div>
        <table className="result-table" style={{ marginTop: 0 }}>
          <tbody>
            {holidays.map((h) => (
              <tr key={`${h.ymd}-${h.isCustom ? "c" : "h"}`}>
                <th>
                  {formatKoreanDate(h.date)}
                  {h.isWeekend ? " · 주말 겹침" : ""}
                </th>
                <td>{h.name}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

function UnsupportedWarning({ years }: { years: number[] }) {
  if (years.length === 0) return null;
  return (
    <div className="note" role="note">
      <Icon name="info" size={18} />
      <span>
        {years.join(", ")}년은 법정공휴일 데이터(2025~2028년) 범위 밖이어서 해당 연도는 주말만 제외하고 계산했습니다.
      </span>
    </div>
  );
}

export default function BusinessDaysCalculator() {
  const [tab, setTab] = useState<Tab>("add");

  // N영업일 후·전
  const [baseStr, setBaseStr] = useState("");
  const [direction, setDirection] = useState<Direction>("after");
  const [stepInput, setStepInput] = useState("5");
  const [addIncludeStart, setAddIncludeStart] = useState(false);

  // 기간 영업일 수
  const [startStr, setStartStr] = useState("");
  const [endStr, setEndStr] = useState("");
  const [betweenIncludeStart, setBetweenIncludeStart] = useState(true);

  // 민법 기한
  const [deadlineBaseStr, setDeadlineBaseStr] = useState("");
  const [deadlineDaysInput, setDeadlineDaysInput] = useState("14");
  const [deadlineIncludeStart, setDeadlineIncludeStart] = useState(false);

  // 공통 옵션
  const [excludeHolidays, setExcludeHolidays] = useState(true);
  const [excludeSaturday, setExcludeSaturday] = useState(true);
  const [customDateInput, setCustomDateInput] = useState("");
  const [customHolidays, setCustomHolidays] = useState<string[]>([]);

  const [today, setToday] = useState<YMD | null>(null);

  useEffect(() => {
    const t = todayLocal();
    const ymd = toYMDString(t);
    const [mStart, mEnd] = monthBounds(t.y, t.m);
    /* eslint-disable react-hooks/set-state-in-effect -- 방문자의 오늘 날짜는 브라우저에서만 알 수 있음 */
    setToday(t);
    setBaseStr(ymd);
    setDeadlineBaseStr(ymd);
    setStartStr(mStart);
    setEndStr(mEnd);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const addCustomHoliday = () => {
    const p = parseYMD(customDateInput);
    if (!p) return;
    const norm = toYMDString(p);
    if (!customHolidays.includes(norm)) {
      setCustomHolidays((prev) => [...prev, norm].sort());
    }
    setCustomDateInput("");
  };

  const removeCustomHoliday = (target: string) => {
    setCustomHolidays((prev) => prev.filter((x) => x !== target));
  };

  const baseDate = parseYMD(baseStr);
  const startDate = parseYMD(startStr);
  const endDate = parseYMD(endStr);
  const deadlineBase = parseYMD(deadlineBaseStr);

  const stepVal = Math.max(0, Math.min(2000, Math.trunc(num(stepInput))));
  const deadlineDays = Math.max(1, Math.min(3650, Math.trunc(num(deadlineDaysInput))));

  const addResult = useMemo(() => {
    if (!baseDate) return null;
    const signedDelta = direction === "after" ? stepVal : -stepVal;
    return addBusinessDays(baseDate, signedDelta, {
      excludeHolidays,
      excludeSaturday,
      customHolidays,
      includeStart: addIncludeStart,
    });
  }, [baseDate, direction, stepVal, excludeHolidays, excludeSaturday, customHolidays, addIncludeStart]);

  const betweenResult = useMemo(() => {
    if (!startDate || !endDate) return null;
    return countBusinessDays(startDate, endDate, {
      excludeHolidays,
      excludeSaturday,
      customHolidays,
      includeStart: betweenIncludeStart,
    });
  }, [startDate, endDate, excludeHolidays, excludeSaturday, customHolidays, betweenIncludeStart]);

  const deadlineResult = useMemo(() => {
    if (!deadlineBase || !deadlineDaysInput) return null;
    return civilDeadline(deadlineBase, deadlineDays, {
      includeStart: deadlineIncludeStart,
      customHolidays,
    });
  }, [deadlineBase, deadlineDaysInput, deadlineDays, deadlineIncludeStart, customHolidays]);

  const applyPeriodPreset = (kind: "thisMonth" | "nextMonth" | "y2026" | "y2027") => {
    if (kind === "y2026") {
      setStartStr("2026-01-01");
      setEndStr("2026-12-31");
      setBetweenIncludeStart(true);
      return;
    }
    if (kind === "y2027") {
      setStartStr("2027-01-01");
      setEndStr("2027-12-31");
      setBetweenIncludeStart(true);
      return;
    }
    const base = today ?? { y: 2026, m: 12, d: 18 };
    const target = kind === "nextMonth" ? addMonths({ y: base.y, m: base.m, d: 1 }, 1) : base;
    const [s, e] = monthBounds(target.y, target.m);
    setStartStr(s);
    setEndStr(e);
    setBetweenIncludeStart(true);
  };

  return (
    <div>
      <Segmented
        label="계산 방식"
        value={tab}
        onChange={setTab}
        options={[
          { value: "add", label: "N영업일 후·전" },
          { value: "between", label: "기간 영업일 수" },
          { value: "deadline", label: "민법 기한" },
        ]}
      />

      {tab === "add" && (
        <>
          <DateField id="bd-base" label="기준일" value={baseStr} onChange={setBaseStr} />

          <div className="field">
            <span className="field-label">계산 방향</span>
            <Segmented
              label="계산 방향"
              value={direction}
              onChange={setDirection}
              options={[
                { value: "after", label: "영업일 뒤 (+)" },
                { value: "before", label: "영업일 전 (−)" },
              ]}
            />
          </div>

          <NumberField
            id="bd-steps"
            label="영업일 수"
            value={stepInput}
            onChange={setStepInput}
            unit="영업일"
            decimals={0}
            help="주말과 법정공휴일을 건너뛰고 실제 업무일만 셉니다."
            chips={[
              { label: "3영업일", value: "3" },
              { label: "5영업일", value: "5" },
              { label: "7영업일", value: "7" },
              { label: "10영업일", value: "10" },
              { label: "14영업일", value: "14" },
              { label: "20영업일", value: "20" },
              { label: "30영업일", value: "30" },
            ]}
          />
        </>
      )}

      {tab === "between" && (
        <>
          <div className="field-row">
            <DateField id="bd-start" label="시작일" value={startStr} onChange={setStartStr} />
            <DateField id="bd-end" label="종료일" value={endStr} onChange={setEndStr} />
          </div>
          <div className="chips" style={{ marginTop: -8, marginBottom: 14 }}>
            <button type="button" className="chip" onClick={() => applyPeriodPreset("thisMonth")}>이번 달</button>
            <button type="button" className="chip" onClick={() => applyPeriodPreset("nextMonth")}>다음 달</button>
            <button type="button" className="chip" onClick={() => applyPeriodPreset("y2026")}>2026년 전체</button>
            <button type="button" className="chip" onClick={() => applyPeriodPreset("y2027")}>2027년 전체</button>
          </div>
          <label className="check" style={{ marginBottom: 10 }}>
            <input
              type="checkbox"
              checked={betweenIncludeStart}
              onChange={(e) => setBetweenIncludeStart(e.target.checked)}
            />
            시작일 포함 (월별·연간 총 근무일수를 셀 때 기본 적용)
          </label>
        </>
      )}

      {tab === "deadline" && (
        <>
          <DateField
            id="bd-deadline-base"
            label="기산일 (수령일·통지일·계약일)"
            value={deadlineBaseStr}
            onChange={setDeadlineBaseStr}
          />
          <NumberField
            id="bd-deadline-days"
            label="기한 일수 (달력 일수)"
            value={deadlineDaysInput}
            onChange={setDeadlineDaysInput}
            unit="일"
            decimals={0}
            help="민법 제157조(초일 불산입)와 제161조(말일이 토요일·공휴일이면 익일 만료)를 적용합니다."
            chips={[
              { label: "7일 (청약철회)", value: "7" },
              { label: "14일 (이의·방판)", value: "14" },
              { label: "30일", value: "30" },
              { label: "60일", value: "60" },
              { label: "90일", value: "90" },
            ]}
          />
          <label className="check" style={{ marginBottom: 10 }}>
            <input
              type="checkbox"
              checked={deadlineIncludeStart}
              onChange={(e) => setDeadlineIncludeStart(e.target.checked)}
            />
            오전 0시 시작 (초일 산입 예외 적용)
          </label>
        </>
      )}

      <details className="more">
        <summary>세부 옵션 (공휴일·토요일·회사 추가 휴무일)</summary>
        <div>
          {tab !== "deadline" && (
            <>
              <label className="check">
                <input
                  type="checkbox"
                  checked={excludeHolidays}
                  onChange={(e) => setExcludeHolidays(e.target.checked)}
                />
                대한민국 법정공휴일·대체공휴일 제외 (2025~2028년)
              </label>
              <label className="check">
                <input
                  type="checkbox"
                  checked={excludeSaturday}
                  onChange={(e) => setExcludeSaturday(e.target.checked)}
                />
                토요일 제외 (주 5일제 기준 — 토요일 근무 업종이면 해제)
              </label>
            </>
          )}
          {tab === "add" && (
            <label className="check">
              <input
                type="checkbox"
                checked={addIncludeStart}
                onChange={(e) => setAddIncludeStart(e.target.checked)}
              />
              기준일이 영업일이면 당일을 1영업일째로 포함 (기본은 초일 제외)
            </label>
          )}
          <div className="field" style={{ marginTop: 14, marginBottom: 8 }}>
            <label className="field-label" htmlFor="bd-custom-holiday">
              회사 추가 휴무일 (창립기념일·임시휴무 등, 선택)
            </label>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                id="bd-custom-holiday"
                type="date"
                className="input"
                value={customDateInput}
                min="2020-01-01"
                max="2035-12-31"
                onChange={(e) => setCustomDateInput(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-ghost"
                style={{ flex: "none", height: 52 }}
                onClick={addCustomHoliday}
                disabled={!parseYMD(customDateInput)}
              >
                추가
              </button>
            </div>
            {customHolidays.length > 0 && (
              <div className="chips" style={{ marginTop: 10 }}>
                {customHolidays.map((d) => (
                  <button
                    key={d}
                    type="button"
                    className="chip"
                    onClick={() => removeCustomHoliday(d)}
                    aria-label={`${d} 추가 휴무일 삭제`}
                  >
                    {d}
                    <Icon name="close" size={14} />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </details>

      {tab === "add" && addResult && (() => {
        const dirLabel = direction === "after" ? "뒤" : "전";
        const absCal = Math.abs(addResult.calendarDays);
        const targetLabel = formatKoreanDate(addResult.target);
        const copyText = `${formatKoreanDate(addResult.base)} 기준 ${comma(stepVal)}영업일 ${dirLabel}: ${targetLabel} (달력 기준 ${comma(absCal)}일 ${dirLabel})`;
        return (
          <div className="result" aria-live="polite">
            <div className="result-label">
              {formatKoreanDate(addResult.base)} 기준 {comma(stepVal)}영업일 {dirLabel}
            </div>
            <div className="result-big">{targetLabel}</div>
            <div className="result-sub">
              {stepVal === 0
                ? "0영업일 이동으로 기준일 당일입니다."
                : `달력 기준 ${comma(absCal)}일 ${dirLabel} (주말 ${comma(addResult.skippedWeekends)}일 · 평일 공휴일 ${comma(addResult.skippedWeekdayHolidays)}일 제외)`}
            </div>

            <table className="result-table">
              <tbody>
                <tr>
                  <th>기준일</th>
                  <td>
                    {formatKoreanDate(addResult.base)} ({addResult.baseIsBusinessDay ? "영업일" : "휴일"})
                  </td>
                </tr>
                <tr>
                  <th>달력 경과 일수</th>
                  <td>{comma(absCal)}일</td>
                </tr>
                <tr>
                  <th>건너뛴 주말</th>
                  <td>{comma(addResult.skippedWeekends)}일</td>
                </tr>
                <tr>
                  <th>건너뛴 평일 공휴일·추가 휴무</th>
                  <td>{comma(addResult.skippedWeekdayHolidays)}일</td>
                </tr>
              </tbody>
            </table>

            <HolidayList holidays={addResult.holidays} title="구간에 포함된 공휴일 보기" />
            <UnsupportedWarning years={addResult.unsupportedYears} />
            <ResultActions text={copyText} />
          </div>
        );
      })()}

      {tab === "between" && betweenResult && (() => {
        const copyText = `${formatKoreanDate(betweenResult.start)} ~ ${formatKoreanDate(betweenResult.end)} 영업일: ${comma(betweenResult.businessDays)}일 (전체 ${comma(betweenResult.totalDays)}일 중 휴일 ${comma(betweenResult.nonBusinessDays)}일)`;
        return (
          <div className="result" aria-live="polite">
            <div className="result-label">
              {formatKoreanDate(betweenResult.start)} ~ {formatKoreanDate(betweenResult.end)}
            </div>
            <div className="result-big">{comma(betweenResult.businessDays)}영업일</div>
            <div className="result-sub">
              전체 {comma(betweenResult.totalDays)}일 중 휴일 {comma(betweenResult.nonBusinessDays)}일 제외
              {betweenResult.swapped ? " (시작·종료일을 자동으로 정렬했습니다)" : ""}
            </div>

            <div className="stat-grid">
              <div className="stat">
                <div className="stat-k">전체 일수</div>
                <div className="stat-v">{comma(betweenResult.totalDays)}일</div>
              </div>
              <div className="stat">
                <div className="stat-k">영업일</div>
                <div className="stat-v">{comma(betweenResult.businessDays)}일</div>
              </div>
              <div className="stat">
                <div className="stat-k">주말</div>
                <div className="stat-v">{comma(betweenResult.weekendDays)}일</div>
              </div>
              <div className="stat">
                <div className="stat-k">평일 공휴일</div>
                <div className="stat-v">{comma(betweenResult.weekdayHolidayDays + betweenResult.customHolidayDays)}일</div>
              </div>
            </div>

            <HolidayList holidays={betweenResult.holidays} title="기간 내 공휴일 목록 보기" />
            <UnsupportedWarning years={betweenResult.unsupportedYears} />
            <ResultActions text={copyText} />
          </div>
        );
      })()}

      {tab === "deadline" && deadlineResult && (() => {
        const finalLabel = formatKoreanDate(deadlineResult.finalEnd);
        const rawLabel = formatKoreanDate(deadlineResult.rawEnd);
        const copyText = `${formatKoreanDate(deadlineResult.base)} 기준 ${comma(deadlineResult.days)}일 기한 만료일: ${finalLabel}${deadlineResult.extendedDays > 0 ? ` (민법 제161조 적용, ${deadlineResult.extendedDays}일 연장)` : ""}`;
        return (
          <div className="result" aria-live="polite">
            <div className="result-label">
              {formatKoreanDate(deadlineResult.base)} 기준 {comma(deadlineResult.days)}일 기한 만료일
            </div>
            <div className="result-big">{finalLabel}</div>
            <div className="result-sub">
              {deadlineResult.extendedDays > 0
                ? `원래 말일(${rawLabel})이 휴일이라 민법 제161조에 따라 ${deadlineResult.extendedDays}일 연장되었습니다.`
                : `말일(${rawLabel})이 평일이어서 추가 연장 없이 그대로 만료됩니다.`}
            </div>

            <table className="result-table">
              <tbody>
                <tr>
                  <th>초일 불산입 기준 원래 말일</th>
                  <td>{rawLabel}</td>
                </tr>
                <tr>
                  <th>민법 제161조 연장 일수</th>
                  <td>{deadlineResult.extendedDays > 0 ? `+${deadlineResult.extendedDays}일` : "없음"}</td>
                </tr>
                {deadlineResult.extendedReasons.map((x) => (
                  <tr key={toYMDString(x.date)}>
                    <th>연장 사유 ({formatKoreanDate(x.date)})</th>
                    <td>{x.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <UnsupportedWarning years={deadlineResult.unsupportedYears} />
            <ResultActions text={copyText} />
          </div>
        );
      })()}
    </div>
  );
}
