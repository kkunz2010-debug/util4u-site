import Link from "next/link";
import { acquisitionTax } from "@/lib/calc/acquisition-tax";
import { comma } from "@/lib/format";
import type { Guide } from "./types";
import { GTable } from "./ui";

const EOK = 100_000_000;
const MAN = 10_000;
const tax = (price: number, o: { houses?: number; adjusted?: boolean; temporary?: boolean; area?: number } = {}) =>
  acquisitionTax({ price, houses: o.houses ?? 1, adjusted: o.adjusted ?? false, temporary: o.temporary ?? false, area: o.area ?? 59 });
const eok = (n: number) => `${(n / EOK).toFixed(1).replace(/\.0$/, "")}억 원`;
const man = (n: number) => `${comma(Math.round(n / MAN))}만 원`;
const pct = (r: number) => `${(r * 100).toFixed(2).replace(/\.?0+$/, "")}%`;

const PRICES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20].map((e) => e * EOK);
const P5 = 5 * EOK;
const P9 = 9 * EOK;

function Body() {
  return (
    <>
      <h2>집값별 취득세표 (1주택 매매, 85㎡ 이하·초과)</h2>
      <p>
        주택을 매매로 살 때 취득세율은 6억 원 이하 1%, 9억 원 초과 3%이며, 그 사이 구간은 집값에 따라 1~3%로 매끄럽게 올라갑니다. 여기에 지방교육세(취득세율의 10%)가 붙고, 전용면적 85㎡를 넘으면 농어촌특별세 0.2%가 더해집니다.
      </p>
      <GTable
        caption="집값별 1주택 매매 취득세 합계 (취득세·지방교육세·농어촌특별세)"
        head={["집값", "취득세율", "85㎡ 이하 합계", "85㎡ 초과 합계", "85㎡ 이하 실질 부담률"]}
        rows={PRICES.map((p) => {
          const a = tax(p);
          const b = tax(p, { area: 100 });
          return [eok(p), pct(a.rate), man(a.total), man(b.total), pct(a.effectiveRate)];
        })}
        strong={[5, 8]}
      />
      <p>
        6억 원을 넘으면 세율이 빠르게 오릅니다. 6억 원 집은 85㎡ 이하 기준 {man(tax(6 * EOK).total)}이지만, 9억 원 집은 {man(tax(P9).total)}으로 집값은 1.5배인데 세금은 약 {(tax(P9).total / tax(6 * EOK).total).toFixed(1)}배예요.
      </p>

      <h2>6억~9억 원 구간은 세율이 매끄럽게 변함</h2>
      <p>
        이 구간의 취득세율은 (취득가액 × 2/3억 원 − 3)%입니다. 7억 5천만 원이면 정확히 2%이고, 1천만 원 오를 때마다 세율이 약 0.067%p씩 올라갑니다.
      </p>
      <GTable
        caption="6억~9억 원 구간 취득세율과 합계 (전용 85㎡ 이하)"
        head={["집값", "취득세율", "취득세", "지방교육세", "합계"]}
        rows={[6.5, 7, 7.5, 8, 8.5, 9].map((e) => {
          const r = tax(e * EOK);
          return [eok(e * EOK), pct(r.rate), man(r.acquisition), man(r.education), man(r.total)];
        })}
        strong={[2]}
      />

      <h2>다주택자 중과: 같은 집값이라도 세금이 몇 배</h2>
      <p>
        취득 후 보유하게 되는 주택 수가 많으면 취득세율이 8% 또는 12%로 올라가고, 지방교육세는 0.4%로 계산합니다. 조정대상지역에서는 2주택부터, 그 밖의 지역은 3주택부터 중과돼요.
      </p>
      <GTable
        caption={`집값 ${eok(P5)}·${eok(P9)} 주택의 보유 주택 수별 취득세 합계 (85㎡ 이하)`}
        head={["구분", `${eok(P5)}`, `${eok(P9)}`]}
        rows={[
          ["1주택", man(tax(P5).total), man(tax(P9).total)],
          ["조정대상지역 2주택 (중과 8%)", man(tax(P5, { houses: 2, adjusted: true }).total), man(tax(P9, { houses: 2, adjusted: true }).total)],
          ["조정대상지역 3주택 이상 (중과 12%)", man(tax(P5, { houses: 3, adjusted: true }).total), man(tax(P9, { houses: 3, adjusted: true }).total)],
          ["조정대상지역 2주택, 일시적 2주택", man(tax(P5, { houses: 2, adjusted: true, temporary: true }).total), man(tax(P9, { houses: 2, adjusted: true, temporary: true }).total)],
          ["그 밖의 지역 2주택", man(tax(P5, { houses: 2 }).total), man(tax(P9, { houses: 2 }).total)],
          ["그 밖의 지역 3주택 (중과 8%)", man(tax(P5, { houses: 3 }).total), man(tax(P9, { houses: 3 }).total)],
        ]}
        strong={[1, 2]}
      />
      <p>
        조정대상지역에서 5억 원 집을 두 번째 주택으로 사면 {man(tax(P5, { houses: 2, adjusted: true }).total)}으로 1주택({man(tax(P5).total)})의 약 {Math.round(tax(P5, { houses: 2, adjusted: true }).total / tax(P5).total)}배입니다. 종전 주택을 처분 기한 안에 팔 예정인 일시적 2주택이면 중과하지 않아요.
      </p>

      <h2>취득세표를 볼 때 놓치기 쉬운 점</h2>
      <ul>
        <li>
          <strong>생애최초 감면은 표에 없음:</strong> 요건을 충족하면 최대 200만 원까지 감면될 수 있으나 요건과 적용 기한이 바뀌므로 위택스나 구청에서 따로 확인해야 함.
        </li>
        <li>
          <strong>기준은 실거래가:</strong> 계약서에 적은 취득가액이 기준이며, 분양권·입주권·증여·상속 취득은 세율이 다름.
        </li>
        <li>
          <strong>납부 기한 60일:</strong> 잔금일 또는 등기일 중 빠른 날부터 60일 안에 신고·납부하고, 넘기면 가산세가 붙음.
        </li>
        <li>
          <strong>취득세 외 비용도 별도:</strong> 국민주택채권, 법무사 수수료, 중개보수가 따로 드니 <Link href="/home/brokerage/">중개보수 계산기</Link>도 함께 확인하세요.
        </li>
      </ul>
      <p>
        집값, 보유 주택 수, 조정대상지역 여부, 전용면적을 직접 넣어 보려면 <Link href="/home/acquisition-tax/">취득세 계산기</Link>를 이용하세요.
      </p>
    </>
  );
}

const A5 = tax(5 * EOK);
const A75 = tax(7.5 * EOK);
const H5 = tax(P5, { houses: 2, adjusted: true });

export const guide: Guide = {
  slug: "acquisition-tax-table",
  category: "home",
  short: "집값별 취득세표",
  h1: "집값별 취득세표 — 1억 원부터 20억 원까지, 다주택 중과 비교",
  title: "집값별 취득세표 — 주택 1~3%·다주택 중과 8·12% 한눈에 2026",
  description:
    "집값 1억 원부터 20억 원까지 주택 매매 취득세와 지방교육세·농어촌특별세 합계를 표로 정리했습니다. 6억~9억 원 구간 세율, 다주택 중과 8%·12%, 일시적 2주택 비교까지 확인하세요.",
  lead: "내 집값이면 취득세를 얼마나 내야 하는지, 다주택이면 얼마나 늘어나는지 표 하나로 비교합니다.",
  keywords: ["집값별 취득세", "취득세표", "주택 취득세율", "취득세 계산", "다주택 중과", "조정대상지역 취득세", "일시적 2주택", "6억 9억 취득세"],
  assumptions: "주택 유상취득(매매), 지방세법 기본세율 1~3%, 지방교육세·농어촌특별세 포함, 전용 85㎡ 이하는 59㎡·초과는 100㎡로 계산, 생애최초 감면·시가표준액 예외 미반영, 지방세 10원 미만 절사",
  summary: [
    `집값 5억 원 1주택(85㎡ 이하)의 취득세 합계는 약 ${man(A5.total)}이고, 7억 5천만 원이면 세율 2%가 적용돼 약 ${man(A75.total)}입니다.`,
    "취득세율은 6억 원 이하 1%, 9억 원 초과 3%이고 그 사이는 집값에 비례해 올라가며, 전용 85㎡ 초과면 농어촌특별세가 추가됩니다.",
    `조정대상지역에서 5억 원 집을 2주택으로 사면 중과 8%로 약 ${man(H5.total)}을 내지만, 일시적 2주택은 중과하지 않습니다.`,
  ],
  calculators: ["acquisition-tax"],
  sources: [
    { name: "국가법령정보센터 — 지방세법 (제11조, 제13조의2, 제151조)", url: "https://www.law.go.kr/법령/지방세법" },
    { name: "위택스 — 취득세 안내", url: "https://www.wetax.go.kr/" },
    { name: "국토교통부 — 조정대상지역 공고", url: "https://www.molit.go.kr/" },
  ],
  publishedAt: "2026-12-23",
  updatedAt: "2026-12-23",
  Body,
};
