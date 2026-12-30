"use client";

import { useState } from "react";
import { MoneyInput, NumberField, ResultActions, Segmented, num } from "@/components/ui";
import { acquisitionTax } from "@/lib/calc/acquisition-tax";
import { won } from "@/lib/format";

export default function AcquisitionTaxCalculator() {
  const [price, setPrice] = useState(700_000_000);
  const [houses, setHouses] = useState<"1" | "2" | "3" | "4">("1");
  const [adjusted, setAdjusted] = useState<"y" | "n">("n");
  const [temporary, setTemporary] = useState<"n" | "y">("n");
  const [area, setArea] = useState("84");

  const ok = price > 0 && num(area) > 0;
  const n = Number(houses);
  const r = ok ? acquisitionTax({ price, houses: n, adjusted: adjusted === "y", temporary: n === 2 && temporary === "y", area: num(area) }) : null;

  return (
    <div>
      <MoneyInput id="price" label="취득가액(매매 계약 금액)" value={price} onChange={setPrice} quickMode="set" quick={[300_000_000, 600_000_000, 900_000_000, 1_500_000_000]} />
      <div className="field">
        <span className="field-label">이 집을 사면 모두 몇 주택인가요?</span>
        <Segmented label="보유 주택 수" value={houses} onChange={setHouses} options={[{ value: "1", label: "1주택" }, { value: "2", label: "2주택" }, { value: "3", label: "3주택" }, { value: "4", label: "4주택 이상" }]} />
      </div>
      <div className="field">
        <span className="field-label">사는 집이 조정대상지역인가요?</span>
        <Segmented label="조정대상지역" value={adjusted} onChange={setAdjusted} options={[{ value: "y", label: "네" }, { value: "n", label: "아니요" }]} />
      </div>
      {n === 2 && (
        <div className="field">
          <span className="field-label">종전 주택을 기한 안에 팔 예정인가요? (일시적 2주택)</span>
          <Segmented label="일시적 2주택" value={temporary} onChange={setTemporary} options={[{ value: "n", label: "아니요" }, { value: "y", label: "네" }]} />
        </div>
      )}
      <NumberField id="area" label="전용면적" value={area} onChange={setArea} unit="㎡" decimals={2} chips={[{ label: "59㎡", value: "59" }, { label: "84㎡", value: "84" }, { label: "102㎡", value: "102" }]} />

      <div className="result" aria-live="polite">
        {!r ? (
          <div className="result-sub">취득가액과 전용면적을 넣어 주세요.</div>
        ) : (
          <>
            <div className="result-label">내야 할 세금 합계</div>
            <div className="result-big">{won(r.total)}</div>
            <div className="result-sub">{r.heavy ? "다주택 중과가 적용돼요. " : ""}취득세율 {(r.rate * 100).toFixed(2)}%, 세 가지를 합친 실질 부담률은 {(r.effectiveRate * 100).toFixed(2)}%입니다.</div>
            <table className="result-table">
              <tbody>
                <tr><th>취득세</th><td>{won(r.acquisition)}</td></tr>
                <tr><th>지방교육세</th><td>{won(r.education)}</td></tr>
                <tr><th>농어촌특별세</th><td>{r.special === 0 ? "면제(85㎡ 이하)" : won(r.special)}</td></tr>
              </tbody>
            </table>
            <ResultActions text={`취득가액 ${won(price)} → 취득세 등 합계 ${won(r.total)} (취득세 ${won(r.acquisition)}, 지방교육세 ${won(r.education)}, 농특세 ${won(r.special)})`} />
          </>
        )}
      </div>
      <p className="tiny" style={{ marginTop: 10 }}>생애최초 감면, 시가표준액 1억 원 이하 중과 제외, 법인·증여·상속은 반영하지 않았어요. 실제 납부액은 위택스 신고 기준이에요.</p>
    </div>
  );
}
