import type { Metadata } from "next";
import Link from "next/link";
import { TextPage } from "@/components/TextPage";
import { SITE } from "@/content/site";

export const metadata: Metadata = {
  title: "util4u 소개와 계산 검증 방법",
  description: "util4u 계산기가 세율과 요율을 어떤 자료로 확인하고, 계산 결과를 어떻게 검사하고, 오류를 어떻게 고치는지 공개합니다.",
  alternates: { canonical: "/about/" },
};

const h2 = { marginTop: 28 };

export default function About() {
  return (
    <TextPage title="util4u 소개" lead={SITE.tagline}>
      <h2 className="section-title">무엇을 하는 곳인가요?</h2>
      <p>util4u는 월급, 세금, 대출, 부동산처럼 생활에서 자주 만나는 계산을 도와주는 무료 사이트예요. util4u 운영팀이 계산기와 <Link href="/guide/">가이드</Link>를 직접 만들고 관리해요. 회원가입이나 설치는 필요 없어요.</p>

      <h2 className="section-title" style={h2}>숫자는 이렇게 확인해요</h2>
      <ul>
        <li><strong>공식 자료를 먼저 봐요.</strong> 세율, 보험료율, 최저임금은 국세청, 국민연금공단, 국민건강보험공단, 고용노동부, 국가법령정보센터의 자료를 기준으로 해요. 공식 문서를 직접 확인하지 못하고 언론 보도만 본 내용은 그렇게 적어 둬요.</li>
        <li><strong>확정된 것과 예정된 것을 구분해요.</strong> 발표만 됐거나 입법예고 중인 내용은 계산에 바로 넣지 않고, 아직 확정 전이라고 알려 드려요.</li>
        <li><strong>확인한 날짜를 남겨요.</strong> 모든 계산기와 가이드 위쪽에 마지막으로 확인한 날짜가 있어요.</li>
        <li><strong>기준 값은 한곳에서 관리해요.</strong> 계산기와 가이드의 표가 같은 요율과 계산식을 써요. 요율이 바뀌면 함께 바뀌어서, 글과 계산기의 숫자가 서로 달라지지 않아요.</li>
      </ul>

      <h2 className="section-title" style={h2}>계산 결과는 이렇게 검사해요</h2>
      <ul>
        <li>법령의 계산식과 공식 표에서 정답을 알 수 있는 사례를 골라 자동 검사로 만들어 둬요. 사이트를 고칠 때마다 전체 검사를 통과해야 올라가요.</li>
        <li>틀리기 쉬운 경계를 따로 확인해요. 주 15시간, 입사 1년, 집값 9억 원, 2월 29일처럼 하루나 1원 차이로 결과가 바뀌는 경우예요.</li>
        <li>원 단위를 버리는지 반올림하는지도 실제 처리 방식에 맞춰요.</li>
      </ul>

      <h2 className="section-title" style={h2}>알아 두실 점</h2>
      <p>계산 결과는 일반적인 조건으로 구한 참고용 값이에요. 회사 규정, 개인별 공제, 기관의 처리 방식에 따라 실제 금액과 다를 수 있어요. 개인별 세무, 법률, 투자, 의료 상담은 하지 않아요. 큰돈이 걸린 결정이라면 해당 기관이나 전문가에게 한 번 더 확인하세요.</p>

      <h2 className="section-title" style={h2}>틀린 곳을 발견했다면</h2>
      <p><a href={`mailto:${SITE.email}`}>{SITE.email}</a> 으로 알려 주세요. 어떤 계산기에 무엇을 넣었는지, 예상한 값이 얼마인지 적어 주시면 더 빨리 확인할 수 있어요. 주민등록번호나 계좌번호 같은 개인정보는 보내지 마세요.</p>
      <p>알려 주신 내용은 공식 자료와 다시 비교해요. 오류가 맞으면 계산식을 고치고, 같은 실수가 반복되지 않도록 그 사례를 자동 검사에 추가해요. 결과 금액에 영향을 준 수정은 아래에 남겨요.</p>

      <h2 className="section-title" style={h2}>계산 수정 기록</h2>
      <ul>
        <li><strong>2026.12.13 퇴직금 계산기</strong> — 1일 평균임금이 통상임금보다 적을 때 통상임금으로 계산하는 기준을 추가했어요. 이전에는 평균임금만 사용해서, 고정급 비중이 큰 분의 퇴직금이 실제보다 적게 나올 수 있었어요.</li>
      </ul>

      <h2 className="section-title" style={h2}>입력한 값과 광고</h2>
      <p>계산기에 넣은 금액과 날짜는 브라우저 안에서만 계산하고 서버로 보내거나 저장하지 않아요. 사이트 운영비를 마련하기 위해 광고를 실을 수 있지만, 광고가 계산 결과나 글의 내용에 영향을 주지는 않아요. 자세한 내용은 <Link href="/privacy/">개인정보처리방침</Link>에 있어요.</p>
    </TextPage>
  );
}
