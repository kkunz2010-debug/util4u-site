"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { MoneyInput, ResultActions, Segmented, Stepper } from "@/components/ui";
import { EMPTY_YEAR_END, rentCredit, yearEndTax } from "@/lib/calc/year-end";
import { won } from "@/lib/format";

type Home = "none" | "own";

export default function RentCreditCalculator() {
  const [gross, setGross] = useState(40_000_000);
  const [rent, setRent] = useState(600_000);
  const [months, setMonths] = useState(12);
  const [home, setHome] = useState<Home>("none");
  const [spouseGross, setSpouseGross] = useState(0);
  const [spouseRent, setSpouseRent] = useState(0);
  const [spouseMonths, setSpouseMonths] = useState(12);

  const yearly = rent * months;
  const own = home === "own";
  const r = rentCredit(gross, yearly);
  const credit = own ? 0 : r.credit;
  const spouse = rentCredit(spouseGross, spouseRent * spouseMonths, r.base);
  const spouseCredit = own || !r.credit ? 0 : spouse.credit;

  // 월세 공제 전에 남아 있는 세금 (본인 공제와 4대보험만 있는 경우)
  const remaining = yearEndTax({ ...EMPTY_YEAR_END, gross }).finalTax;
  const capped = credit > remaining;

  const why = own ? "12월 31일에 세대가 집을 갖고 있으면 월세 세액공제를 받을 수 없어요." : !r.eligible && gross > 0 ? "총급여가 8,000만 원을 넘으면 월세 세액공제를 받을 수 없어요." : "";

  return (
    <div>
      <MoneyInput id="gross" label="총급여 (연봉에서 비과세를 뺀 금액)" value={gross} onChange={setGross} quickMode="set" quick={[30_000_000, 40_000_000, 55_000_000, 70_000_000]} />
      <MoneyInput id="rent" label="월세 (관리비 제외)" value={rent} onChange={setRent} quickMode="set" quick={[400_000, 500_000, 600_000, 800_000]} />
      <Stepper id="months" label="2026년에 월세를 낸 개월 수" value={months} onChange={setMonths} min={1} max={12} unit="개월" />
      <div className="field">
        <span className="field-label">12월 31일 기준 우리 세대가 가진 집</span>
        <Segmented label="주택 소유" value={home} onChange={setHome} options={[{ value: "none", label: "없음 (무주택)" }, { value: "own", label: "있음" }]} />
      </div>
      <details className="more">
        <summary>배우자도 다른 지역에서 월세를 내고 있어요</summary>
        <div>
          <MoneyInput id="spouse-gross" label="배우자 총급여" value={spouseGross} onChange={setSpouseGross} />
          <MoneyInput id="spouse-rent" label="배우자 월세" value={spouseRent} onChange={setSpouseRent} />
          <Stepper id="spouse-months" label="배우자가 월세를 낸 개월 수" value={spouseMonths} onChange={setSpouseMonths} min={1} max={12} unit="개월" help="시·군·구가 다른 곳에 주소를 둔 부부만 해당돼요. 두 사람의 월세를 합쳐 연 1,000만 원까지예요." />
        </div>
      </details>

      <div className="result" aria-live="polite">
        <div className="result-label">월세 세액공제액</div>
        <div className="result-big">{won(credit + spouseCredit)}</div>
        <div className="result-sub">{why || `지방소득세까지 더하면 최대 ${won(Math.floor((credit + spouseCredit) * 1.1))}`}</div>
        {!why && (
          <table className="result-table">
            <tbody>
              <tr><th>1년 동안 낸 월세</th><td>{won(yearly)}</td></tr>
              <tr><th>공제 대상 금액 (연 1,000만 원까지)</th><td>{won(r.base)}</td></tr>
              <tr><th>공제율</th><td>{Math.round(r.rate * 100)}%</td></tr>
              {spouseCredit > 0 && <tr><th>배우자 공제 ({won(spouse.base)} × {Math.round(spouse.rate * 100)}%)</th><td>{won(spouseCredit)}</td></tr>}
              <tr className="total"><th>세액공제액</th><td>{won(credit + spouseCredit)}</td></tr>
            </tbody>
          </table>
        )}
        {(why || capped) && (
          <p className="note">
            <Icon name="info" size={16} />
            <span>
              {why
                ? "대신 월세를 현금영수증으로 신고하면 신용카드 소득공제(30%)에 넣을 수 있어요. 홈택스의 주택임차료 현금영수증 메뉴에서 신청해요."
                : <>이 총급여에서 월세 공제 전에 남는 소득세는 약 <strong>{won(remaining)}</strong>이에요. 공제액이 더 커도 낸 세금보다 많이 돌려받지는 못해요.</>}
            </span>
          </p>
        )}
        <ResultActions text={`총급여 ${won(gross)}, 연 월세 ${won(yearly)} → 월세 세액공제 ${won(credit + spouseCredit)} (2026년 귀속)`} />
      </div>
      <p className="tiny" style={{ marginTop: 10 }}>남는 소득세는 본인 기본공제와 4대보험만 있다고 보고 계산했어요. 집의 면적·기준시가와 전입신고 조건은 아래 설명에서 확인하세요.</p>
    </div>
  );
}
