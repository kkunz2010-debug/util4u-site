import Link from "next/link";
import { CATEGORIES } from "@/content/categories";
import { CALCULATORS, calcPath } from "@/calculators/registry";
import { HeaderActions, type NavItem } from "./HeaderActions";
import styles from "./SiteHeader.module.css";

/** 데스크톱 상단에 바로 보이는 주요 분야 */
const TOP_NAV = ["work", "tax", "home", "money", "benefit", "date"];

export function SiteHeader() {
  // 메뉴·검색에 필요한 가벼운 데이터만 클라이언트로 넘긴다
  const items: NavItem[] = CALCULATORS.map((c) => ({
    name: c.name,
    icon: c.icon,
    href: calcPath(c),
    category: c.category,
    keywords: c.keywords.join(" "),
    isNew: !!c.isNew,
  }));
  const categories = CATEGORIES.map(({ slug, name, icon }) => ({ slug, name, icon }));

  return (
    <header className={styles.header}>
      <div className={`container ${styles.inner}`}>
        <Link href="/" className={styles.logo}>
          util<b>4</b>u
        </Link>
        <nav className={styles.nav} aria-label="주요 분야">
          {CATEGORIES.filter((c) => TOP_NAV.includes(c.slug)).map((c) => (
            <Link key={c.slug} href={`/${c.slug}/`}>{c.name}</Link>
          ))}
        </nav>
        <HeaderActions items={items} categories={categories} />
      </div>
    </header>
  );
}
