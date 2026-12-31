import Link from "next/link";
import {
  AIRCON_TIERS,
  ENV_ADJUSTMENTS,
  HOUSING_FACTORS,
  KS_COOLING_WATTS_PER_SQM,
} from "@/data/rates/aircon-size";
import { calculateApplianceSizing, type ApplianceSizingInput } from "@/lib/calc/aircon-size";
import { SQM_PER_PYEONG } from "@/lib/calc/life";
import { comma } from "@/lib/format";
import type { Guide } from "./types";
import { GTable } from "./ui";

const calc = (input: ApplianceSizingInput) => calculateApplianceSizing(input);

const fmt1 = (n: number) => n.toFixed(1);
const kwLabel = (watts: number) => `${(watts / 1000).toFixed(1)}kW`;

/** 1. 개별 방·원룸·오피스텔 실면적별 에어컨 추천표 (평) */
const ROOM_PYEONGS = [4, 5, 6, 8, 10, 12, 15] as const;

const ROOM_ROWS = ROOM_PYEONGS.map((pyeong) => {
  const apt = calc({
    spaceMode: "singleRoom",
    areaBasis: "exclusive",
    areaValue: pyeong,
    areaUnit: "pyeong",
    housingType: "apartment",
  });
  const officetel = calc({
    spaceMode: "singleRoom",
    areaBasis: "exclusive",
    areaValue: pyeong,
    areaUnit: "pyeong",
    housingType: "officetel",
  });
  const house = calc({
    spaceMode: "singleRoom",
    areaBasis: "exclusive",
    areaValue: pyeong,
    areaUnit: "pyeong",
    housingType: "house",
  });
  const harsh = calc({
    spaceMode: "singleRoom",
    areaBasis: "exclusive",
    areaValue: pyeong,
    areaUnit: "pyeong",
    housingType: "apartment",
    options: { strongSunlight: true, topOrHighCeiling: true },
  });
  return { pyeong, apt, officetel, house, harsh };
});

const ROOM_5 = ROOM_ROWS.find((x) => x.pyeong === 5)!;
const ROOM_6 = ROOM_ROWS.find((x) => x.pyeong === 6)!;
const ROOM_8 = ROOM_ROWS.find((x) => x.pyeong === 8)!;

/** 2. 아파트·주택 집 전체 공급면적별 거실 스탠드 에어컨 평형표 */
const HOME_SUPPLIES = [18, 24, 30, 34, 42, 50] as const;

const HOME_ROWS = HOME_SUPPLIES.map((supply) => {
  const aptStd = calc({
    spaceMode: "wholeHome",
    areaBasis: "supply",
    areaValue: supply,
    areaUnit: "pyeong",
    housingType: "apartment",
  });
  const aptSun = calc({
    spaceMode: "wholeHome",
    areaBasis: "supply",
    areaValue: supply,
    areaUnit: "pyeong",
    housingType: "apartment",
    options: { strongSunlight: true },
  });
  const aptTop = calc({
    spaceMode: "wholeHome",
    areaBasis: "supply",
    areaValue: supply,
    areaUnit: "pyeong",
    housingType: "apartment",
    options: { topOrHighCeiling: true },
  });
  const houseStd = calc({
    spaceMode: "wholeHome",
    areaBasis: "supply",
    areaValue: supply,
    areaUnit: "pyeong",
    housingType: "house",
  });
  return { supply, aptStd, aptSun, aptTop, houseStd };
});

const HOME_24 = HOME_ROWS.find((x) => x.supply === 24)!;
const HOME_34 = HOME_ROWS.find((x) => x.supply === 34)!;
const HOME_42 = HOME_ROWS.find((x) => x.supply === 42)!;

/** 3. 환경 보정 조건별 비교 (34평 아파트 거실 · 6평 침실 기준) */
const ENV_SCENARIOS = [
  {
    label: "일반 남향·중간층 (표준)",
    bonus: "보정 없음 (1.0배)",
    home34: calc({
      spaceMode: "wholeHome",
      areaBasis: "supply",
      areaValue: 34,
      areaUnit: "pyeong",
      housingType: "apartment",
    }),
    room6: calc({
      spaceMode: "singleRoom",
      areaBasis: "exclusive",
      areaValue: 6,
      areaUnit: "pyeong",
      housingType: "apartment",
    }),
  },
  {
    label: "서향·남서향 / 거실 통창",
    bonus: `+${Math.round(ENV_ADJUSTMENTS.sunlightAirconBonus * 100)}% (1.1배)`,
    home34: calc({
      spaceMode: "wholeHome",
      areaBasis: "supply",
      areaValue: 34,
      areaUnit: "pyeong",
      housingType: "apartment",
      options: { strongSunlight: true },
    }),
    room6: calc({
      spaceMode: "singleRoom",
      areaBasis: "exclusive",
      areaValue: 6,
      areaUnit: "pyeong",
      housingType: "apartment",
      options: { strongSunlight: true },
    }),
  },
  {
    label: "최상층·옥탑 / 복층·높은 천장",
    bonus: `+${Math.round(ENV_ADJUSTMENTS.highCeilingAirconBonus * 100)}% (1.15배)`,
    home34: calc({
      spaceMode: "wholeHome",
      areaBasis: "supply",
      areaValue: 34,
      areaUnit: "pyeong",
      housingType: "apartment",
      options: { topOrHighCeiling: true },
    }),
    room6: calc({
      spaceMode: "singleRoom",
      areaBasis: "exclusive",
      areaValue: 6,
      areaUnit: "pyeong",
      housingType: "apartment",
      options: { topOrHighCeiling: true },
    }),
  },
  {
    label: "서향 통창 + 최상층 중복",
    bonus: `+${Math.round((ENV_ADJUSTMENTS.sunlightAirconBonus + ENV_ADJUSTMENTS.highCeilingAirconBonus) * 100)}% (1.25배)`,
    home34: calc({
      spaceMode: "wholeHome",
      areaBasis: "supply",
      areaValue: 34,
      areaUnit: "pyeong",
      housingType: "apartment",
      options: { strongSunlight: true, topOrHighCeiling: true },
    }),
    room6: calc({
      spaceMode: "singleRoom",
      areaBasis: "exclusive",
      areaValue: 6,
      areaUnit: "pyeong",
      housingType: "apartment",
      options: { strongSunlight: true, topOrHighCeiling: true },
    }),
  },
] as const;

const ENV_34_HARSH = ENV_SCENARIOS[3];

/** 4. 시중 대표 규격 (KS C 9306) 표용 필터링 */
const TIER_USE_CASE: Record<number, string> = {
  6: "4~5평 작은방·침실",
  7: "6평 안방·소형 원룸",
  8: "7~8평 원룸·오피스텔",
  10: "9~10평 원룸·투룸 거실",
  13: "24평대 아파트 거실·넓은 오피스텔",
  15: "28~30평대 아파트 거실",
  17: "32~34평대 아파트 거실 표준",
  18: "34평대 거실 여유·서향",
  20: "34평대 최상층·구축·38평대 거실",
  23: "40~45평대 아파트 거실",
  25: "48~52평대 대형 거실",
  30: "55평 이상 대형 거실·소규모 상가",
};

const DISPLAY_TIERS = AIRCON_TIERS.filter((t) => t.pyeong in TIER_USE_CASE);
const TIER_6 = AIRCON_TIERS.find((t) => t.pyeong === 6)!;
const TIER_17 = AIRCON_TIERS.find((t) => t.pyeong === 17)!;
const TIER_18 = AIRCON_TIERS.find((t) => t.pyeong === 18)!;

const WATTS_PER_PYEONG = Math.round(KS_COOLING_WATTS_PER_SQM * SQM_PER_PYEONG * 10) / 10;

function Body() {
  return (
    <>
      <h2>에어컨 평형 선택의 기본 공식 (KS C 9306)</h2>
      <p>
        에어컨 용량은 집 전체 분양 평수가 아니라 <strong>실제로 냉방할 공간의 바닥 면적(㎡)</strong>에 맞춰 고릅니다. 한국산업표준 KS C 9306은 단위면적당 냉방부하를 <strong>{KS_COOLING_WATTS_PER_SQM}W/㎡(1평당 약 {WATTS_PER_PYEONG}W)</strong>로 정하고 있으며, 제품 에너지소비효율등급 라벨의 정격 냉방능력(W)을 {KS_COOLING_WATTS_PER_SQM}으로 나누면 표시 냉방면적(㎡)이 바로 나옵니다.
      </p>
      <p>
        시중 제품명에는 관행상 평형을 쓰지만 실제 표시 냉방면적은 소수점 단위로 규격화되어 있습니다. 예를 들어 6평형 벽걸이의 표준 냉방면적은 <strong>{TIER_6.sqm}㎡(약 {fmt1(TIER_6.sqm / SQM_PER_PYEONG)}평)</strong>으로 실평수 6.0평({fmt1(6 * SQM_PER_PYEONG)}㎡)보다 약간 작으므로, 방 크기가 경계선에 걸칠 때는 표의 ㎡와 W 수치를 직접 대조해 보세요.
      </p>
      <GTable
        caption={`KS C 9306 (${KS_COOLING_WATTS_PER_SQM}W/㎡) 기준 시중 에어컨 대표 평형별 냉방면적과 정격 냉방능력`}
        head={["대표 평형", "표준 냉방면적", "정격 냉방능력", "주력 형태", "적합한 공간 예시"]}
        rows={DISPLAY_TIERS.map((t) => [
          `${t.pyeong}평형`,
          `${fmt1(t.sqm)}㎡`,
          `${comma(t.watts)}W (${kwLabel(t.watts)})`,
          t.type,
          TIER_USE_CASE[t.pyeong],
        ])}
        strong={[0, 6, 7]}
      />

      <h2>방·원룸·오피스텔 실면적별 에어컨 추천표</h2>
      <p>
        문을 닫고 쓰는 개별 침실이나 원룸은 <strong>방의 실제 전용면적 100%</strong>를 기준으로 잡습니다. 일반 아파트 4~5평 작은방은 <strong>{ROOM_5.apt.aircon.matchedTier.pyeong}평형</strong>({comma(ROOM_5.apt.aircon.matchedTier.watts)}W)으로 충분하지만, 실면적 6평({fmt1(ROOM_6.apt.inputSqm)}㎡) 침실이나 8평({fmt1(ROOM_8.apt.inputSqm)}㎡) 원룸은 단열과 채광에 따라 <strong>{ROOM_6.apt.aircon.matchedTier.pyeong}~{ROOM_8.officetel.aircon.matchedTier.pyeong}평형</strong>으로 올라갑니다.
      </p>
      <GTable
        caption="개별 방·원룸 실면적(평·㎡) 및 주거 환경별 권장 에어컨 평형 (KS C 9306 기준)"
        head={["방 실면적", "아파트 표준", "오피스텔 (+10%)", "단독·구축 (+15%)", "서향+최상층 (+25%)", "권장 형태"]}
        rows={ROOM_ROWS.map(({ pyeong, apt, officetel, house, harsh }) => [
          `${pyeong}평 (${fmt1(apt.inputSqm)}㎡)`,
          `${apt.aircon.matchedTier.pyeong}평형 (${comma(apt.aircon.coolingWatts)}W)`,
          `${officetel.aircon.matchedTier.pyeong}평형`,
          `${house.aircon.matchedTier.pyeong}평형`,
          `${harsh.aircon.matchedTier.pyeong}평형`,
          apt.aircon.formFactor,
        ])}
        strong={[1, 2, 3]}
      />
      <p>
        오피스텔은 등기부상 계약(공급)면적이 아니라 <strong>전용면적</strong>을 봐야 합니다. 분양 14평으로 홍보하는 원룸형 오피스텔도 전용률이 약 {Math.round(HOUSING_FACTORS.officetel.exclusiveRatio * 100)}% 수준이라 실제 방 면적은 7~8평 안팎인 경우가 흔해요. 다만 통창과 복층 구조가 많은 오피스텔 특성상 일반 아파트 침실보다 열부하를 10% 높여 잡는 편이 한낮 냉방에 안정적입니다.
      </p>

      <h2>아파트 공급 평수별 거실 스탠드 에어컨 평형표</h2>
      <p>
        아파트 거실에 놓는 스탠드형 에어컨은 <strong>집 전체 공급(분양)면적의 절반(50%)</strong>을 표준 냉방면적으로 계산합니다. 국민평형인 34평(전용 약 {fmt1(HOME_34.aptStd.exclusiveSqm)}㎡) 아파트의 거실·주방 실냉방 기준은 약 {fmt1(HOME_34.aptStd.aircon.basePyeong)}평({fmt1(HOME_34.aptStd.aircon.baseSqm)}㎡)이므로 <strong>{HOME_34.aptStd.aircon.rangeLabel}</strong>이 표준이며, 24평(전용 약 {fmt1(HOME_24.aptStd.exclusiveSqm)}㎡)은 <strong>{HOME_24.aptStd.aircon.matchedTier.pyeong}평형</strong>, 42평은 <strong>{HOME_42.aptStd.aircon.matchedTier.pyeong}평형</strong>이 맞습니다.
      </p>
      <GTable
        caption="집 전체 공급면적(분양 평수)별 거실 스탠드 에어컨 권장 평형 (아파트 50% · 단독·구축 60% 기준)"
        head={["집 공급 평수 (추정 전용)", "아파트 표준", "서향·통창 (+10%)", "최상층·복층 (+15%)", "단독·구축 주택"]}
        rows={HOME_ROWS.map(({ supply, aptStd, aptSun, aptTop, houseStd }) => [
          `${supply}평 (약 ${Math.round(aptStd.exclusiveSqm)}㎡)`,
          `${aptStd.aircon.rangeLabel} (${kwLabel(aptStd.aircon.coolingWatts)})`,
          `${aptSun.aircon.matchedTier.pyeong}평형`,
          `${aptTop.aircon.matchedTier.pyeong}평형`,
          `${houseStd.aircon.matchedTier.pyeong}평형`,
        ])}
        strong={[1, 3]}
      />
      <p>
        단독주택이나 20년 이상 된 구축 빌라는 단열 성능과 외벽 노출 면적 때문에 같은 평수라도 냉방 손실이 큽니다. 공급면적의 {Math.round(HOUSING_FACTORS.house.airconSupplyRatio * 100)}%를 적용하면 34평 구축 주택은 <strong>{HOME_34.houseStd.aircon.matchedTier.pyeong}평형</strong>으로 아파트 표준({HOME_34.aptStd.aircon.matchedTier.pyeong}평형)보다 2~3평형 높아지니, 구축에 입주할 때는 아파트 공식을 그대로 쓰지 마세요.
      </p>

      <h2>채광·층수·천장 높이에 따른 용량 상향 기준</h2>
      <p>
        같은 34평 아파트라도 오후 햇빛이 쏟아지는 서향 통창 거실과 지붕 열기가 내려오는 최상층은 실내 열부하가 크게 다릅니다. 서향·통창은 <strong>+10%</strong>, 최상층·옥탑·높은 천장(2.7m 이상)은 <strong>+15%</strong>를 더해 계산하면 한여름 폭염에도 설정 온도에 빠르게 도달합니다.
      </p>
      <GTable
        caption="환경 조건별 냉방부하 보정 및 34평 거실 · 6평 침실 권장 평형 변화"
        head={["환경 조건", "부하 보정", "34평 거실 권장", "34평 필요 W", "6평 침실 권장", "6평 필요 W"]}
        rows={ENV_SCENARIOS.map(({ label, bonus, home34, room6 }) => [
          label,
          bonus,
          `${home34.aircon.matchedTier.pyeong}평형`,
          `${comma(home34.aircon.coolingWatts)}W`,
          `${room6.aircon.matchedTier.pyeong}평형`,
          `${comma(room6.aircon.coolingWatts)}W`,
        ])}
        strong={[1, 3]}
      />
      <p>
        34평 아파트라도 서향 통창과 최상층이 겹치면 필요 냉방능력이 {comma(ENV_34_HARSH.home34.aircon.coolingWatts)}W까지 올라 <strong>{ENV_34_HARSH.home34.aircon.matchedTier.pyeong}평형</strong>을 선택해야 냉방이 밀리지 않습니다. 여기에 주방이 거실과 완전히 트인 판상형 구조이거나 상주 인원이 4명 이상이고 PC·조명 발열이 많다면 여유 규격(1단계 상위)으로 올리는 편이 안전해요.
      </p>

      <h2>인버터형 여유 선택이 전기요금에 유리한 이유와 형태별 주의점</h2>
      <p>
        최근 가정용 에어컨은 대부분 실내 온도에 따라 컴프레서 회전수를 낮추는 <strong>인버터 방식</strong>입니다. 인버터 에어컨은 적정 평형보다 1단계 여유 있게 사서 초반에 빠르게 식힌 뒤 저출력으로 유지하는 편이, 작은 용량을 사서 실외기가 100% 최대 출력으로 쉬지 않고 도는 것보다 전력 소모와 소음 모두 줄어듭니다.
      </p>
      <ul>
        <li>
          <strong>인버터·정속형 명판 구분법:</strong> 본체 옆면 스티커에 냉방능력과 소비전력이 ‘정격 / 중간 / 최소’ 3구간으로 나뉘어 있으면 인버터, 단일 수치 1개만 적혀 있으면 정속형. 원룸 빌트인 구형 모델은 정속형일 수 있어 사전 확인 필요.
        </li>
        <li>
          <strong>2in1(멀티형) vs 단독 스탠드 + 개별 벽걸이:</strong> 24평 이상 아파트에서 거실과 안방을 함께 냉방할 때는 실외기 1대에 연결하는 2in1(예: 17~18평 스탠드 + 6평 벽걸이)이 실외기실 공간과 설치비 면에서 유리. 다만 두 대를 동시에 강풍으로 돌리면 단독 실외기 2대보다 냉방 출력이 일부 분산되는 특성 존재.
        </li>
        <li>
          <strong>벽걸이형 vs 창문형 vs 이동식(비추천 상황):</strong> 배관 타공이 불가능한 전세 원룸은 창문형이 현실적 대안이나, 창틀 높이(보통 85~145cm 내외)·이중창 간섭·일체형 컴프레서 소음(침실 수면 시 체감)을 먼저 확인 필요. 이동식 에어컨은 배기 덕트 열손실과 실내 음압 때문에 6평 이상 주력 냉방용으로는 비추천.
        </li>
        <li>
          <strong>한국 아파트·주택 전기·설치 체크포인트:</strong> 15평형 이상 스탠드·2in1 에어컨은 국내 220V 환경에서 에어컨 전용 콘센트(전용 차단기 16~20A 이상) 직결이 원칙이며 일반 멀티탭 연결 금지. 매립배관 아파트는 배관 구경·질소 청소 비용, 구축은 실외기 앵글·배수 호스 경사 추가 설치비를 예산에 포함해야 함.
        </li>
      </ul>

      <h2>자주 묻는 질문</h2>
      <h3>34평(전용 84㎡) 아파트 거실 에어컨, 17평형과 18평형 중 무엇이 맞나요?</h3>
      <p>
        일반 남향 중간층 34평 아파트의 거실·주방 기준 냉방면적은 약 {fmt1(HOME_34.aptStd.aircon.baseSqm)}㎡({fmt1(HOME_34.aptStd.aircon.basePyeong)}평)로 17평형({fmt1(TIER_17.sqm)}㎡)과 18평형({fmt1(TIER_18.sqm)}㎡) 사이입니다. 두 평형의 정격 냉방능력 차이는 {comma(TIER_18.watts - TIER_17.watts)}W({comma(TIER_17.watts)}W vs {comma(TIER_18.watts)}W)로 작지만, 확장형 거실이거나 낮 시간 채광이 강하다면 18평형으로 고르는 편이 냉방 도달 속도가 빠르고 여유가 있어요.
      </p>

      <h3>6평 안방이나 원룸에 6평형 대신 7~8평형을 달면 전기요금이 더 나오나요?</h3>
      <p>
        인버터 에어컨이라면 전기요금이 크게 늘지 않거나 오히려 줄어드는 경우가 많습니다. 목표 온도에 빨리 도달한 뒤 최소 소비전력으로 운전하기 때문이며, 반대로 정속형 구형 모델은 켜질 때마다 최대 전력을 쓰므로 정속형일 때만 과도한 대형 용량을 피하세요.
      </p>

      <h3>스펙표에 평수 대신 ‘58.5㎡ · 7,200W’만 적혀 있는데 몇 평형인가요?</h3>
      <p>
        법정 계량단위(㎡) 표기 의무 때문에 공식 스펙표에는 평수가 생략되기도 합니다. 냉방면적 58.5㎡를 3.3058로 나누면 약 17.7평(시중 18평형)이며, 정격 냉방능력 7,200W를 KS C 9306 기준 {KS_COOLING_WATTS_PER_SQM}W/㎡로 나누어도 약 58.5㎡가 그대로 나옵니다.
      </p>

      <h3>거실 스탠드 에어컨을 23~25평형으로 크게 사면 안방·작은방까지 시원해지나요?</h3>
      <p>
        아닙니다. 에어컨 냉기는 문틀과 벽을 넘어 방 안쪽까지 잘 전달되지 않으므로, 거실 용량만 무리하게 키우면 거실만 과냉방되고 침실은 여전히 더운 상태가 됩니다. 방까지 확실히 식히려면 거실은 표준 평형으로 맞추고 침실에 6평형 벽걸이를 추가하는 2in1 또는 시스템 에어컨 구성이 효율적이에요.
      </p>

      <h3>실외기 타공이 안 되는 전세 원룸에서는 창문형과 이동식 중 무엇이 낫나요?</h3>
      <p>
        창틀 규격만 맞는다면 냉방 효율과 실내 공간 활용 면에서 창문형 인버터 에어컨이 이동식보다 훨씬 유리합니다. 이동식은 본체가 실내에 있고 뜨거운 배기 호스가 방 안을 지나가면서 열기를 다시 뿜어내므로, 창문형 설치가 물리적으로 불가능한 특수 창호(여닫이·프로젝트 창 등)일 때만 차선책으로 고려하세요.
      </p>

      <p>
        우리 집 공급 평수·전용면적(㎡)·주거 형태와 서향·최상층 옵션을 넣어 에어컨·제습기·공기청정기 적정 용량을 한 번에 확인하려면{" "}
        <Link href="/living/aircon-size/">에어컨·제습기·공기청정기 평형 계산기</Link>를 바로 이용해 보세요. 등기부나 분양 안내서의 제곱미터(㎡)를 평으로 빠르게 환산하려면{" "}
        <Link href="/home/area/">평수·제곱미터 변환 계산기</Link>가 함께 도움이 됩니다.
      </p>
    </>
  );
}

export const guide: Guide = {
  slug: "aircon-size-guide",
  category: "living",
  short: "방 크기에 맞는 에어컨 고르는 법",
  h1: "방 크기에 맞는 에어컨 고르는 법 — 평수·㎡별 평형표와 선택 기준",
  title: "방 크기에 맞는 에어컨 고르는 법 — 아파트·원룸 평형표와 KS 냉방면적 기준",
  description:
    "4~15평 개별 방·원룸부터 18~50평 아파트·구축 주택 거실까지 KS C 9306(123W/㎡) 기준 적정 에어컨 평형표, 서향·최상층 보정, 인버터·2in1·창문형 선택 기준을 정리했습니다.",
  lead: "집 전체 평수인지 개별 방 면적인지에 따라 에어컨 용량 공식이 달라집니다. KS C 9306 냉방부하 기준으로 방·거실별 적정 평형과 설치 전 체크포인트를 한눈에 정리합니다.",
  keywords: [
    "방 크기에 맞는 에어컨 고르는 법",
    "에어컨 평형 고르는 법",
    "에어컨 평수표",
    "34평 에어컨 평형",
    "24평 에어컨 평형",
    "원룸 에어컨 몇평",
    "KS C 9306 냉방면적",
    "인버터 에어컨 용량",
  ],
  assumptions: `KS C 9306 단위면적당 냉방부하 ${KS_COOLING_WATTS_PER_SQM}W/㎡(약 ${WATTS_PER_PYEONG}W/평), 아파트 거실 공급면적 ${Math.round(HOUSING_FACTORS.apartment.airconSupplyRatio * 100)}%·단독·구축 ${Math.round(HOUSING_FACTORS.house.airconSupplyRatio * 100)}%·개별 방 실면적 100%(오피스텔 +10%·구축 +15%), 서향·통창 +10%·최상층·복층 +15% 보정 적용`,
  summary: [
    `에어컨은 집 전체 분양 평수가 아니라 실제 냉방 공간 면적에 KS C 9306 기준 ${KS_COOLING_WATTS_PER_SQM}W/㎡를 곱해 고르며, 아파트 거실은 공급면적의 50%(34평 → ${HOME_34.aptStd.aircon.rangeLabel}, 24평 → ${HOME_24.aptStd.aircon.matchedTier.pyeong}평형)가 표준입니다.`,
    `문을 닫고 쓰는 개별 침실·원룸은 실면적 100% 기준(4~5평 → ${ROOM_5.apt.aircon.matchedTier.pyeong}평형, 6평 → ${ROOM_6.apt.aircon.matchedTier.pyeong}평형, 8평 오피스텔 → ${ROOM_8.officetel.aircon.matchedTier.pyeong}평형)을 적용합니다.`,
    `서향·통창(+10%), 최상층·복층(+15%), 구축 주택(+15%)은 1~2단계 상위 평형이 안전하며, 인버터 에어컨은 여유 용량을 선택해도 목표 온도 도달 후 저출력으로 운전해 전기요금 부담이 적습니다.`,
  ],
  calculators: ["aircon-size", "area"],
  sources: [
    {
      name: "산업통상자원부 고시 「효율관리기자재 운용규정」 (전기냉방기 냉방면적·효율등급 기준)",
      url: "https://www.law.go.kr/행정규칙/효율관리기자재운용규정",
    },
    {
      name: "국가기술표준원 e나라표준인증 — KS C 9306 (에어컨디셔너 냉방능력·냉방면적 기준)",
      url: "https://www.standard.go.kr",
    },
    {
      name: "한국에너지공단 효율관리제도 — 전기냉방기 에너지소비효율등급 안내",
      url: "https://eep.energy.or.kr",
    },
  ],
  publishedAt: "2027-01-01",
  updatedAt: "2027-01-01",
  Body,
};
