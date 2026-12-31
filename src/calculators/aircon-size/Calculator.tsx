"use client";

import { useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { ResultActions, Segmented, num } from "@/components/ui";
import {
  EXCLUSIVE_HOME_PRESETS,
  HOUSING_LIST,
  SINGLE_ROOM_PRESETS,
  WHOLE_HOME_PRESETS,
  type AreaBasis,
  type AreaPreset,
  type AreaUnit,
  type HousingType,
  type SpaceMode,
} from "@/data/rates/aircon-size";
import { calculateApplianceSizing } from "@/lib/calc/aircon-size";
import { comma } from "@/lib/format";

type ApplianceFocus = "all" | "aircon" | "dehumidifier" | "purifier";

function cleanDecimal(raw: string): string {
  const v = raw.replace(/[^0-9.]/g, "");
  const [a, ...rest] = v.split(".");
  return rest.length ? `${a}.${rest.join("").slice(0, 1)}` : a;
}

const REFERENCE_HOMES = [
  { label: "원룸 8평 (실면적)", mode: "singleRoom" as const, basis: "exclusive" as const, val: 8, unit: "pyeong" as const, housing: "officetel" as const },
  { label: "18평 아파트 (전용 44㎡)", mode: "wholeHome" as const, basis: "supply" as const, val: 18, unit: "pyeong" as const, housing: "apartment" as const },
  { label: "24평 아파트 (전용 59㎡)", mode: "wholeHome" as const, basis: "supply" as const, val: 24, unit: "pyeong" as const, housing: "apartment" as const },
  { label: "30평 아파트 (전용 74㎡)", mode: "wholeHome" as const, basis: "supply" as const, val: 30, unit: "pyeong" as const, housing: "apartment" as const },
  { label: "34평 아파트 (전용 84㎡)", mode: "wholeHome" as const, basis: "supply" as const, val: 34, unit: "pyeong" as const, housing: "apartment" as const },
  { label: "42평 아파트 (전용 102㎡)", mode: "wholeHome" as const, basis: "supply" as const, val: 42, unit: "pyeong" as const, housing: "apartment" as const },
] as const;

export default function AirconSizeCalculator() {
  const [spaceMode, setSpaceMode] = useState<SpaceMode>("wholeHome");
  const [areaBasis, setAreaBasis] = useState<AreaBasis>("supply");
  const [areaUnit, setAreaUnit] = useState<AreaUnit>("pyeong");
  const [areaText, setAreaText] = useState<string>("34");
  const [housingType, setHousingType] = useState<HousingType>("apartment");
  const [focus, setFocus] = useState<ApplianceFocus>("all");

  const [strongSunlight, setStrongSunlight] = useState(false);
  const [topOrHighCeiling, setTopOrHighCeiling] = useState(false);
  const [indoorLaundryOrDamp, setIndoorLaundryOrDamp] = useState(false);
  const [petOrQuietPurifier, setPetOrQuietPurifier] = useState(false);

  const handleSpaceModeChange = (next: SpaceMode) => {
    setSpaceMode(next);
    if (next === "singleRoom") {
      setAreaBasis("exclusive");
      setAreaUnit("pyeong");
      setAreaText("6");
    } else {
      setAreaBasis("supply");
      setAreaUnit("pyeong");
      setAreaText("34");
    }
  };

  const handleAreaBasisChange = (next: AreaBasis) => {
    setAreaBasis(next);
    if (next === "exclusive") {
      setAreaUnit("sqm");
      setAreaText("84");
    } else {
      setAreaUnit("pyeong");
      setAreaText("34");
    }
  };

  const handleUnitToggle = (nextUnit: AreaUnit) => {
    if (nextUnit === areaUnit) return;
    const current = num(areaText);
    setAreaUnit(nextUnit);
    if (current > 0) {
      const converted = nextUnit === "sqm" ? current * 3.3058 : current / 3.3058;
      setAreaText(String(Math.round(converted * 10) / 10));
    }
  };

  const applyPreset = (p: AreaPreset) => {
    setAreaBasis(p.basis);
    setAreaUnit(p.unit);
    setAreaText(p.value);
    if (p.housing) setHousingType(p.housing);
  };

  const presets =
    spaceMode === "singleRoom"
      ? SINGLE_ROOM_PRESETS
      : areaBasis === "exclusive"
        ? EXCLUSIVE_HOME_PRESETS
        : WHOLE_HOME_PRESETS;

  const result = useMemo(
    () =>
      calculateApplianceSizing({
        spaceMode,
        areaBasis: spaceMode === "singleRoom" ? "exclusive" : areaBasis,
        areaValue: num(areaText),
        areaUnit,
        housingType,
        options: {
          strongSunlight,
          topOrHighCeiling,
          indoorLaundryOrDamp,
          petOrQuietPurifier,
        },
      }),
    [
      spaceMode,
      areaBasis,
      areaText,
      areaUnit,
      housingType,
      strongSunlight,
      topOrHighCeiling,
      indoorLaundryOrDamp,
      petOrQuietPurifier,
    ],
  );

  const referenceRows = useMemo(
    () =>
      REFERENCE_HOMES.map((item) => {
        const r = calculateApplianceSizing({
          spaceMode: item.mode,
          areaBasis: item.basis,
          areaValue: item.val,
          areaUnit: item.unit,
          housingType: item.housing,
        });
        return {
          label: item.label,
          aircon: r.aircon.rangeLabel,
          dehumidifier: r.dehumidifier.rangeLabel,
          purifier: r.purifier.recommendMultiUnit
            ? `${r.purifier.matchedTier.pyeong}평형 + 방 소형`
            : r.purifier.rangeLabel,
        };
      }),
    [],
  );

  const copyText = useMemo(() => {
    if (!result.valid) return "";
    const spaceLabel =
      spaceMode === "singleRoom"
        ? `개별 방·원룸 실면적 ${result.inputPyeong}평 (${result.inputSqm}㎡)`
        : `집 전체 공급 ${result.supplyPyeong}평 · 전용 ${result.exclusiveSqm}㎡ (${result.exclusivePyeong}평)`;
    return [
      `가전 적정 평형 계산 결과 (${spaceLabel})`,
      `- 에어컨: ${result.aircon.rangeLabel} (권장 냉방면적 ${result.aircon.requiredSqm}㎡ · 냉방능력 ${comma(result.aircon.coolingWatts)}W)`,
      `- 제습기: ${result.dehumidifier.rangeLabel} (1일 필요 제습량 ${result.dehumidifier.requiredLiters}L)`,
      `- 공기청정기: ${result.purifier.rangeLabel} (권장 표준사용면적 ${result.purifier.requiredSqm}㎡ 이상, 실면적의 ${result.purifier.multiplier}배)`,
    ].join("\n");
  }, [result, spaceMode]);

  const showAircon = focus === "all" || focus === "aircon";
  const showDehum = focus === "all" || focus === "dehumidifier";
  const showPurifier = focus === "all" || focus === "purifier";

  return (
    <div>
      {/* 1. 설치 공간 기준 */}
      <div className="field">
        <span className="field-label">설치 공간 기준</span>
        <Segmented
          label="설치 공간 기준"
          value={spaceMode}
          onChange={handleSpaceModeChange}
          options={[
            { value: "wholeHome", label: "거실 · 집 전체 평수" },
            { value: "singleRoom", label: "개별 방 · 원룸 실면적" },
          ]}
        />
      </div>

      {/* 2. 집 전체 모드일 때 공급/전용 선택 */}
      {spaceMode === "wholeHome" && (
        <div className="field" style={{ marginTop: -6 }}>
          <span className="field-label">입력할 면적 종류</span>
          <div className="chips" style={{ marginTop: 0 }}>
            <button
              type="button"
              className="chip"
              aria-pressed={areaBasis === "supply"}
              onClick={() => handleAreaBasisChange("supply")}
              style={
                areaBasis === "supply"
                  ? { borderColor: "var(--primary)", color: "var(--primary)", background: "var(--primary-soft)" }
                  : undefined
              }
            >
              공급면적 (분양 평수 · 예: 34평)
            </button>
            <button
              type="button"
              className="chip"
              aria-pressed={areaBasis === "exclusive"}
              onClick={() => handleAreaBasisChange("exclusive")}
              style={
                areaBasis === "exclusive"
                  ? { borderColor: "var(--primary)", color: "var(--primary)", background: "var(--primary-soft)" }
                  : undefined
              }
            >
              전용면적 (등기부 ㎡ · 예: 84㎡)
            </button>
          </div>
        </div>
      )}

      {/* 3. 면적 입력 + 단위 토글 */}
      <div className="field">
        <label className="field-label" htmlFor="aircon-area-input">
          {spaceMode === "singleRoom"
            ? "실제 방·원룸 바닥 면적"
            : areaBasis === "supply"
              ? "집 전체 공급면적 (분양 평수)"
              : "집 전체 전용면적"}
        </label>
        <div style={{ display: "flex", gap: 8 }}>
          <div className="input-wrap" style={{ flex: 1 }}>
            <input
              id="aircon-area-input"
              className="input input-has-suffix"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0"
              value={areaText}
              onChange={(e) => setAreaText(cleanDecimal(e.target.value))}
            />
            <span className="input-suffix">{areaUnit === "pyeong" ? "평" : "㎡"}</span>
          </div>
          <div
            className="segmented"
            role="group"
            aria-label="면적 단위 선택"
            style={{ width: 112, flex: "none", marginBottom: 0, height: 52, alignItems: "center" }}
          >
            <button type="button" aria-pressed={areaUnit === "pyeong"} onClick={() => handleUnitToggle("pyeong")}>
              평
            </button>
            <button type="button" aria-pressed={areaUnit === "sqm"} onClick={() => handleUnitToggle("sqm")}>
              ㎡
            </button>
          </div>
        </div>

        <div className="input-help" aria-live="polite">
          {result.valid
            ? spaceMode === "wholeHome"
              ? `공급 ${result.supplyPyeong}평 (${result.supplySqm}㎡) · 전용 추정 ${result.exclusiveSqm}㎡ (${result.exclusivePyeong}평)`
              : `실면적 ${result.inputPyeong}평 (${result.inputSqm}㎡)`
            : "면적을 입력하면 평과 ㎡를 자동 환산합니다."}
        </div>

        <div className="chips">
          {presets.map((p) => (
            <button key={p.label} type="button" className="chip" onClick={() => applyPreset(p)}>
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* 4. 주거 형태 */}
      <div className="field">
        <span className="field-label">주거 형태</span>
        <Segmented
          label="주거 형태"
          value={housingType}
          onChange={setHousingType}
          options={HOUSING_LIST.map((h) => ({ value: h.id, label: h.shortLabel }))}
        />
      </div>

      {/* 5. 환경 보정 옵션 */}
      <div className="field" style={{ marginTop: -4 }}>
        <span className="field-label">실내 환경 보정 (해당 항목 선택)</span>
        <label className="check" style={{ marginTop: 6 }}>
          <input
            type="checkbox"
            checked={strongSunlight}
            onChange={(e) => setStrongSunlight(e.target.checked)}
          />
          <span>서향·남서향 또는 통창으로 햇볕이 강함 (에어컨 +10%)</span>
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={topOrHighCeiling}
            onChange={(e) => setTopOrHighCeiling(e.target.checked)}
          />
          <span>최상층·옥탑 또는 복층·높은 천장 (에어컨 +15%)</span>
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={indoorLaundryOrDamp}
            onChange={(e) => setIndoorLaundryOrDamp(e.target.checked)}
          />
          <span>실내 빨래 건조 자주 사용 / 1층·반지하·결로 (제습기 +20%)</span>
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={petOrQuietPurifier}
            onChange={(e) => setPetOrQuietPurifier(e.target.checked)}
          />
          <span>반려동물·요리 잦음 또는 저소음 운전 선호 (공기청정기 1.3배 → 1.5배)</span>
        </label>
      </div>

      {/* 6. 결과 필터 탭 */}
      <div style={{ marginTop: 20 }}>
        <Segmented
          label="결과 가전 보기 선택"
          value={focus}
          onChange={setFocus}
          options={[
            { value: "all", label: "3종 한눈에" },
            { value: "aircon", label: "에어컨" },
            { value: "dehumidifier", label: "제습기" },
            { value: "purifier", label: "공기청정기" },
          ]}
        />
      </div>

      {/* 7. 결과 패널 */}
      <div className="result" aria-live="polite" style={{ marginTop: 0 }}>
        {!result.valid ? (
          <div className="result-sub">
            집 평수 또는 방 면적을 입력하면 에어컨·제습기·공기청정기 권장 용량을 바로 계산합니다.
          </div>
        ) : (
          <>
            <div className="result-label">
              {spaceMode === "wholeHome"
                ? `공급 ${result.supplyPyeong}평 (전용 ${result.exclusiveSqm}㎡) · ${HOUSING_LIST.find((h) => h.id === housingType)?.label} 권장 규격`
                : `실면적 ${result.inputPyeong}평 (${result.inputSqm}㎡) · ${HOUSING_LIST.find((h) => h.id === housingType)?.label} 권장 규격`}
            </div>

            {/* 단일 가전 포커스 시 큰 숫자 강조 */}
            {focus === "aircon" && (
              <>
                <div className="result-big">{result.aircon.rangeLabel}</div>
                <div className="result-sub">
                  권장 냉방면적 <strong>{result.aircon.requiredSqm}㎡</strong> ({result.aircon.requiredPyeong}평) · 필요 냉방능력{" "}
                  <strong>{comma(result.aircon.coolingWatts)}W</strong> ({(result.aircon.coolingWatts / 1000).toFixed(1)}kW) · {result.aircon.formFactor}
                </div>
              </>
            )}

            {focus === "dehumidifier" && (
              <>
                <div className="result-big">{result.dehumidifier.rangeLabel}</div>
                <div className="result-sub">
                  1일 필요 제습량 <strong>{result.dehumidifier.requiredLiters}L</strong> · 기준 면적 {result.dehumidifier.baseSqm}㎡ ({result.dehumidifier.basePyeong}평) × {result.dehumidifier.literPerSqm}L/㎡
                  {result.dehumidifier.multiplier > 1 ? ` × ${result.dehumidifier.multiplier}배` : ""}
                </div>
              </>
            )}

            {focus === "purifier" && (
              <>
                <div className="result-big">{result.purifier.rangeLabel}</div>
                <div className="result-sub">
                  권장 표준사용면적 <strong>{result.purifier.requiredSqm}㎡ 이상</strong> ({result.purifier.requiredPyeong}평) · 설치 공간({result.purifier.basePyeong}평)의{" "}
                  <strong>{result.purifier.multiplier}배</strong> (CA 인증 기준)
                </div>
              </>
            )}

            {/* 3종 한눈에 카드 */}
            {focus === "all" && (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(185px, 1fr))",
                  gap: 10,
                  marginTop: 12,
                }}
              >
                <div
                  style={{
                    padding: 14,
                    borderRadius: "var(--r)",
                    background: "var(--surface-2)",
                    border: "1px solid var(--line)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                    <span className="small" style={{ fontWeight: 700 }}>에어컨</span>
                    <span className="badge badge-primary">{result.aircon.formFactor}</span>
                  </div>
                  <div className="num" style={{ fontSize: 26, fontWeight: 800, color: "var(--primary)", marginTop: 6, letterSpacing: "-0.03em" }}>
                    {result.aircon.rangeLabel}
                  </div>
                  <div className="tiny num" style={{ marginTop: 4 }}>
                    냉방 {result.aircon.requiredSqm}㎡ · {comma(result.aircon.coolingWatts)}W
                  </div>
                </div>

                <div
                  style={{
                    padding: 14,
                    borderRadius: "var(--r)",
                    background: "var(--surface-2)",
                    border: "1px solid var(--line)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                    <span className="small" style={{ fontWeight: 700 }}>제습기</span>
                    <span className="badge">KS C 9317</span>
                  </div>
                  <div className="num" style={{ fontSize: 26, fontWeight: 800, color: "var(--primary)", marginTop: 6, letterSpacing: "-0.03em" }}>
                    {result.dehumidifier.rangeLabel}
                  </div>
                  <div className="tiny num" style={{ marginTop: 4 }}>
                    1일 필요량 {result.dehumidifier.requiredLiters}L/day
                  </div>
                </div>

                <div
                  style={{
                    padding: 14,
                    borderRadius: "var(--r)",
                    background: "var(--surface-2)",
                    border: "1px solid var(--line)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                    <span className="small" style={{ fontWeight: 700 }}>공기청정기</span>
                    <span className="badge">실면적 × {result.purifier.multiplier}</span>
                  </div>
                  <div className="num" style={{ fontSize: 26, fontWeight: 800, color: "var(--primary)", marginTop: 6, letterSpacing: "-0.03em" }}>
                    {result.purifier.rangeLabel}
                  </div>
                  <div className="tiny num" style={{ marginTop: 4 }}>
                    표준사용면적 {result.purifier.requiredSqm}㎡ 이상
                  </div>
                </div>
              </div>
            )}

            {/* 상세 산출 근거 표 */}
            <div className="g-table" style={{ marginTop: 16, marginBottom: 4 }}>
              <table>
                <caption className="sr-only">가전별 적정 평형 및 용량 상세 계산표</caption>
                <thead>
                  <tr>
                    <th>가전</th>
                    <th>기준 면적</th>
                    <th>공식 계산값</th>
                    <th>권장 시중 규격</th>
                  </tr>
                </thead>
                <tbody>
                  {showAircon && (
                    <tr>
                      <th>에어컨</th>
                      <td>
                        {result.aircon.basePyeong}평 ({result.aircon.baseSqm}㎡)
                      </td>
                      <td>
                        {result.aircon.requiredSqm}㎡ · {comma(result.aircon.coolingWatts)}W
                      </td>
                      <td>
                        <strong>{result.aircon.rangeLabel}</strong>
                      </td>
                    </tr>
                  )}
                  {showDehum && (
                    <tr>
                      <th>제습기</th>
                      <td>
                        {result.dehumidifier.basePyeong}평 ({result.dehumidifier.baseSqm}㎡)
                      </td>
                      <td>{result.dehumidifier.requiredLiters}L/day</td>
                      <td>
                        <strong>{result.dehumidifier.rangeLabel}</strong>
                      </td>
                    </tr>
                  )}
                  {showPurifier && (
                    <tr>
                      <th>공기청정기</th>
                      <td>
                        {result.purifier.basePyeong}평 ({result.purifier.baseSqm}㎡)
                      </td>
                      <td>
                        {result.purifier.requiredSqm}㎡ ({result.purifier.requiredPyeong}평)
                      </td>
                      <td>
                        <strong>{result.purifier.rangeLabel}</strong>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* 가전별 실전 팁 노트 */}
            {showAircon && (
              <div className="note">
                <Icon name="info" size={16} />
                <span>
                  <strong>에어컨 팁:</strong> {result.aircon.tip}
                </span>
              </div>
            )}
            {showDehum && (
              <div className="note" style={{ marginTop: 8 }}>
                <Icon name="info" size={16} />
                <span>
                  <strong>제습기 팁:</strong> {result.dehumidifier.tip}
                </span>
              </div>
            )}
            {showPurifier && (
              <div className="note" style={{ marginTop: 8 }}>
                <Icon name="info" size={16} />
                <span>
                  <strong>공기청정기 팁:</strong> {result.purifier.multiUnitNote}
                </span>
              </div>
            )}

            <ResultActions text={copyText} />
          </>
        )}
      </div>

      {/* 8. 접는 평형별 한눈에 기준표 */}
      <details className="more" style={{ marginTop: 14 }}>
        <summary>대표 평형별 에어컨·제습기·공기청정기 권장 규격표 보기</summary>
        <div className="g-table" style={{ marginTop: 8 }}>
          <table>
            <caption>일반 환경(환경 보정 미적용) 기준 · KS C 9306 / KS C 9317 / KACA 기준</caption>
            <thead>
              <tr>
                <th>주거 평형</th>
                <th>에어컨</th>
                <th>제습기</th>
                <th>공기청정기</th>
              </tr>
            </thead>
            <tbody>
              {referenceRows.map((row) => (
                <tr key={row.label}>
                  <th>{row.label}</th>
                  <td>{row.aircon}</td>
                  <td>{row.dehumidifier}</td>
                  <td>{row.purifier}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>

      <p className="tiny" style={{ marginTop: 8 }}>
        에어컨은 KS C 9306(123W/㎡), 제습기는 KS C 9317·KACA(아파트 0.232L/㎡·주택 0.308L/㎡), 공기청정기는 KACA CA 인증 표준사용면적의 1.3~1.5배 기준을 적용합니다.
      </p>
    </div>
  );
}
