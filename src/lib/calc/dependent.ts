import { DEPENDENT, DEPENDENT_YEAR, PENSION_DEDUCTION, PENSION_DEDUCTION_MAX } from "@/data/rates/dependent";
import { PERSONAL } from "@/data/rates/year-end-tax";
import { earnedIncomeDeduction } from "./year-end";

export type Relation = "spouse" | "parent" | "child" | "sibling";
/** together 같은 주소, away 학업·요양·근무로 잠시 떨어짐, apart 그냥 따로 삶 */
export type Living = "together" | "away" | "apart";

export interface DependentInput {
  relation: Relation;
  birthYear: number;
  disabled: boolean;
  living: Living;
  /** 실제로 생활비를 대며 부양하는지 (따로 사는 부모) */
  supporting: boolean;
  /** 다른 가족이 이미 공제받는지 */
  takenByOther: boolean;
  /** 근로소득 총급여 (일용근로 제외) */
  gross: number;
  /** 과세 대상 연금 (국민연금 등) */
  pension: number;
  /** 사업·기타·양도·퇴직 등 그 밖의 소득금액 */
  other: number;
}

/** 총연금액에서 연금소득공제를 뺀 금액 */
export function pensionIncome(total: number): number {
  const t = Math.max(0, total);
  let s = PENSION_DEDUCTION[0];
  for (const x of PENSION_DEDUCTION) if (t > x.over) s = x;
  return t - Math.min(PENSION_DEDUCTION_MAX, Math.round(s.base + (t - s.over) * s.rate));
}

export function dependentIncome(i: Pick<DependentInput, "gross" | "pension" | "other">) {
  const wage = i.gross - earnedIncomeDeduction(i.gross);
  const pension = pensionIncome(i.pension);
  const total = wage + pension + i.other;
  const wageOnly = i.gross > 0 && i.pension === 0 && i.other === 0;
  const ok = wageOnly ? i.gross <= DEPENDENT.grossMax : total <= DEPENDENT.incomeMax;
  return { wage, pension, other: i.other, total, wageOnly, ok };
}

export interface Check {
  key: "income" | "age" | "living" | "other";
  label: string;
  ok: boolean;
  reason: string;
}

export function checkDependent(i: DependentInput) {
  const income = dependentIncome(i);
  const age = DEPENDENT_YEAR - i.birthYear;
  const young = age <= DEPENDENT.childAgeMax;
  const old = age >= DEPENDENT.elderAgeMin;
  const won = (n: number) => `${Math.round(n).toLocaleString("ko-KR")}원`;

  const ageOk = i.relation === "spouse" || i.disabled || (i.relation === "parent" ? old : i.relation === "child" ? young : young || old);
  const youngBorn = `${DEPENDENT_YEAR - DEPENDENT.childAgeMax}년 이후`;
  const oldBorn = `${DEPENDENT_YEAR - DEPENDENT.elderAgeMin}년까지`;
  const ageNeed = i.relation === "parent" ? `${oldBorn} 태어난 분` : i.relation === "child" ? `${youngBorn} 태어난 자녀` : `${youngBorn} 또는 ${oldBorn} 태어난 형제자매`;
  const livingOk =
    i.relation === "spouse" || i.relation === "child" ? true
    : i.relation === "parent" ? i.living !== "apart" || i.supporting
    : i.living !== "apart";

  const checks: Check[] = [
    {
      key: "income", label: "소득", ok: income.ok,
      reason: income.wageOnly
        ? `총급여 ${won(i.gross)}. 근로소득만 있으면 500만 원까지 돼요.`
        : `소득금액 ${won(income.total)}. 100만 원까지 돼요.`,
    },
    {
      key: "age", label: "나이", ok: ageOk,
      reason: i.relation === "spouse" ? "배우자는 나이를 보지 않아요." : i.disabled ? "장애인은 나이를 보지 않아요." : `${DEPENDENT_YEAR}년에 ${age}세가 돼요. ${ageNeed}만 돼요.`,
    },
    {
      key: "living", label: "함께 생활", ok: livingOk,
      reason:
        i.relation === "spouse" ? "법으로 혼인한 배우자는 따로 살아도 돼요."
        : i.relation === "child" ? "자녀와 손자녀는 따로 살아도 돼요."
        : i.living === "together" ? "12월 31일에 같은 주소에서 함께 살면 돼요."
        : i.living === "away" ? "학업, 요양, 근무로 잠시 떨어져 사는 건 괜찮아요."
        : i.relation === "parent" ? (livingOk ? "따로 살아도 실제로 생활비를 대고 있으면 돼요." : "따로 사는 부모님은 실제로 부양하고 있어야 해요.")
        : "형제자매는 같은 주소에서 함께 살아야 해요.",
    },
    {
      key: "other", label: "중복 공제", ok: !i.takenByOther,
      reason: i.takenByOther ? "한 사람은 한 명만 공제받을 수 있어요. 누가 받을지 먼저 정하세요." : "다른 가족이 공제받지 않아요.",
    },
  ];

  const ok = checks.every((c) => c.ok);
  const senior = ok && age >= DEPENDENT.seniorAgeMin;
  const lines = ok
    ? [
        { label: "기본공제", amount: PERSONAL.basic },
        ...(senior ? [{ label: "경로우대 추가공제 (70세 이상)", amount: PERSONAL.senior }] : []),
        ...(i.disabled ? [{ label: "장애인 추가공제", amount: PERSONAL.disabled }] : []),
      ]
    : [];
  const childCredit = ok && i.relation === "child" && i.birthYear <= DEPENDENT.childCreditBornMax;

  // 나이나 소득 때문에 기본공제가 안 될 때 남는 공제 (소득세법 제59조의4, 조특법 시행령 제121조의2 제3항)
  const others: string[] = [];
  if (!ok && livingOk && !i.takenByOther) {
    others.push("내가 낸 의료비");
    if (i.relation !== "parent") others.push("내가 낸 교육비");
    if (income.ok && i.relation !== "sibling") others.push("이 가족이 쓴 신용카드·현금영수증");
    if (income.ok) others.push("이 가족이 낸 기부금");
  }

  return { ok, checks, others, income, age, lines, total: lines.reduce((s, x) => s + x.amount, 0), childCredit };
}
