"use client";

import { Icon } from "./Icon";
import { OPEN_SEARCH_EVENT } from "./HeaderActions";

/** 홈 화면의 큰 검색창 — 누르면 헤더 검색 패널이 열린다 */
export function HomeSearch({ className }: { className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(OPEN_SEARCH_EVENT))}>
      <Icon name="search" size={20} />
      <span>어떤 계산이 필요하세요? 예: 3.3%, 만 나이, ㄷㄷㅇ</span>
    </button>
  );
}
