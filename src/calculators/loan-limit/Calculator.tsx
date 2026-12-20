"use client";

import { useState } from "react";
import { MoneyInput, NumberField, ResultActions, Segmented, num } from "@/components/ui";
import type { LoanRegion } from "@/data/rates/loan-limit";
import { loanLimit } from "@/lib/calc/loan-limit";
import { won } from "@/lib/format";

const BIND = { ltv: "LTV(담보인정비율)", price: "가격별 한도", dsr: "DSR(소득 대비 상환액)" } as const;

export default function LoanLimitCalculator() {
  const [price, setPrice] = useState(800_000_000);
  const [region, setRegion] = useState<LoanRegion>("regulated");
  const [firstTime, setFirstTime] = useState<"n" | "y">("n");
  const [income, setIncome] = useState(80_000_000);
  const [existing, setExisting] = useState(0);
  const [rate, setRate] = useState("4.0");
  const [years, setYears] = useState("30");
  const [bank, setBank] = useState<"b" | "n">("b");

  const ok = price > 0 && income > 0 && num(years) > 0 && num(rate) >= 0;
  const r = ok ? loanLimit({ price, region, firstTime: firstTime === "y", income, existingAnnual: existing, ratePct: num(rate), years: Math.min(40, num(years)), bank: bank === "b" }) : null;

  return (
    <div>
      <MoneyInput id="price" label="집값(시세)" value={price} onChange={setPrice} quickMode="set" quick={[300_000_000, 600_000_000, 1_000_000_000, 2_000_000_000]} />
      <div className="field">
        <span className="field-label">집이 있는 지역</span>
        <Segmented label="지역" value={region} onChange={setRegion} options={[{ value: "regulated", label: "규제지역" }, { value: "capital", label: "수도권 비규제" }, { value: "local", label: "지방" }]} />
        <p className="tiny">규제지역은 서울 전역과 경기 12곳(과천·광명·성남 분당·수정·중원 등)이에요. 정확한 지역은 국토교통부 공고로 확인하세요.</p>
      </div>
      <div className="field">
        <span className="field-label">생애최초 구입인가요?</span>
        <Segmented label="생애최초" value={firstTime} onChange={setFirstTime} options={[{ value: "n", label: "아니요(무주택)" }, { value: "y", label: "네, 생애최초" }]} />
      </div>
      <MoneyInput id="income" label="연소득(세전)" value={income} onChange={setIncome} quickMode="set" quick={[40_000_000, 60_000_000, 80_000_000, 100_000_000]} />
      <MoneyInput id="existing" label="이미 갚고 있는 대출의 연간 원리금" value={existing} onChange={setExisting} quickMode="set" quick={[0, 6_000_000, 12_000_000, 24_000_000]} />
      <div className="field-row">
        <NumberField id="rate" label="새 대출 연 금리" value={rate} onChange={setRate} unit="%" decimals={2} />
        <NumberField id="years" label="대출 기간(최대 40년)" value={years} onChange={setYears} unit="년" decimals={0} chips={[{ label: "20년", value: "20" }, { label: "30년", value: "30" }, { label: "40년", value: "40" }]} />
      </div>
      <div className="field">
        <span className="field-label">대출 받는 곳</span>
        <Segmented label="금융권" value={bank} onChange={setBank} options={[{ value: "b", label: "은행(DSR 40%)" }, { value: "n", label: "제2금융권(DSR 50%)" }]} />
      </div>

      <div className="result" aria-live="polite">
        {!r ? (
          <div className="result-sub">집값, 소득, 금리, 기간을 모두 넣어 주세요.</div>
        ) : (
          <>
            <div className="result-label">예상 최대 대출 한도</div>
            <div className="result-big">{won(r.limit)}</div>
            <div className="result-sub">{r.limit === 0 ? "지금 소득으로는 DSR 한도가 남지 않아요." : `${BIND[r.binding]}에 먼저 걸려요. 한도만큼 받으면 매달 약 ${won(r.monthlyPayment)}을 갚아요.`}</div>
            <table className="result-table">
              <tbody>
                <tr><th>LTV 기준 한도</th><td>{won(r.ltvLimit)}</td></tr>
                <tr><th>가격별 한도(수도권·규제지역)</th><td>{r.priceCap === null ? "해당 없음" : won(r.priceCap)}</td></tr>
                <tr><th>DSR 기준 한도</th><td>{won(r.dsrLimit)}</td></tr>
                <tr><th>DSR 심사 금리</th><td>{(num(rate) + r.stressRatePct).toFixed(2)}% (스트레스 {r.stressRatePct}%p 가산)</td></tr>
              </tbody>
            </table>
            <ResultActions text={`집값 ${won(price)}, 연소득 ${won(income)} → 주담대 예상 한도 ${won(r.limit)} (${BIND[r.binding]} 기준)`} />
          </>
        )}
      </div>
      <p className="tiny" style={{ marginTop: 10 }}>변동금리 원리금균등 기준의 대략적인 값이에요. 방 공제(소액임차보증금), 혼합·주기형 금리, 신용·기타 대출의 DSR 산정은 반영하지 않았어요. 실제 한도는 은행 심사 결과가 기준이에요.</p>
    </div>
  );
}
