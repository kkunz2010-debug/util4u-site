import Link from "next/link";
import { CAR_TAX_META, PREPAY_RATE } from "@/data/rates/car-tax";
import { ageCut, carTax, type CarKind } from "@/lib/calc/car-tax";
import { comma, won } from "@/lib/format";
import type { Guide } from "./types";
import { GTable } from "./ui";

const S = CAR_TAX_META.sources;

/** 2026·2027년 동일 표준세율(평년 365일, 연납 이자율 5%) 기준 계산 */
const newCar = (cc: number) => carTax({ kind: "car", cc, loadKg: 0, taxYear: 2027, regYear: 2026, regHalf: 1 });
const agedCar = (cc: number, age: number) =>
  carTax({ kind: "car", cc, loadKg: 0, taxYear: 2027, regYear: 2027 - age + 1, regHalf: 1 });
const flatCar = (kind: Exclude<CarKind, "car">, loadKg = 1000) =>
  carTax({ kind, cc: 0, loadKg, taxYear: 2027, regYear: 2026, regHalf: 1 });

const CC_SAMPLES: { label: string; cc: number }[] = [
  { label: "998cc (경차)", cc: 998 },
  { label: "1,497cc (소형)", cc: 1497 },
  { label: "1,598cc (준중형)", cc: 1598 },
  { label: "1,601cc (1,600cc 초과)", cc: 1601 },
  { label: "1,998cc (중형)", cc: 1998 },
  { label: "2,497cc (준대형)", cc: 2497 },
  { label: "2,995cc (대형)", cc: 2995 },
  { label: "3,470cc (대형)", cc: 3470 },
];

const C1598 = newCar(1598);
const C1601 = newCar(1601);
const C1998 = newCar(1998);
const C2497 = newCar(2497);
const BOUNDARY_DIFF = C1601.total - C1598.total;

const PREPAY_INFO = [
  { idx: 0, label: "1월 연납 (1.16~1.31)", span: "2~12월 (334일)", rate: "약 4.58%" },
  { idx: 1, label: "3월 연납 (3.16~3.31)", span: "4~12월 (275일)", rate: "약 3.77%" },
  { idx: 2, label: "6월 연납 (6.16~6.30)", span: "7~12월 (2기분)", rate: "약 2.50%" },
  { idx: 3, label: "9월 연납 (9.16~9.30)", span: "10~12월 (92일)", rate: "약 1.25%" },
] as const;

const AGE_STEPS = [2, 3, 4, 5, 7, 10, 12] as const;

const FLAT_ROWS = [
  { label: "전기차 (비영업용 승용)", r: flatCar("electric") },
  { label: "승합차 (11인승 이상 일반)", r: flatCar("van") },
  { label: "화물차 (1톤 이하)", r: flatCar("truck", 1000) },
  { label: "화물차 (2톤 이하)", r: flatCar("truck", 2000) },
  { label: "화물차 (3톤 이하)", r: flatCar("truck", 3000) },
  { label: "화물차 (5톤 이하)", r: flatCar("truck", 5000) },
];

function Body() {
  return (
    <>
      <h2>배기량별 신차 1년 자동차세와 1월 연납 금액</h2>
      <p>
        비영업용 승용차의 자동차세는 배기량에 따라 cc당 80원(1,000cc 이하), 140원(1,600cc 이하), 200원(1,600cc 초과)을 곱해 산정하며, 여기에 지방교육세 30%가 더해집니다. 구간이 넘어가면 초과분만이 아니라 배기량 전체에 높은 단가를 곱하므로 경계선을 꼭 확인하세요.
      </p>
      <GTable
        caption="비영업용 승용차 신차(차령 1~2년, 경감 0%) 1년 세액과 1월 연납 비교 (단위: 원)"
        head={["배기량 (대표 차급)", "본세", "지방교육세", "연세액 합계", "1월 연납 시", "1월 절약액"]}
        rows={CC_SAMPLES.map(({ label, cc }) => {
          const r = newCar(cc);
          const jan = r.prepay[0];
          return [label, comma(r.tax), comma(r.edu), comma(r.total), comma(jan.yearTotal), comma(jan.saved)];
        })}
        strong={[2, 4]}
      />
      <p>
        1,598cc와 1,601cc는 배기량이 3cc 차이에 불과하지만 적용 단가가 cc당 140원에서 200원으로 올라 연간 세금이 <strong>{won(BOUNDARY_DIFF)}</strong> 벌어집니다. 국산 준중형·중형 차량이 1,598cc나 1,998cc로 출시되는 이유가 여기에 있어요. 하이브리드 차량 역시 내연기관 엔진 배기량 기준으로 동일하게 과세합니다.
      </p>

      <h2>2026·2027년 자동차세 연납 시기별 공제율 비교</h2>
      <p>
        지방세법 시행령 제125조 제6항에 따라 2026년과 2027년 자동차세 연납 공제 이자율은 모두 <strong>연 {Math.round(PREPAY_RATE * 100)}%</strong>입니다. 다만 이미 지나간 달은 제외하고 남은 기간에 대해서만 일할 공제하므로, 1월에 미리 낼 때 절세 폭이 가장 큽니다.
      </p>
      <GTable
        caption="연납 시기별 실질 할인율과 대표 배기량 신차 절약액 (단위: 원)"
        head={["신청·납부 시기", "공제 대상 기간", "실질 할인율", "1,598cc 절약", "1,998cc 절약", "2,497cc 절약"]}
        rows={PREPAY_INFO.map((p) => [
          p.label,
          p.span,
          p.rate,
          comma(C1598.prepay[p.idx].saved),
          comma(C1998.prepay[p.idx].saved),
          comma(C2497.prepay[p.idx].saved),
        ])}
        strong={[0]}
      />
      <p>
        2027년 1월 연납 마감일인 1월 31일은 일요일이므로, 지방세기본법 제24조에 따라 2월 1일 월요일까지 납부할 수 있습니다. 연납은 자동이체로 빠져나가지 않으니 위택스(서울은 이택스)나 은행 앱에서 직접 납부하세요.
      </p>

      <h2>차령 경감률표 — 3년 차부터 최대 50% 할인</h2>
      <p>
        비영업용 승용차는 최초 등록한 해를 1년으로 세어 3년 차부터 매년 5%씩 자동차세가 줄어듭니다. 12년 차 이상이 되면 법정 상한인 50% 경감이 적용됩니다.
      </p>
      <GTable
        caption="상반기(1~6월) 최초 등록 승용차의 차령별 1년 세액 (지방교육세 포함, 단위: 원)"
        head={["차령", "경감률", "1,598cc", "1,998cc", "2,497cc", "1,998cc 1월 연납"]}
        rows={AGE_STEPS.map((age) => {
          const r16 = agedCar(1598, age);
          const r20 = agedCar(1998, age);
          const r25 = agedCar(2497, age);
          const label = age === 2 ? "1~2년" : age === 12 ? "12년 이상" : `${age}년`;
          return [label, `${Math.round(ageCut(age) * 100)}%`, comma(r16.total), comma(r20.total), comma(r25.total), comma(r20.prepay[0].yearTotal)];
        })}
        strong={[0, 6]}
      />
      <p>
        하반기(7~12월)에 처음 등록한 차량은 1기분(6월) 차령이 2기분(12월)보다 한 살 적게 계산됩니다. 그래서 3년 차부터 11년 차까지는 6월과 12월 고지 금액이 다르게 나오며, 중고차를 샀더라도 내가 매수한 날이 아니라 자동차등록증의 최초 신규등록일이 기준입니다.
      </p>

      <h2>전기차·승합차·화물차 정액 세율표</h2>
      <p>
        배기량이 없는 전기차와 11인승 이상 승합차, 화물차는 배기량 대신 지방세법 제127조의 정액 세율을 적용합니다. 전기차에는 지방교육세 30%가 붙지만, 승합차와 화물차에는 지방교육세가 부과되지 않습니다.
      </p>
      <GTable
        caption="비영업용 정액 세율 차량의 1년 세액과 1월 연납 금액 (단위: 원)"
        head={["차종", "본세", "지방교육세", "연세액 합계", "1월 연납 시"]}
        rows={FLAT_ROWS.map(({ label, r }) => [
          label,
          comma(r.tax),
          r.edu ? comma(r.edu) : "없음",
          comma(r.total),
          comma(r.prepay[0].yearTotal),
        ])}
        strong={[0]}
      />
      <ul>
        <li>
          <strong>전기차:</strong> 차량 가격이나 크기와 관계없이 본세 10만 원 + 교육세 3만 원 = 연 13만 원 정액 부과, 차령 경감 미적용.
        </li>
        <li>
          <strong>승합차와 9인승 구분:</strong> 11인승 이상만 승합차(연 65,000원)로 분류하며, 9인승 이하 RV·카니발은 승용차 배기량 세율 적용.
        </li>
        <li>
          <strong>연세액 10만 원 이하 차량:</strong> 경차·승합차·소형 화물차처럼 본세가 10만 원 이하인 경우 6월에 1년 치를 일괄 부과할 수 있으며, 이때 하반기분 5% 공제 반영.
        </li>
      </ul>

      <h2>연납 전 꼭 확인할 주의사항과 환급 기준</h2>
      <p>
        연납 후 차량을 매매하거나 폐차하더라도 손해를 보지 않으며, 기한을 놓쳐도 불이익이 없습니다. 신청 전에 아래 네 가지만 가볍게 확인해 보세요.
      </p>
      <ol>
        <li>
          <strong>양도·폐차 시 일할 환급:</strong> 소유권을 넘기거나 폐차한 날 이후의 잔여 기간 세액은 위택스나 시·군·구청에서 환급 신청 가능. 매수인이 동의하면 연납 승계 처리도 가능.
        </li>
        <li>
          <strong>이사 시 중복 부과 없음:</strong> 1년 치를 완납한 뒤 다른 지자체로 주소를 옮겨도 새 주소지에서 해당 연도 자동차세를 다시 부과하지 않음.
        </li>
        <li>
          <strong>미납 시 자동 정기분 전환:</strong> 연납 신청 후 기한 안에 내지 않아도 가산세 없이 6월과 12월 정기분 고지서로 정상 발송.
        </li>
        <li>
          <strong>전년도 연납자 자동 고지:</strong> 지난해 연납한 차량은 별도 재신청 없이 1월 중 공제된 연납 고지서가 발송되므로 기한 안에 직접 납부 필요.
        </li>
      </ol>
      <p>
        내 차의 정확한 배기량과 최초 등록 시기(상·하반기)를 반영한 6월·12월 분납액과 월별 연납 금액은{" "}
        <Link href="/car/car-tax/">자동차세 연납 계산기</Link>에서 바로 계산해 보세요.
      </p>
    </>
  );
}

export const guide: Guide = {
  slug: "car-tax-table",
  category: "car",
  short: "배기량별 자동차세와 연납 할인표",
  h1: "배기량별 자동차세표와 2026·2027년 연납 할인 총정리",
  title: "배기량별 자동차세표 — 2026·2027년 연납 할인·차령 경감 정리",
  description:
    "비영업용 승용차 배기량별 자동차세(지방교육세 포함)와 차령 경감률, 2026·2027년 1·3·6·9월 연납 할인 금액을 표로 정리했습니다. 1,600cc 경계 구간, 전기차·승합·화물 정액 세율까지 확인하세요.",
  lead: "경차부터 대형차, 전기차까지 1년 자동차세와 1월 연납 시 실제로 줄어드는 금액을 한눈에 비교합니다.",
  keywords: [
    "배기량별 자동차세",
    "자동차세표",
    "자동차세 연납 할인표",
    "자동차세 차령 경감률",
    "전기차 자동차세",
    "1600cc 자동차세",
    "2000cc 자동차세",
    "2027년 자동차세 연납",
  ],
  assumptions: "비영업용 자가용 표준세율(지방세법 제127조·제128조, 시행령 제125조), 지방교육세 30% 포함, 2026·2027년 연납 이자율 5% 동일 적용(평년 365일 기준)",
  summary: [
    `신차 1,998cc 중형차의 1년 자동차세는 지방교육세 포함 ${won(C1998.total)}이며, 1월 연납 시 ${won(C1998.prepay[0].saved)} 줄어 ${won(C1998.prepay[0].yearTotal)}입니다.`,
    `2026·2027년 연납 공제 이자율은 연 5%로 동일하며, 실질 할인율은 1월 약 4.58% · 3월 3.77% · 6월 2.50% · 9월 1.25%입니다.`,
    `전기차는 차령 경감 없이 연 ${won(flatCar("electric").total)} 정액이며, 1,598cc와 1,601cc는 3cc 차이로 연세액이 ${won(BOUNDARY_DIFF)} 벌어집니다.`,
  ],
  calculators: ["car-tax"],
  sources: [S.law, S.decree, S.ageBase, S.deadline, S.busan],
  publishedAt: "2026-12-17",
  updatedAt: "2026-12-17",
  Body,
};
