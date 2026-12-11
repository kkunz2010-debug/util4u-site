import type { Metadata } from "next";
import { TextPage } from "@/components/TextPage";
import { SITE } from "@/content/site";

export const metadata: Metadata = {
  title: "util4u 소개",
  description: "util4u는 한국인의 돈·날짜·생활 계산을 공식 기준으로 정확하게, 광고는 깔끔하게 제공하는 무료 계산기 사이트입니다.",
  alternates: { canonical: "/about/" },
};

export default function About() {
  return (
    <TextPage title="util4u 소개" lead={SITE.tagline}>
      <h2 className="section-title">이런 마음으로 만들어요</h2>
      <ul>
        <li><strong>정확하게</strong> — 세율과 요율은 국세청·국민건강보험공단 등 공식 자료를 기준으로 하고, 모든 계산기에 출처와 검증 날짜를 적어 둡니다. 법이 바뀌면 바로 고칩니다.</li>
        <li><strong>쉽게</strong> — 숫자만 보여 드리지 않고 “그래서 얼마를 더 받는지”, “언제 무엇이 바뀌는지”까지 풀어 드립니다.</li>
        <li><strong>깔끔하게</strong> — 설치·회원가입이 필요 없고, 자극적인 광고를 넣지 않습니다.</li>
        <li><strong>안전하게</strong> — 계산기에 입력하신 금액과 날짜는 브라우저 안에서만 계산되고 서버로 전송·저장되지 않습니다.</li>
      </ul>
      <h2 className="section-title" style={{ marginTop: 20 }}>의견을 기다려요</h2>
      <p>틀린 계산, 필요한 계산기, 불편한 점이 있으면 <a href={`mailto:${SITE.email}`}>{SITE.email}</a> 으로 알려 주세요.</p>
    </TextPage>
  );
}
