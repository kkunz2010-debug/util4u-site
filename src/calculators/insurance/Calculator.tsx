"use client";

import { useEffect, useMemo, useState } from "react";
import { MoneyInput, NumberField, ResultActions, Segmented, defaultRateYear, num } from "@/components/ui";
import { EMPLOYMENT_STABILITY } from "@/data/rates/social-insurance";
import { insuranceBoth, type CompanySize } from "@/lib/calc/work";
import { comma, won } from "@/lib/format";

type Year = "2026" | "2027";
const YEAR_DATE: Record<Year, string> = { "2026": "2026-07-01", "2027": "2027-01-01" };

export default function InsuranceCalculator() {
  const [base, setBase] = useState(3_000_000);
  const [year, setYear] = useState<Year>("2027");
  const [size, setSize] = useState<CompanySize>("under150");
  const [accident, setAccident] = useState("1.47");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 방문자의 오늘 날짜는 브라우저에서만 알 수 있음
    setYear(String(defaultRateYear(new Date(), [2026, 2027])) as Year);
  }, []);

  const r = useMemo(() => insuranceBoth(base, YEAR_DATE[year], size, num(accident) / 100), [base, year, size, accident]);
  const rows: [string, number, number | null][] = [
    ["국민연금", r.employee.pension, r.employer.pension],
    ["건강보험", r.employee.health, r.employer.health],
    ["장기요양보험", r.employee.ltc, r.employer.ltc],
    ["고용보험 (실업급여)", r.employee.employment, r.employer.employment],
    ["고용안정·직업능력개발", 0, r.employer.stability],
    ["산재보험", 0, r.employer.accident],
  ];

  return (
    <div>
      <MoneyInput id="base" label="월 급여 (비과세 제외)" value={base} onChange={setBase} quickMode="set" quick={[2_236_300, 3_000_000, 4_000_000, 5_000_000]} />
      <div className="field">
        <span className="field-label">적용 연도</span>
        <Segmented label="적용 연도" value={year} onChange={setYear} options={[{ value: "2026", label: "2026년" }, { value: "2027", label: "2027년" }]} />
      </div>
      <details className="more">
        <summary>사업주 부담 설정</summary>
        <div>
          <div className="field">
            <label className="field-label" htmlFor="size">회사 규모 (고용안정·직업능력개발)</label>
            <select id="size" className="input" style={{ fontSize: 16 }} value={size} onChange={(e) => setSize(e.target.value as CompanySize)}>
              {EMPLOYMENT_STABILITY.map((s) => (
                <option key={s.key} value={s.key}>{s.label} ({(s.rate * 100).toFixed(2)}%)</option>
              ))}
            </select>
          </div>
          <NumberField id="accident" label="산재보험료율" value={accident} onChange={setAccident} unit="%" decimals={3} help="업종마다 달라요. 기본값은 2026년 평균 1.47%." />
        </div>
      </details>

      <div className="result" aria-live="polite">
        <div className="result-label">근로자 부담 (월)</div>
        <div className="result-big">{won(r.employee.total)}</div>
        <div className="result-sub">사업주 부담 월 {won(r.employer.total)} · 합계 {won(r.total)}</div>
        <table className="result-table">
          <thead>
            <tr><th>항목</th><td className="tiny">근로자</td><td className="tiny">사업주</td></tr>
          </thead>
          <tbody>
            {rows.map(([name, a, b]) => (
              <tr key={name}><th>{name}</th><td>{a ? comma(a) : "−"}</td><td>{b ? comma(b) : "−"}</td></tr>
            ))}
            <tr className="total"><th>합계</th><td>{comma(r.employee.total)}</td><td>{comma(r.employer.total)}</td></tr>
          </tbody>
        </table>
        <ResultActions text={`월 급여 ${won(base)} 4대보험: 근로자 ${won(r.employee.total)}, 사업주 ${won(r.employer.total)} (${year}년)`} />
      </div>
    </div>
  );
}
