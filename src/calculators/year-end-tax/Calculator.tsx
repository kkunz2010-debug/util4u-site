"use client";

import { useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { MoneyInput, ResultActions, Segmented, Stepper } from "@/components/ui";
import { CARD, MORTGAGE_LIMITS } from "@/data/rates/year-end-tax";
import { EMPTY_YEAR_END, yearEndTax, type YearEndInput } from "@/lib/calc/year-end";
import { comma, won } from "@/lib/format";

type CardKey = keyof YearEndInput["card"];

export default function YearEndTaxCalculator() {
  const [f, setF] = useState<YearEndInput>({
    ...EMPTY_YEAR_END,
    gross: 40_000_000,
    card: { credit: 10_000_000, debit: 8_000_000, market: 0, transit: 600_000, culture: 0 },
  });
  const set = <K extends keyof YearEndInput>(k: K) => (v: YearEndInput[K]) => setF((p) => ({ ...p, [k]: v }));
  const setCard = (k: CardKey) => (v: number) => setF((p) => ({ ...p, card: { ...p.card, [k]: v } }));

  const r = useMemo(() => yearEndTax(f), [f]);
  const back = r.refund >= 0;
  const low = f.gross <= CARD.incomeLine;
  const dependents = (f.spouse ? 1 : 0) + f.kids + f.otherDependents;

  return (
    <div>
      <MoneyInput id="gross" label="총급여 (연봉에서 비과세를 뺀 금액)" value={f.gross} onChange={set("gross")} quickMode="set" quick={[30_000_000, 40_000_000, 50_000_000, 70_000_000]} />

      <div className="field">
        <span className="field-label">2026년에 월급에서 뗀 소득세</span>
        <Segmented
          label="소득세 입력 방식"
          value={f.paidTax === null ? "auto" : "manual"}
          onChange={(v) => set("paidTax")(v === "auto" ? null : r.paidTax)}
          options={[{ value: "auto", label: "자동 추정" }, { value: "manual", label: "직접 입력" }]}
        />
        {f.paidTax === null && <div className="input-help">매달 간이세액표대로 뗐다고 보면 약 {won(r.paidTax)}이에요. 급여명세서의 소득세를 더해 직접 넣으면 훨씬 정확해요.</div>}
      </div>
      {f.paidTax !== null && (
        <MoneyInput id="paid" label="1년 동안 뗀 소득세 합계" value={f.paidTax} onChange={set("paidTax")} help="지방소득세는 빼고 넣으세요. 10%를 자동으로 더해 계산해요." />
      )}

      <details className="more" open>
        <summary>부양가족</summary>
        <div>
          <label className="check" style={{ marginTop: 0, marginBottom: 16 }}>
            <input type="checkbox" checked={f.spouse} onChange={(e) => set("spouse")(e.target.checked)} />
            배우자 공제를 받아요 (배우자 총급여 500만 원 이하)
          </label>
          <div className="field-row">
            <Stepper id="kids" label="20세 이하 자녀" value={f.kids} onChange={(n) => setF((p) => ({ ...p, kids: n, creditKids: Math.min(p.creditKids, n) }))} max={10} unit="명" />
            <Stepper id="credit-kids" label="그중 2016년 이전 출생" value={f.creditKids} onChange={set("creditKids")} max={f.kids} unit="명" />
          </div>
          <div className="field-row">
            <Stepper id="others" label="60세 이상 부모 등" value={f.otherDependents} onChange={set("otherDependents")} max={10} unit="명" />
            <Stepper id="seniors" label="70세 이상 가족" value={f.seniors} onChange={set("seniors")} max={1 + dependents} unit="명" />
          </div>
          <Stepper id="disabled" label="장애인 가족 (본인 포함)" value={f.disabled} onChange={set("disabled")} max={1 + dependents} unit="명" />
          <div className="field">
            <span className="field-label">추가공제</span>
            <Segmented label="추가공제" value={f.single} onChange={set("single")} options={[{ value: "none", label: "없음" }, { value: "parent", label: "한부모" }, { value: "woman", label: "부녀자" }]} />
            {f.single === "parent" && <div className="input-help">배우자가 없고 기본공제를 받는 자녀가 있으면 100만 원을 빼요.</div>}
            {f.single === "woman" && <div className="input-help">종합소득금액 3,000만 원 이하인 여성 중 배우자가 있거나, 배우자 없이 부양가족이 있는 세대주면 50만 원을 빼요.</div>}
          </div>
          <div className="field">
            <span className="field-label">2026년에 태어나거나 입양한 자녀</span>
            <Segmented label="출산·입양" value={String(f.birth)} onChange={(v) => set("birth")(Number(v))} options={[{ value: "0", label: "없음" }, { value: "1", label: "첫째" }, { value: "2", label: "둘째" }, { value: "3", label: "셋째+" }]} />
          </div>
          <label className="check" style={{ marginTop: 0, marginBottom: 16 }}>
            <input type="checkbox" checked={f.wedding} onChange={(e) => set("wedding")(e.target.checked)} />
            2026년에 혼인신고를 했어요 (평생 한 번, 50만 원 공제)
          </label>
        </div>
      </details>

      <details className="more" open>
        <summary>카드·현금영수증</summary>
        <div>
          <MoneyInput id="credit" label="신용카드" value={f.card.credit} onChange={setCard("credit")} />
          <MoneyInput id="debit" label="체크카드·현금영수증" value={f.card.debit} onChange={setCard("debit")} />
          <MoneyInput id="transit" label="대중교통" value={f.card.transit} onChange={setCard("transit")} />
          <MoneyInput id="market" label="전통시장" value={f.card.market} onChange={setCard("market")} />
          {low
            ? <MoneyInput id="culture" label="도서·공연·영화·헬스장·수영장" value={f.card.culture} onChange={setCard("culture")} />
            : <p className="tiny" style={{ marginBottom: 16 }}>총급여가 7,000만 원을 넘으면 문화비는 따로 공제되지 않아요. 결제한 방법에 맞춰 위 칸에 더해 주세요.</p>}
        </div>
      </details>

      <details className="more">
        <summary>연금저축·보험료·의료비·교육비·기부금</summary>
        <div>
          <MoneyInput id="pension" label="연금저축 납입액" value={f.pensionSavings} onChange={set("pensionSavings")} help="연 600만 원까지 인정돼요." />
          <MoneyInput id="irp" label="퇴직연금(IRP·DC) 본인 납입액" value={f.irp} onChange={set("irp")} help="연금저축과 합쳐 연 900만 원까지예요." />
          <MoneyInput id="insurance" label="보장성 보험료" value={f.insurance} onChange={set("insurance")} help="실손·암·자동차보험 등을 합쳐 연 100만 원까지예요." />
          <MoneyInput id="medical-own" label="의료비: 본인·65세 이상·6세 이하·장애인" value={f.medicalOwn} onChange={set("medicalOwn")} help="실손보험으로 돌려받은 금액은 빼세요." />
          <MoneyInput id="medical-other" label="의료비: 그 밖의 가족" value={f.medicalOther} onChange={set("medicalOther")} />
          <MoneyInput id="infertility" label="난임시술비" value={f.infertility} onChange={set("infertility")} />
          <MoneyInput id="education" label="교육비" value={f.education} onChange={set("education")} help="1인당 한도까지만 더해 넣으세요. 취학 전·초중고 300만 원, 대학생 900만 원, 본인은 한도가 없어요." />
          <MoneyInput id="donation" label="기부금 (종교단체 외 일반기부금)" value={f.donation} onChange={set("donation")} />
          <MoneyInput id="hometown" label="고향사랑기부금" value={f.hometown} onChange={set("hometown")} />
        </div>
      </details>

      <details className="more">
        <summary>월세·전세대출·주택담보대출·청약저축</summary>
        <div>
          <MoneyInput id="rent" label="1년 동안 낸 월세" value={f.rent} onChange={set("rent")} help="무주택 세대이고 총급여 8,000만 원 이하일 때만 공제돼요." />
          <MoneyInput id="rent-loan" label="전세대출 원리금 상환액" value={f.rentLoan} onChange={set("rentLoan")} />
          <MoneyInput id="subscription" label="주택청약종합저축 납입액" value={f.subscription} onChange={set("subscription")} help="무주택 세대의 세대주나 배우자이고 총급여 7,000만 원 이하면 연 300만 원까지 인정돼요." />
          <MoneyInput id="mortgage" label="주택담보대출 이자 상환액" value={f.mortgageInterest} onChange={set("mortgageInterest")} help="취득할 때 기준시가 6억 원 이하인 집이어야 해요." />
          {f.mortgageInterest > 0 && (
            <div className="field">
              <label className="field-label" htmlFor="mortgage-limit">대출 상환 조건</label>
              <select id="mortgage-limit" className="input" style={{ fontSize: 16 }} value={String(f.mortgageLimit)} onChange={(e) => set("mortgageLimit")(Number(e.target.value))}>
                {MORTGAGE_LIMITS.map((m) => <option key={m.value} value={m.value}>{m.label} (한도 {comma(Number(m.value) / 10_000)}만 원)</option>)}
              </select>
            </div>
          )}
        </div>
      </details>

      <div className="result" aria-live="polite">
        <div className="result-label">{back ? "예상 환급액" : "더 낼 세금"}</div>
        <div className="result-big">{won(Math.abs(r.refund))}</div>
        <div className="result-sub">소득세 {won(Math.abs(r.refundIncome))} + 지방소득세 {won(Math.abs(r.refundLocal))}{r.paidEstimated && " · 뗀 세금은 추정값"}</div>
        <table className="result-table">
          <tbody>
            <tr><th>총급여</th><td>{won(f.gross)}</td></tr>
            <tr><th>근로소득공제</th><td>−{won(r.earnedDeduction)}</td></tr>
            {r.incomeDeductions.map((x) => <tr key={x.label}><th>{x.label}</th><td>−{won(x.amount)}</td></tr>)}
            <tr className="total"><th>과세표준</th><td>{won(r.taxBase)}</td></tr>
            <tr><th>산출세액</th><td>{won(r.computedTax)}</td></tr>
            {r.credits.map((x) => <tr key={x.label}><th>{x.label}</th><td>−{won(x.amount)}</td></tr>)}
            <tr className="total"><th>결정세액 (1년 소득세)</th><td>{won(r.finalTax)}</td></tr>
            <tr><th>이미 낸 소득세{r.paidEstimated && " (추정)"}</th><td>{won(r.paidTax)}</td></tr>
          </tbody>
        </table>
        {(r.usedStandard || (r.finalTax === 0 && f.gross > 0)) && (
          <p className="note">
            <Icon name="info" size={16} />
            <span>
              {r.finalTax === 0
                ? "1년 소득세가 0원이에요. 낸 세금을 모두 돌려받는 상태라 공제를 더 넣어도 환급액은 늘지 않아요."
                : "보험료·의료비·월세 등을 하나씩 공제하는 것보다 표준세액공제 13만 원이 유리해서 그 방법으로 계산했어요."}
            </span>
          </p>
        )}
        <ResultActions text={`총급여 ${won(f.gross)} 연말정산 예상: ${back ? "환급" : "추가 납부"} ${won(Math.abs(r.refund))} (결정세액 ${won(r.finalTax)}, 2026년 귀속)`} />
      </div>
      <p className="tiny" style={{ marginTop: 10 }}>중소기업 취업자 감면, 벤처투자, 정치자금 기부, 이월된 기부금은 계산에 넣지 않았어요. 4대보험료는 총급여로 추정한 값이라 실제 낸 금액과 조금 달라요.</p>
    </div>
  );
}
