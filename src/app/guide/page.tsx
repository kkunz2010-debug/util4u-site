import type { Metadata } from "next";
import Link from "next/link";
import { ACTIVE_CATEGORIES } from "@/calculators/registry";
import { Icon } from "@/components/Icon";
import { GUIDES, guidePath } from "@/guides/registry";

export const metadata: Metadata = {
  title: "급여·세금·금융 가이드",
  description: "연봉별 실수령액표, 퇴직금과 연차, 프리랜서 원천징수, 대출 상환 비교까지. util4u 계산기로 직접 계산한 표와 사례로 설명하는 가이드 모음입니다.",
  alternates: { canonical: "/guide/" },
};

export default function GuideIndex() {
  return (
    <div className="container">
      <nav className="breadcrumb" aria-label="현재 위치"><Link href="/">홈</Link></nav>
      <header className="page-head">
        <h1>가이드</h1>
        <p className="lead">계산기로 직접 계산한 표와 사례로, 헷갈리기 쉬운 돈 문제를 풀어 드려요.</p>
      </header>
      {ACTIVE_CATEGORIES.map((c) => {
        const list = GUIDES.filter((g) => g.category === c.slug);
        if (list.length === 0) return null;
        return (
          <section key={c.slug} className="section" aria-labelledby={`g-${c.slug}`}>
            <h2 id={`g-${c.slug}`} className="section-title">{c.name}</h2>
            <ul className="list list-2">
              {list.map((g) => (
                <li key={g.slug}>
                  <Link href={guidePath(g)} className="list-row">
                    <span className="icon-box"><Icon name={c.icon} /></span>
                    <span>
                      <span className="list-name">{g.short}</span>
                      <span className="list-desc" style={{ display: "block" }}>{g.lead}</span>
                    </span>
                    <Icon name="chevronRight" size={18} className="list-go" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
