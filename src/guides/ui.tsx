import type { ReactNode } from "react";

/** 가이드용 비교표 (첫 열은 항목 이름, 나머지는 오른쪽 정렬) */
export function GTable({ caption, head, rows, strong }: { caption: string; head: string[]; rows: ReactNode[][]; strong?: number[] }) {
  return (
    <div className="g-table">
      <table>
        <caption>{caption}</caption>
        <thead>
          <tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className={strong?.includes(i) ? "strong" : undefined}>
              {r.map((c, j) => (j === 0 ? <th key={j} scope="row">{c}</th> : <td key={j}>{c}</td>))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
