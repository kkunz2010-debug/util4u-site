import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ACTIVE_CATEGORIES, calcPath, calculatorsIn, isThinCategory } from "@/calculators/registry";
import { Icon } from "@/components/Icon";
import { JsonLd } from "@/components/JsonLd";
import { getCategory } from "@/content/categories";
import { GUIDES, guidePath } from "@/guides/registry";
import { SITE } from "@/content/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return ACTIVE_CATEGORIES.map((c) => ({ category: c.slug }));
}

type Params = Promise<{ category: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { category } = await params;
  const cat = getCategory(category);
  if (!cat) return {};
  return {
    title: `${cat.name} 계산기 모음`,
    description: cat.description,
    alternates: { canonical: `/${cat.slug}/` },
    // 계산기가 적은 분야는 색인하지 않고 링크만 따라가게 한다 (registry.ts isThinCategory 참고)
    ...(isThinCategory(cat.slug) ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function CategoryPage({ params }: { params: Params }) {
  const { category } = await params;
  const cat = getCategory(category);
  if (!cat) notFound();
  const items = calculatorsIn(category);
  const guides = GUIDES.filter((g) => g.category === category);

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

      {guides.length > 0 && (
        <section className="section" aria-labelledby="guides">
          <h2 id="guides" className="section-title">함께 읽는 가이드</h2>
          <ul className="list list-2">
            {guides.map((g) => (
              <li key={g.slug}>
                <Link href={guidePath(g)} className="list-row">
                  <span className="icon-box"><Icon name="compass" /></span>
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
      )}

      <section className="section" aria-labelledby="others">
        <h2 id="others" className="section-title">다른 분야</h2>
        <div className="chips">
          {ACTIVE_CATEGORIES.filter((c) => c.slug !== cat.slug).map((c) => (
            <Link key={c.slug} href={`/${c.slug}/`} className="chip">
              <Icon name={c.icon} size={16} />{c.name}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
