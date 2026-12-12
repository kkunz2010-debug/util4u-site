"use client";

import { useState } from "react";
import { comma, parseAmount, wonKorean } from "@/lib/format";
import { Icon } from "./Icon";

/** 금액 입력: 콤마 자동, 한글 금액 읽기, 빠른 금액 버튼 */
export function MoneyInput({
  id,
  label,
  value,
  onChange,
  quick = [],
  quickMode = "add",
  help,
}: {
  id: string;
  label: string;
  value: number;
  onChange: (n: number) => void;
  /** 빠른 버튼 금액 */
  quick?: number[];
  /** add: 누를 때마다 더하기, set: 그 금액으로 설정 */
  quickMode?: "add" | "set";
  help?: string;
}) {
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>{label}</label>
      <div className="input-wrap">
        <input
          id={id}
          className="input input-has-suffix"
          inputMode="numeric"
          autoComplete="off"
          placeholder="0"
          value={value ? comma(value) : ""}
          onChange={(e) => onChange(parseAmount(e.target.value))}
        />
        <span className="input-suffix">원</span>
      </div>
      <div className="input-help" aria-live="polite">{wonKorean(value)}</div>
      {help && <div className="input-help">{help}</div>}
      {quick.length > 0 && (
        <div className="chips">
          {quick.map((q) => (
            <button key={q} type="button" className="chip" onClick={() => onChange(quickMode === "add" ? value + q : q)}>
              {quickMode === "add" ? "+" : ""}{wonKorean(q).replace("원", "")}
            </button>
          ))}
          {value > 0 && (
            <button type="button" className="chip" onClick={() => onChange(0)}>지우기</button>
          )}
        </div>
      )}
    </div>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div className="segmented" role="group" aria-label={label} style={{ marginBottom: 18 }}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function DateField({
  id,
  label,
  value,
  onChange,
  help,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  help?: string;
}) {
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>{label}</label>
      <input id={id} type="date" className="input" value={value} min="1900-01-01" max="2200-12-31" onChange={(e) => onChange(e.target.value)} />
      {help && <div className="input-help">{help}</div>}
    </div>
  );
}

/** 결과 복사 + 링크 공유 */
export function ResultActions({ text }: { text: string }) {
  const [done, setDone] = useState<"" | "copy" | "share">("");
  const flash = (k: "copy" | "share") => {
    setDone(k);
    setTimeout(() => setDone(""), 1600);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      flash("copy");
    } catch {}
  };
  const share = async () => {
    const url = location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: document.title, text, url });
      } else {
        await navigator.clipboard.writeText(url);
        flash("share");
      }
    } catch {}
  };
  return (
    <div className="result-actions">
      <button type="button" className="btn btn-ghost btn-sm" onClick={copy}><Icon name={done === "copy" ? "check" : "copy"} size={16} />{done === "copy" ? "복사됨" : "결과 복사"}</button>
      <button type="button" className="btn btn-ghost btn-sm" onClick={share}><Icon name={done === "share" ? "check" : "share"} size={16} />{done === "share" ? "링크 복사됨" : "공유하기"}</button>
    </div>
  );
}

/** 숫자 증감 버튼 (가족 수 등) */
export function Stepper({
  id,
  label,
  value,
  onChange,
  min = 0,
  max = 99,
  unit = "",
  help,
}: {
  id: string;
  label: string;
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  unit?: string;
  help?: string;
}) {
  const set = (n: number) => onChange(Math.min(max, Math.max(min, n)));
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>{label}</label>
      <div className="stepper">
        <button type="button" aria-label={`${label} 줄이기`} onClick={() => set(value - 1)} disabled={value <= min}>−</button>
        <input id={id} inputMode="numeric" value={value} onChange={(e) => set(Number(e.target.value.replace(/[^0-9]/g, "")) || min)} />
        <span className="stepper-unit">{unit}</span>
        <button type="button" aria-label={`${label} 늘리기`} onClick={() => set(value + 1)} disabled={value >= max}>+</button>
      </div>
      {help && <div className="input-help">{help}</div>}
    </div>
  );
}

/** 기준 연도 기본값: 12월부터는 다음 해 요율을 먼저 보여 준다 */
export function defaultRateYear(today: Date, years: number[]): number {
  const y = today.getMonth() === 11 ? today.getFullYear() + 1 : today.getFullYear();
  return years.includes(y) ? y : years.filter((v) => v <= y).at(-1) ?? years[0];
}

/** 숫자 입력 (소수 허용, 단위 표시) — 금리·개월·키 등 */
export function NumberField({
  id,
  label,
  value,
  onChange,
  unit,
  decimals = 2,
  help,
  chips,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  unit?: string;
  /** 허용할 소수 자릿수 (0이면 정수만) */
  decimals?: number;
  help?: string;
  chips?: { label: string; value: string }[];
}) {
  const clean = (raw: string) => {
    let v = raw.replace(/[^0-9.]/g, "");
    if (decimals === 0) v = v.replace(/\./g, "");
    const [a, ...rest] = v.split(".");
    return rest.length ? `${a}.${rest.join("").slice(0, decimals)}` : a;
  };
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>{label}</label>
      <div className="input-wrap">
        <input id={id} className={`input${unit ? " input-has-suffix" : ""}`} inputMode={decimals ? "decimal" : "numeric"} autoComplete="off" value={value} onChange={(e) => onChange(clean(e.target.value))} />
        {unit && <span className="input-suffix">{unit}</span>}
      </div>
      {help && <div className="input-help">{help}</div>}
      {chips && (
        <div className="chips">
          {chips.map((c) => (
            <button key={c.label} type="button" className="chip" onClick={() => onChange(c.value)}>{c.label}</button>
          ))}
        </div>
      )}
    </div>
  );
}

/** "3.5" 같은 입력 문자열 → 숫자 (빈 값은 0) */
export function num(v: string): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}
