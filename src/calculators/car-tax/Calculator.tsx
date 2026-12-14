"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { NumberField, ResultActions, Segmented, num } from "@/components/ui";
import { CAR_FLAT, CAR_SINGLE_BILL_MAX } from "@/data/rates/car-tax";
import { carTax, type CarKind } from "@/lib/calc/car-tax";
import { comma, won } from "@/lib/format";

const pct = (n: number) => `${Math.round(n * 100)}%`;
const PERIOD = { 1: "1월 16~31일", 3: "3월 16~31일", 6: "6월 16~30일", 9: "9월 16~30일" } as const;

export default function CarTaxCalculator() {
  const [year, setYear] = useState<"2027" | "2026">("2027");
  const [kind, setKind] = useState<CarKind>("car");
  const [cc, setCc] = useState("1998");
  const [load, setLoad] = useState("1000");
  const [reg, setReg] = useState("2021");
  const [half, setHalf] = useState<"1" | "2">("1");

  const taxYear = Number(year);
  const regYear = num(reg);
  const regOk = kind !== "car" || (regYear >= 1950 && regYear <= taxYear);
  const ready = regOk && (kind !== "car" || num(cc) > 0);
  const r = carTax({ kind, cc: num(cc), loadKg: Number(load), taxYear, regYear: kind === "car" ? regYear : taxYear - 1, regHalf: half === "1" ? 1 : 2 });
  const edu = r.edu > 0;
  const fresh = kind === "car" && regYear === taxYear;
  const single = r.tax <= CAR_SINGLE_BILL_MAX;
  const jan = r.prepay[0];
  const showPrepay = year === "2027" && !fresh;

  return (
    <div>
      <div className="field">
        <span className="field-label">세금을 내는 해</span>
        <Segmented label="과세연도" value={year} onChange={setYear} options={[{ value: "2027", label: "2027년" }, { value: "2026", label: "2026년" }]} />
      </div>
      <div className="field">
        <span className="field-label">차 종류 (자가용)</span>
        <Segmented label="차 종류" value={kind} onChange={setKind} options={[{ value: "car", label: "승용차" }, { value: "electric", label: "전기차" }, { value: "van", label: "승합차" }, { value: "truck", label: "화물차" }]} />
        {kind === "car" && <div className="input-help">휘발유, 경유, LPG, 하이브리드 모두 배기량으로 계산해요.</div>}
        {kind === "van" && <div className="input-help">11인승 이상이 승합차예요. 9인승 이하는 승용차로 계산하세요. 대형버스는 금액이 달라요.</div>}
      </div>

      {kind === "car" && (
        <>
          <NumberField id="cc" label="배기량" value={cc} onChange={setCc} unit="cc" decimals={0} help="자동차등록증에 적힌 숫자를 그대로 넣으세요." chips={[998, 1598, 1998, 2497, 3342].map((v) => ({ label: `${comma(v)}cc`, value: String(v) }))} />
          <NumberField id="reg" label="처음 등록한 해" value={reg} onChange={setReg} unit="년" decimals={0} help="중고차도 내가 산 해가 아니라 새 차로 처음 등록한 해예요." />
          <div className="field">
            <span className="field-label">처음 등록한 시기</span>
            <Segmented label="등록 반기" value={half} onChange={setHalf} options={[{ value: "1", label: "1~6월" }, { value: "2", label: "7~12월" }]} />
          </div>
        </>
      )}
      {kind === "truck" && (
        <div className="field">
          <label className="field-label" htmlFor="load">최대적재량</label>
          <select id="load" className="input" style={{ fontSize: 16 }} value={load} onChange={(e) => setLoad(e.target.value)}>
            {CAR_FLAT.truck.map((t) => <option key={t.max} value={t.max}>{t.max / 1000}톤 이하</option>)}
          </select>
        </div>
      )}

      <div className="result" aria-live="polite">
        {!ready ? (
          <div className="result-sub">{regOk ? "배기량을 넣어 주세요." : `처음 등록한 해를 1950~${year}년 사이로 넣어 주세요.`}</div>
        ) : (
          <>
            <div className="result-label">{year}년 1년 자동차세{edu && " (지방교육세 포함)"}</div>
            <div className="result-big">{won(r.total)}</div>
            <div className="result-sub">{showPrepay ? <>1월에 한꺼번에 내면 <strong>{won(jan.yearTotal)}</strong>, {won(jan.saved)} 절약</> : fresh ? "1년 내내 가지고 있을 때 기준" : "6월과 12월에 나눠 내요"}</div>
            <table className="result-table">
              <tbody>
                {kind === "car" && !fresh && <tr><th>차령 (1~6월 / 7~12월)</th><td>{r.first.age}년 / {r.second.age}년</td></tr>}
                {kind === "car" && !fresh && <tr><th>오래된 차 할인</th><td>{r.first.cut === r.second.cut ? pct(r.first.cut) : `${pct(r.first.cut)} / ${pct(r.second.cut)}`}</td></tr>}
                <tr><th>자동차세</th><td>{won(r.tax)}</td></tr>
                {edu && <tr><th>지방교육세 (30%)</th><td>{won(r.edu)}</td></tr>}
                <tr><th>6월에 낼 금액</th><td>{won(r.first.total)}</td></tr>
                <tr><th>12월에 낼 금액</th><td>{won(r.second.total)}</td></tr>
              </tbody>
            </table>
            {showPrepay && (
              <table className="result-table">
                <thead><tr><th scope="col">미리 내는 때</th><td>절약</td><td>1년 합계</td></tr></thead>
                <tbody>
                  {r.prepay.map((p) => <tr key={p.month}><th>{PERIOD[p.month]}</th><td>{won(p.saved)}</td><td>{won(p.yearTotal)}</td></tr>)}
                </tbody>
              </table>
            )}
            {(fresh || single) && (
              <p className="note">
                <Icon name="info" size={16} />
                <span>
                  {fresh
                    ? "올해 처음 등록한 차는 등록한 날부터의 날짜만큼만 내요. 실제 금액은 이보다 적어요."
                    : "교육세를 뺀 자동차세가 1년에 10만 원 이하라 6월에 1년 치가 한꺼번에 나올 수 있어요. 이때도 하반기 세금의 5%를 빼 줘요."}
                </span>
              </p>
            )}
            <ResultActions text={`${year}년 자동차세 ${won(r.total)}${showPrepay ? `, 1월 연납하면 ${won(jan.yearTotal)} (${won(jan.saved)} 절약)` : ""}`} />
          </>
        )}
      </div>
      <p className="tiny" style={{ marginTop: 10 }}>법에서 정한 표준세율로 계산했어요. 장애인·국가유공자 감면, 승용차요일제 할인, 지자체가 조례로 더한 세율은 넣지 않았어요. 끝수를 버리는 순서에 따라 고지서와 몇십 원 다를 수 있어요.</p>
    </div>
  );
}
