import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/Icon";

export const metadata: Metadata = {
  title: "페이지를 찾을 수 없습니다",
  description: "요청하신 페이지가 이동되었거나 삭제되었습니다.",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <div className="container-narrow" style={{ padding: "48px 20px" }}>
      <p className="eyebrow num">404</p>
      <h1 style={{ fontSize: 28, fontWeight: 800, letterSpacing: "-0.03em", marginTop: 6 }}>페이지를 찾을 수 없어요</h1>
      <p className="muted" style={{ marginTop: 10 }}>주소가 바뀌었거나 삭제된 페이지예요. 상단 검색으로 계산기를 찾아보세요.</p>
      <Link href="/" className="btn" style={{ marginTop: 24 }}>홈으로 가기 <Icon name="arrowRight" size={18} /></Link>
    </div>
  );
}
