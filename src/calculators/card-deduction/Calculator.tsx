"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { MoneyInput, ResultActions, Stepper } from "@/components/ui";
import { CARD } from "@/data/rates/year-end-tax";
import { EMPTY_YEAR_END, cardDeduction, debitToLimit, yearEndTax } from "@/lib/calc/year-end";
import { comma, won } from "@/lib/format";

export default function CardDeductionCalculator() {
  const [gross, setGross] = useState(40_000_000);
  const [children, setChildren] = useState(0);
  const [credit, setCredit] = useState(12_000_000);
  const [debit, setDebit] = useState(5_000_000);
  const [market, setMarket] = useState(0);
  const [transit, setTransit] = useState(600_000);
  const [culture, setCulture] = useState(0);

  const low = gross <= CARD.incomeLine;
  const card = { credit, debit, market, transit, culture };
  const input = { ...card, gross, children };
  const r = cardDeduction(input);
  const more = debitToLimit(input);

  // 절세액: 본인과 자녀 공제, 4대보험만 있는 경우를 기준으로 카드 공제 유무를 비교
  const base = { ...EMPTY_YEAR_END, gross, kids: children };
  const saved = Math.floor((yearEndTax(base).finalTax - yearEndTax({ ...base, card }).finalTax) * 1.1);

  return (
    <div>
      <MoneyInput id="gross" label="총급여 (연봉에서 비과세를 뺀 금액)" value={gross} onChange={setGross} quickMode="set" quick={[30_000_000, 40_000_000, 50_000_000, 70_000_000]} />
      <Stepper id="children" label="20세 이하 자녀 수 (기본공제를 받는 자녀)" value={children} onChange={setChildren} max={10} unit="명" help="자녀가 있으면 기본한도가 늘어요. 2026년에 쓴 금액부터 적용돼요." />
      <MoneyInput id="credit" label="신용카드" value={credit} onChange={setCredit} quick={[1_000_000, 5_000_000]} />
      <MoneyInput id="debit" label="체크카드·현금영수증" value={debit} onChange={setDebit} quick={[1_000_000, 5_000_000]} />
      <MoneyInput id="transit" label="대중교통" value={transit} onChange={setTransit} quick={[100_000, 500_000]} />
      <MoneyInput id="market" label="전통시장" value={market} onChange={setMarket} quick={[100_000, 500_000]} />
      {low ? (
        <MoneyInput id="culture" label="도서·공연·영화·헬스장·수영장" value={culture} onChange={setCulture} quick={[100_000, 500_000]} />
      ) : (
        <p className="tiny" style={{ marginBottom: 16 }}>총급여가 7,000만 원을 넘으면 문화비를 따로 공제하지 않아요. 도서·공연·헬스장에 쓴 금액은 결제한 방법에 맞춰 신용카드나 체크카드 칸에 더해 주세요.</p>
      )}
      <p className="tiny">대중교통·전통시장·문화비는 위 카드 금액에 겹쳐 넣지 마세요. 홈택스 간소화 자료에도 따로 나뉘어 나와요.</p>

      <div className="result" aria-live="polite">
        <div className="result-label">신용카드 등 소득공제액</div>
        <div className="result-big">{won(r.deduction)}</div>
        <div className="result-sub">줄어드는 세금 약 {won(saved)} (지방소득세 포함)</div>
        <table className="result-table">
          <tbody>
            <tr><th>전체 사용액</th><td>{won(r.total)}</td></tr>
            <tr><th>공제가 시작되는 금액 (총급여의 25%)</th><td>{won(r.threshold)}</td></tr>
            <tr><th>한도 적용 전 공제액</th><td>{won(r.raw)}</td></tr>
            <tr><th>기본공제 (한도 {comma(r.limit / 10_000)}만 원)</th><td>{won(r.basic)}</td></tr>
            <tr><th>추가공제 (전통시장·대중교통{low ? "·문화비" : ""})</th><td>{won(r.extra)}</td></tr>
            <tr className="total"><th>소득공제액</th><td>{won(r.deduction)}</td></tr>
          </tbody>
        </table>
        {gross > 0 && (
          <p className="note">
            <Icon name="info" size={16} />
            <span>
              {r.total <= r.threshold && <>총급여의 25%까지 <strong>{won(r.threshold - r.total)}</strong> 남아서 아직 공제가 없어요. </>}
              {more > 0
                ? <>체크카드나 현금영수증으로 <strong>{won(more)}</strong>을 더 쓰면 기본한도 {comma(r.limit / 10_000)}만 원이 채워져요. 공제를 받으려고 일부러 더 쓰면 아끼는 세금보다 쓰는 돈이 훨씬 커요.</>
                : <>기본한도를 다 채웠어요. 이제 {low ? "전통시장·대중교통·문화비" : "전통시장·대중교통"} 사용분만 추가로 공제돼요.</>}
            </span>
          </p>
        )}
        <ResultActions text={`총급여 ${won(gross)}, 카드 사용 ${won(r.total)} → 소득공제 ${won(r.deduction)}, 줄어드는 세금 약 ${won(saved)} (2026년 귀속)`} />
      </div>
      <p className="tiny" style={{ marginTop: 10 }}>줄어드는 세금은 본인{children > 0 ? "과 자녀" : ""} 기본공제와 4대보험만 있다고 보고 계산했어요. 다른 공제가 많으면 더 적을 수 있어요.</p>
    </div>
  );
}
