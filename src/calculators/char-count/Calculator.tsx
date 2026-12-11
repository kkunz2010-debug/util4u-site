"use client";

import { useState } from "react";
import { textStats } from "@/lib/calc/life";
import { comma } from "@/lib/format";

export default function CharCountCalculator() {
  const [text, setText] = useState("");
  const s = textStats(text);
  const items: [string, number][] = [
    ["공백 포함", s.withSpaces],
    ["공백 제외", s.withoutSpaces],
    ["단어", s.words],
    ["줄", s.lines],
    ["바이트 (한글 2)", s.bytesKorean2],
    ["바이트 (UTF-8)", s.bytesUtf8],
  ];

  return (
    <div>
      <div className="field">
        <label className="field-label" htmlFor="text">글 입력</label>
        <textarea
          id="text"
          className="input"
          style={{ minHeight: 220, height: "auto", padding: 14, lineHeight: 1.6, resize: "vertical", fontSize: 16 }}
          placeholder="자기소개서, 블로그 글 등을 붙여 넣으세요. 입력한 내용은 이 브라우저 밖으로 전송되지 않아요."
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </div>
      <div className="stat-grid" aria-live="polite">
        {items.map(([label, v]) => (
          <div key={label} className="stat">
            <div className="tiny">{label}</div>
            <div style={{ fontSize: 22, fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>{comma(v)}</div>
          </div>
        ))}
      </div>
      {text && (
        <button type="button" className="btn btn-ghost btn-sm" style={{ marginTop: 12 }} onClick={() => setText("")}>
          지우기
        </button>
      )}
    </div>
  );
}
