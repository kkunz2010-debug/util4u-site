"use client";

import { useState } from "react";
import { NumberField, ResultActions, num } from "@/components/ui";
import { pyeongToSqm, sqmToPyeong } from "@/lib/calc/life";

const fmt = (n: number) => (Number.isFinite(n) ? n.toLocaleString("ko-KR", { maximumFractionDigits: 2 }) : "0");
const COMMON = [59, 74, 84, 102, 114, 135];

export default function AreaCalculator() {
  const [sqm, setSqm] = useState("84");
  const [pyeong, setPyeong] = useState(fmt(sqmToPyeong(84)).replace(/,/g, ""));

  return (
    <div>
      <div className="field-row">
        <NumberField id="sqm" label="제곱미터" value={sqm} unit="㎡" onChange={(v) => { setSqm(v); setPyeong(v ? String(+sqmToPyeong(num(v)).toFixed(2)) : ""); }} />
        <NumberField id="pyeong" label="평" value={pyeong} unit="평" onChange={(v) => { setPyeong(v); setSqm(v ? String(+pyeongToSqm(num(v)).toFixed(2)) : ""); }} />
      </div>

      <div className="result" aria-live="polite">
        <div className="result-label">변환 결과</div>
        <div className="result-big">{fmt(num(sqm))}㎡ = {fmt(num(pyeong))}평</div>
        <div className="result-sub">1평 = 3.3058㎡ · 1㎡ = 0.3025평</div>
        <table className="result-table">
          <thead><tr><th>아파트 전용면적</th><td className="tiny">평</td></tr></thead>
          <tbody>
            {COMMON.map((s) => (
              <tr key={s}><th>{s}㎡</th><td>{fmt(sqmToPyeong(s))}평</td></tr>
            ))}
          </tbody>
        </table>
        <ResultActions text={`${fmt(num(sqm))}㎡ = ${fmt(num(pyeong))}평`} />
      </div>
      <p className="tiny" style={{ marginTop: 10 }}>흔히 말하는 &lsquo;34평&rsquo;은 공급면적 기준이라, 전용 84㎡(약 25평)에 공용면적을 더한 값이에요.</p>
    </div>
  );
}
