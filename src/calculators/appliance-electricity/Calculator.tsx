"use client";

import { useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { ResultActions, Segmented, num } from "@/components/ui";
import {
  APPLIANCE_PRESETS,
  BASE_KWH_CHIPS,
  BILL_KWH_CHIPS,
  CLIMATE_ENV_RATE,
  ELECTRIC_FUND_RATE,
  FUEL_ADJUSTMENT_RATE,
  KEPCO_TARIFFS,
  MULTI_BUNDLE_PRESETS,
  SEASON_LIST,
  SEASON_SPECS,
  WELFARE_DISCOUNT_LIST,
  type AppliancePreset,
  type ElectricitySeason,
  type MultiBundlePreset,
  type VoltageType,
  type WelfareDiscountId,
} from "@/data/rates/appliance-electricity";
import {
  calculateMonthlyBill,
  calculateMultiAppliances,
  calculateSingleAppliance,
  type MultiApplianceItemInput,
} from "@/lib/calc/appliance-electricity";
import { comma, won } from "@/lib/format";

type CalcTab = "single" | "multi" | "bill";

interface MultiRowState {
  id: string;
  name: string;
  watts: string;
  hoursPerDay: string;
  daysPerMonth: string;
  count: string;
}

function cleanInt(raw: string, max: number): string {
  const digits = raw.replace(/[^0-9]/g, "");
  if (!digits) return "";
  return String(Math.min(Number(digits), max));
}

function cleanDecimal(raw: string, max: number): string {
  const v = raw.replace(/[^0-9.]/g, "");
  const [a, ...rest] = v.split(".");
  const merged = rest.length ? `${a}.${rest.join("").slice(0, 1)}` : a;
  if (!merged) return "";
  const parsed = Number(merged);
  if (Number.isFinite(parsed) && parsed > max) return String(max);
  return merged;
}

const COMPARE_BASE_KWH = [0, 150, 250, 350, 450] as const;
const BILL_REF_KWH = [150, 200, 300, 400, 450, 500, 600, 800, 1_100] as const;

let nextRowSeq = 100;

function makeInitialMultiRows(): MultiRowState[] {
  return MULTI_BUNDLE_PRESETS[0].items.map((it, idx) => ({
    id: `m-${idx + 1}`,
    name: it.name,
    watts: String(it.watts),
    hoursPerDay: String(it.hoursPerDay),
    daysPerMonth: String(it.daysPerMonth),
    count: String(it.count),
  }));
}

export default function ApplianceElectricityCalculator() {
  const [tab, setTab] = useState<CalcTab>("single");

  // 공통 한전 요금 조건
  const [voltage, setVoltage] = useState<VoltageType>("high");
  const [season, setSeason] = useState<ElectricitySeason>("winter");
  const [welfareDiscount, setWelfareDiscount] = useState<WelfareDiscountId>("none");

  // 1. 가전 1대 추가 요금 상태
  const [selectedPresetId, setSelectedPresetId] = useState<string>("heater");
  const [applianceName, setApplianceName] = useState<string>("전기히터 · 온풍기");
  const [wattsText, setWattsText] = useState<string>("1500");
  const [hoursText, setHoursText] = useState<string>("4");
  const [daysText, setDaysText] = useState<string>("30");
  const [baseKwhText, setBaseKwhText] = useState<string>("300");

  // 2. 여러 가전 합산 상태
  const [multiBaseKwhText, setMultiBaseKwhText] = useState<string>("220");
  const [multiRows, setMultiRows] = useState<MultiRowState[]>(makeInitialMultiRows);

  // 3. 월 kWh 전체 요금 상태
  const [billKwhText, setBillKwhText] = useState<string>("350");

  const applyAppliancePreset = (p: AppliancePreset) => {
    setSelectedPresetId(p.id);
    setApplianceName(p.label);
    setWattsText(String(p.watts));
    setHoursText(String(p.hoursPerDay));
    setDaysText(String(p.daysPerMonth));
    if (p.recommendedSeason) {
      setSeason(p.recommendedSeason);
    }
  };

  const applyMultiBundle = (b: MultiBundlePreset) => {
    setSeason(b.season);
    setMultiBaseKwhText(String(b.baseKwh));
    setMultiRows(
      b.items.map((it) => {
        nextRowSeq += 1;
        return {
          id: `m-${nextRowSeq}`,
          name: it.name,
          watts: String(it.watts),
          hoursPerDay: String(it.hoursPerDay),
          daysPerMonth: String(it.daysPerMonth),
          count: String(it.count),
        };
      }),
    );
  };

  const updateMultiRow = (id: string, patch: Partial<MultiRowState>) => {
    setMultiRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const addMultiRow = () => {
    nextRowSeq += 1;
    setMultiRows((prev) => [
      ...prev,
      {
        id: `m-${nextRowSeq}`,
        name: `가전 ${prev.length + 1}`,
        watts: "300",
        hoursPerDay: "4",
        daysPerMonth: "30",
        count: "1",
      },
    ]);
  };

  const removeMultiRow = (id: string) => {
    setMultiRows((prev) => (prev.length <= 1 ? prev : prev.filter((r) => r.id !== id)));
  };

  const singleResult = useMemo(
    () =>
      calculateSingleAppliance({
        watts: num(wattsText),
        hoursPerDay: num(hoursText),
        daysPerMonth: num(daysText),
        baseKwh: num(baseKwhText),
        voltage,
        season,
        welfareDiscount,
      }),
    [wattsText, hoursText, daysText, baseKwhText, voltage, season, welfareDiscount],
  );

  const singleCompareRows = useMemo(() => {
    const w = num(wattsText);
    const h = num(hoursText);
    const d = num(daysText);
    if (w <= 0 || h <= 0 || d <= 0) return [];
    return COMPARE_BASE_KWH.map((bKwh) => {
      const r = calculateSingleAppliance({
        watts: w,
        hoursPerDay: h,
        daysPerMonth: d,
        baseKwh: bKwh,
        voltage,
        season,
        welfareDiscount,
      });
      return {
        label: bKwh === 0 ? "0kWh (단독)" : `${comma(bKwh)}kWh`,
        combinedKwh: `${r.combinedKwh}kWh`,
        tierFlow: bKwh === 0 ? r.combinedBill.tierLabel : `${r.baseBill.tierLabel} → ${r.combinedBill.tierLabel}`,
        addedCost: won(r.addedMonthlyCost),
        totalBill: won(r.combinedBill.totalBill),
      };
    });
  }, [wattsText, hoursText, daysText, voltage, season, welfareDiscount]);

  const multiItemsInput = useMemo<MultiApplianceItemInput[]>(
    () =>
      multiRows.map((r) => ({
        id: r.id,
        name: r.name.trim() || "가전",
        watts: num(r.watts),
        hoursPerDay: num(r.hoursPerDay),
        daysPerMonth: num(r.daysPerMonth),
        count: Math.max(1, num(r.count)),
      })),
    [multiRows],
  );

  const multiResult = useMemo(
    () =>
      calculateMultiAppliances({
        items: multiItemsInput,
        baseKwh: num(multiBaseKwhText),
        voltage,
        season,
        welfareDiscount,
      }),
    [multiItemsInput, multiBaseKwhText, voltage, season, welfareDiscount],
  );

  const billResult = useMemo(
    () =>
      calculateMonthlyBill({
        kwh: num(billKwhText),
        voltage,
        season,
        welfareDiscount,
      }),
    [billKwhText, voltage, season, welfareDiscount],
  );

  const billRefRows = useMemo(
    () =>
      BILL_REF_KWH.map((kwh) => {
        const lowOther = calculateMonthlyBill({ kwh, voltage: "low", season: "other" });
        const lowSummer = calculateMonthlyBill({ kwh, voltage: "low", season: "summer" });
        const highOther = calculateMonthlyBill({ kwh, voltage: "high", season: "other" });
        const highSummer = calculateMonthlyBill({ kwh, voltage: "high", season: "summer" });
        return {
          kwh: `${comma(kwh)}kWh`,
          lowOther: won(lowOther.totalBill),
          lowSummer: won(lowSummer.totalBill),
          highOther: won(highOther.totalBill),
          highSummer: won(highSummer.totalBill),
        };
      }),
    [],
  );

  const selectedPreset = useMemo(
    () => APPLIANCE_PRESETS.find((p) => p.id === selectedPresetId),
    [selectedPresetId],
  );

  const copyText = useMemo(() => {
    const tariffName = KEPCO_TARIFFS[voltage].shortLabel;
    const seasonName = SEASON_SPECS[season].shortLabel;

    if (tab === "single") {
      if (!singleResult.valid) return "";
      const lines = [
        `가전 전기요금 계산 (${applianceName} · ${tariffName} · ${seasonName})`,
        `- 사용 조건: ${comma(num(wattsText))}W × 하루 ${hoursText}시간 × 월 ${daysText}일 = 월 ${singleResult.monthlyKwh}kWh`,
        `- ${singleResult.baseKwh > 0 ? `기존 ${singleResult.baseKwh}kWh에 추가 시 ` : ""}예상 추가 전기요금: 월 ${won(singleResult.addedMonthlyCost)} (1일 약 ${won(singleResult.addedDailyCost)} / 1시간 약 ${won(singleResult.addedHourlyCost)})`,
        `- 합산 총 사용량: ${singleResult.combinedKwh}kWh (${singleResult.combinedBill.tierLabel}) · 예상 총 청구액 ${won(singleResult.combinedBill.totalBill)}`,
        `- 추가분 실질 단가: kWh당 약 ${won(singleResult.marginalUnitPrice)}`,
      ];
      return lines.join("\n");
    }

    if (tab === "multi") {
      if (!multiResult.valid) return "";
      const itemLines = multiResult.items
        .filter((x) => x.monthlyKwh > 0)
        .map((x) => `  · ${x.name}: 월 ${x.monthlyKwh}kWh (${x.sharePct}%, 약 ${won(x.estimatedCostShare)})`);
      return [
        `여러 가전 전기요금 합산 (${tariffName} · ${seasonName})`,
        `- 가전 합계: 월 ${multiResult.appliancesTotalKwh}kWh${multiResult.baseKwh > 0 ? ` + 기존 ${multiResult.baseKwh}kWh = 총 ${multiResult.combinedKwh}kWh` : ""}`,
        `- 추가 전기요금: 월 ${won(multiResult.addedMonthlyCost)} (총 예상 청구액 ${won(multiResult.combinedBill.totalBill)}, ${multiResult.combinedBill.tierLabel})`,
        ...itemLines,
      ].join("\n");
    }

    if (!billResult.valid) return "";
    return [
      `월 전기요금 계산 (${comma(billResult.kwh)}kWh · ${tariffName} · ${seasonName})`,
      `- 누진 구간: ${billResult.tierLabel}`,
      `- 기본요금 ${won(billResult.baseFee)} + 전력량 ${won(billResult.energyCharge)} + 기후 ${won(billResult.climateCharge)} + 연료비 ${won(billResult.fuelCharge)}`,
      billResult.welfareDiscountAmount > 0 ? `- 복지할인: -${won(billResult.welfareDiscountAmount)}` : null,
      `- 부가가치세(10%) ${won(billResult.vat)} + 전력산업기반기금(2.7%) ${won(billResult.electricFund)}`,
      `- 최종 청구금액(10원 미만 절사): ${won(billResult.totalBill)} (평균 ${won(billResult.effectiveUnitPrice)}/kWh)`,
    ]
      .filter(Boolean)
      .join("\n");
  }, [tab, voltage, season, applianceName, wattsText, hoursText, daysText, singleResult, multiResult, billResult]);

  return (
    <div>
      {/* 최상단 3개 계산 모드 탭 */}
      <Segmented
        label="계산 모드 선택"
        value={tab}
        onChange={setTab}
        options={[
          { value: "single", label: "가전 1대 추가" },
          { value: "multi", label: "여러 가전 합산" },
          { value: "bill", label: "월 kWh 요금" },
        ]}
      />

      {/* 공통: 계약 종별(저압/고압) · 계절 · 복지할인 */}
      <div className="field">
        <span className="field-label">계약 종별 (주거 형태)</span>
        <Segmented
          label="계약 종별 선택"
          value={voltage}
          onChange={setVoltage}
          options={[
            { value: "high", label: "주택용 고압 (아파트)" },
            { value: "low", label: "주택용 저압 (단독·빌라)" },
          ]}
        />
        <div className="input-help" style={{ marginTop: -8 }}>
          {KEPCO_TARIFFS[voltage].hint}
        </div>
      </div>

      <div className="field">
        <span className="field-label">적용 계절 (누진 구간)</span>
        <Segmented
          label="계절 선택"
          value={season}
          onChange={setSeason}
          options={SEASON_LIST.map((s) => ({ value: s.id, label: s.shortLabel }))}
        />
        <div className="input-help" style={{ marginTop: -8 }}>
          {SEASON_SPECS[season].hint}
        </div>
      </div>

      <div className="field">
        <label className="field-label" htmlFor="welfare-discount">
          복지할인 (해당 시 선택)
        </label>
        <select
          id="welfare-discount"
          className="input"
          value={welfareDiscount}
          onChange={(e) => setWelfareDiscount(e.target.value as WelfareDiscountId)}
        >
          {WELFARE_DISCOUNT_LIST.map((w) => (
            <option key={w.id} value={w.id}>
              {w.label}
            </option>
          ))}
        </select>
      </div>

      {/* ================= 1. 가전 1대 추가 요금 탭 ================= */}
      {tab === "single" && (
        <div>
          <div className="field">
            <span className="field-label">대표 가전 빠른 선택</span>
            <div className="chips" style={{ marginTop: 0 }}>
              {APPLIANCE_PRESETS.map((p) => {
                const active = selectedPresetId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    className="chip"
                    aria-pressed={active}
                    onClick={() => applyAppliancePreset(p)}
                    style={
                      active
                        ? {
                            borderColor: "var(--primary)",
                            color: "var(--primary)",
                            background: "var(--primary-soft)",
                          }
                        : undefined
                    }
                  >
                    {p.shortLabel} ({comma(p.watts)}W)
                  </button>
                );
              })}
            </div>
            {selectedPreset && <div className="input-help">{selectedPreset.note}</div>}
          </div>

          <div
            className="field"
            style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10 }}
          >
            <div>
              <label className="field-label" htmlFor="single-watts">
                소비전력
              </label>
              <div className="input-wrap">
                <input
                  id="single-watts"
                  className="input input-has-suffix"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="1500"
                  value={wattsText}
                  onChange={(e) => {
                    setSelectedPresetId("");
                    setApplianceName("직접 입력 가전");
                    setWattsText(cleanInt(e.target.value, 20_000));
                  }}
                />
                <span className="input-suffix">W</span>
              </div>
            </div>
            <div>
              <label className="field-label" htmlFor="single-hours">
                하루 사용
              </label>
              <div className="input-wrap">
                <input
                  id="single-hours"
                  className="input input-has-suffix"
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="4"
                  value={hoursText}
                  onChange={(e) => setHoursText(cleanDecimal(e.target.value, 24))}
                />
                <span className="input-suffix">시간</span>
              </div>
            </div>
            <div>
              <label className="field-label" htmlFor="single-days">
                월 사용일수
              </label>
              <div className="input-wrap">
                <input
                  id="single-days"
                  className="input input-has-suffix"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="30"
                  value={daysText}
                  onChange={(e) => setDaysText(cleanInt(e.target.value, 31))}
                />
                <span className="input-suffix">일</span>
              </div>
            </div>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="single-base-kwh">
              우리 집 기존 월 전기사용량 (누진세 반영용)
            </label>
            <div className="input-wrap">
              <input
                id="single-base-kwh"
                className="input input-has-suffix"
                inputMode="numeric"
                autoComplete="off"
                placeholder="300"
                value={baseKwhText}
                onChange={(e) => setBaseKwhText(cleanInt(e.target.value, 5_000))}
              />
              <span className="input-suffix">kWh</span>
            </div>
            <div className="chips">
              {BASE_KWH_CHIPS.map((c) => (
                <button
                  key={c.kwh}
                  type="button"
                  className="chip"
                  onClick={() => setBaseKwhText(String(c.kwh))}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <div className="input-help">
              평소 고지서에 찍히는 월 사용량(kWh)을 입력하면 누진 구간 상승까지 반영된 실제 추가 요금을 계산합니다.
            </div>
          </div>

          {/* 1대 추가 결과 패널 */}
          <div className="result" aria-live="polite">
            {!singleResult.valid ? (
              <div className="result-sub">소비전력(W), 하루 사용시간, 월 사용일수를 입력해 주세요.</div>
            ) : (
              <>
                <div className="result-label">
                  {applianceName} ·{" "}
                  {singleResult.baseKwh > 0
                    ? `기존 ${comma(singleResult.baseKwh)}kWh에 추가 시 월 증가 요금`
                    : "단독 사용 시 월 전기요금 (기본요금 포함)"}
                </div>
                <div className="result-big">
                  +{won(singleResult.addedMonthlyCost)}
                  <span style={{ fontSize: 16, fontWeight: 600, color: "var(--muted)", marginLeft: 10 }}>
                    월 {singleResult.monthlyKwh}kWh
                  </span>
                </div>
                <div className="result-sub">
                  1일 약 <strong>{won(singleResult.addedDailyCost)}</strong> · 1시간 약{" "}
                  <strong>{won(singleResult.addedHourlyCost)}</strong> · 추가분 단가{" "}
                  <strong>{won(singleResult.marginalUnitPrice)}/kWh</strong>
                </div>

                <div className="g-table" style={{ marginTop: 14, marginBottom: 4 }}>
                  <table>
                    <caption className="sr-only">가전 1대 추가 전후 전기요금 비교</caption>
                    <thead>
                      <tr>
                        <th>구분</th>
                        <th>월 사용량</th>
                        <th>누진 구간</th>
                        <th>예상 청구금액</th>
                      </tr>
                    </thead>
                    <tbody>
                      {singleResult.baseKwh > 0 && (
                        <tr>
                          <th>추가 전 (기존)</th>
                          <td>{singleResult.baseKwh}kWh</td>
                          <td>{singleResult.baseBill.tierLabel}</td>
                          <td>{won(singleResult.baseBill.totalBill)}</td>
                        </tr>
                      )}
                      <tr>
                        <th>추가 후 (합산)</th>
                        <td>{singleResult.combinedKwh}kWh</td>
                        <td>{singleResult.combinedBill.tierLabel}</td>
                        <td>{won(singleResult.combinedBill.totalBill)}</td>
                      </tr>
                      <tr className="strong">
                        <th>이 가전 추가 부담액</th>
                        <td>+{singleResult.monthlyKwh}kWh</td>
                        <td>
                          {singleResult.tierJumped
                            ? `${singleResult.baseBill.tierLabel} → ${singleResult.combinedBill.tierLabel}`
                            : "구간 유지"}
                        </td>
                        <td>+{won(singleResult.addedMonthlyCost)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="note">
                  <Icon name="info" size={16} />
                  <span>{singleResult.tierChangeNote}</span>
                </div>

                <ResultActions text={copyText} />
              </>
            )}
          </div>

          {singleCompareRows.length > 0 && (
            <details className="more" style={{ marginTop: 14 }}>
              <summary>기존 사용량(0~450kWh)에 따라 이 가전 추가 요금이 얼마나 달라질까?</summary>
              <div className="g-table" style={{ marginTop: 8 }}>
                <table>
                  <caption>
                    {applianceName} (월 {singleResult.monthlyKwh}kWh) · {KEPCO_TARIFFS[voltage].shortLabel} ·{" "}
                    {SEASON_SPECS[season].shortLabel}
                  </caption>
                  <thead>
                    <tr>
                      <th>기존 사용량</th>
                      <th>합산 사용량</th>
                      <th>누진 구간 변화</th>
                      <th>실제 추가 요금</th>
                      <th>총 청구액</th>
                    </tr>
                  </thead>
                  <tbody>
                    {singleCompareRows.map((row) => (
                      <tr key={row.label}>
                        <th>{row.label}</th>
                        <td>{row.combinedKwh}</td>
                        <td>{row.tierFlow}</td>
                        <td>
                          <strong>+{row.addedCost}</strong>
                        </td>
                        <td>{row.totalBill}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          )}
        </div>
      )}

      {/* ================= 2. 여러 가전 합산 탭 ================= */}
      {tab === "multi" && (
        <div>
          <div className="field">
            <span className="field-label">계절 · 가구별 빠른 구성</span>
            <div className="chips" style={{ marginTop: 0 }}>
              {MULTI_BUNDLE_PRESETS.map((b) => (
                <button
                  key={b.label}
                  type="button"
                  className="chip"
                  onClick={() => applyMultiBundle(b)}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="multi-base-kwh">
              목록 외 기본 전기사용량 (냉장고 · 조명 등)
            </label>
            <div className="input-wrap">
              <input
                id="multi-base-kwh"
                className="input input-has-suffix"
                inputMode="numeric"
                autoComplete="off"
                placeholder="0"
                value={multiBaseKwhText}
                onChange={(e) => setMultiBaseKwhText(cleanInt(e.target.value, 5_000))}
              />
              <span className="input-suffix">kWh</span>
            </div>
          </div>

          <div className="field">
            <span className="field-label">가전 목록 ({multiRows.length}개)</span>
            <div style={{ display: "grid", gap: 10 }}>
              {multiRows.map((row, idx) => (
                <div
                  key={row.id}
                  style={{
                    border: "1px solid var(--border)",
                    borderRadius: 12,
                    padding: 12,
                    background: "var(--surface)",
                  }}
                >
                  <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
                    <input
                      className="input"
                      aria-label={`가전 ${idx + 1} 이름`}
                      placeholder="가전 이름"
                      value={row.name}
                      onChange={(e) => updateMultiRow(row.id, { name: e.target.value })}
                      style={{ flex: 1, height: 38 }}
                    />
                    {multiRows.length > 1 && (
                      <button
                        type="button"
                        className="chip"
                        aria-label={`${row.name || `가전 ${idx + 1}`} 삭제`}
                        onClick={() => removeMultiRow(row.id)}
                        style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
                      >
                        <Icon name="trash" size={14} />
                        <span>삭제</span>
                      </button>
                    )}
                  </div>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
                      gap: 8,
                    }}
                  >
                    <div>
                      <label className="field-label" htmlFor={`mw-${row.id}`} style={{ fontSize: 12 }}>
                        소비전력
                      </label>
                      <div className="input-wrap">
                        <input
                          id={`mw-${row.id}`}
                          className="input input-has-suffix"
                          inputMode="numeric"
                          value={row.watts}
                          onChange={(e) => updateMultiRow(row.id, { watts: cleanInt(e.target.value, 20_000) })}
                        />
                        <span className="input-suffix">W</span>
                      </div>
                    </div>
                    <div>
                      <label className="field-label" htmlFor={`mh-${row.id}`} style={{ fontSize: 12 }}>
                        하루
                      </label>
                      <div className="input-wrap">
                        <input
                          id={`mh-${row.id}`}
                          className="input input-has-suffix"
                          inputMode="decimal"
                          value={row.hoursPerDay}
                          onChange={(e) => updateMultiRow(row.id, { hoursPerDay: cleanDecimal(e.target.value, 24) })}
                        />
                        <span className="input-suffix">h</span>
                      </div>
                    </div>
                    <div>
                      <label className="field-label" htmlFor={`md-${row.id}`} style={{ fontSize: 12 }}>
                        월 일수
                      </label>
                      <div className="input-wrap">
                        <input
                          id={`md-${row.id}`}
                          className="input input-has-suffix"
                          inputMode="numeric"
                          value={row.daysPerMonth}
                          onChange={(e) => updateMultiRow(row.id, { daysPerMonth: cleanInt(e.target.value, 31) })}
                        />
                        <span className="input-suffix">일</span>
                      </div>
                    </div>
                    <div>
                      <label className="field-label" htmlFor={`mc-${row.id}`} style={{ fontSize: 12 }}>
                        대수
                      </label>
                      <div className="input-wrap">
                        <input
                          id={`mc-${row.id}`}
                          className="input input-has-suffix"
                          inputMode="numeric"
                          value={row.count}
                          onChange={(e) => updateMultiRow(row.id, { count: cleanInt(e.target.value, 20) })}
                        />
                        <span className="input-suffix">대</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              className="chip"
              onClick={addMultiRow}
              style={{ marginTop: 10, display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <Icon name="plus" size={14} />
              <span>가전 추가하기</span>
            </button>
          </div>

          {/* 여러 가전 합산 결과 */}
          <div className="result" aria-live="polite">
            {!multiResult.valid ? (
              <div className="result-sub">가전 소비전력과 사용시간을 1개 이상 입력해 주세요.</div>
            ) : (
              <>
                <div className="result-label">
                  {multiResult.baseKwh > 0
                    ? `목록 가전 추가 부담액 (총 ${multiResult.combinedKwh}kWh · ${multiResult.combinedBill.tierLabel})`
                    : `목록 가전 월 총 전기요금 (${multiResult.combinedKwh}kWh · ${multiResult.combinedBill.tierLabel})`}
                </div>
                <div className="result-big">
                  {multiResult.baseKwh > 0 ? `+${won(multiResult.addedMonthlyCost)}` : won(multiResult.combinedBill.totalBill)}
                  <span style={{ fontSize: 16, fontWeight: 600, color: "var(--muted)", marginLeft: 10 }}>
                    가전 합계 {multiResult.appliancesTotalKwh}kWh
                  </span>
                </div>
                <div className="result-sub">
                  {multiResult.baseKwh > 0 ? (
                    <>
                      기존 {won(multiResult.baseBill.totalBill)} → 합산 총{" "}
                      <strong>{won(multiResult.combinedBill.totalBill)}</strong>
                      {multiResult.tierJumped
                        ? ` (${multiResult.baseBill.tierLabel} → ${multiResult.combinedBill.tierLabel} 상승)`
                        : ` (${multiResult.combinedBill.tierLabel} 유지)`}
                    </>
                  ) : (
                    <>
                      기본요금 {won(multiResult.combinedBill.baseFee)} · 평균{" "}
                      <strong>{won(multiResult.combinedBill.effectiveUnitPrice)}/kWh</strong>
                    </>
                  )}
                </div>

                <div className="g-table" style={{ marginTop: 14, marginBottom: 4 }}>
                  <table>
                    <caption className="sr-only">가전별 월 전력사용량 및 요금 비중표</caption>
                    <thead>
                      <tr>
                        <th>가전명</th>
                        <th>월 전력량</th>
                        <th>비중</th>
                        <th>추정 요금</th>
                      </tr>
                    </thead>
                    <tbody>
                      {multiResult.items.map((it) => (
                        <tr key={it.id}>
                          <th>
                            {it.name}
                            {it.count > 1 ? ` ×${it.count}` : ""}
                          </th>
                          <td>{it.monthlyKwh}kWh</td>
                          <td>{it.sharePct}%</td>
                          <td>약 {won(it.estimatedCostShare)}</td>
                        </tr>
                      ))}
                      <tr className="strong">
                        <th>목록 합계</th>
                        <td>{multiResult.appliancesTotalKwh}kWh</td>
                        <td>100%</td>
                        <td>{won(multiResult.addedMonthlyCost)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <ResultActions text={copyText} />
              </>
            )}
          </div>
        </div>
      )}

      {/* ================= 3. 월 kWh 전체 요금 탭 ================= */}
      {tab === "bill" && (
        <div>
          <div className="field">
            <label className="field-label" htmlFor="bill-kwh">
              월 총 전력사용량 (계량기 · 고지서 기준)
            </label>
            <div className="input-wrap">
              <input
                id="bill-kwh"
                className="input input-has-suffix"
                inputMode="decimal"
                autoComplete="off"
                placeholder="350"
                value={billKwhText}
                onChange={(e) => setBillKwhText(cleanDecimal(e.target.value, 9_999))}
              />
              <span className="input-suffix">kWh</span>
            </div>
            <div className="chips">
              {BILL_KWH_CHIPS.map((k) => (
                <button
                  key={k}
                  type="button"
                  className="chip"
                  onClick={() => setBillKwhText(String(k))}
                >
                  {comma(k)}kWh
                </button>
              ))}
            </div>
          </div>

          <div className="result" aria-live="polite">
            {!billResult.valid ? (
              <div className="result-sub">월 전력사용량(kWh)을 입력하면 상세 청구내역을 계산합니다.</div>
            ) : (
              <>
                <div className="result-label">
                  {KEPCO_TARIFFS[voltage].shortLabel} · {SEASON_SPECS[season].shortLabel} · {billResult.tierLabel}
                </div>
                <div className="result-big">{won(billResult.totalBill)}</div>
                <div className="result-sub">
                  평균 단가 <strong>{won(billResult.effectiveUnitPrice)}/kWh</strong>
                  {billResult.kwhToNextTier !== null && billResult.nextTierLabel
                    ? ` · ${billResult.nextTierLabel} 진입까지 ${billResult.kwhToNextTier}kWh 여유`
                    : " · 최고 누진 구간 적용 중"}
                </div>

                <div className="g-table" style={{ marginTop: 14, marginBottom: 4 }}>
                  <table>
                    <caption className="sr-only">한전 전기요금 항목별 상세 내역</caption>
                    <thead>
                      <tr>
                        <th>요금 항목</th>
                        <th>산출 기준</th>
                        <th>금액</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <th>기본요금</th>
                        <td>{billResult.tierLabel} 적용</td>
                        <td>{won(billResult.baseFee)}</td>
                      </tr>
                      {billResult.tierBreakdown.map((t) => (
                        <tr key={t.tier}>
                          <th>전력량 ({t.label})</th>
                          <td>
                            {t.kwh}kWh × {t.rate}원
                          </td>
                          <td>{won(t.charge)}</td>
                        </tr>
                      ))}
                      <tr>
                        <th>기후환경요금</th>
                        <td>
                          {billResult.kwh}kWh × {CLIMATE_ENV_RATE.toFixed(1)}원
                        </td>
                        <td>{won(billResult.climateCharge)}</td>
                      </tr>
                      <tr>
                        <th>연료비조정요금</th>
                        <td>
                          {billResult.kwh}kWh × +{FUEL_ADJUSTMENT_RATE.toFixed(1)}원
                        </td>
                        <td>{won(billResult.fuelCharge)}</td>
                      </tr>
                      {billResult.welfareDiscountAmount > 0 && (
                        <tr>
                          <th>복지할인</th>
                          <td>전기요금계에서 차감</td>
                          <td>−{won(billResult.welfareDiscountAmount)}</td>
                        </tr>
                      )}
                      <tr>
                        <th>전기요금계{billResult.welfareDiscountAmount > 0 ? " (할인 후)" : ""}</th>
                        <td>부가세·기금 과세표준</td>
                        <td>{won(billResult.subtotalAfterDiscount)}</td>
                      </tr>
                      <tr>
                        <th>부가가치세 (10%)</th>
                        <td>원 미만 사사오입</td>
                        <td>{won(billResult.vat)}</td>
                      </tr>
                      <tr>
                        <th>전력산업기반기금 ({(ELECTRIC_FUND_RATE * 100).toFixed(1)}%)</th>
                        <td>10원 미만 절사</td>
                        <td>{won(billResult.electricFund)}</td>
                      </tr>
                      <tr className="strong">
                        <th>최종 청구금액</th>
                        <td>10원 미만 절사 (TV수신료 별도)</td>
                        <td>{won(billResult.totalBill)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <ResultActions text={copyText} />
              </>
            )}
          </div>

          <details className="more" style={{ marginTop: 14 }}>
            <summary>월 사용량별(150~1,100kWh) 저압·고압 · 기타계절·하계 요금표 보기</summary>
            <div className="g-table" style={{ marginTop: 8 }}>
              <table>
                <caption>2027년 1분기 한전 주택용 전기요금표 · 복지할인 미적용 · 부가세·기금 포함</caption>
                <thead>
                  <tr>
                    <th>월 사용량</th>
                    <th>저압 (기타)</th>
                    <th>저압 (하계)</th>
                    <th>고압 (기타)</th>
                    <th>고압 (하계)</th>
                  </tr>
                </thead>
                <tbody>
                  {billRefRows.map((row) => (
                    <tr key={row.kwh}>
                      <th>{row.kwh}</th>
                      <td>{row.lowOther}</td>
                      <td>{row.lowSummer}</td>
                      <td>{row.highOther}</td>
                      <td>{row.highSummer}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </div>
      )}
    </div>
  );
}
