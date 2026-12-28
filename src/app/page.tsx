import type { Metadata } from "next";
import Link from "next/link";
import { ACTIVE_CATEGORIES, CALCULATORS, calcPath, getCalculatorBySlug } from "@/calculators/registry";
import { HomeSearch } from "@/components/HomeSearch";
import { Icon } from "@/components/Icon";
import { JsonLd } from "@/components/JsonLd";
import { getCategory } from "@/content/categories";
import { GUIDES, guidePath } from "@/guides/registry";
import { SITE } from "@/content/site";
import styles from "./home.module.css";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: { url: "/" },
};

const PRINCIPLES = [
  { title: "공식 기준으로 계산", body: "국세청·국민건강보험공단 등 공식 자료를 기준으로 하고, 모든 계산기에 출처와 검증일을 적습니다." },
  { title: "입력값은 내 기기에만", body: "금액과 날짜는 브라우저 안에서만 계산됩니다. 서버로 보내거나 저장하지 않습니다." },
  { title: "법이 바뀌면 바로 반영", body: "세율·요율이 바뀌면 시행일 기준으로 즉시 고치고, 바뀌기 전후를 함께 비교해 드립니다." },
];

export default function Home() {
  const counts = Object.fromEntries(ACTIVE_CATEGORIES.map((c) => [c.slug, CALCULATORS.filter((x) => x.category === c.slug).length]));
  const featured = getCalculatorBySlug("freelancer-tax");
  // shortcut: 등록일 필드가 없어 updatedAt 최신순. 예전 계산기를 재검증해 위로 올라오면 곤란할 때 addedAt 추가
  const latest = [...CALCULATORS].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 8);

  return (
    <div className="container">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: SITE.name,
          url: `${SITE.url}/`,
          inLanguage: "ko",
          description: SITE.description,
        }}
      />

      <section className={styles.hero}>
        <p className="eyebrow">한국 생활 계산기 · 무료 · 설치 없음</p>
        <h1 className={styles.heroTitle}>
          세금·월급·날짜 계산을<br />
          근거와 함께, 정확하게.
        </h1>
        <HomeSearch className={styles.search} />
      </section>

      {featured && (
        <Link href={calcPath(featured)} className={styles.notice}>
          <span className={styles.noticeTag}>개정</span>
          <span className={styles.noticeBody}>
            <strong>2027년 1월부터 프리랜서 원천징수 3.3% → 2.2%</strong>
            <span>내 실수령액이 얼마나 늘어나는지 계산해 보세요</span>
          </span>
          <Icon name="arrowRight" size={20} className={styles.noticeGo} />
        </Link>
      )}

      <section className="section" aria-labelledby="cats">
        <h2 id="cats" className="section-title"><span className="idx">01</span>분야별 계산기</h2>
        <ul className={styles.catGrid}>
          {ACTIVE_CATEGORIES.map((c) => (
            <li key={c.slug}>
              <Link href={`/${c.slug}/`} className={styles.cat}>
                <Icon name={c.icon} size={24} />
                <span className={styles.catName}>{c.name}</span>
                <span className={styles.catCount}>{counts[c.slug]}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="section" aria-labelledby="latest">
        <h2 id="latest" className="section-title"><span className="idx">02</span>새로 나온 계산기</h2>
        <ul className="list list-2 list-plain">
          {latest.map((c) => {
            const cat = getCategory(c.category)!;
            return (
              <li key={c.slug}>
                <Link href={calcPath(c)} className="list-row">
                  <span className="icon-box"><Icon name={c.icon} /></span>
                  <span>
                    <span className="list-name">{c.name}{c.isNew && <span className="badge badge-accent">NEW</span>}</span>
                    <span className="list-desc" style={{ display: "block" }}>{cat.name}</span>
                  </span>
                  <Icon name="chevronRight" size={18} className="list-go" />
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="section" aria-labelledby="guides">
        <h2 id="guides" className="section-title"><span className="idx">03</span>직접 계산해 본 가이드</h2>
        <ul className="list list-2 list-plain">
          {GUIDES.slice(0, 6).map((g) => (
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
        <p style={{ marginTop: 14 }}><Link href="/guide/" className="btn btn-ghost btn-sm">가이드 전체 보기</Link></p>
      </section>

      <section className="section" aria-labelledby="why">
        <h2 id="why" className="section-title"><span className="idx">04</span>util4u는 이렇게 만듭니다</h2>
        <ol className={styles.principles}>
          {PRINCIPLES.map((p) => (
            <li key={p.title}>
              <strong>{p.title}</strong>
              <p>{p.body}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
