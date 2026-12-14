"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { MoneyInput, NumberField, ResultActions, Segmented, num } from "@/components/ui";
import { checkDependent, type Living, type Relation } from "@/lib/calc/dependent";
import { won } from "@/lib/format";

const NAME: Record<Relation, string> = { spouse: "배우자", parent: "부모님", child: "자녀", sibling: "형제자매" };
const DEFAULT_BIRTH: Record<Relation, string> = { spouse: "1985", parent: "1958", child: "2012", sibling: "2007" };

export default function DependentCheckCalculator() {
  const [relation, setRelation] = useState<Relation>("parent");
  const [birth, setBirth] = useState(DEFAULT_BIRTH.parent);
  const [living, setLiving] = useState<Living>("apart");
  const [supporting, setSupporting] = useState(true);
  const [disabled, setDisabled] = useState(false);
  const [taken, setTaken] = useState(false);
  const [gross, setGross] = useState(0);
  const [pension, setPension] = useState(0);
  const [other, setOther] = useState(0);

  const pick = (v: Relation) => {
    setRelation(v);
    setBirth(DEFAULT_BIRTH[v]);
    setLiving(v === "parent" ? "apart" : "together");
  };

  const birthYear = num(birth);
  const ready = birthYear >= 1900 && birthYear <= 2026;
  const r = checkDependent({ relation, birthYear, disabled, living, supporting, takenByOther: taken, gross, pension, other });
  const failed = r.checks.filter((c) => !c.ok);
  const soon = !r.income.ok && (r.income.wageOnly ? gross <= 7_500_000 : r.income.total <= 3_000_000);

  return (
    <div>
      <div className="field">
        <span className="field-label">누구를 공제받으려고 하나요?</span>
        <Segmented label="관계" value={relation} onChange={pick} options={[{ value: "parent", label: "부모님" }, { value: "spouse", label: "배우자" }, { value: "child", label: "자녀" }, { value: "sibling", label: "형제자매" }]} />
        <div className="input-help">
          {relation === "parent" && "조부모님과 배우자의 부모님도 여기에 해당해요."}
          {relation === "spouse" && "혼인신고를 한 배우자만 해당돼요. 12월 31일을 기준으로 봐요."}
          {relation === "child" && "손자녀와 입양한 자녀도 여기에 해당해요."}
          {relation === "sibling" && "배우자의 형제자매도 여기에 해당해요. 형제자매의 배우자는 안 돼요."}
        </div>
      </div>

      <NumberField id="birth" label="태어난 해" value={birth} onChange={setBirth} unit="년" decimals={0} />

      {(relation === "parent" || relation === "sibling") && (
        <div className="field">
          <span className="field-label">12월 31일에 함께 사나요?</span>
          <Segmented label="함께 사는지" value={living} onChange={setLiving} options={[{ value: "together", label: "함께 살아요" }, { value: "away", label: "잠시 떨어짐" }, { value: "apart", label: "따로 살아요" }]} />
          {living === "away" && <div className="input-help">학업, 병 치료, 근무 때문에 원래 집을 잠시 떠난 경우예요.</div>}
          {living === "apart" && relation === "parent" && (
            <label className="check" style={{ marginTop: 0 }}>
              <input type="checkbox" checked={supporting} onChange={(e) => setSupporting(e.target.checked)} />
              내가 생활비를 보내며 실제로 부양하고 있어요
            </label>
          )}
        </div>
      )}

      <MoneyInput id="gross" label="이 가족의 2026년 총급여" value={gross} onChange={setGross} help="비과세를 뺀 1년 급여예요. 일용직으로 번 돈은 넣지 마세요." />
      <MoneyInput id="pension" label="과세되는 국민연금 등" value={pension} onChange={setPension} help="1년 합계예요. 2002년 이후 낸 보험료로 받는 몫만 세금을 매겨요. 기초연금, 유족연금, 장애연금은 빼세요." />
      <MoneyInput id="other" label="그 밖의 소득금액" value={other} onChange={setOther} help="사업소득은 수입에서 경비를 뺀 금액, 집이나 땅을 팔았다면 양도소득금액, 퇴직금은 받은 전액을 더해 넣으세요." />

      <label className="check">
        <input type="checkbox" checked={disabled} onChange={(e) => setDisabled(e.target.checked)} />
        장애인이에요 (중증환자로 장애인증명서를 받은 경우 포함)
      </label>
      <label className="check" style={{ marginBottom: 16 }}>
        <input type="checkbox" checked={taken} onChange={(e) => setTaken(e.target.checked)} />
        다른 가족이 이 사람을 공제받고 있어요
      </label>

      <div className="result" aria-live="polite">
        {!ready ? (
          <div className="result-sub">태어난 해를 네 자리로 넣어 주세요.</div>
        ) : (
          <>
            <div className="result-label">2026년 귀속 연말정산, {NAME[relation]}</div>
            <div className="result-big">{r.ok ? "공제 가능" : "공제 불가"}</div>
            <div className="result-sub">{r.ok ? `소득에서 ${won(r.total)}을 빼요` : `${failed.map((c) => c.label).join(", ")} 조건에서 걸려요`}</div>
            <table className="result-table">
              <tbody>
                {r.checks.map((c) => (
                  <tr key={c.key}>
                    <th>{c.label}<span className="tiny" style={{ display: "block", fontWeight: 400 }}>{c.reason}</span></th>
                    <td><span className={`badge ${c.ok ? "badge-good" : "badge-accent"}`}>{c.ok ? "충족" : "안 됨"}</span></td>
                  </tr>
                ))}
                {r.lines.map((x) => <tr key={x.label}><th>{x.label}</th><td>{won(x.amount)}</td></tr>)}
              </tbody>
            </table>
            {r.childCredit && <p className="note"><Icon name="info" size={16} /><span>자녀세액공제도 받아요. 대상 자녀가 1명이면 25만 원, 2명이면 55만 원, 3명부터 1명당 40만 원씩 세금에서 바로 빼요.</span></p>}
            {r.others.length > 0 && <p className="note"><Icon name="info" size={16} /><span>기본공제는 안 되지만 이런 금액은 공제 대상에 넣을 수 있어요: <strong>{r.others.join(", ")}</strong></span></p>}
            {soon && <p className="note"><Icon name="info" size={16} /><span>소득 기준을 300만 원(근로소득만 있으면 총급여 750만 원)으로 올리는 법이 국회를 통과했어요. 2027년 소득부터 적용되는 것으로 알려졌고, 2026년 소득을 정산하는 이번에는 해당되지 않아요.</span></p>}
            <ResultActions text={`${NAME[relation]} 부양가족 공제: ${r.ok ? `가능, 소득공제 ${won(r.total)}` : `불가 (${failed.map((c) => c.label).join(", ")})`} — 2026년 귀속`} />
          </>
        )}
      </div>
      <p className="tiny" style={{ marginTop: 10 }}>이자·배당은 합쳐서 2,000만 원 이하면 넣지 않아도 돼요. 위탁아동과 기초생활수급자는 나이 조건이 달라 이 계산기에서 다루지 않아요.</p>
    </div>
  );
}
