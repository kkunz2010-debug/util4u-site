import Link from "next/link";
import { CAR_TAX_META } from "@/data/rates/car-tax";
import { EV_TIERS, FUEL_PRICE } from "@/data/rates/fuel-cost";
import { carTax } from "@/lib/calc/car-tax";
import { fuelCost } from "@/lib/calc/fuel-cost";
import { comma, won } from "@/lib/format";
import type { Guide } from "./types";
import { GTable } from "./ui";

const MAN = 10_000;
const GAS_PRICE = FUEL_PRICE.gasoline;
const EV_SLOW = EV_TIERS[0].price; // 완속 30kW 미만 295.0원/kWh
const EV_FAST = EV_TIERS[3].price; // 급속 100~200kW 348.4원/kWh
const EV_HOME = 200; // 자택·아파트 완속 참고 예시 단가 (원/kWh)

const annualFuel = (yearlyKm: number, efficiency: number, unitPrice: number) =>
  fuelCost({ monthlyKm: yearlyKm / 12, efficiency, unitPrice });

const newCarTax = (kind: "car" | "electric", cc = 0) =>
  carTax({ kind, cc, loadKg: 0, taxYear: 2026, regYear: 2026, regHalf: 1 }).total;

const TAX_GAS20 = newCarTax("car", 1998);
const TAX_GAS16 = newCarTax("car", 1598);
const TAX_HEV16 = newCarTax("car", 1598);
const TAX_EV = newCarTax("electric");

const AGED_GAS16_12Y = carTax({ kind: "car", cc: 1598, loadKg: 0, taxYear: 2037, regYear: 2026, regHalf: 1 }).total;

const EFF = {
  gas20: 12,
  gas16: 13,
  hev16: 18,
  ev: 5.0,
  evWinter: 4.0,
} as const;

const man = (n: number) => `${comma(Math.round(n / MAN))}만 원`;
const yearsLabel = (diffWon: number, yearlySave: number) =>
  yearlySave <= 0 ? "회수 불가" : `${(diffWon / yearlySave).toFixed(1)}년`;
const kmLabel = (diffWon: number, yearlySave: number, baseYearlyKm: number) =>
  yearlySave <= 0 ? "-" : `${((diffWon / yearlySave) * (baseYearlyKm / MAN)).toFixed(1)}만 km`;

const BASE_KM = 15_000;
const F15_GAS20 = annualFuel(BASE_KM, EFF.gas20, GAS_PRICE);
const F15_GAS16 = annualFuel(BASE_KM, EFF.gas16, GAS_PRICE);
const F15_HEV16 = annualFuel(BASE_KM, EFF.hev16, GAS_PRICE);
const F15_EV_SLOW = annualFuel(BASE_KM, EFF.ev, EV_SLOW);
const F15_EV_FAST = annualFuel(BASE_KM, EFF.ev, EV_FAST);

const TOTAL15_GAS20 = F15_GAS20.yearly + TAX_GAS20;
const TOTAL15_GAS16 = F15_GAS16.yearly + TAX_GAS16;
const TOTAL15_HEV16 = F15_HEV16.yearly + TAX_HEV16;
const TOTAL15_EV_SLOW = F15_EV_SLOW.yearly + TAX_EV;
const TOTAL15_EV_FAST = F15_EV_FAST.yearly + TAX_EV;

const SAVE_GAS20_TO_HEV = TOTAL15_GAS20 - TOTAL15_HEV16;
const SAVE_GAS16_TO_HEV = TOTAL15_GAS16 - TOTAL15_HEV16;
const SAVE_GAS20_TO_EV = TOTAL15_GAS20 - TOTAL15_EV_SLOW;
const SAVE_HEV_TO_EV = TOTAL15_HEV16 - TOTAL15_EV_SLOW;

const DISTANCES = [10_000, 15_000, 20_000, 25_000, 30_000] as const;
const PRICE_DIFFS = [300, 400, 500, 700, 1000] as const;

const CHARGE_SCENARIOS = [
  { label: "자택·아파트 완속 (예시)", price: EV_HOME },
  ...EV_TIERS.map((t) => ({ label: `공공 ${t.label}`, price: t.price })),
];

function Body() {
  return (
    <>
      <h2>연 15,000km 기준 유종별 연간 비용 (연료비 + 자동차세)</h2>
      <p>
        연간 15,000km를 달린다고 가정하면 연료비와 자동차세를 합친 1년 유지비는 휘발유(2.0) 약{" "}
        <strong>{man(TOTAL15_GAS20)}</strong>, 하이브리드(1.6) 약 <strong>{man(TOTAL15_HEV16)}</strong>, 전기차(공공 완속) 약{" "}
        <strong>{man(TOTAL15_EV_SLOW)}</strong>입니다. 휘발유 2.0과 비교해 하이브리드는 연 약 {man(SAVE_GAS20_TO_HEV)}, 전기차는 연 약{" "}
        {man(SAVE_GAS20_TO_EV)}을 아낄 수 있습니다.
      </p>
      <GTable
        caption={`연 15,000km(월 1,250km) 기준 1km당 연료비와 연간 유지비 (휘발유 ${comma(GAS_PRICE)}원/L, 신차 기준)`}
        head={["구분", "연비·전비", "적용 단가", "1km당", "연 연료비", "자동차세", "연간 합계"]}
        rows={[
          ["휘발유 (1,998cc)", `${EFF.gas20}km/L`, `${comma(GAS_PRICE)}원/L`, `${comma(F15_GAS20.perKm)}원`, man(F15_GAS20.yearly), man(TAX_GAS20), man(TOTAL15_GAS20)],
          ["휘발유 (1,598cc)", `${EFF.gas16}km/L`, `${comma(GAS_PRICE)}원/L`, `${comma(F15_GAS16.perKm)}원`, man(F15_GAS16.yearly), man(TAX_GAS16), man(TOTAL15_GAS16)],
          ["하이브리드 (1,598cc)", `${EFF.hev16}km/L`, `${comma(GAS_PRICE)}원/L`, `${comma(F15_HEV16.perKm)}원`, man(F15_HEV16.yearly), man(TAX_HEV16), man(TOTAL15_HEV16)],
          ["전기차 (공공 완속)", `${EFF.ev.toFixed(1)}km/kWh`, `${EV_SLOW.toFixed(1)}원/kWh`, `${comma(F15_EV_SLOW.perKm)}원`, man(F15_EV_SLOW.yearly), man(TAX_EV), man(TOTAL15_EV_SLOW)],
          ["전기차 (공공 급속)", `${EFF.ev.toFixed(1)}km/kWh`, `${EV_FAST.toFixed(1)}원/kWh`, `${comma(F15_EV_FAST.perKm)}원`, man(F15_EV_FAST.yearly), man(TAX_EV), man(TOTAL15_EV_FAST)],
        ]}
        strong={[2, 3]}
      />
      <p>
        같은 휘발유차라도 1,598cc와 1,998cc는 자동차세 차이가 {won(TAX_GAS20 - TAX_GAS16)}에 달합니다. 1.6 가솔린 터보 모델과 1.6 하이브리드를 비교하면 자동차세는 같고 연료비 차이({man(SAVE_GAS16_TO_HEV)})만 발생하므로, 비교 대상의 배기량부터 맞추고 따져 보세요.
      </p>

      <h2>연간 주행거리별 유지비 비교 (1만~3만 km)</h2>
      <p>
        연간 주행거리가 길수록 하이브리드와 전기차의 절감 폭이 선형으로 커집니다. 반대로 1년에 1만 km 안팎만 탄다면 세 유종의 유지비 차이가 크게 줄어들어요.
      </p>
      <GTable
        caption="연간 주행거리별 연료비 + 신차 자동차세 합계 및 휘발유 2.0 대비 절감액"
        head={["연 주행거리", "휘발유 (2.0)", "하이브리드 (1.6)", "전기차 (완속)", "하이브리드 절감", "전기차 절감"]}
        rows={DISTANCES.map((km) => {
          const g = annualFuel(km, EFF.gas20, GAS_PRICE).yearly + TAX_GAS20;
          const h = annualFuel(km, EFF.hev16, GAS_PRICE).yearly + TAX_HEV16;
          const e = annualFuel(km, EFF.ev, EV_SLOW).yearly + TAX_EV;
          return [`${comma(km)}km`, man(g), man(h), man(e), man(g - h), man(g - e)];
        })}
        strong={[1, 2]}
      />
      <p>
        연 10,000km 주행 시 휘발유 2.0과 하이브리드의 연간 차이는 {man(annualFuel(10_000, EFF.gas20, GAS_PRICE).yearly + TAX_GAS20 - (annualFuel(10_000, EFF.hev16, GAS_PRICE).yearly + TAX_HEV16))} 수준입니다. 출퇴근 거리가 길어 연 20,000km 이상 달린다면 전기차 완속 기준 연간{" "}
        <strong>{man(annualFuel(20_000, EFF.gas20, GAS_PRICE).yearly + TAX_GAS20 - (annualFuel(20_000, EFF.ev, EV_SLOW).yearly + TAX_EV))}</strong>을 줄일 수 있어 체감 차이가 확연합니다.
      </p>

      <h2>전기차는 충전 방식과 계절에 따라 비용이 달라집니다</h2>
      <p>
        전기차 유지비는 충전기 출력과 단가에 따라 2배 가까이 벌어집니다. 기후에너지환경부가 2026년 8월 1일부터 시행한 공공 충전요금 5단계 체계를 적용하면, 완속(295.0원/kWh)과 초급속(393.1원/kWh)의 1km당 비용 차이가 큽니다.
      </p>
      <GTable
        caption="충전 단가별 전기차 연간 충전비 (전비 5.0km/kWh 기준, 겨울철 4.0km/kWh 비교)"
        head={["충전 방식", "단가 (원/kWh)", "1km당", "연 15,000km", "연 20,000km", "겨울 전비(4.0) 연 15,000km"]}
        rows={CHARGE_SCENARIOS.map(({ label, price }) => {
          const r15 = annualFuel(15_000, EFF.ev, price);
          const r20 = annualFuel(20_000, EFF.ev, price);
          const rWin = annualFuel(15_000, EFF.evWinter, price);
          return [label, price.toFixed(1), `${comma(r15.perKm)}원`, man(r15.yearly), man(r20.yearly), man(rWin.yearly)];
        })}
        strong={[0, 1]}
      />
      <p>
        집이나 직장 주차장에서 완속 충전을 주로 이용하면 연 15,000km 기준 충전비가 60만~89만 원 선에 머뭅니다. 반면 외부 초급속 충전기만 이용하고 겨울철 전비가 4.0km/kWh로 떨어지면 1km당 약{" "}
        {comma(annualFuel(15_000, EFF.evWinter, EV_TIERS[4].price).perKm)}원까지 올라 하이브리드({comma(F15_HEV16.perKm)}원)와 큰 차이가 나지 않아요.
      </p>

      <h2>초기 차량가 차이에 따른 손익분기점</h2>
      <p>
        친환경차는 연료비와 세금이 저렴한 대신 초기 구입 가격이 높습니다. 보조금과 세제 혜택을 모두 반영한 <strong>실구매가 차이</strong>를 연간 절감액으로 나누면 본전을 뽑는 기간과 누적 주행거리가 나옵니다.
      </p>
      <GTable
        caption="연 15,000km 주행 기준, 실구매가 차이를 유지비 절감으로 회수하는 기간 (년 / 누적 거리)"
        head={["실구매가 차이", "휘발유 2.0 → 하이브리드", "휘발유 1.6 → 하이브리드", "휘발유 2.0 → 전기차(완속)", "하이브리드 → 전기차(완속)"]}
        rows={PRICE_DIFFS.map((m) => {
          const d = m * MAN;
          return [
            `${comma(m)}만 원`,
            `${yearsLabel(d, SAVE_GAS20_TO_HEV)} (${kmLabel(d, SAVE_GAS20_TO_HEV, BASE_KM)})`,
            `${yearsLabel(d, SAVE_GAS16_TO_HEV)} (${kmLabel(d, SAVE_GAS16_TO_HEV, BASE_KM)})`,
            `${yearsLabel(d, SAVE_GAS20_TO_EV)} (${kmLabel(d, SAVE_GAS20_TO_EV, BASE_KM)})`,
            `${yearsLabel(d, SAVE_HEV_TO_EV)} (${kmLabel(d, SAVE_HEV_TO_EV, BASE_KM)})`,
          ];
        })}
        strong={[1, 2]}
      />
      <p>
        예를 들어 하이브리드가 동급 2.0 휘발유보다 400만 원 비싸다면 연 15,000km 기준 약{" "}
        <strong>{yearsLabel(400 * MAN, SAVE_GAS20_TO_HEV)}</strong>({kmLabel(400 * MAN, SAVE_GAS20_TO_HEV, BASE_KM)})에 초기 가격 차이를 회수합니다. 같은 1.6 배기량끼리 비교해 400만 원 차이라면 세금 이점이 없어 회수 기간이{" "}
        <strong>{yearsLabel(400 * MAN, SAVE_GAS16_TO_HEV)}</strong>으로 늘어나요.
      </p>

      <h2>단순 유지비 표에서 놓치기 쉬운 4가지 변수</h2>
      <p>
        연료비와 자동차세만으로 차를 고르면 실제 보유 비용과 어긋날 수 있습니다. 계약 전에 아래 네 가지 조건과 비추천 상황을 함께 점검하세요.
      </p>
      <ul>
        <li>
          <strong>차령 경감 적용 여부:</strong> 휘발유와 하이브리드는 최초 등록 3년 차부터 자동차세가 매년 5%씩 줄어 12년 차에는 절반(1,598cc 기준 연 {won(AGED_GAS16_12Y)})까지 감소. 반면 전기차는 연식과 무관하게 연 {won(TAX_EV)} 정액 고정.
        </li>
        <li>
          <strong>취득세·개별소비세 감면 변동:</strong> 하이브리드 취득세 감면(최대 40만 원)은 2024년 말 종료돼 일반 승용차와 동일한 7% 세율 적용. 친환경차 개별소비세 감면과 전기차 취득세 감면·구매 보조금은 연도별 법령 개정과 지자체 공고에 따라 달라지므로 출고 시점 기준으로 확인 필요.
        </li>
        <li>
          <strong>보험료·타이어·소모품 차이:</strong> 전기차는 엔진오일·점화플러그 교환이 없어 정기 정비비가 적지만, 차량가액과 수리 단가 영향으로 자차 보험료와 전기차 전용 타이어 비용이 높게 나오는 편.
        </li>
        <li>
          <strong>이런 경우엔 비추천:</strong> 연 1만 km 미만 단거리 위주라면 초기 가격 부담이 적은 휘발유가 유리할 수 있음. 주거지나 직장에 완속 충전 환경이 없고 장거리 고속 주행이 잦다면 전기차보다 하이브리드가 편리.
        </li>
      </ul>

      <h2>자주 묻는 질문</h2>
      <h3>1년에 몇 km 이상 타야 하이브리드나 전기차가 유리한가요?</h3>
      <p>
        실구매가 차이가 400만 원이고 5년 이상 보유할 계획이라면, 휘발유 2.0 대비 하이브리드는 연 12,000km 이상부터 손익분기점에 가까워집니다. 하이브리드 대비 전기차는 실구매가 차이가 500만 원 이상이면 자택·직장 완속 충전과 연 15,000~20,000km 이상 주행이 뒷받침돼야 유리합니다.
      </p>

      <h3>하이브리드도 전기차처럼 자동차세 혜택을 받나요?</h3>
      <p>
        아닙니다. 하이브리드 자동차세는 일반 내연기관 차량과 똑같이 엔진 배기량 기준으로 부과됩니다. 다만 2.0 자연흡기 가솔린 대신 1.6 터보 하이브리드를 선택하면 배기량 구간이 1,600cc 이하(cc당 140원)로 내려가 세금이 크게 줄어드는 효과가 있어요.
      </p>

      <h3>할부로 차를 사면 손익분기점이 달라지나요?</h3>
      <p>
        차량 가격 차이가 커질수록 할부 원금과 이자 부담도 함께 늘어납니다. 초기 차액에 할부 이자까지 포함해야 정확한 비교가 가능하므로, 대출 금리가 높다면{" "}
        <Link href="/money/loan/">대출 이자 계산기</Link>로 총이자 차이를 먼저 더해 보세요.
      </p>

      <p>
        내 차의 실제 주행거리·연비·충전 단가로 직접 계산하려면{" "}
        <Link href="/car/fuel-cost/">유류비·전기차 충전비 계산기</Link>를, 배기량·연식별 세금과 연납 할인은{" "}
        <Link href="/car/car-tax/">자동차세 계산기</Link>와{" "}
        <Link href="/guide/car-tax-table/">배기량별 자동차세표</Link>를 함께 확인하세요.
      </p>
    </>
  );
}

export const guide: Guide = {
  slug: "fuel-vs-ev",
  category: "car",
  short: "휘발유·하이브리드·전기차 비용 비교",
  h1: "휘발유·하이브리드·전기차 비용 비교 — 연료비·자동차세·손익분기점",
  title: "휘발유·하이브리드·전기차 유지비 비교 — 연료비·세금·손익분기점 2026",
  description:
    "휘발유·하이브리드·전기차의 1km당 연료비, 신차 자동차세, 연 1만~3만 km 주행거리별 유지비와 초기 차량가 차이에 따른 손익분기점을 표로 비교합니다. 공공 충전 5단계 단가와 겨울철 전비까지 정리했습니다.",
  lead: "연료비와 자동차세를 합친 연간 유지비부터 초기 차량가 차이를 회수하는 손익분기점까지 숫자로 비교합니다.",
  keywords: [
    "휘발유 하이브리드 전기차 비교",
    "전기차 유지비 비교",
    "하이브리드 유지비",
    "하이브리드 손익분기점",
    "전기차 손익분기점",
    "전기차 충전비 비교",
    "휘발유 전기차 비용 비교",
    "자동차 유지비 계산",
  ],
  assumptions: `휘발유 전국 평균 ${comma(GAS_PRICE)}원/L(오피넷 2026년 12월 3주), 공공 전기차 충전요금 5단계(2026년 8월 1일 시행), 비영업용 신차 자동차세(지방교육세 30% 포함, 연납 할인 전), 연비 휘발유 2.0 12km/L·휘발유 1.6 13km/L·하이브리드 18km/L·전기차 5.0km/kWh(겨울 4.0km/kWh), 보험료·정비비·감가상각 제외`,
  summary: [
    `연 15,000km 기준 연료비와 신차 자동차세 합계는 휘발유(2.0) 약 ${man(TOTAL15_GAS20)}, 하이브리드(1.6) 약 ${man(TOTAL15_HEV16)}, 전기차(공공 완속) 약 ${man(TOTAL15_EV_SLOW)}입니다.`,
    `실구매가 차이가 400만 원이면 연 15,000km 기준 휘발유 2.0→하이브리드는 약 ${yearsLabel(400 * MAN, SAVE_GAS20_TO_HEV)}, 하이브리드→전기차(완속)는 약 ${yearsLabel(400 * MAN, SAVE_HEV_TO_EV)}에 원금을 회수합니다.`,
    `전기차는 2026년 8월 시행 공공 충전 5단계 기준 완속(${EV_SLOW.toFixed(1)}원)과 초급속(${EV_TIERS[4].price.toFixed(1)}원) 단가 차이가 크고 겨울철 전비가 떨어져, 자택·직장 완속 환경이 핵심입니다.`,
  ],
  calculators: ["fuel-cost", "car-tax"],
  sources: [
    { name: "한국석유공사 오피넷 — 주유소 평균 판매가격 (2026년 12월 3주)", url: "https://www.opinet.co.kr" },
    { name: "기후에너지환경부 — 전기차 공공충전요금 5단계 체계 (2026.8.1. 시행)", url: "https://www.mcee.go.kr" },
    { name: "무공해차 통합누리집 — 전기차 충전요금 및 보조금 안내", url: "https://ev.or.kr" },
    CAR_TAX_META.sources.law,
    { name: "국가법령정보센터 — 지방세특례제한법 제66조 (친환경차 취득세 감면)", url: "https://www.law.go.kr/법령/지방세특례제한법" },
  ],
  publishedAt: "2026-12-24",
  updatedAt: "2026-12-24",
  Body,
};
