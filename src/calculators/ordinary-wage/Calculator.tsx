"use client";

import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { MoneyInput, NumberField, ResultActions, Segmented, defaultRateYear, num } from "@/components/ui";
import { MINIMUM_WAGE, MONTHLY_HOURS_40 } from "@/data/rates/minimum-wage";
import { ordinaryWage, type OrdinaryWageMode, type WorkplaceSize } from "@/lib/calc/ordinary-wage";
import { comma, won } from "@/lib/format";

export default function OrdinaryWageCalculator() {
  const [size, setSize] = useState<WorkplaceSize>("5plus");
  const [mode, setMode] = useState<OrdinaryWageMode>("monthly");
  const [year, setYear] = useState<"2026" | "2027">("2026");

  const [baseMonthly, setBaseMonthly] = useState(2_700_000);
  const [fixedAllowance, setFixedAllowance] = useState(300_000);
  const [annualBonus, setAnnualBonus] = useState(0);
  const [hourlyOrdinary, setHourlyOrdinary] = useState(MINIMUM_WAGE[2026]);
  const [monthlyHours, setMonthlyHours] = useState(String(MONTHLY_HOURS_40));
  const [dailyHours, setDailyHours] = useState("8");

  const [overtimeInput, setOvertimeInput] = useState("8");
  const [nightInput, setNightInput] = useState("2");
  const [holidayWithin8Input, setHolidayWithin8Input] = useState("0");
  const [holidayOver8Input, setHolidayOver8Input] = useState("0");

  useEffect(() => {
    const y = defaultRateYear(new Date(), [2026, 2027]);
    /* eslint-disable react-hooks/set-state-in-effect -- 방문자의 오늘 날짜는 브라우저에서만 알 수 있음 */
    setYear(y === 2027 ? "2027" : "2026");
    setHourlyOrdinary(MINIMUM_WAGE[y]);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const otHours = num(overtimeInput);
  const nightHours = num(nightInput);
  const hol8Hours = num(holidayWithin8Input);
  const holOverHours = num(holidayOver8Input);
  const totalInputHours = otHours + nightHours + hol8Hours + holOverHours;
  const yearNum = Number(year);

  const r = useMemo(
    () =>
      ordinaryWage({
        mode,
        baseMonthly,
        fixedAllowance,
        annualRegularBonus: annualBonus,
        hourlyOrdinary,
        monthlyHours: num(monthlyHours),
        dailyHours: num(dailyHours),
        workplaceSize: size,
        overtimeHours: otHours,
        nightHours,
        holidayWithin8Hours: hol8Hours,
        holidayOver8Hours: holOverHours,
        year: yearNum,
      }),
    [mode, baseMonthly, fixedAllowance, annualBonus, hourlyOrdinary, monthlyHours, dailyHours, size, otHours, nightHours, hol8Hours, holOverHours, yearNum],
  );

  const ready = r.hourlyWage > 0;
  const is5Plus = size === "5plus";

  return (
    <div>
      <div className="field">
        <span className="field-label">사업장 상시 근로자 수</span>
        <Segmented
          label="사업장 규모"
          value={size}
          onChange={setSize}
          options={[
            { value: "5plus", label: "5인 이상 (가산 적용)" },
            { value: "under5", label: "5인 미만 (가산 제외)" },
          ]}
        />
      </div>

      <div className="field">
        <span className="field-label">임금 입력 방식</span>
        <Segmented
          label="임금 입력 방식"
          value={mode}
          onChange={setMode}
          options={[
            { value: "monthly", label: "월 통상임금" },
            { value: "hourly", label: "시급 직접 입력" },
          ]}
        />
      </div>

      {mode === "monthly" ? (
        <>
          <MoneyInput
            id="base-monthly"
            label="월 기본급 (세전)"
            value={baseMonthly}
            onChange={setBaseMonthly}
            quickMode="set"
            quick={[2_236_300, 2_700_000, 3_000_000, 3_500_000, 4_000_000]}
            help="매월 고정으로 받는 기본급을 입력하세요."
          />
          <MoneyInput
            id="fixed-allowance"
            label="매월 고정수당 (직책수당·고정 식대 등, 선택)"
            value={fixedAllowance}
            onChange={setFixedAllowance}
            quickMode="set"
            quick={[0, 200_000, 300_000, 500_000]}
            help="정기적·일률적으로 지급되는 고정수당 합계입니다. 실적 성과급은 제외합니다."
          />
          <MoneyInput
            id="annual-bonus"
            label="연간 정기상여금 (선택)"
            value={annualBonus}
            onChange={setAnnualBonus}
            quickMode="set"
            quick={[0, 3_000_000, 6_000_000, 12_000_000]}
            help="연간 정기상여금을 12로 나누어 월 통상임금에 반영합니다. 없으면 0원으로 두세요."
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
          help="시급제·단시간 근로자는 계약 시급을 입력하세요."
        />
      )}

      <div className="field-row">
        {mode === "monthly" && (
          <NumberField
            id="monthly-hours"
            label="월 소정근로시간"
            value={monthlyHours}
            onChange={setMonthlyHours}
            unit="시간"
            decimals={0}
            help="주 40시간 기준 209시간(주휴 포함)입니다."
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

      <div className="field-row">
        <NumberField
          id="overtime-hours"
          label={`연장근로 (${r.rates.overtime}배)`}
          value={overtimeInput}
          onChange={setOvertimeInput}
          unit="시간"
          decimals={1}
          help="1일 8시간·주 40시간 초과 근무"
          chips={[0, 4, 8, 12].map((v) => ({ label: `${v}시간`, value: String(v) }))}
        />
        <NumberField
          id="night-hours"
          label={is5Plus ? "야간근로 (+0.5배 가산)" : "야간근로 (가산 없음)"}
          value={nightInput}
          onChange={setNightInput}
          unit="시간"
          decimals={1}
          help="22시~06시 근로 (연장·휴일과 겹치면 함께 입력)"
          chips={[0, 2, 4, 8].map((v) => ({ label: `${v}시간`, value: String(v) }))}
        />
      </div>

      <div className="field-row">
        <NumberField
          id="holiday-within-8"
          label={`휴일근로 8시간 이내 (${r.rates.holidayWithin8}배)`}
          value={holidayWithin8Input}
          onChange={setHolidayWithin8Input}
          unit="시간"
          decimals={1}
          help="주휴일·공휴일 1일 8시간 이내분"
          chips={[0, 4, 8].map((v) => ({ label: `${v}시간`, value: String(v) }))}
        />
        <NumberField
          id="holiday-over-8"
          label={`휴일근로 8시간 초과 (${r.rates.holidayOver8}배)`}
          value={holidayOver8Input}
          onChange={setHolidayOver8Input}
          unit="시간"
          decimals={1}
          help="휴일 당일 8시간을 넘긴 초과분"
          chips={[0, 2, 4].map((v) => ({ label: `${v}시간`, value: String(v) }))}
        />
      </div>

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
        {!ready ? (
          <div className="result-sub">통상임금과 소정근로시간을 입력해 주세요.</div>
        ) : (
          <>
            {totalInputHours > 0 ? (
              <>
                <div className="result-label">예상 연장·야간·휴일수당 합계 (세전)</div>
                <div className="result-big">{won(r.totalExtraPay)}</div>
                <div className="result-sub">
                  통상시급 <strong>{won(r.hourlyWage)}</strong> · 1일 통상임금 <strong>{won(r.dailyWage)}</strong>
                </div>
              </>
            ) : (
              <>
                <div className="result-label">시간급 통상임금 (통상시급)</div>
                <div className="result-big">{won(r.hourlyWage)}</div>
                <div className="result-sub">
                  1일 통상임금 <strong>{won(r.dailyWage)}</strong> · 초과근무 시간을 넣으면 수당이 계산됩니다
                </div>
              </>
            )}

            <table className="result-table">
              <tbody>
                {mode === "monthly" && (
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
                {otHours > 0 && (
                  <tr>
                    <th>연장근로수당 ({otHours}시간 × {r.rates.overtime}배)</th>
                    <td>{won(r.overtimePay)}</td>
                  </tr>
                )}
                {nightHours > 0 && (
                  <tr>
                    <th>야간근로 가산수당 ({nightHours}시간 × {r.rates.nightAdd}배)</th>
                    <td>{won(r.nightPay)}</td>
                  </tr>
                )}
                {hol8Hours > 0 && (
                  <tr>
                    <th>휴일근로수당 8시간 이내 ({hol8Hours}시간 × {r.rates.holidayWithin8}배)</th>
                    <td>{won(r.holidayWithin8Pay)}</td>
                  </tr>
                )}
                {holOverHours > 0 && (
                  <tr>
                    <th>휴일근로수당 8시간 초과 ({holOverHours}시간 × {r.rates.holidayOver8}배)</th>
                    <td>{won(r.holidayOver8Pay)}</td>
                  </tr>
                )}
                {totalInputHours > 0 && (
                  <tr className="total">
                    <th>세전 추가수당 합계</th>
                    <td>{won(r.totalExtraPay)}</td>
                  </tr>
                )}
              </tbody>
            </table>

            <table className="result-table">
              <thead>
                <tr>
                  <th scope="col">유형별 1시간 단가 ({is5Plus ? "5인 이상" : "5인 미만"})</th>
                  <td>시간당 금액</td>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th>기본 통상시급 (1.0배)</th>
                  <td>{won(r.hourlyWage)}</td>
                </tr>
                <tr>
                  <th>연장근로 ({r.rates.overtime}배)</th>
                  <td>{won(r.unitRates.overtime)}</td>
                </tr>
                <tr>
                  <th>야간근로 가산 ({is5Plus ? "+0.5배" : "미적용"})</th>
                  <td>{is5Plus ? `+${won(r.unitRates.nightAdd)}` : "0원"}</td>
                </tr>
                <tr>
                  <th>연장 + 야간 중복 ({is5Plus ? "2.0배" : "1.0배"})</th>
                  <td>{won(r.unitRates.overtimeNight)}</td>
                </tr>
                <tr>
                  <th>휴일 8시간 이내 ({r.rates.holidayWithin8}배)</th>
                  <td>{won(r.unitRates.holidayWithin8)}</td>
                </tr>
                <tr>
                  <th>휴일 8시간 초과 ({r.rates.holidayOver8}배)</th>
                  <td>{won(r.unitRates.holidayOver8)}</td>
                </tr>
                <tr>
                  <th>휴일 8시간 초과 + 야간 ({is5Plus ? "2.5배" : "1.0배"})</th>
                  <td>{won(r.unitRates.holidayOver8Night)}</td>
                </tr>
              </tbody>
            </table>

            {r.isBelowMinWage && (
              <p className="note">
                <Icon name="info" size={16} />
                <span>
                  산출된 통상시급({won(r.hourlyWage)})이 {year}년 최저시급({won(r.minWage)})보다 낮습니다. 수습 감액 대상이 아니라면 최저시급 이상으로 지급받아야 합니다.
                </span>
              </p>
            )}

            {!is5Plus && (
              <p className="note">
                <Icon name="info" size={16} />
                <span>
                  상시 5인 미만 사업장은 근로기준법 제11조에 따라 가산수당(50%) 의무가 면제됩니다. 다만 소정근로시간을 넘어 일한 기본 시급(1.0배)은 지급 대상이에요.
                </span>
              </p>
            )}

            {is5Plus && otHours > 12 && (
              <p className="note">
                <Icon name="info" size={16} />
                <span>
                  1주 법정 연장근로 한도는 12시간(주 52시간제)입니다. 한 달 누적 연장근로 시간을 입력한 경우라면 그대로 확인하시면 됩니다.
                </span>
              </p>
            )}

            <ResultActions
              text={
                totalInputHours > 0
                  ? `통상시급 ${won(r.hourlyWage)} (1일 ${won(r.dailyWage)}) · 예상 추가수당 ${won(r.totalExtraPay)}`
                  : `통상시급 ${won(r.hourlyWage)} · 1일 통상임금 ${won(r.dailyWage)}`
              }
            />
          </>
        )}
      </div>

      <p className="tiny" style={{ marginTop: 10 }}>
        세금·4대보험 공제 전 금액입니다. 사내 취업규칙의 원 단위 절사·반올림 기준과 통상임금 산입 수당 범위에 따라 실제 급여명세서와 소폭 차이가 날 수 있습니다.
      </p>
    </div>
  );
}
