"use client";

import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { DateField, MoneyInput, NumberField, ResultActions, Segmented, defaultRateYear, num } from "@/components/ui";
import { MINIMUM_WAGE, MONTHLY_HOURS_40 } from "@/data/rates/minimum-wage";
import { annualLeavePay, annualLeaveUnusedByDate, type WageInputMode } from "@/lib/calc/annual-leave-pay";
import { addMonths, parseYMD, todayLocal, toYMDString } from "@/lib/date";
import { comma, won } from "@/lib/format";

type DayMode = "direct" | "byDate";

export default function AnnualLeavePayCalculator() {
  const [year, setYear] = useState<"2026" | "2027">("2026");
  const [wageMode, setWageMode] = useState<WageInputMode>("monthly");
  const [monthlyOrdinary, setMonthlyOrdinary] = useState(3_000_000);
  const [annualBonus, setAnnualBonus] = useState(0);
  const [hourlyOrdinary, setHourlyOrdinary] = useState(MINIMUM_WAGE[2026]);
  const [monthlyHours, setMonthlyHours] = useState(String(MONTHLY_HOURS_40));
  const [dailyHours, setDailyHours] = useState("8");

  const [dayMode, setDayMode] = useState<DayMode>("direct");
  const [unusedInput, setUnusedInput] = useState("5");
  const [startDate, setStartDate] = useState("");
  const [baseDate, setBaseDate] = useState("");
  const [usedInput, setUsedInput] = useState("5");

  useEffect(() => {
    const now = new Date();
    const t = todayLocal();
    const y = defaultRateYear(now, [2026, 2027]);
    /* eslint-disable react-hooks/set-state-in-effect -- 방문자의 오늘 날짜는 브라우저에서만 알 수 있음 */
    setYear(y === 2027 ? "2027" : "2026");
    setHourlyOrdinary(MINIMUM_WAGE[y]);
    setBaseDate(toYMDString(t));
    setStartDate(toYMDString(addMonths(t, -18)));
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const byDateResult = useMemo(() => {
    const s = parseYMD(startDate);
    const b = parseYMD(baseDate);
    if (!s || !b || startDate > baseDate) return null;
    return annualLeaveUnusedByDate(s, b, num(usedInput));
  }, [startDate, baseDate, usedInput]);

  const effectiveUnusedDays = dayMode === "direct" ? num(unusedInput) : (byDateResult?.unusedDays ?? 0);
  const yearNum = Number(year);

  const r = useMemo(
    () =>
      annualLeavePay({
        mode: wageMode,
        monthlyOrdinary,
        annualRegularBonus: annualBonus,
        hourlyOrdinary,
        monthlyHours: num(monthlyHours),
        dailyHours: num(dailyHours),
        unusedDays: effectiveUnusedDays,
        year: yearNum,
      }),
    [wageMode, monthlyOrdinary, annualBonus, hourlyOrdinary, monthlyHours, dailyHours, effectiveUnusedDays, yearNum],
  );

  const dateInvalid = dayMode === "byDate" && !byDateResult;
  const ready = !dateInvalid && r.dailyWage > 0;
  const presets = [1, 3, 5, 10, 15];

  return (
    <div>
      <div className="field">
        <span className="field-label">임금 입력 방식</span>
        <Segmented
          label="임금 입력 방식"
          value={wageMode}
          onChange={setWageMode}
          options={[
            { value: "monthly", label: "월 통상임금" },
            { value: "hourly", label: "시급 직접 입력" },
          ]}
        />
      </div>

      {wageMode === "monthly" ? (
        <>
          <MoneyInput
            id="monthly-ordinary"
            label="월 통상임금 (세전)"
            value={monthlyOrdinary}
            onChange={setMonthlyOrdinary}
            quickMode="set"
            quick={[2_500_000, 3_000_000, 3_500_000, 4_000_000, 5_000_000]}
            help="기본급과 직책수당·고정 식대 등 매월 정기·일률적으로 받는 수당 합계를 넣으세요."
          />
          <MoneyInput
            id="annual-bonus"
            label="연간 정기상여금 (선택)"
            value={annualBonus}
            onChange={setAnnualBonus}
            quickMode="set"
            quick={[0, 3_000_000, 6_000_000, 12_000_000]}
            help="정기상여금을 12로 나누어 월 통상임금에 합산합니다. 없으면 0원으로 두세요."
          />
        </>
      ) : (
        <MoneyInput
          id="hourly-ordinary"
          label="시간급 통상임금 (시급)"
          value={hourlyOrdinary}
          onChange={setHourlyOrdinary}
          quickMode="set"
          quick={[MINIMUM_WAGE[2026], MINIMUM_WAGE[2027], 15_000, 20_000]}
          help="시급제 또는 단시간 근로자는 계약 시급을 직접 입력하세요."
        />
      )}

      <div className="field-row">
        {wageMode === "monthly" && (
          <NumberField
            id="monthly-hours"
            label="월 소정근로시간"
            value={monthlyHours}
            onChange={setMonthlyHours}
            unit="시간"
            decimals={0}
            help="주 40시간 근무 기준 209시간(유급 주휴 포함)입니다."
            chips={[
              { label: "209시간(주40h)", value: "209" },
              { label: "183시간(주35h)", value: "183" },
              { label: "157시간(주30h)", value: "157" },
            ]}
          />
        )}
        <NumberField
          id="daily-hours"
          label="1일 소정근로시간"
          value={dailyHours}
          onChange={setDailyHours}
          unit="시간"
          decimals={1}
          help="전일제 근로자는 보통 8시간입니다."
          chips={[
            { label: "8시간", value: "8" },
            { label: "7시간", value: "7" },
            { label: "6시간", value: "6" },
            { label: "4시간", value: "4" },
          ]}
        />
      </div>

      <div className="field">
        <span className="field-label">미사용 연차 일수 입력</span>
        <Segmented
          label="연차 일수 입력 방식"
          value={dayMode}
          onChange={setDayMode}
          options={[
            { value: "direct", label: "직접 입력" },
            { value: "byDate", label: "입사일로 계산" },
          ]}
        />
      </div>

      {dayMode === "direct" ? (
        <NumberField
          id="unused-days"
          label="미사용 연차 일수"
          value={unusedInput}
          onChange={setUnusedInput}
          unit="일"
          decimals={2}
          help="반차(0.5일), 반반차(0.25일)처럼 소수 입력을 지원합니다."
          chips={[1, 3, 5, 10, 15].map((v) => ({ label: `${v}일`, value: String(v) }))}
        />
      ) : (
        <>
          <div className="field-row">
            <DateField id="start-date" label="입사일" value={startDate} onChange={setStartDate} />
            <DateField id="base-date" label="기준일 (퇴사일·정산일)" value={baseDate} onChange={setBaseDate} />
          </div>
          <NumberField
            id="used-days"
            label="이미 사용한 연차 일수"
            value={usedInput}
            onChange={setUsedInput}
            unit="일"
            decimals={2}
            help="발생 연차에서 사용한 일수를 자동으로 차감합니다."
            chips={[0, 3, 5, 10].map((v) => ({ label: `${v}일`, value: String(v) }))}
          />
        </>
      )}

      <div className="field">
        <span className="field-label">최저임금 비교 연도</span>
        <Segmented
          label="최저임금 비교 연도"
          value={year}
          onChange={setYear}
          options={[
            { value: "2026", label: `2026년 (${comma(MINIMUM_WAGE[2026])}원)` },
            { value: "2027", label: `2027년 (${comma(MINIMUM_WAGE[2027])}원)` },
          ]}
        />
      </div>

      <div className="result" aria-live="polite">
        {dateInvalid ? (
          <div className="result-sub">입사일이 기준일보다 앞이어야 연차를 계산할 수 있습니다.</div>
        ) : !ready ? (
          <div className="result-sub">통상임금과 근무시간을 입력해 주세요.</div>
        ) : (
          <>
            <div className="result-label">예상 미사용 연차수당 (세전)</div>
            <div className="result-big">{won(r.totalPay)}</div>
            <div className="result-sub">
              1일 통상임금 <strong>{won(r.dailyWage)}</strong> × 미사용 {r.unusedDays}일
            </div>

            <table className="result-table">
              <tbody>
                {wageMode === "monthly" && (
                  <tr>
                    <th>월 환산 통상임금</th>
                    <td>
                      {won(r.effectiveMonthly)}
                      {r.monthlyBonus > 0 && ` (상여 월 ${comma(r.monthlyBonus)}원 포함)`}
                    </td>
                  </tr>
                )}
                <tr>
                  <th>시간급 통상임금</th>
                  <td>{won(r.hourlyWage)}</td>
                </tr>
                <tr>
                  <th>1일 통상임금 ({num(dailyHours)}시간)</th>
                  <td>{won(r.dailyWage)}</td>
                </tr>
                {dayMode === "byDate" && byDateResult && (
                  <tr>
                    <th>발생 연차 / 사용 / 미사용</th>
                    <td>
                      {byDateResult.accruedDays}일 / {byDateResult.usedDays}일 / {byDateResult.unusedDays}일
                    </td>
                  </tr>
                )}
                <tr className="total">
                  <th>세전 연차수당 합계</th>
                  <td>{won(r.totalPay)}</td>
                </tr>
              </tbody>
            </table>

            <table className="result-table">
              <thead>
                <tr>
                  <th scope="col">미사용 일수별 참고</th>
                  <td>세전 수당</td>
                </tr>
              </thead>
              <tbody>
                {presets.map((d) => {
                  const sample = annualLeavePay({
                    mode: wageMode,
                    monthlyOrdinary,
                    annualRegularBonus: annualBonus,
                    hourlyOrdinary,
                    monthlyHours: num(monthlyHours),
                    dailyHours: num(dailyHours),
                    unusedDays: d,
                    year: yearNum,
                  });
                  return (
                    <tr key={d} className={d === r.unusedDays ? "total" : undefined}>
                      <th>{d}일 미사용</th>
                      <td>{won(sample.totalPay)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {r.isBelowMinWage && (
              <p className="note">
                <Icon name="info" size={16} />
                <span>
                  산출된 통상시급({won(r.hourlyWage)})이 {year}년 최저시급({won(r.minWage)})보다 낮습니다. 최저시급 기준 1일 통상임금은 <strong>{won(r.minDailyWage)}</strong>, {r.unusedDays}일 수당은 <strong>{won(r.minTotalPay)}</strong>입니다.
                </span>
              </p>
            )}

            {dayMode === "byDate" && byDateResult && (
              <p className="note">
                <Icon name="info" size={16} />
                <span>{byDateResult.leave.explain} 기준입니다. 회계연도(1월 1일) 관리 사업장은 발생 일수가 다를 수 있어요.</span>
              </p>
            )}

            <ResultActions text={`1일 통상임금 ${won(r.dailyWage)} × 미사용 ${r.unusedDays}일 = 세전 연차수당 ${won(r.totalPay)}`} />
          </>
        )}
      </div>

      <p className="tiny" style={{ marginTop: 10 }}>
        세금·4대보험 공제 전 금액입니다. 회사 급여 규정의 원 단위 절사·반올림 방식과 통상임금 산입 항목에 따라 실제 지급액과 차이가 날 수 있습니다.
      </p>
    </div>
  );
}
