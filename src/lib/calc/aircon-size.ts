/**
 * 에어컨·제습기·공기청정기 적정 평형 및 용량 계산 로직 (순수 함수)
 *
 * - 에어컨: KS C 9306 (123 W/㎡, 약 406.6 W/평) 및 주거 형태·환경 보정 반영
 * - 제습기: KS C 9317 (27℃·RH 60% 일일 정격제습능력 L/day) 및 KACA 아파트(0.232 L/㎡)·주택(0.308 L/㎡) 기준
 * - 공기청정기: KACA CA 인증(SPS-KACA002-0132) 표준사용면적 1.3배~1.5배 여유 배수 적용
 */
import {
  AIRCON_TIERS,
  DEHUMIDIFIER_TIERS,
  ENV_ADJUSTMENTS,
  HOUSING_FACTORS,
  KS_COOLING_WATTS_PER_SQM,
  PURIFIER_TIERS,
  type AirconTier,
  type AreaBasis,
  type AreaUnit,
  type HousingType,
  type PurifierTier,
  type SpaceMode,
} from "@/data/rates/aircon-size";
import { SQM_PER_PYEONG, pyeongToSqm, sqmToPyeong } from "./life";

export interface ApplianceSizingOptions {
  /** 서향·남서향 / 통창·채광 강함 (에어컨 +10%) */
  strongSunlight?: boolean;
  /** 최상층·옥탑 / 복층·높은 천장 (에어컨 +15%) */
  topOrHighCeiling?: boolean;
  /** 실내 빨래 건조 자주 사용 / 1층·반지하·결로 (제습기 +20%) */
  indoorLaundryOrDamp?: boolean;
  /** 반려동물·요리 잦음·저소음 운전 선호 (공기청정기 1.3배 → 1.5배) */
  petOrQuietPurifier?: boolean;
}

export interface ApplianceSizingInput {
  spaceMode: SpaceMode;
  areaBasis: AreaBasis;
  areaValue: number;
  areaUnit: AreaUnit;
  housingType: HousingType;
  options?: ApplianceSizingOptions;
}

export interface AirconRecommendation {
  /** 보정 전 기준 냉방면적 (㎡ / 평) */
  baseSqm: number;
  basePyeong: number;
  /** 환경·주거 보정 배수 */
  multiplier: number;
  /** 최종 권장 냉방면적 (㎡ / 평) */
  requiredSqm: number;
  requiredPyeong: number;
  /** 필요 정격 냉방능력 (W, KS C 9306 123W/㎡ 기준) */
  coolingWatts: number;
  /** 1차 매칭 시중 규격 */
  matchedTier: AirconTier;
  /** 여유 1단계 상위 규격 (인버터 여유 선택용) */
  upperTier: AirconTier | null;
  /** 권장 평형 요약 라벨 (예: "17~18평형") */
  rangeLabel: string;
  /** 권장 설치 형태 */
  formFactor: AirconTier["type"];
  /** 2in1(멀티형) 등 실전 안내 */
  tip: string;
}

export interface DehumidifierRecommendation {
  /** 적용 기준 면적 (㎡ / 평) */
  baseSqm: number;
  basePyeong: number;
  /** 적용된 1㎡당 일일 제습 계수 (L/㎡·day) */
  literPerSqm: number;
  /** 환경 보정 배수 */
  multiplier: number;
  /** 계산된 필요 일일 제습량 (L/day) */
  requiredLiters: number;
  /** 1차 매칭 시중 규격 (L) */
  matchedLiters: number;
  /** 여유 상위 규격 (L) */
  upperLiters: number | null;
  /** 권장 용량 라벨 (예: "16L ~ 20L급") */
  rangeLabel: string;
  tip: string;
}

export interface PurifierRecommendation {
  /** 주 설치 공간 기준 면적 (㎡ / 평) */
  baseSqm: number;
  basePyeong: number;
  /** 집 전체 전용면적 기준 (㎡ / 평) */
  wholeHomeSqm: number;
  wholeHomePyeong: number;
  /** 적용 여유 배수 (1.3 또는 1.5) */
  multiplier: number;
  /** 주 공간 권장 표준사용면적 (㎡ / 평) */
  requiredSqm: number;
  requiredPyeong: number;
  /** 집 전체 기준 합산 필요 평형 (평) */
  wholeHomeRequiredPyeong: number;
  /** 1차 매칭 시중 규격 */
  matchedTier: PurifierTier;
  /** 여유 상위 규격 */
  upperTier: PurifierTier | null;
  /** 권장 평형 라벨 (예: "20~25평형") */
  rangeLabel: string;
  /** 대형 1대보다 2대 분산 배치가 유리한지 여부 */
  recommendMultiUnit: boolean;
  /** 2대 분산 배치 권장 구성 안내 */
  multiUnitNote: string;
}

export interface ApplianceSizingResult {
  valid: boolean;
  spaceMode: SpaceMode;
  areaBasis: AreaBasis;
  housingType: HousingType;
  inputSqm: number;
  inputPyeong: number;
  /** 집 전체 공급면적 (방 모드에서는 실면적과 동일) */
  supplySqm: number;
  supplyPyeong: number;
  /** 집 전체 전용면적 (방 모드에서는 실면적과 동일) */
  exclusiveSqm: number;
  exclusivePyeong: number;
  aircon: AirconRecommendation;
  dehumidifier: DehumidifierRecommendation;
  purifier: PurifierRecommendation;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function pickAirconTier(requiredSqm: number): { matched: AirconTier; upper: AirconTier | null } {
  // 약 3% 이내 소폭 초과는 근접 규격 허용(예: 58.6㎡ → 18평형 58.5㎡ 대신 19평형으로 튀는 현상 완화)
  const tolerance = 0.97;
  const idx = AIRCON_TIERS.findIndex((t) => t.sqm >= requiredSqm * tolerance);
  if (idx === -1) {
    return { matched: AIRCON_TIERS[AIRCON_TIERS.length - 1], upper: null };
  }
  const matched = AIRCON_TIERS[idx];
  const upper = idx + 1 < AIRCON_TIERS.length ? AIRCON_TIERS[idx + 1] : null;
  return { matched, upper };
}

function pickDehumidifierTier(requiredLiters: number): { matched: number; upper: number | null } {
  const idx = DEHUMIDIFIER_TIERS.findIndex((l) => l >= requiredLiters * 0.95);
  if (idx === -1) {
    return { matched: DEHUMIDIFIER_TIERS[DEHUMIDIFIER_TIERS.length - 1], upper: null };
  }
  const matched = DEHUMIDIFIER_TIERS[idx];
  const upper = idx + 1 < DEHUMIDIFIER_TIERS.length ? DEHUMIDIFIER_TIERS[idx + 1] : null;
  return { matched, upper };
}

function pickPurifierTier(requiredSqm: number): { matched: PurifierTier; upper: PurifierTier | null } {
  const idx = PURIFIER_TIERS.findIndex((t) => t.sqm >= requiredSqm * 0.95);
  if (idx === -1) {
    return { matched: PURIFIER_TIERS[PURIFIER_TIERS.length - 1], upper: null };
  }
  const matched = PURIFIER_TIERS[idx];
  const upper = idx + 1 < PURIFIER_TIERS.length ? PURIFIER_TIERS[idx + 1] : null;
  return { matched, upper };
}

/** 3대 계절·공조 가전 적정 평형·용량 일괄 계산 */
export function calculateApplianceSizing(input: ApplianceSizingInput): ApplianceSizingResult {
  const factor = HOUSING_FACTORS[input.housingType];
  const opts = input.options ?? {};
  const valid = Number.isFinite(input.areaValue) && input.areaValue > 0;
  const safeValue = valid ? Math.min(input.areaValue, 1000) : 0;

  const inputSqm = input.areaUnit === "pyeong" ? pyeongToSqm(safeValue) : safeValue;
  const inputPyeong = input.areaUnit === "pyeong" ? safeValue : sqmToPyeong(safeValue);

  let supplySqm = inputSqm;
  let exclusiveSqm = inputSqm;
  if (input.spaceMode === "wholeHome") {
    if (input.areaBasis === "supply") {
      supplySqm = inputSqm;
      exclusiveSqm = inputSqm * factor.exclusiveRatio;
    } else {
      exclusiveSqm = inputSqm;
      supplySqm = inputSqm / factor.exclusiveRatio;
    }
  }
  const supplyPyeong = supplySqm / SQM_PER_PYEONG;
  const exclusivePyeong = exclusiveSqm / SQM_PER_PYEONG;

  // 1. 에어컨 (KS C 9306: 123 W/㎡)
  const airconBaseSqm =
    input.spaceMode === "wholeHome"
      ? input.housingType === "officetel"
        ? exclusiveSqm
        : supplySqm * factor.airconSupplyRatio
      : inputSqm;
  const airconBasePyeong = airconBaseSqm / SQM_PER_PYEONG;

  const roomHousingMultiplier = input.spaceMode === "singleRoom" ? factor.airconRoomFactor : 1.0;
  const envBonus =
    (opts.strongSunlight ? ENV_ADJUSTMENTS.sunlightAirconBonus : 0) +
    (opts.topOrHighCeiling ? ENV_ADJUSTMENTS.highCeilingAirconBonus : 0);
  const airconMultiplier = round1((roomHousingMultiplier + envBonus) * 10) / 10;

  const airconReqSqm = airconBaseSqm * airconMultiplier;
  const airconReqPyeong = airconReqSqm / SQM_PER_PYEONG;
  const coolingWatts = Math.round(airconReqSqm * KS_COOLING_WATTS_PER_SQM);
  const airconPick = pickAirconTier(airconReqSqm);

  const airconRangeLabel =
    airconPick.upper && airconReqPyeong > 5
      ? `${airconPick.matched.pyeong}~${airconPick.upper.pyeong}평형`
      : `${airconPick.matched.pyeong}평형`;

  const airconTip =
    input.spaceMode === "wholeHome"
      ? supplyPyeong >= 22
        ? `거실 스탠드 ${airconPick.matched.pyeong}평형에 안방 벽걸이(6~7평형)를 묶은 2in1 멀티형 구성이 가장 보편적입니다.`
        : `소형 평수 거실은 스탠드 ${airconPick.matched.pyeong}평형 또는 대형 벽걸이(10~13평형)로도 충분히 냉방할 수 있습니다.`
      : airconReqPyeong <= 7
        ? "침실·원룸은 문을 닫고 쓰므로 6~7평형 인버터 벽걸이나 창문형 에어컨이 전력 효율 면에서 유리합니다."
        : "실면적이 넓은 방·오피스텔은 10~13평형 대형 벽걸이 또는 소형 스탠드형을 선택해야 한낮에도 냉방이 밀리지 않습니다.";

  // 2. 제습기 (KS C 9317 & KACA HD 인증 기준)
  const dehumBaseSqm = input.spaceMode === "wholeHome" ? exclusiveSqm : inputSqm;
  const dehumBasePyeong = dehumBaseSqm / SQM_PER_PYEONG;
  const dehumMultiplier = opts.indoorLaundryOrDamp ? 1 + ENV_ADJUSTMENTS.dampDehumidifierBonus : 1.0;
  const requiredLiters = dehumBaseSqm * factor.dehumidifierLitersPerSqm * dehumMultiplier;
  const dehumPick = pickDehumidifierTier(requiredLiters);

  const dehumRangeLabel = dehumPick.upper
    ? `${dehumPick.matched}L ~ ${dehumPick.upper}L급`
    : `${dehumPick.matched}L 이상`;

  const dehumTip = opts.indoorLaundryOrDamp
    ? "실내 빨래 건조나 저층·결로 환경(+20% 반영)은 물통을 자주 비워야 하므로 물통 4L 이상·연속배수 호스 지원 모델을 고르세요."
    : input.spaceMode === "wholeHome"
      ? "집 전체 전용면적 기준 일일 제습량입니다. 방마다 이동해 쓴다면 1단계 작은 용량도 가능하지만, 장마철 빠른 제습은 여유 용량이 유리합니다."
      : "문 닫힌 방·원룸 기준입니다. 소형 펠티어(반도체) 방식은 제습량이 0.5~1L 수준에 불과하므로 반드시 컴프레서(압축식) 정격 L/day 표기를 확인하세요.";

  // 3. 공기청정기 (CA 인증 표준사용면적 × 1.3~1.5배)
  const purifierBaseSqm =
    input.spaceMode === "wholeHome"
      ? input.housingType === "officetel"
        ? exclusiveSqm
        : supplySqm * factor.purifierLivingSupplyRatio
      : inputSqm;
  const purifierBasePyeong = purifierBaseSqm / SQM_PER_PYEONG;
  const purifierMultiplier = opts.petOrQuietPurifier
    ? ENV_ADJUSTMENTS.purifierBoostMultiplier
    : ENV_ADJUSTMENTS.purifierBaseMultiplier;
  const purifierReqSqm = purifierBaseSqm * purifierMultiplier;
  const purifierReqPyeong = purifierReqSqm / SQM_PER_PYEONG;
  const wholeHomeRequiredPyeong = exclusivePyeong * purifierMultiplier;
  const purifierPick = pickPurifierTier(purifierReqSqm);

  const purifierRangeLabel = purifierPick.upper
    ? `${purifierPick.matched.pyeong}~${purifierPick.upper.pyeong}평형`
    : `${purifierPick.matched.pyeong}평형 이상`;

  const recommendMultiUnit = input.spaceMode === "wholeHome" && exclusivePyeong >= 20;
  const multiUnitNote = recommendMultiUnit
    ? `집 전체(전용 ${round1(exclusivePyeong)}평) 기준 합산 필요 평형은 약 ${Math.ceil(wholeHomeRequiredPyeong)}평형입니다. 벽과 문으로 막힌 방은 1대로 청정하기 어려우므로 거실 ${purifierPick.matched.pyeong}평형 1대 + 침실 10~12평형 1대 분산 배치가 효율적입니다.`
    : `표준사용면적(CA 인증)은 최대풍량 시험 기준이므로 실면적의 ${purifierMultiplier}배(${Math.ceil(purifierReqSqm)}㎡ 이상) 제품을 고르면 자동·약풍에서도 조용하고 빠르게 청정할 수 있습니다.`;

  return {
    valid,
    spaceMode: input.spaceMode,
    areaBasis: input.areaBasis,
    housingType: input.housingType,
    inputSqm: round1(inputSqm),
    inputPyeong: round1(inputPyeong),
    supplySqm: round1(supplySqm),
    supplyPyeong: round1(supplyPyeong),
    exclusiveSqm: round1(exclusiveSqm),
    exclusivePyeong: round1(exclusivePyeong),
    aircon: {
      baseSqm: round1(airconBaseSqm),
      basePyeong: round1(airconBasePyeong),
      multiplier: airconMultiplier,
      requiredSqm: round1(airconReqSqm),
      requiredPyeong: round1(airconReqPyeong),
      coolingWatts,
      matchedTier: airconPick.matched,
      upperTier: airconPick.upper,
      rangeLabel: airconRangeLabel,
      formFactor: airconPick.matched.type,
      tip: airconTip,
    },
    dehumidifier: {
      baseSqm: round1(dehumBaseSqm),
      basePyeong: round1(dehumBasePyeong),
      literPerSqm: factor.dehumidifierLitersPerSqm,
      multiplier: dehumMultiplier,
      requiredLiters: round1(requiredLiters),
      matchedLiters: dehumPick.matched,
      upperLiters: dehumPick.upper,
      rangeLabel: dehumRangeLabel,
      tip: dehumTip,
    },
    purifier: {
      baseSqm: round1(purifierBaseSqm),
      basePyeong: round1(purifierBasePyeong),
      wholeHomeSqm: round1(exclusiveSqm),
      wholeHomePyeong: round1(exclusivePyeong),
      multiplier: purifierMultiplier,
      requiredSqm: round1(purifierReqSqm),
      requiredPyeong: round1(purifierReqPyeong),
      wholeHomeRequiredPyeong: round1(wholeHomeRequiredPyeong),
      matchedTier: purifierPick.matched,
      upperTier: purifierPick.upper,
      rangeLabel: purifierRangeLabel,
      recommendMultiUnit,
      multiUnitNote,
    },
  };
}
