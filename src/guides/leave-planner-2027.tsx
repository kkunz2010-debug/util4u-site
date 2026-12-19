import Link from "next/link";
import { HOLIDAYS_META } from "@/data/rates/holidays";
import { bestBreaks, breakWith, type Break } from "@/lib/calc/leave-planner";
import { weekday, type YMD } from "@/lib/date";
import type { Guide } from "./types";
import { GTable } from "./ui";

const on = (m: number, ...days: number[]): YMD[] => days.map((d) => ({ y: 2027, m, d }));
const day = (d: YMD) => `${d.m}.${d.d}(${weekday(d)})`;
const span = (b: Break) => `${day(b.start)}~${day(b.end)}`;

const SEOL = breakWith(on(2, 10, 11, 12));
const MAY = breakWith(on(5, 4, 6, 7));
const CHUSEOK = breakWith(on(9, 13, 17));
const OCT = breakWith(on(10, 5, 6, 7, 8));
const YEAR_END = breakWith(on(12, 28, 29, 30, 31));
const FOUR = [SEOL, MAY, CHUSEOK, OCT];
const FOUR_LEAVES = FOUR.reduce((n, b) => n + b.leaves.length, 0);
const FOUR_DAYS = FOUR.reduce((n, b) => n + b.days, 0);

const ONE_DAY = [
  { name: "추석", b: breakWith(on(9, 13)) },
  { name: "노동절·어린이날", b: breakWith(on(5, 4)) },
  { name: "설날", b: breakWith(on(2, 5)) },
  { name: "부처님오신날", b: breakWith(on(5, 14)) },
];

/** 연차 없이 3일 이상 쉬는 기간 (공휴일 하루를 넣으면 이어지는 휴일이 나온다) */
const FREE = [
  { name: "신정", d: on(1, 1) },
  { name: "설날", d: on(2, 8) },
  { name: "3·1절", d: on(3, 1) },
  { name: "노동절", d: on(5, 3) },
  { name: "제헌절", d: on(7, 19) },
  { name: "광복절", d: on(8, 16) },
  { name: "추석", d: on(9, 15) },
  { name: "개천절", d: on(10, 4) },
  { name: "한글날", d: on(10, 11) },
  { name: "성탄절", d: on(12, 27) },
].map(({ name, d }) => ({ name, b: breakWith(d) }));

/** 같은 달의 연차일을 "9.13·17"처럼 짧게 (모바일 폭) */
const leaveList = (b: Break) => `${b.leaves[0].m}.${b.leaves.map((d) => d.d).join("·")}`;
const longRow = (name: string, b: Break) => [name, leaveList(b), span(b), `${b.days}일`];

function Body() {
  return (
    <>
      <h2>연차를 붙이면 9일 이상 쉬는 기간</h2>
      <p>
        2027년에 연차 2~4일로 9일 이상 이어서 쉴 수 있는 대표 기간은 다섯 번입니다. 연차를 가장 적게 쓰는 때는 추석으로, 9월 13일 월요일과 17일 금요일 이틀만 내면 {CHUSEOK.days}일을 쉽니다.
      </p>
      <GTable
        caption="2027년 긴 연휴 만들기 (마지막 줄은 2028년 1월 2일까지)"
        head={["시기", "연차 내는 날", "쉬는 기간", "쉬는 날"]}
        rows={[
          longRow("설날", SEOL),
          longRow("5월 초", MAY),
          longRow("추석", CHUSEOK),
          longRow("10월 초", OCT),
          longRow("연말", YEAR_END),
        ]}
        strong={[2]}
      />
      <p>
        설날부터 10월 초까지 네 번을 모두 쓰면 연차 <strong>{FOUR_LEAVES}일로 {FOUR_DAYS}일</strong>을 쉽니다. 연차가 15일이라면 3일이 남으니, 나머지는 병원이나 집안일에 쓸 여유분으로 두는 편이 좋아요.
      </p>

      <h2>연차 하루로 4~6일 쉬는 날</h2>
      <p>
        연차를 하루만 쓴다면 9월 13일 월요일이 가장 유리합니다. 주말과 추석 연휴 사이에 낀 하루라서 {ONE_DAY[0].b.days}일을 이어서 쉽니다.
      </p>
      <GTable
        caption="연차 1일로 이어지는 2027년 연휴"
        head={["시기", "연차 내는 날", "쉬는 기간", "쉬는 날"]}
        rows={ONE_DAY.map(({ name, b }) => [name, day(b.leaves[0]), span(b), `${b.days}일`])}
        strong={[0]}
      />
      <p>그 밖의 3일 연휴도 바로 앞 금요일이나 바로 뒤 화요일에 연차를 내면 4일이 됩니다. 신정 연휴는 1월 4일 월요일이나 2026년 12월 31일 목요일이 붙는 날이에요.</p>

      <h2>쓸 수 있는 연차 일수별 가장 긴 휴가</h2>
      <p>
        연차 5일까지는 추석, 6일부터는 5월에 쓰는 것이 가장 깁니다. 5월은 노동절 대체공휴일, 어린이날, 부처님오신날이 2주 안에 모여 있어 연차 7일이면 {bestBreaks(2027, 7)[0].days}일을 쉽니다.
      </p>
      <GTable
        caption="연차 일수별 가장 긴 휴식 (같은 길이면 빠른 날짜)"
        head={["연차", "연차 내는 날", "쉬는 기간", "쉬는 날"]}
        rows={[1, 2, 3, 4, 5, 6, 7].map((k) => {
          const b = bestBreaks(2027, k)[0];
          return [`${k}일`, leaveList(b), span(b), `${b.days}일`];
        })}
        strong={[1, 6]}
      />

      <h2>연차 없이도 3일 이상 쉬는 연휴 10번</h2>
      <p>
        2027년에는 연차를 쓰지 않아도 3일 이상 쉬는 연휴가 {FREE.length}번 있습니다. 가장 긴 것은 설날 {FREE[1].b.days}일이고, 나머지는 모두 3일입니다.
      </p>
      <GTable
        caption="2027년 3일 이상 연휴"
        head={["연휴", "쉬는 기간", "쉬는 날"]}
        rows={FREE.map(({ name, b }) => [name, span(b), `${b.days}일`])}
        strong={[1]}
      />
      <p>
        반대로 4월, 6월, 11월에는 평일에 쉬는 공휴일이 없습니다. 현충일(6월 6일)은 일요일인데 대체공휴일 대상이 아니라서 월요일에 쉬지 않아요. 쉬는 날이 없는 달에 하루씩 나눠 쓰는 것도 방법입니다.
      </p>

      <h2>연차를 내기 전에 확인할 점</h2>
      <ul>
        <li><strong>공휴일 휴무 여부:</strong> 상시 5인 이상 사업장은 관공서 공휴일과 대체공휴일이 유급휴일. 5인 미만이거나 교대·주 6일 근무라면 근로계약서와 회사 달력 먼저 확인.</li>
        <li><strong>회사의 시기 변경:</strong> 연차는 근로자가 원하는 날에 주는 것이 원칙. 다만 사업 운영에 막대한 지장이 있으면 회사가 날짜 변경 가능.</li>
        <li><strong>신청 순서:</strong> 추석 앞 9월 13일처럼 모두가 노리는 날은 팀에서 겹치기 쉬운 날. 항공권 결제보다 연차 승인이 먼저.</li>
        <li><strong>임시공휴일:</strong> 나중에 정부가 정하는 날이라 이 표에는 미반영. 새로 지정되면 더 길어질 수 있음.</li>
      </ul>
      <p>
        남은 연차가 며칠인지 모르겠다면 <Link href="/work/annual-leave/">연차 계산기</Link>로 먼저 세어 보세요. 쓰지 못한 연차를 돈으로 받을 때의 금액은 <Link href="/work/annual-leave-pay/">연차수당 계산기</Link>, 휴가 앞뒤의 근무일 수는 <Link href="/date/business-days/">영업일 계산기</Link>에서 확인할 수 있습니다.
      </p>
    </>
  );
}

export const guide: Guide = {
  slug: "leave-planner-2027",
  category: "date",
  short: "2027년 연차 붙여 쓰기 좋은 날",
  h1: "2027년 연차 붙여 쓰기 좋은 날: 추석은 이틀로 9일",
  title: "2027년 연차 쓰기 좋은 날 — 연차 2일로 9일 쉬는 황금연휴",
  description:
    "2027년 공휴일과 대체공휴일에 연차를 붙이면 며칠을 쉬는지 날짜별로 정리했습니다. 추석은 연차 2일로 9일, 5월은 3일로 9일을 쉽니다. 연차 1~7일별 가장 긴 휴가와 3일 이상 연휴 10번도 확인하세요.",
  lead: "공휴일과 주말 사이에 연차를 며칠 내면 얼마나 길게 쉬는지 날짜로 보여 드려요.",
  keywords: ["2027년 연차 쓰기 좋은 날", "2027년 황금연휴", "2027년 연차 추천", "2027년 추석 연휴", "2027년 설 연휴", "2027년 5월 연휴"],
  assumptions: "주 5일 근무, 토·일 휴무, 관공서 공휴일과 대체공휴일에 쉬는 회사. 임시공휴일과 회사 자체 휴무는 제외",
  summary: [
    `추석에 9월 13일(월)과 17일(금) 이틀만 연차를 내면 9월 11일부터 19일까지 ${CHUSEOK.days}일을 쉽니다.`,
    `5월 4·6·7일 사흘이면 5월 1일부터 9일까지 ${MAY.days}일, 2월 10~12일 사흘이면 설 연휴가 ${SEOL.days}일이 됩니다.`,
    `연차 없이도 3일 이상 쉬는 연휴가 ${FREE.length}번 있습니다. 4월, 6월, 11월에는 평일 공휴일이 없습니다.`,
  ],
  calculators: ["business-days", "annual-leave", "annual-leave-pay"],
  sources: [
    { name: "우주항공청 — 「2027년 월력요항」 발표 (대한민국 정책브리핑)", url: "https://www.korea.kr/briefing/pressReleaseView.do?newsId=156768474" },
    ...HOLIDAYS_META.sources.slice(0, 2),
    { name: "근로기준법 제55조·제60조 (국가법령정보센터)", url: "https://www.law.go.kr/법령/근로기준법" },
  ],
  publishedAt: "2026-12-19",
  updatedAt: "2026-12-19",
  Body,
};
