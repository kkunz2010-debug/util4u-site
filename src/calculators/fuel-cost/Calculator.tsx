"use client";

import { useState } from "react";
import { NumberField, ResultActions, Segmented, num } from "@/components/ui";
import { EV_TIERS, FUEL_PRICE } from "@/data/rates/fuel-cost";
import { fuelCost } from "@/lib/calc/fuel-cost";
import { comma, won } from "@/lib/format";

type Kind = "gasoline" | "diesel" | "ev";
const DEFAULT: Record<Kind, { eff: string; price: string }> = {
  gasoline: { eff: "12", price: String(FUEL_PRICE.gasoline) },
  diesel: { eff: "14", price: String(FUEL_PRICE.diesel) },
  ev: { eff: "5", price: String(EV_TIERS[3].price) },
};

export default function FuelCostCalculator() {
  const [kind, setKind] = useState<Kind>("gasoline");
  const [km, setKm] = useState("1000");
  const [eff, setEff] = useState(DEFAULT.gasoline.eff);
  const [price, setPrice] = useState(DEFAULT.gasoline.price);
  const ev = kind === "ev";

  const change = (k: Kind) => {
    setKind(k);
    setEff(DEFAULT[k].eff);
    setPrice(DEFAULT[k].price);
  };
  const r = fuelCost({ monthlyKm: num(km), efficiency: num(eff), unitPrice: num(price) });

  return (
    <div>
      <div className="field">
        <span className="field-label">차량 종류</span>
        <Segmented label="차량 종류" value={kind} onChange={change} options={[{ value: "gasoline", label: "휘발유" }, { value: "diesel", label: "경유" }, { value: "ev", label: "전기차" }]} />
      </div>
      <NumberField id="km" label="한 달 주행거리" value={km} onChange={setKm} unit="km" decimals={0} chips={[{ label: "500", value: "500" }, { label: "1,000", value: "1000" }, { label: "1,500", value: "1500" }, { label: "2,000", value: "2000" }]} />
      <NumberField id="eff" label={ev ? "전비" : "연비"} value={eff} onChange={setEff} unit={ev ? "km/kWh" : "km/L"} decimals={1} />
      <NumberField
        id="price"
        label={ev ? "충전 단가" : "리터당 가격"}
        value={price}
        onChange={setPrice}
        unit={ev ? "원/kWh" : "원/L"}
        decimals={ev ? 1 : 0}
        chips={ev ? EV_TIERS.map((t) => ({ label: `${t.label} ${t.price}`, value: String(t.price) })) : undefined}
      />

      <div className="result" aria-live="polite">
        {r.monthly === 0 ? (
          <div className="result-sub">주행거리, 연비, 단가를 모두 넣어 주세요.</div>
        ) : (
          <>
            <div className="result-label">한 달 {ev ? "충전비" : "유류비"}</div>
            <div className="result-big">{won(r.monthly)}</div>
            <div className="result-sub">1년 {won(r.yearly)} · 1km당 약 {comma(r.perKm)}원 · 월 {r.monthlyUnits.toFixed(1)}{ev ? "kWh" : "L"} 사용</div>
            <ResultActions text={`월 ${comma(num(km))}km, ${ev ? "전기차" : kind === "diesel" ? "경유차" : "휘발유차"} → 월 ${won(r.monthly)}, 연 ${won(r.yearly)}`} />
          </>
        )}
      </div>
      <p className="tiny" style={{ marginTop: 10 }}>기본값은 오피넷 전국 평균(2026년 12월 3주)과 공공 충전요금(2026년 8월 시행 5단계) 기준입니다. 실제 주유소·충전사업자 가격과 연비에 맞게 고쳐 쓰세요.</p>
    </div>
  );
}
