import Link from "next/link";
import type { ReactNode } from "react";
import { calcPath, getCalculatorBySlug } from "@/calculators/registry";
import { EXAMPLES } from "@/calculators/examples";
import type { CalculatorMeta } from "@/calculators/types";
import { getCategory } from "@/content/categories";
import { SITE } from "@/content/site";
import { guidePath, guidesFor } from "@/guides/registry";
import { GTable } from "@/guides/ui";
import { Icon } from "./Icon";
import { JsonLd } from "./JsonLd";

/**
 * 모든 계산기 페이지의 공통 틀.
 * 순서: 경로 → H1·배지·소개 → [계산기] → 계산 방법 → 예시 → FAQ → 출처 → 관련 가이드 → 관련 계산기 (없는 섹션은 건너뜀)
 * 구조화 데이터: BreadcrumbList, WebApplication, HowTo, FAQPage
 */
export function CalcPage({ meta, children }: { meta: CalculatorMeta; children: ReactNode }) {
  const cat = getCategory(meta.category)!;
  const url = `${SITE.url}${calcPath(meta)}`;
  const related = meta.related.map(getCalculatorBySlug).filter((x): x is CalculatorMeta => !!x);

  const examples = EXAMPLES[meta.slug] ?? [];
  const guides = guidesFor(meta.slug);
  const order = ["howto", ...(examples.length ? ["examples"] : []), "faq", ...(meta.sources.length ? ["sources"] : []), ...(guides.length ? ["guides"] : []), "related"];
  const idx = (id: string) => String(order.indexOf(id) + 1).padStart(2, "0");

  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "홈", item: `${SITE.url}/` },
        { "@type": "ListItem", position: 2, name: cat.name, item: `${SITE.url}/${cat.slug}/` },
        { "@type": "ListItem", position: 3, name: meta.name, item: url },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: meta.h1,
      url,
      description: meta.description,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any",
      inLanguage: "ko",
      offers: { "@type": "Offer", price: "0", priceCurrency: "KRW" },
      dateModified: meta.updatedAt,
    },
    {
      "@context": "https://schema.org",
      "@type": "HowTo",
      name: `${meta.name} 계산 방법`,
      step: meta.howTo.map((s, i) => ({ "@type": "HowToStep", position: i + 1, name: s.title, text: s.body })),
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: meta.faq.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ];

  return (
    <div className="container-narrow">
      <JsonLd data={ld} />
      <nav className="breadcrumb" aria-label="현재 위치">
        <Link href="/">홈</Link>
        <Icon name="chevronRight" size={14} />
        <Link href={`/${cat.slug}/`}>{cat.name}</Link>
      </nav>

      <header className="page-head">
        <h1>{meta.h1}</h1>
        <p className="lead">{meta.lead}</p>
        <div className="badges">
          {meta.basis && <span className="badge badge-primary"><Icon name="check" size={13} />{meta.basis}</span>}
          <span className="badge">검증 {meta.updatedAt.replace(/-/g, ".")}</span>
          <span className="badge">무료 · 가입 없음</span>
        </div>
      </header>

      <section className="panel" aria-label="계산기">{children}</section>

      <section className="section prose" aria-labelledby="howto">
        <h2 id="howto" className="section-title"><span className="idx">{idx("howto")}</span>어떻게 계산하나요?</h2>
        <ol className="steps">
          {meta.howTo.map((s) => (
            <li key={s.title}><div><strong>{s.title}</strong><span>{s.body}</span></div></li>
          ))}
        </ol>
        {meta.notes?.map((n) => (
          <p key={n} className="tip"><Icon name="info" size={16} /><span>{n}</span></p>
        ))}
      </section>

      {examples.length > 0 && (
        <section className="section" aria-labelledby="examples">
          <h2 id="examples" className="section-title"><span className="idx">{idx("examples")}</span>예시로 보기</h2>
          <div className="guide guide-ex">
            {examples.map((e) => (
              <div key={e.title}>
                <h3>{e.title}</h3>
                {e.body.map((p) => <p key={p}>{p}</p>)}
                {e.table && <GTable {...e.table} />}
                {e.after?.map((p) => <p key={p}>{p}</p>)}
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="section faq" aria-labelledby="faq">
        <h2 id="faq" className="section-title"><span className="idx">{idx("faq")}</span>자주 묻는 질문</h2>
        {meta.faq.map((f) => (
          <details key={f.q}>
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        ))}
      </section>

      {meta.sources.length > 0 && (
        <section className="section" aria-labelledby="sources">
          <h2 id="sources" className="section-title"><span className="idx">{idx("sources")}</span>자료 출처</h2>
          <ul className="source-list">
            {meta.sources.map((s) => (
              <li key={s.url + s.name}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.name}</a></li>
            ))}
          </ul>
          <p className="tiny" style={{ marginTop: 10 }}>
            계산 결과는 참고용입니다. 실제 값은 개인 상황과 기관 처리 방식에 따라 다를 수 있어요. <Link href="/about/" style={{ textDecoration: "underline" }}>검증 방법 보기</Link>
          </p>
        </section>
      )}

      {guides.length > 0 && (
        <section className="section" aria-labelledby="guides">
          <h2 id="guides" className="section-title"><span className="idx">{idx("guides")}</span>표와 사례로 더 알아보기</h2>
          <ul className="list">
            {guides.map((g) => (
              <li key={g.slug}>
                <Link href={guidePath(g)} className="list-row">
                  <span className="icon-box"><Icon name="compass" /></span>
                  <span className="list-name">{g.short}</span>
                  <Icon name="chevronRight" size={18} className="list-go" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {related.length > 0 && (
        <section className="section" aria-labelledby="related">
          <h2 id="related" className="section-title"><span className="idx">{idx("related")}</span>함께 쓰면 좋은 계산기</h2>
          <ul className="list">
            {related.map((r) => {
              const rc = getCategory(r.category)!;
              return (
                <li key={r.slug}>
                  <Link href={calcPath(r)} className="list-row">
                    <span className="icon-box"><Icon name={r.icon} /></span>
                    <span>
                      <span className="list-name">{r.name}</span>
                      <span className="list-desc" style={{ display: "block" }}>{rc.name}</span>
                    </span>
                    <Icon name="chevronRight" size={18} className="list-go" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
