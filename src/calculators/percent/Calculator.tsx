"use client";

import { useState } from "react";
import { NumberField, num } from "@/components/ui";
import { percent } from "@/lib/calc/life";

const fmt = (n: number) => (Number.isFinite(n) ? n.toLocaleString("ko-KR", { maximumFractionDigits: 4 }) : "−");

function Row({ id, a, b, labelA, labelB, result }: { id: string; a: [string, (v: string) => void]; b: [string, (v: string) => void]; labelA: string; labelB: string; result: string }) {
  return (
    <div className="panel" style={{ padding: 16, marginBottom: 12 }}>
      <div className="field-row">
        <NumberField id={`${id}-a`} label={labelA} value={a[0]} onChange={a[1]} decimals={4} />
        <NumberField id={`${id}-b`} label={labelB} value={b[0]} onChange={b[1]} decimals={4} />
      </div>
      <div className="result-big" style={{ fontSize: 24 }} aria-live="polite">{result}</div>
    </div>
  );
}

export default function PercentCalculator() {
  const of = [useState("200"), useState("15")] as const;
  const ratio = [useState("30"), useState("200")] as const;
  const change = [useState("100"), useState("120")] as const;
  const updown = [useState("50000"), useState("20")] as const;
  const ch = percent.change(num(change[0][0]), num(change[1][0]));

  return (
    <div>
      <Row id="of" a={of[0]} b={of[1]} labelA="전체 값" labelB="퍼센트 (%)" result={`${fmt(num(of[0][0]))}의 ${fmt(num(of[1][0]))}% = ${fmt(percent.of(num(of[0][0]), num(of[1][0])))}`} />
      <Row id="ratio" a={ratio[0]} b={ratio[1]} labelA="일부 값" labelB="전체 값" result={`${fmt(num(ratio[0][0]))}은(는) ${fmt(num(ratio[1][0]))}의 ${fmt(percent.ratio(num(ratio[0][0]), num(ratio[1][0])))}%`} />
      <Row id="change" a={change[0]} b={change[1]} labelA="이전 값" labelB="이후 값" result={`${Number.isFinite(ch) ? (ch >= 0 ? `${fmt(ch)}% 증가` : `${fmt(-ch)}% 감소`) : "−"}`} />
      <Row
        id="updown"
        a={updown[0]}
        b={updown[1]}
        labelA="원래 값"
        labelB="증감률 (%)"
        result={`올리면 ${fmt(percent.up(num(updown[0][0]), num(updown[1][0])))} · 내리면 ${fmt(percent.down(num(updown[0][0]), num(updown[1][0])))}`}
      />
    </div>
  );
}
