import type { ReactNode } from "react";

/** 소개·개인정보처리방침 같은 글 위주 페이지 틀 */
export function TextPage({ title, lead, children }: { title: string; lead?: string; children: ReactNode }) {
  return (
    <div className="container-narrow">
      <header className="page-head">
        <h1>{title}</h1>
        {lead && <p className="lead">{lead}</p>}
      </header>
      <article className="panel prose text-page">{children}</article>
    </div>
  );
}
