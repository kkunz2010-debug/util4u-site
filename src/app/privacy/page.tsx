import type { Metadata } from "next";
import { TextPage } from "@/components/TextPage";
import { SITE } from "@/content/site";

export const metadata: Metadata = {
  title: "개인정보처리방침",
  description: "util4u 개인정보처리방침",
  alternates: { canonical: "/privacy/" },
};

export default function Privacy() {
  return (
    <TextPage title="개인정보처리방침" lead="시행일: 2026년 12월 11일">
      <p>{SITE.name}(이하 “사이트”)는 「개인정보 보호법」에 따라 이용자의 개인정보를 보호하고 관련 고충을 원활하게 처리하기 위해 다음과 같이 개인정보처리방침을 둡니다.</p>

      <h2 className="section-title">1. 계산기 입력값</h2>
      <p>계산기에 입력하는 금액·날짜 등은 이용자의 브라우저 안에서만 계산되며, 사이트 서버로 전송되거나 저장되지 않습니다.</p>

      <h2 className="section-title">2. 처리하는 개인정보와 목적</h2>
      <ul>
        <li><strong>문의 응대</strong>: 이용자가 이메일로 문의할 때 보내는 이메일 주소와 문의 내용 — 답변 목적으로만 사용하며 처리 후 지체 없이 파기합니다.</li>
        <li><strong>자동 수집 정보</strong>: 접속 기록, 브라우저 종류, 기기 정보, 쿠키 — 서비스 이용 통계와 품질 개선, 부정 이용 방지에 사용합니다.</li>
      </ul>

      <h2 className="section-title">3. 쿠키와 외부 서비스</h2>
      <p>사이트는 방문 통계 분석(Google Analytics 등)과 광고 게재(Google AdSense 등)를 위해 쿠키를 사용할 수 있습니다. Google을 비롯한 제3자 광고 사업자는 쿠키를 사용해 이용자의 이전 방문 기록을 바탕으로 광고를 게재할 수 있습니다.</p>
      <p>이용자는 브라우저 설정에서 쿠키 저장을 거부하거나 삭제할 수 있고, <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">Google 광고 설정</a>에서 맞춤 광고를 끌 수 있습니다. 쿠키를 거부해도 계산기는 정상적으로 이용할 수 있습니다.</p>

      <h2 className="section-title">4. 보유 기간과 파기</h2>
      <p>개인정보는 수집 목적을 달성하면 지체 없이 파기합니다. 전자 파일은 복구할 수 없는 방법으로 삭제합니다.</p>

      <h2 className="section-title">5. 제3자 제공과 처리 위탁</h2>
      <p>사이트는 법령에 근거가 있는 경우를 제외하고 개인정보를 제3자에게 제공하지 않습니다. 사이트 운영을 위해 웹 호스팅(Cloudways)을 이용합니다.</p>

      <h2 className="section-title">6. 이용자의 권리</h2>
      <p>이용자는 언제든지 자신의 개인정보 열람·정정·삭제·처리 정지를 요구할 수 있으며, 아래 연락처로 요청하시면 지체 없이 조치합니다.</p>

      <h2 className="section-title">7. 개인정보 보호책임자</h2>
      <p>담당: 사이트 운영자 · 이메일: <a href={`mailto:${SITE.email}`}>{SITE.email}</a></p>
      <p className="tiny">개인정보 침해 관련 상담은 개인정보침해신고센터(국번 없이 118), 개인정보분쟁조정위원회(1833-6972)에 문의할 수 있습니다.</p>

      <h2 className="section-title">8. 방침 변경</h2>
      <p>이 방침을 변경하는 경우 시행 7일 전부터 이 페이지를 통해 알립니다.</p>
    </TextPage>
  );
}
