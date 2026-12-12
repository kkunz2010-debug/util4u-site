import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { calcPath, getCalculatorBySlug } from "@/calculators/registry";
import { Icon } from "@/components/Icon";
import { JsonLd } from "@/components/JsonLd";
import { SITE } from "@/content/site";
import { GUIDES, getGuide, guidePath } from "@/guides/registry";

export const dynamicParams = false;

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const g = getGuide((await params).slug);
  if (!g) return {};
  return {
    title: g.title,
    description: g.description,
    alternates: { canonical: guidePath(g) },
    openGraph: { title: g.title, description: g.description, url: guidePath(g), type: "article", publishedTime: g.publishedAt, modifiedTime: g.updatedAt },
  };
}

export default async function GuidePage({ params }: { params: Params }) {
  const g = getGuide((await params).slug);
  if (!g) notFound();
  const url = `${SITE.url}${guidePath(g)}`;
  const org = { "@type": "Organization", name: SITE.name, url: `${SITE.url}/about/` };
  const calcs = g.calculators.map(getCalculatorBySlug).filter((x) => !!x);
  const others = GUIDES.filter((x) => x.slug !== g.slug)
    .sort((a, b) => Number(b.category === g.category) - Number(a.category === g.category))
    .slice(0, 4);
  const { Body } = g;

  return (
    <div className="container-narrow">
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "홈", item: `${SITE.url}/` },
              { "@type": "ListItem", position: 2, name: "가이드", item: `${SITE.url}/guide/` },
              { "@type": "ListItem", position: 3, name: g.short, item: url },
            ],
          },
          {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: g.h1,
            description: g.description,
            url,
            inLanguage: "ko",
            datePublished: g.publishedAt,
            dateModified: g.updatedAt,
            author: org,
            publisher: org,
          },
        ]}
      />
      <nav className="breadcrumb" aria-label="현재 위치">
        <Link href="/">홈</Link>
        <Icon name="chevronRight" size={14} />
        <Link href="/guide/">가이드</Link>
      </nav>
      <article>
        <header className="page-head">
          <h1>{g.h1}</h1>
          <p className="lead">{g.lead}</p>
          <div className="badges">
            <span className="badge">작성 util4u 운영팀</span>
            <span className="badge">확인 {g.updatedAt.replace(/-/g, ".")}</span>
          </div>
        </header>
        <div className="g-summary">
          <strong>핵심만 먼저</strong>
          <ul>{g.summary.map((s) => <li key={s}>{s}</li>)}</ul>
        </div>
        <div className="guide"><Body /></div>
      </article>

      <section className="section guide-foot" aria-labelledby="basis">
        <h2 id="basis" className="section-title">계산 기준과 출처</h2>
        <p>{g.assumptions}. 표의 숫자는 util4u 계산기와 같은 계산식으로 뽑았어요. <Link href="/about/">검증 방법 보기</Link></p>
        <ul className="source-list" style={{ marginTop: 10 }}>
          {g.sources.map((s) => <li key={s.name}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.name}</a></li>)}
        </ul>
        <p className="tiny" style={{ marginTop: 10 }}>이 글은 일반적인 정보이며 개인별 법률·세무 상담을 대신하지 않아요. 중요한 결정 전에는 해당 기관에 확인하세요.</p>
      </section>

      <section className="section" aria-labelledby="calcs">
        <h2 id="calcs" className="section-title">내 조건으로 계산하기</h2>
        <ul className="list">
          {calcs.map((c) => (
            <li key={c.slug}>
              <Link href={calcPath(c)} className="list-row">
                <span className="icon-box"><Icon name={c.icon} /></span>
                <span className="list-name">{c.name}</span>
                <Icon name="chevronRight" size={18} className="list-go" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="section" aria-labelledby="more">
        <h2 id="more" className="section-title">다른 가이드</h2>
        <ul className="list">
          {others.map((x) => (
            <li key={x.slug}>
              <Link href={guidePath(x)} className="list-row">
                <span className="icon-box"><Icon name="compass" /></span>
                <span className="list-name">{x.short}</span>
                <Icon name="chevronRight" size={18} className="list-go" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
