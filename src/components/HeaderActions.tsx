"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { matchScore } from "@/lib/hangul";
import { Icon, type IconName } from "./Icon";
import styles from "./SiteHeader.module.css";

export interface NavItem {
  name: string;
  icon: IconName;
  href: string;
  category: string;
  keywords: string;
  isNew: boolean;
}

interface Props {
  items: NavItem[];
  categories: { slug: string; name: string; icon: IconName }[];
}

type Panel = null | "menu" | "search";

/** 다른 곳(홈 검색창 등)에서 헤더 검색을 여는 이벤트 이름 */
export const OPEN_SEARCH_EVENT = "util4u:open-search";

export function HeaderActions({ items, categories }: Props) {
  const [panel, setPanel] = useState<Panel>(null);
  const [query, setQuery] = useState("");
  const pathname = usePathname();
  const inputRef = useRef<HTMLInputElement>(null);

  // 페이지 이동 시 패널 닫기 (렌더 중 이전 경로와 비교하는 React 권장 패턴)
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setPanel(null);
  }

  useEffect(() => {
    if (panel === "search") inputRef.current?.focus();
    document.body.style.overflow = panel ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPanel(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panel]);

  useEffect(() => {
    const open = () => setPanel("search");
    window.addEventListener(OPEN_SEARCH_EVENT, open);
    return () => window.removeEventListener(OPEN_SEARCH_EVENT, open);
  }, []);

  const results = useMemo(() => {
    if (!query.trim()) return [];
    return items
      .map((it) => ({ it, s: Math.max(matchScore(query, it.name) * 2, matchScore(query, it.keywords)) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 12)
      .map((x) => x.it);
  }, [query, items]);

  const shown = query.trim() ? results : items.slice(0, 8);

  return (
    <>
      <div className={styles.actions}>
        <button className={styles.iconBtn} aria-label="계산기 검색" aria-expanded={panel === "search"} onClick={() => setPanel(panel === "search" ? null : "search")}>
          <Icon name="search" size={21} />
        </button>
        <ThemeToggle />
        <button className={styles.iconBtn} aria-label={panel === "menu" ? "메뉴 닫기" : "전체 메뉴"} aria-expanded={panel === "menu"} onClick={() => setPanel(panel === "menu" ? null : "menu")}>
          <Icon name={panel === "menu" ? "close" : "menu"} size={22} />
        </button>
      </div>

      {panel === "search" && (
        <div className={styles.overlay} onClick={() => setPanel(null)}>
          <div className={styles.sheet} onClick={(e) => e.stopPropagation()} role="dialog" aria-label="계산기 검색">
            <div className={styles.sheetInner}>
              <div className={styles.searchBox}>
                <Icon name="search" size={20} />
                <input
                  ref={inputRef}
                  className={styles.searchInput}
                  placeholder="계산기 이름이나 초성 (예: 3.3, ㅁㄴㅇ)"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  aria-label="검색어"
                />
              </div>
              <p className={`eyebrow ${styles.searchHint}`}>{query.trim() ? `검색 결과 ${results.length}개` : "많이 찾는 계산기"}</p>
              {query.trim() && results.length === 0 ? (
                <p className={styles.empty}>찾는 계산기가 아직 없어요. 곧 추가할게요.</p>
              ) : (
                <ul className="list">
                  {shown.map((it) => (
                    <li key={it.href}>
                      <Link href={it.href} className="list-row">
                        <span className="icon-box"><Icon name={it.icon} /></span>
                        <span className="list-name">{it.name}{it.isNew && <span className="badge badge-accent">NEW</span>}</span>
                        <Icon name="chevronRight" size={18} className="list-go" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {panel === "menu" && (
        <div className={styles.overlay} onClick={() => setPanel(null)}>
          <nav className={styles.sheet} onClick={(e) => e.stopPropagation()} aria-label="전체 메뉴">
            <div className={`${styles.sheetInner} ${styles.menuGrid}`}>
              {categories.map((c) => {
                const list = items.filter((it) => it.category === c.slug);
                return (
                  <div key={c.slug} className={styles.menuGroup}>
                    <Link href={`/${c.slug}/`} className={styles.menuHead}>
                      <Icon name={c.icon} size={20} />
                      <span>{c.name}</span>
                      <span>{list.length || ""}</span>
                    </Link>
                    {list.length > 0 ? (
                      <ul className={styles.menuLinks}>
                        {list.map((it) => (
                          <li key={it.href}><Link href={it.href}>{it.name}</Link></li>
                        ))}
                      </ul>
                    ) : (
                      <p className={styles.menuLinks}><span className={styles.soon}>준비 중</span></p>
                    )}
                  </div>
                );
              })}
            </div>
          </nav>
        </div>
      )}
    </>
  );
}

function ThemeToggle() {
  const toggle = () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch {}
  };
  return (
    <button className={styles.iconBtn} aria-label="다크 모드 전환" onClick={toggle}>
      <Icon name="moon" size={20} />
    </button>
  );
}
