import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { calcPath, calculatorsIn } from "@/calculators/registry";
import { Icon } from "@/components/Icon";
import { JsonLd } from "@/components/JsonLd";
import { CATEGORIES, getCategory } from "@/content/categories";
import { SITE } from "@/content/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ category: c.slug }));
}

type Params = Promise<{ category: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { category } = await params;
  const cat = getCategory(category);
  if (!cat) return {};
  const items = calculatorsIn(category);
  return {
    title: `${cat.name} 계산기 모음`,
    description: cat.description,
    alternates: { canonical: `/${cat.slug}/` },
    // 계산기가 하나도 없는 카테고리는 아직 색인하지 않는다 (빈 페이지 방지)
    robots: items.length === 0 ? { index: false, follow: true } : undefined,
  };
}

export default async function CategoryPage({ params }: { params: Params }) {
  const { category } = await params;
  const cat = getCategory(category);
  if (!cat) notFound();
  const items = calculatorsIn(category);

  return (
    <div className="container">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "홈", item: `${SITE.url}/` },
            { "@type": "ListItem", position: 2, name: cat.name, item: `${SITE.url}/${cat.slug}/` },
          ],
        }}
      />
      <nav className="breadcrumb" aria-label="현재 위치"><Link href="/">홈</Link></nav>
      <header className="page-head">
        <span className="icon-box" style={{ marginBottom: 14 }}><Icon name={cat.icon} size={22} /></span>
        <h1>{cat.name} 계산기</h1>
        <p className="lead">{cat.description}</p>
      </header>

      {items.length > 0 ? (
        <ul className="list list-2">
          {items.map((c) => (
            <li key={c.slug}>
              <Link href={calcPath(c)} className="list-row">
                <span className="icon-box"><Icon name={c.icon} /></span>
                <span>
                  <span className="list-name">{c.name}{c.isNew && <span className="badge badge-accent">NEW</span>}</span>
                  <span className="list-desc" style={{ display: "block" }}>{c.lead}</span>
                </span>
                <Icon name="chevronRight" size={18} className="list-go" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="panel"><p className="muted">이 분야 계산기를 준비하고 있어요. 곧 추가됩니다.</p></div>
      )}

      <section className="section" aria-labelledby="others">
        <h2 id="others" className="section-title">다른 분야</h2>
        <div className="chips">
          {CATEGORIES.filter((c) => c.slug !== cat.slug).map((c) => (
            <Link key={c.slug} href={`/${c.slug}/`} className="chip">
              <Icon name={c.icon} size={16} />{c.name}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
