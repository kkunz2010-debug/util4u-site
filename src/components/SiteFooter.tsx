import Link from "next/link";
import { ACTIVE_CATEGORIES } from "@/calculators/registry";
import { SITE } from "@/content/site";

export function SiteFooter() {
  return (
    <footer style={{ borderTop: "1px solid var(--line)", background: "var(--footer-bg)", padding: "28px 0 36px" }}>
      <div className="container">
        <nav aria-label="카테고리" style={{ display: "flex", flexWrap: "wrap", gap: "6px 14px", fontSize: 14, color: "var(--text-2)" }}>
          {ACTIVE_CATEGORIES.map((c) => (
            <Link key={c.slug} href={`/${c.slug}/`}>{c.name}</Link>
          ))}
        </nav>
        <nav aria-label="사이트 정보" style={{ display: "flex", flexWrap: "wrap", gap: "6px 14px", fontSize: 14, marginTop: 14, fontWeight: 600 }}>
          <Link href="/guide/">가이드</Link>
          <Link href="/about/">소개</Link>
          <Link href="/privacy/">개인정보처리방침</Link>
          <Link href="/contact/">문의하기</Link>
        </nav>
        <p className="tiny" style={{ marginTop: 14 }}>
          모든 계산 결과는 참고용이며 법적 효력이 없습니다. 중요한 결정은 국세청·국민건강보험공단 등 공식 기관에서 확인하세요.
          입력하신 값은 브라우저 안에서만 계산되고 서버로 전송되지 않습니다.
        </p>
        <p className="tiny" style={{ marginTop: 6 }}>© {new Date().getFullYear()} {SITE.name}</p>
      </div>
    </footer>
  );
}
