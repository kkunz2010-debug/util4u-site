"use client";

import { useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { ResultActions, Segmented, num } from "@/components/ui";
import {
  APPETITE_OPTIONS,
  KOSTAT_DAILY_RICE_GRAMS,
  MEAT_PRESETS,
  MEAT_TYPE_LIST,
  RICE_BAG_PRESETS,
  RICE_COOK_MODE_LIST,
  RICE_PORTION_LIST,
  RICE_PRESETS,
  type AppetiteLevel,
  type MeatCategoryId,
  type MeatPreset,
  type RiceCookModeId,
  type RicePortionId,
} from "@/data/rates/serving-size";
import {
  calculateMeatServing,
  calculateRiceBagDuration,
  calculateRiceServing,
  formatWeight,
} from "@/lib/calc/serving-size";
import { comma, parseAmount, won } from "@/lib/format";

type CalcTab = "meat" | "rice" | "riceBag";

function cleanInt(raw: string, max: number): string {
  const digits = raw.replace(/[^0-9]/g, "");
  if (!digits) return "";
  return String(Math.min(Number(digits), max));
}

function cleanDecimal(raw: string): string {
  const v = raw.replace(/[^0-9.]/g, "");
  const [a, ...rest] = v.split(".");
  return rest.length ? `${a}.${rest.join("").slice(0, 1)}` : a;
}

const MEAT_REF_PEOPLE = [2, 4, 6, 8, 10] as const;
const RICE_REF_PEOPLE = [1, 2, 3, 4, 5, 6, 8, 10] as const;

export default function ServingSizeCalculator() {
  const [tab, setTab] = useState<CalcTab>("meat");

  // 1. 고기 인분 상태
  const [meatType, setMeatType] = useState<MeatCategoryId>("porkBelly");
  const [meatAdults, setMeatAdults] = useState<string>("4");
  const [meatChildren, setMeatChildren] = useState<string>("0");
  const [appetite, setAppetite] = useState<AppetiteLevel>("normal");
  const [withRichSides, setWithRichSides] = useState<boolean>(false);
  const [pricePer100g, setPricePer100g] = useState<number>(0);

  // 2. 쌀·밥 계량 상태
  const [riceAdults, setRiceAdults] = useState<string>("4");
  const [riceChildren, setRiceChildren] = useState<string>("0");
  const [ricePortion, setRicePortion] = useState<RicePortionId>("standard");
  const [cookMode, setCookMode] = useState<RiceCookModeId>("whiteElectric");

  // 3. 쌀 포대 소비기간 상태
  const [bagKgText, setBagKgText] = useState<string>("10");
  const [bagAdults, setBagAdults] = useState<string>("2");
  const [bagChildren, setBagChildren] = useState<string>("0");
  const [useKostatAverage, setUseKostatAverage] = useState<boolean>(false);
  const [mealsPerDay, setMealsPerDay] = useState<number>(1.5);
  const [bagPortion, setBagPortion] = useState<RicePortionId>("standard");

  const applyMeatPreset = (p: MeatPreset) => {
    setMeatType(p.meatType);
    setMeatAdults(String(p.adults));
    setMeatChildren(String(p.children));
    setAppetite(p.appetite);
    setWithRichSides(p.withRichSides);
  };

  const meatResult = useMemo(
    () =>
      calculateMeatServing({
        meatType,
        adults: num(meatAdults),
        children: num(meatChildren),
        appetite,
        withRichSides,
        pricePer100g,
      }),
    [meatType, meatAdults, meatChildren, appetite, withRichSides, pricePer100g],
  );

  const riceResult = useMemo(
    () =>
      calculateRiceServing({
        adults: num(riceAdults),
        children: num(riceChildren),
        portion: ricePortion,
        cookMode,
      }),
    [riceAdults, riceChildren, ricePortion, cookMode],
  );

  const bagResult = useMemo(
    () =>
      calculateRiceBagDuration({
        bagKg: num(bagKgText),
        adults: num(bagAdults),
        children: num(bagChildren),
        useKostatAverage,
        mealsPerDay,
        portion: bagPortion,
      }),
    [bagKgText, bagAdults, bagChildren, useKostatAverage, mealsPerDay, bagPortion],
  );

  const meatRefRows = useMemo(
    () =>
      MEAT_TYPE_LIST.map((spec) => ({
        label: spec.shortLabel,
        perAdult: `${spec.basePerAdultG}g`,
        cols: MEAT_REF_PEOPLE.map((n) => {
          const r = calculateMeatServing({
            meatType: spec.id,
            adults: n,
            children: 0,
            appetite: "normal",
          });
          return `${formatWeight(r.totalGrams)} (${r.geun}근)`;
        }),
      })),
    [],
  );

  const riceRefRows = useMemo(
    () =>
      RICE_REF_PEOPLE.map((n) => {
        const r = calculateRiceServing({
          adults: n,
          children: 0,
          portion: "standard",
          cookMode: "whiteElectric",
        });
        return {
          people: `${n}인분`,
          raw: `${comma(r.rawRiceGrams)}g`,
          cups: `${r.riceCups}컵`,
          water: `${comma(r.waterMl)}ml (${r.waterCups}컵)`,
          cooked: `${comma(r.cookedRiceGrams)}g`,
        };
      }),
    [],
  );

  const copyText = useMemo(() => {
    if (tab === "meat") {
      if (!meatResult.valid) return "";
      const peopleText =
        num(meatChildren) > 0
          ? `성인 ${num(meatAdults)}명 · 어린이 ${num(meatChildren)}명`
          : `성인 ${num(meatAdults)}명`;
      const lines = [
        `고기 구매량 계산 (${meatResult.meatLabel} · ${peopleText})`,
        `- 권장 구매량: ${formatWeight(meatResult.totalGrams)} (${comma(meatResult.totalGrams)}g / 정육 ${meatResult.geun}근)`,
        `- 1인 기준: 성인 ${meatResult.perAdultGrams}g${num(meatChildren) > 0 ? ` · 어린이 ${meatResult.perChildGrams}g` : ""}`,
        `- 조리·손질 후 예상: 약 ${comma(meatResult.cookedGrams)}g (${meatResult.cookedYieldPct}%)`,
        `- 시판 ${meatResult.packSizeG}g 팩 기준: ${meatResult.recommendedPacks}팩`,
      ];
      if (meatResult.estimatedCost > 0) {
        lines.push(
          `- 예상 비용 (100g당 ${won(pricePer100g)}): 총 ${won(meatResult.estimatedCost)} (1인당 약 ${won(meatResult.costPerPerson)})`,
        );
      }
      lines.push(
        `- 함께 지을 밥(표준): 생쌀 ${comma(meatResult.companionRiceGrams)}g (종이컵 ${meatResult.companionRiceCups}컵 · 물 ${comma(meatResult.companionWaterMl)}ml)`,
      );
      return lines.join("\n");
    }

    if (tab === "rice") {
      if (!riceResult.valid) return "";
      const peopleText =
        num(riceChildren) > 0
          ? `성인 ${num(riceAdults)}명 · 어린이 ${num(riceChildren)}명`
          : `성인 ${num(riceAdults)}명`;
      return [
        `쌀·밥 계량 결과 (${peopleText} · ${riceResult.cookModeLabel})`,
        `- 필요 생쌀: ${comma(riceResult.rawRiceGrams)}g (180ml 종이컵 ${riceResult.riceCups}컵)`,
        `- 권장 물 양: ${comma(riceResult.waterMl)}ml (종이컵 ${riceResult.waterCups}컵)`,
        `- 완성 밥 예상: 약 ${comma(riceResult.cookedRiceGrams)}g (즉석밥 210g 기준 ${riceResult.instantRicePacks}개)`,
      ].join("\n");
    }

    if (!bagResult.valid) return "";
    return [
      `쌀 ${bagResult.bagKg}kg 소비 기간 계산 (${bagResult.totalPeople}인 가구)`,
      `- 하루 소비량: 약 ${comma(bagResult.dailyGrams)}g`,
      `- 예상 소비 기간: 약 ${Math.round(bagResult.days)}일 (약 ${bagResult.months}개월 / ${bagResult.weeks}주)`,
      `- 총 지을 수 있는 양: 표준 약 ${comma(bagResult.totalBowls)}공기 (종이컵 ${bagResult.totalCups}컵)`,
    ].join("\n");
  }, [tab, meatResult, riceResult, bagResult, meatAdults, meatChildren, riceAdults, riceChildren, pricePer100g]);

  return (
    <div>
      {/* 최상단 3개 계산 모드 탭 */}
      <Segmented
        label="계산 항목 선택"
        value={tab}
        onChange={setTab}
        options={[
          { value: "meat", label: "고기 인분" },
          { value: "rice", label: "쌀·밥 계량" },
          { value: "riceBag", label: "쌀 포대 기간" },
        ]}
      />

      {/* ================= 1. 고기 인분 탭 ================= */}
      {tab === "meat" && (
        <div>
          <div className="field">
            <span className="field-label">고기 · 요리 종류</span>
            <div className="chips" style={{ marginTop: 0 }}>
              {MEAT_TYPE_LIST.map((m) => {
                const active = meatType === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    className="chip"
                    aria-pressed={active}
                    onClick={() => setMeatType(m.id)}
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
                    {m.shortLabel} ({m.basePerAdultG}g)
                  </button>
                );
              })}
            </div>
            <div className="input-help">
              {MEAT_TYPE_LIST.find((m) => m.id === meatType)?.label} ·{" "}
              {MEAT_TYPE_LIST.find((m) => m.id === meatType)?.yieldNote}
            </div>
          </div>

          <div className="field">
            <span className="field-label">상황별 빠른 입력</span>
            <div className="chips" style={{ marginTop: 0 }}>
              {MEAT_PRESETS.map((p) => (
                <button key={p.label} type="button" className="chip" onClick={() => applyMeatPreset(p)}>
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div
            className="field"
            style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}
          >
            <div>
              <label className="field-label" htmlFor="meat-adults">
                성인 인원
              </label>
              <div className="input-wrap">
                <input
                  id="meat-adults"
                  className="input input-has-suffix"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="0"
                  value={meatAdults}
                  onChange={(e) => setMeatAdults(cleanInt(e.target.value, 100))}
                />
                <span className="input-suffix">명</span>
              </div>
            </div>
            <div>
              <label className="field-label" htmlFor="meat-children">
                어린이 · 소식 (55%)
              </label>
              <div className="input-wrap">
                <input
                  id="meat-children"
                  className="input input-has-suffix"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="0"
                  value={meatChildren}
                  onChange={(e) => setMeatChildren(cleanInt(e.target.value, 100))}
                />
                <span className="input-suffix">명</span>
              </div>
            </div>
          </div>

          <div className="field">
            <span className="field-label">식사량 · 모임 성격</span>
            <Segmented
              label="식사량 선택"
              value={appetite}
              onChange={setAppetite}
              options={APPETITE_OPTIONS.map((o) => ({ value: o.id, label: o.label }))}
            />
            <label className="check" style={{ marginTop: -4 }}>
              <input
                type="checkbox"
                checked={withRichSides}
                onChange={(e) => setWithRichSides(e.target.checked)}
              />
              <span>밥 · 찌개 · 냉면 · 전 등 곁들임 메뉴가 푸짐함 (−15%)</span>
            </label>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="meat-price">
              100g당 가격 (선택 · 예산 계산용)
            </label>
            <div className="input-wrap">
              <input
                id="meat-price"
                className="input input-has-suffix"
                inputMode="numeric"
                autoComplete="off"
                placeholder={`예: ${comma(MEAT_TYPE_LIST.find((m) => m.id === meatType)?.samplePrice100g ?? 2600)}`}
                value={pricePer100g ? comma(pricePer100g) : ""}
                onChange={(e) => setPricePer100g(parseAmount(e.target.value))}
              />
              <span className="input-suffix">원 / 100g</span>
            </div>
            <div className="input-help">
              마트·정육점 가격표의 100g당 단가를 입력하면 총 예산과 1인당 비용을 함께 계산합니다.
            </div>
          </div>

          {/* 고기 결과 패널 */}
          <div className="result" aria-live="polite">
            {!meatResult.valid ? (
              <div className="result-sub">성인 또는 어린이 인원수를 1명 이상 입력해 주세요.</div>
            ) : (
              <>
                <div className="result-label">
                  {meatResult.meatLabel} · 총 {meatResult.totalPeople}명 권장 생고기 구매량
                </div>
                <div className="result-big">
                  {formatWeight(meatResult.totalGrams)}
                  {meatResult.totalGrams >= 1000 && (
                    <span style={{ fontSize: 18, fontWeight: 600, color: "var(--muted)", marginLeft: 8 }}>
                      ({comma(meatResult.totalGrams)}g)
                    </span>
                  )}
                </div>
                <div className="result-sub">
                  정육 관습 기준 <strong>약 {meatResult.geun}근</strong> (1근=600g) · 시판{" "}
                  {meatResult.packSizeG}g 팩 <strong>{meatResult.recommendedPacks}팩</strong>
                  {meatResult.packSurplusG > 0 ? ` (여유 ${comma(meatResult.packSurplusG)}g)` : " 딱 맞음"}
                </div>

                <div className="g-table" style={{ marginTop: 14, marginBottom: 4 }}>
                  <table>
                    <caption className="sr-only">고기 구매량 상세 계산표</caption>
                    <thead>
                      <tr>
                        <th>항목</th>
                        <th>계산 결과</th>
                        <th>참고 기준</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="strong">
                        <th>총 생고기 구매량</th>
                        <td>
                          {formatWeight(meatResult.totalGrams)} ({comma(meatResult.totalGrams)}g)
                        </td>
                        <td>정육 {meatResult.geun}근</td>
                      </tr>
                      <tr>
                        <th>1인당 생고기 기준</th>
                        <td>성인 {meatResult.perAdultGrams}g</td>
                        <td>
                          {num(meatChildren) > 0
                            ? `어린이 ${meatResult.perChildGrams}g (55%)`
                            : `환산 ${meatResult.effectiveAdults}인분`}
                        </td>
                      </tr>
                      <tr>
                        <th>조리·손질 후 실중량</th>
                        <td>약 {comma(meatResult.cookedGrams)}g</td>
                        <td>수율 약 {meatResult.cookedYieldPct}%</td>
                      </tr>
                      {meatResult.estimatedCost > 0 && (
                        <tr>
                          <th>예상 구매 비용</th>
                          <td>
                            <strong>{won(meatResult.estimatedCost)}</strong>
                          </td>
                          <td>
                            1인 약 {won(meatResult.costPerPerson)}
                            {num(meatAdults) > 0 && num(meatChildren) > 0
                              ? ` · 성인당 ${won(meatResult.costPerAdult)}`
                              : ""}
                          </td>
                        </tr>
                      )}
                      <tr>
                        <th>함께 지을 밥 (표준)</th>
                        <td>생쌀 {comma(meatResult.companionRiceGrams)}g</td>
                        <td>종이컵 {meatResult.companionRiceCups}컵 · 물 {comma(meatResult.companionWaterMl)}ml</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="note">
                  <Icon name="info" size={16} />
                  <span>{meatResult.tip}</span>
                </div>

                <ResultActions text={copyText} />
              </>
            )}
          </div>

          <details className="more" style={{ marginTop: 14 }}>
            <summary>고기 종류별 성인 인원수(2~10명) 기준 구매량표 보기</summary>
            <div className="g-table" style={{ marginTop: 8 }}>
              <table>
                <caption>성인 보통 기준(곁들임 미반영) · 정육 1근 = 600g 환산</caption>
                <thead>
                  <tr>
                    <th>고기 종류 (1인)</th>
                    {MEAT_REF_PEOPLE.map((n) => (
                      <th key={n}>{n}명</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {meatRefRows.map((row) => (
                    <tr key={row.label}>
                      <th>
                        {row.label} ({row.perAdult})
                      </th>
                      {row.cols.map((val, i) => (
                        <td key={MEAT_REF_PEOPLE[i]}>{val}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </div>
      )}

      {/* ================= 2. 쌀·밥 계량 탭 ================= */}
      {tab === "rice" && (
        <div>
          <div className="field">
            <span className="field-label">상황별 빠른 입력</span>
            <div className="chips" style={{ marginTop: 0 }}>
              {RICE_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  className="chip"
                  onClick={() => {
                    setRiceAdults(String(p.adults));
                    setRiceChildren(String(p.children));
                    setRicePortion(p.portion);
                    setCookMode(p.cookMode);
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div
            className="field"
            style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}
          >
            <div>
              <label className="field-label" htmlFor="rice-adults">
                성인 인원
              </label>
              <div className="input-wrap">
                <input
                  id="rice-adults"
                  className="input input-has-suffix"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="0"
                  value={riceAdults}
                  onChange={(e) => setRiceAdults(cleanInt(e.target.value, 100))}
                />
                <span className="input-suffix">명</span>
              </div>
            </div>
            <div>
              <label className="field-label" htmlFor="rice-children">
                어린이 · 소식 (60%)
              </label>
              <div className="input-wrap">
                <input
                  id="rice-children"
                  className="input input-has-suffix"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="0"
                  value={riceChildren}
                  onChange={(e) => setRiceChildren(cleanInt(e.target.value, 100))}
                />
                <span className="input-suffix">명</span>
              </div>
            </div>
          </div>

          <div className="field">
            <span className="field-label">1인분 밥 양</span>
            <Segmented
              label="1인분 밥 양"
              value={ricePortion}
              onChange={setRicePortion}
              options={RICE_PORTION_LIST.map((p) => ({ value: p.id, label: p.label }))}
            />
            <div className="input-help" style={{ marginTop: -8 }}>
              {RICE_PORTION_LIST.find((p) => p.id === ricePortion)?.hint}
            </div>
          </div>

          <div className="field">
            <span className="field-label">밥 종류 · 조리 도구</span>
            <div className="chips" style={{ marginTop: 0 }}>
              {RICE_COOK_MODE_LIST.map((m) => {
                const active = cookMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    className="chip"
                    aria-pressed={active}
                    onClick={() => setCookMode(m.id)}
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
                    {m.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 쌀·밥 계량 결과 패널 */}
          <div className="result" aria-live="polite">
            {!riceResult.valid ? (
              <div className="result-sub">성인 또는 어린이 인원수를 1명 이상 입력해 주세요.</div>
            ) : (
              <>
                <div className="result-label">
                  {riceResult.cookModeLabel} · 환산 {riceResult.effectiveServings}인분 계량
                </div>
                <div className="result-big">
                  생쌀 {comma(riceResult.rawRiceGrams)}g
                  <span style={{ fontSize: 18, fontWeight: 700, color: "var(--primary)", marginLeft: 10 }}>
                    종이컵 {riceResult.riceCups}컵
                  </span>
                </div>
                <div className="result-sub">
                  권장 물 <strong>{comma(riceResult.waterMl)}ml</strong> (종이컵 {riceResult.waterCups}컵) · 완성 밥{" "}
                  <strong>약 {comma(riceResult.cookedRiceGrams)}g</strong> (즉석밥 210g 기준 {riceResult.instantRicePacks}개)
                </div>

                <div className="g-table" style={{ marginTop: 14, marginBottom: 4 }}>
                  <table>
                    <caption className="sr-only">쌀·밥 계량 상세표</caption>
                    <thead>
                      <tr>
                        <th>항목</th>
                        <th>계량 결과</th>
                        <th>기준 설명</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="strong">
                        <th>필요 생쌀 무게</th>
                        <td>
                          {comma(riceResult.rawRiceGrams)}g
                          {riceResult.rawRiceGrams >= 1000 ? ` (${riceResult.rawRiceKg}kg)` : ""}
                        </td>
                        <td>성인 1인 {riceResult.perAdultRawG}g</td>
                      </tr>
                      <tr>
                        <th>종이컵 · 밥솥 계량컵</th>
                        <td>
                          <strong>{riceResult.riceCups}컵</strong>
                        </td>
                        <td>180ml 1컵(1합) = 150g</td>
                      </tr>
                      <tr>
                        <th>권장 물 양</th>
                        <td>
                          <strong>{comma(riceResult.waterMl)}ml</strong>
                        </td>
                        <td>종이컵 약 {riceResult.waterCups}컵</td>
                      </tr>
                      <tr>
                        <th>완성 밥 예상 무게</th>
                        <td>약 {comma(riceResult.cookedRiceGrams)}g</td>
                        <td>즉석밥(210g) {riceResult.instantRicePacks}개</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="note">
                  <Icon name="info" size={16} />
                  <span>{riceResult.tip}</span>
                </div>

                <ResultActions text={copyText} />
              </>
            )}
          </div>

          <details className="more" style={{ marginTop: 14 }}>
            <summary>인원수별 생쌀(g) · 종이컵 · 물 양(ml) 한눈에 보기</summary>
            <div className="g-table" style={{ marginTop: 8 }}>
              <table>
                <caption>성인 표준 1공기(생쌀 90g → 밥 210g) · 전기밥솥 백미 기준</caption>
                <thead>
                  <tr>
                    <th>인원</th>
                    <th>생쌀 무게</th>
                    <th>종이컵 (150g)</th>
                    <th>권장 물 (1.2배)</th>
                    <th>완성 밥</th>
                  </tr>
                </thead>
                <tbody>
                  {riceRefRows.map((row) => (
                    <tr key={row.people}>
                      <th>{row.people}</th>
                      <td>{row.raw}</td>
                      <td>{row.cups}</td>
                      <td>{row.water}</td>
                      <td>{row.cooked}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </div>
      )}

      {/* ================= 3. 쌀 포대 소비기간 탭 ================= */}
      {tab === "riceBag" && (
        <div>
          <div className="field">
            <label className="field-label" htmlFor="rice-bag-kg">
              쌀 포대 무게
            </label>
            <div className="input-wrap">
              <input
                id="rice-bag-kg"
                className="input input-has-suffix"
                inputMode="decimal"
                autoComplete="off"
                placeholder="10"
                value={bagKgText}
                onChange={(e) => setBagKgText(cleanDecimal(e.target.value))}
              />
              <span className="input-suffix">kg</span>
            </div>
            <div className="chips">
              {RICE_BAG_PRESETS.map((kg) => (
                <button
                  key={kg}
                  type="button"
                  className="chip"
                  onClick={() => setBagKgText(String(kg))}
                >
                  {kg}kg 포대
                </button>
              ))}
            </div>
          </div>

          <div
            className="field"
            style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}
          >
            <div>
              <label className="field-label" htmlFor="bag-adults">
                성인 인원
              </label>
              <div className="input-wrap">
                <input
                  id="bag-adults"
                  className="input input-has-suffix"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="0"
                  value={bagAdults}
                  onChange={(e) => setBagAdults(cleanInt(e.target.value, 30))}
                />
                <span className="input-suffix">명</span>
              </div>
            </div>
            <div>
              <label className="field-label" htmlFor="bag-children">
                어린이 (60%)
              </label>
              <div className="input-wrap">
                <input
                  id="bag-children"
                  className="input input-has-suffix"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="0"
                  value={bagChildren}
                  onChange={(e) => setBagChildren(cleanInt(e.target.value, 30))}
                />
                <span className="input-suffix">명</span>
              </div>
            </div>
          </div>

          <div className="field">
            <span className="field-label">하루 집밥 횟수 (1인 기준)</span>
            <label className="check" style={{ marginBottom: 8 }}>
              <input
                type="checkbox"
                checked={useKostatAverage}
                onChange={(e) => setUseKostatAverage(e.target.checked)}
              />
              <span>통계청 1인 평균 소비량 적용 (하루 {KOSTAT_DAILY_RICE_GRAMS}g · 연 53.9kg)</span>
            </label>

            {!useKostatAverage && (
              <>
                <div className="chips" style={{ marginTop: 0 }}>
                  {[1, 1.5, 2, 3].map((m) => {
                    const active = mealsPerDay === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        className="chip"
                        aria-pressed={active}
                        onClick={() => setMealsPerDay(m)}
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
                        하루 {m}끼
                      </button>
                    );
                  })}
                </div>
                <div style={{ marginTop: 12 }}>
                  <Segmented
                    label="1끼 밥 양"
                    value={bagPortion}
                    onChange={setBagPortion}
                    options={RICE_PORTION_LIST.map((p) => ({ value: p.id, label: p.label }))}
                  />
                </div>
              </>
            )}
          </div>

          {/* 쌀 포대 결과 패널 */}
          <div className="result" aria-live="polite">
            {!bagResult.valid ? (
              <div className="result-sub">포대 무게와 가구 인원수를 입력하면 예상 소비 기간을 계산합니다.</div>
            ) : (
              <>
                <div className="result-label">
                  쌀 {bagResult.bagKg}kg · {bagResult.totalPeople}인 가구 예상 소비 기간
                </div>
                <div className="result-big">
                  약 {Math.round(bagResult.days)}일
                  <span style={{ fontSize: 18, fontWeight: 600, color: "var(--muted)", marginLeft: 8 }}>
                    (약 {bagResult.months}개월 · {bagResult.weeks}주)
                  </span>
                </div>
                <div className="result-sub">
                  하루 가구 소비량 <strong>약 {comma(bagResult.dailyGrams)}g</strong> · 포대 전체 약{" "}
                  <strong>{comma(bagResult.totalBowls)}공기</strong> (종이컵 {bagResult.totalCups}컵)
                </div>

                <div className="g-table" style={{ marginTop: 14, marginBottom: 4 }}>
                  <table>
                    <caption className="sr-only">쌀 포대 소비 기간 상세표</caption>
                    <thead>
                      <tr>
                        <th>항목</th>
                        <th>계산 결과</th>
                        <th>참고</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="strong">
                        <th>예상 소비 기간</th>
                        <td>
                          약 {Math.round(bagResult.days)}일 ({bagResult.months}개월)
                        </td>
                        <td>{bagResult.exceedsFreshPeriod ? "60일 초과 (소분·냉장 권장)" : "신선 소비 적정"}</td>
                      </tr>
                      <tr>
                        <th>하루 가구 소비량</th>
                        <td>{comma(bagResult.dailyGrams)}g / 일</td>
                        <td>{useKostatAverage ? "통계청 1인 147.7g" : `1인 하루 ${mealsPerDay}끼`}</td>
                      </tr>
                      <tr>
                        <th>총 지을 수 있는 양</th>
                        <td>약 {comma(bagResult.totalBowls)}공기</td>
                        <td>종이컵 {bagResult.totalCups}컵</td>
                      </tr>
                      <tr>
                        <th>신선 유지 권장 포대</th>
                        <td>
                          <strong>{bagResult.recommendedBagKg}kg 이하</strong>
                        </td>
                        <td>도정 후 60일 내 소비 기준</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="note">
                  <Icon name="info" size={16} />
                  <span>{bagResult.freshnessNote}</span>
                </div>

                <ResultActions text={copyText} />
              </>
            )}
          </div>
        </div>
      )}

      <p className="tiny" style={{ marginTop: 8 }}>
        쌀 1인분(90g → 밥 210g)은 식약처 1회 섭취참고량·한국영양학회 기준, 종이컵(150g)·물 비율은 농촌진흥청, 1인 일평균 소비량(147.7g)은 통계청 양곡소비량조사 기준을 반영합니다.
      </p>
    </div>
  );
}
