import Link from "next/link";
import { severancePay } from "@/lib/calc/work";
import { parseYMD } from "@/lib/date";
import { comma, won } from "@/lib/format";
import type { Guide } from "./types";
import { GTable } from "./ui";

const calc = (start: string, end: string, monthly: number, opt: { bonus?: number; ordinary?: boolean } = {}) =>
  severancePay({ start: parseYMD(start)!, end: parseYMD(end)!, wages3m: monthly * 3, annualBonus: opt.bonus ?? 0, annualLeavePay: 0, monthlyOrdinary: opt.ordinary ? monthly : 0 });
const END = "2027-01-01";
const avg3 = calc("2022-01-01", END, 3e6);
const ord3 = calc("2022-01-01", END, 3e6, { ordinary: true });
const TENURES = [["1년", "2026-01-01"], ["3년", "2024-01-01"], ["5년", "2022-01-01"], ["10년", "2017-01-01"]] as const;

function Body() {
  return (
    <>
      <h2>평균임금만으로 계산하면 덜 나올 수 있어요</h2>
      <p>퇴직금은 보통 &ldquo;한 달 치 월급 × 근무 연수&rdquo;로 알려져 있지만, 법에서는 1일 평균임금으로 계산해요. 퇴직 전 3개월 임금을 그 기간의 날짜 수로 나눈 금액이에요. 그런데 이 1일 평균임금이 1일 <strong>통상임금</strong>보다 적으면 통상임금을 쓰도록 정해져 있어요(근로기준법 제2조 제2항).</p>
      <p>월급이 300만 원으로 고정된 사람을 예로 들어 볼게요. 5년 일하고 2027년 1월 1일에 퇴직하는 경우예요.</p>
      <GTable
        caption="월급 300만 원이 모두 고정급, 2022.1.1 입사, 2027.1.1 퇴직 (단위: 원)"
        head={["항목", "평균임금 기준", "통상임금 기준"]}
        rows={[
          ["계산식", "900만 ÷ 92일", "300만 ÷ 209 × 8"],
          ["1일 금액", comma(Math.floor(avg3.averageDailyWage)), comma(Math.floor(ord3.ordinaryDailyWage))],
          ["퇴직금", comma(avg3.severance), comma(ord3.severance)],
        ]}
        strong={[2]}
      />
      <p>
        두 값의 차이가 <strong>{won(ord3.severance - avg3.severance)}</strong>이에요. 평균임금은 쉬는 날까지 모두 포함한 날짜로 나누지만, 통상임금은 시간급에 하루 8시간을 곱해요. 그래서 월급에서 고정급 비중이 클수록 통상임금이 높게 나와요. 회사가 준 퇴직금 계산서를 받으면 통상임금과 비교했는지 꼭 확인하세요.
      </p>

      <h2>근무 기간과 월급별 퇴직금</h2>
      <p>월급이 모두 고정급이라고 보고 통상임금으로 계산한 표예요. 연장수당처럼 매달 달라지는 돈이 많으면 결과가 달라져요.</p>
      <GTable
        caption="2027.1.1 퇴직, 주 40시간, 세전 (단위: 원)"
        head={["근무 기간", "월급 250만", "월급 300만", "월급 400만"]}
        rows={TENURES.map(([label, s]) => [label, ...[2.5e6, 3e6, 4e6].map((w) => comma(calc(s, END, w, { ordinary: true }).severance))])}
      />

      <h2>상여금이 있으면 평균임금도 올라가요</h2>
      <p>최근 1년 동안 받은 상여금은 3개월분, 즉 12분의 3만 평균임금에 들어가요. 월급 300만 원에 상여금을 더했을 때 1일 평균임금이 이렇게 바뀌어요.</p>
      <GTable
        caption="월급 300만 원, 5년 근무, 2027.1.1 퇴직 (단위: 원)"
        head={["1년 상여금", "1일 평균임금", "평균임금 기준 퇴직금"]}
        rows={[0, 3e6, 6e6, 12e6].map((b) => {
          const r = calc("2022-01-01", END, 3e6, { bonus: b });
          return [b ? `${comma(b / 1e4)}만` : "없음", comma(Math.floor(r.averageDailyWage)), comma(r.severance)];
        })}
      />
      <p>상여금이 600만 원이면 1일 평균임금이 통상임금({won(Math.floor(ord3.ordinaryDailyWage))})과 거의 같아지고, 그보다 많으면 평균임금이 더 유리해져요. 정기적으로 나오는 상여금은 통상임금에도 들어갈 수 있으니 회사 규정을 함께 확인하세요.</p>

      <h2>퇴직하는 달에 따라서도 달라져요</h2>
      <p>평균임금은 3개월 임금을 날짜 수로 나누기 때문에, 2월이 낀 기간처럼 날짜가 적으면 1일 금액이 조금 올라가요. 월급이 같아도 이런 차이가 생겨요.</p>
      <GTable
        caption="월급 300만 원, 평균임금 기준 (단위: 원)"
        head={["퇴직일", "3개월 날짜 수", "1일 평균임금", "1년당 퇴직금"]}
        rows={["2027-03-01", "2027-05-01", "2027-06-01", "2027-12-01"].map((e) => {
          const r = calc("2022-01-01", e, 3e6);
          return [e.replace(/-/g, "."), `${r.periodDays}일`, comma(Math.floor(r.averageDailyWage)), comma(Math.floor(r.averageDailyWage * 30))];
        })}
      />
      <p>통상임금으로 계산하는 사람에게는 이 차이가 없어요. 1년을 채우는 날짜나 연차수당 같은 조건이 훨씬 중요하니, 퇴직하는 달을 고를 때는 그쪽을 먼저 보세요.</p>

      <h2>퇴직하기 전에 챙길 것</h2>
      <ul>
        <li><strong>입사 1년이 되는 날을 확인하세요.</strong> 하루라도 모자라면 퇴직금이 생기지 않아요.</li>
        <li><strong>최근 3개월에 휴직 기간이 있었다면</strong> 그 기간은 빼고 계산하는 예외가 있을 수 있어요. 회사나 고용노동부(1350)에 확인하세요.</li>
        <li><strong>퇴직연금에 가입돼 있다면</strong> 종류를 확인하세요. 확정기여형(DC)은 회사가 매년 넣은 돈과 운용 수익을 받기 때문에 이 글의 계산과 달라요.</li>
        <li><strong>급여명세서를 보관하세요.</strong> 금액이 맞지 않을 때 확인할 근거가 돼요.</li>
      </ul>
      <p>내 입사일과 월급으로 계산하려면 <Link href="/work/severance/">퇴직금 계산기</Link>에서 월 통상임금까지 넣어 보세요.</p>
    </>
  );
}

export const guide: Guide = {
  slug: "severance-examples",
  category: "work",
  short: "퇴직금, 통상임금으로 계산하면 더 나오는 이유",
  h1: "퇴직금 계산, 통상임금을 빼먹으면 덜 받을 수 있어요",
  title: "퇴직금 계산 예시 — 평균임금과 통상임금 비교, 근속별 표",
  description: "월급이 고정급이면 평균임금보다 통상임금으로 계산한 퇴직금이 더 많을 수 있습니다. 5년 근무 사례로 차이를 계산하고, 근속·월급별 퇴직금 표와 상여금·퇴직 시기의 영향을 정리했습니다.",
  lead: "같은 월급, 같은 근무 기간인데 퇴직금이 달라지는 이유를 사례로 계산했어요.",
  keywords: ["퇴직금", "통상임금", "평균임금", "퇴직금 계산 예시", "퇴직금 표"],
  assumptions: "주 40시간(월 209시간) 근무, 퇴직소득세를 빼기 전, 퇴직연금(DC형) 미가입 기준",
  summary: [
    "1일 평균임금이 통상임금보다 적으면 통상임금으로 계산해야 해요.",
    `월급 300만 원 고정급으로 5년 일했다면 두 방식의 차이가 ${won(ord3.severance - avg3.severance)}이에요.`,
    "회사 계산서를 받으면 통상임금과 비교했는지 확인하세요.",
  ],
  calculators: ["severance", "annual-leave"],
  sources: [
    { name: "근로기준법 제2조 (국가법령정보센터)", url: "https://www.law.go.kr/법령/근로기준법" },
    { name: "근로자퇴직급여 보장법 제8조 (국가법령정보센터)", url: "https://www.law.go.kr/법령/근로자퇴직급여보장법" },
    { name: "고용노동부 — 퇴직금 계산하기", url: "https://www.moel.go.kr/retirementpayCal.do" },
  ],
  publishedAt: "2026-12-13",
  updatedAt: "2026-12-13",
  Body,
};
