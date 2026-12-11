import type { Metadata } from "next";
import { TextPage } from "@/components/TextPage";
import { SITE } from "@/content/site";

export const metadata: Metadata = {
  title: "문의하기",
  description: "util4u 계산 오류 제보, 계산기 제안, 제휴 문의는 이메일로 보내 주세요.",
  alternates: { canonical: "/contact/" },
};

export default function Contact() {
  return (
    <TextPage title="문의하기" lead="계산 오류 제보, 필요한 계산기 제안, 광고·제휴 문의 모두 환영해요.">
      <p>이메일: <a href={`mailto:${SITE.email}`}><strong>{SITE.email}</strong></a></p>
      <p>계산 오류를 알려 주실 때는 어떤 계산기에서, 어떤 값을 넣었을 때, 어떤 결과가 나왔는지 함께 적어 주시면 빠르게 확인할 수 있어요.</p>
      <p className="tiny">보내 주신 이메일 주소와 내용은 답변 목적으로만 사용하고, 처리 후 지체 없이 삭제합니다.</p>
    </TextPage>
  );
}
