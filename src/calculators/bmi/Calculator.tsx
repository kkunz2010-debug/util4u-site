"use client";

import { useState } from "react";
import { NumberField, ResultActions, num } from "@/components/ui";
import { BMI_LEVELS, bmi } from "@/lib/calc/life";

export default function BmiCalculator() {
  const [height, setHeight] = useState("170");
  const [weight, setWeight] = useState("65");
  const r = bmi(num(height), num(weight));

  return (
    <div>
      <div className="field-row">
        <NumberField id="height" label="키" value={height} onChange={setHeight} unit="cm" decimals={1} />
        <NumberField id="weight" label="몸무게" value={weight} onChange={setWeight} unit="kg" decimals={1} />
      </div>
      {!r && <p className="muted small">키와 몸무게를 입력해 주세요.</p>}
      {r && (
        <div className="result" aria-live="polite">
          <div className="result-label">체질량지수 (BMI)</div>
          <div className="result-big">{r.bmi} · {r.level}</div>
          <div className="result-sub">키 {height}cm의 정상 체중 범위: {r.normalMin}~{r.normalMax}kg</div>
          <table className="result-table">
            <tbody>
              {BMI_LEVELS.map((l, i) => {
                const prev = i === 0 ? 0 : BMI_LEVELS[i - 1].max;
                const range = l.max === Infinity ? `${prev} 이상` : prev === 0 ? `${l.max} 미만` : `${prev} ~ ${l.max} 미만`;
                return (
                  <tr key={l.label} className={l.label === r.level ? "total" : undefined}><th>{l.label}</th><td>{range}</td></tr>
                );
              })}
            </tbody>
          </table>
          <ResultActions text={`키 ${height}cm, 몸무게 ${weight}kg → BMI ${r.bmi} (${r.level})`} />
        </div>
      )}
      <p className="tiny" style={{ marginTop: 10 }}>성인 기준이에요. 근육량이 많거나 임신 중이면 BMI가 실제 체지방을 잘 나타내지 못해요. 건강 판단은 의료진과 상담하세요.</p>
    </div>
  );
}
