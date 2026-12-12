import Link from "next/link";
import { ACTIVE_CATEGORIES, CALCULATORS, calcPath } from "@/calculators/registry";
import { GUIDES, guidePath } from "@/guides/registry";
import { HeaderActions, type NavItem } from "./HeaderActions";
import type { IconName } from "./Icon";
import styles from "./SiteHeader.module.css";

/** 데스크톱 상단에 바로 보이는 주요 분야 */
const TOP_NAV = ["work", "tax", "home", "money", "date"];

export function SiteHeader() {
  // 메뉴·검색에 필요한 가벼운 데이터만 클라이언트로 넘긴다
  const calcs: NavItem[] = CALCULATORS.map((c) => ({
    name: c.name,
    icon: c.icon,
    href: calcPath(c),
    category: c.category,
    keywords: c.keywords.join(" "),
    isNew: !!c.isNew,
  }));
  const guides: NavItem[] = GUIDES.map((g) => ({
    name: g.short,
    icon: "compass",
    href: guidePath(g),
    category: "guide",
    keywords: g.keywords.join(" "),
    isNew: false,
  }));
  const items = [...calcs, ...guides];
  const categories: { slug: string; name: string; icon: IconName }[] = [
    ...ACTIVE_CATEGORIES.map(({ slug, name, icon }) => ({ slug, name, icon })),
    { slug: "guide", name: "가이드", icon: "compass" },
  ];

  return (
    <header className={styles.header}>
      <div className={`container ${styles.inner}`}>
        <Link href="/" className={styles.logo}>
          util<b>4</b>u
        </Link>
        <nav className={styles.nav} aria-label="주요 분야">
          {ACTIVE_CATEGORIES.filter((c) => TOP_NAV.includes(c.slug)).map((c) => (
            <Link key={c.slug} href={`/${c.slug}/`}>{c.name}</Link>
          ))}
          <Link href="/guide/">가이드</Link>
        </nav>
        <HeaderActions items={items} categories={categories} />
      </div>
    </header>
  );
}
