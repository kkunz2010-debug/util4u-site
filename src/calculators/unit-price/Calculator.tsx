"use client";

import { useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { ResultActions, Segmented, num } from "@/components/ui";
import {
  DIMENSIONS,
  DIMENSION_LIST,
  SHOPPING_PRESETS,
  STATUTORY_UNIT_TABLE,
  type UnitCode,
  type UnitDimension,
  type UnitPricePreset,
} from "@/data/rates/unit-price";
import {
  compareUnitPrices,
  formatTotalQty,
  formatUnitPrice,
  type UnitPriceItemInput,
} from "@/lib/calc/unit-price";
import { comma, parseAmount, won } from "@/lib/format";

interface DraftItem {
  id: string;
  name: string;
  price: number;
  shipping: number;
  discount: number;
  amount: string;
  unit: UnitCode;
  packCount: string;
}

const MAX_ITEMS = 4;

const DEFAULT_ITEMS_BY_DIM: Record<UnitDimension, readonly Omit<DraftItem, "id">[]> = {
  weight: [
    { name: "상품 A", price: 4_900, shipping: 0, discount: 0, amount: "350", unit: "g", packCount: "1" },
    { name: "상품 B", price: 14_400, shipping: 0, discount: 0, amount: "1.2", unit: "kg", packCount: "1" },
  ],
  volume: [
    { name: "생수 500ml × 20병", price: 6_800, shipping: 0, discount: 0, amount: "500", unit: "ml", packCount: "20" },
    { name: "생수 2L × 6병", price: 5_400, shipping: 0, discount: 0, amount: "2", unit: "L", packCount: "6" },
  ],
  length: [
    { name: "30롤 (롤당 27m)", price: 16_900, shipping: 0, discount: 0, amount: "27", unit: "m", packCount: "30" },
    { name: "24롤 (롤당 30m)", price: 13_900, shipping: 0, discount: 0, amount: "30", unit: "m", packCount: "24" },
  ],
  count: [
    { name: "물티슈 70매 × 10팩", price: 10_900, shipping: 0, discount: 0, amount: "70", unit: "sheet", packCount: "10" },
    { name: "물티슈 100매 × 10팩", price: 13_900, shipping: 0, discount: 0, amount: "100", unit: "sheet", packCount: "10" },
  ],
};

function cleanDecimal(raw: string, decimals: number): string {
  const v = raw.replace(/[^0-9.]/g, "");
  if (decimals === 0) return v.replace(/\./g, "");
  const [a, ...rest] = v.split(".");
  return rest.length ? `${a}.${rest.join("").slice(0, decimals)}` : a;
}

function makeItems(list: readonly Omit<DraftItem, "id">[]): DraftItem[] {
  return list.map((item, idx) => ({ ...item, id: `item-${idx + 1}` }));
}

export default function UnitPriceCalculator() {
  const [dimension, setDimension] = useState<UnitDimension>("volume");
  const [displayBase, setDisplayBase] = useState<number>(DIMENSIONS.volume.defaultDisplayBase);
  const [useExtras, setUseExtras] = useState<boolean>(false);
  const [items, setItems] = useState<DraftItem[]>(() => makeItems(DEFAULT_ITEMS_BY_DIM.volume));
  const [nextId, setNextId] = useState<number>(3);

  const dimConfig = DIMENSIONS[dimension];

  const handleDimensionChange = (nextDim: UnitDimension) => {
    setDimension(nextDim);
    setDisplayBase(DIMENSIONS[nextDim].defaultDisplayBase);
    setItems(makeItems(DEFAULT_ITEMS_BY_DIM[nextDim]));
    setNextId(3);
  };

  const applyPreset = (preset: UnitPricePreset) => {
    setDimension(preset.dimension);
    setDisplayBase(preset.displayBase);
    setUseExtras(preset.useExtras);
    setItems(makeItems(preset.items));
    setNextId(preset.items.length + 1);
  };

  const updateItem = (id: string, patch: Partial<DraftItem>) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const addItem = () => {
    if (items.length >= MAX_ITEMS) return;
    const label = `상품 ${String.fromCharCode(65 + items.length)}`;
    setItems((prev) => [
      ...prev,
      {
        id: `item-${nextId}`,
        name: label,
        price: 0,
        shipping: 0,
        discount: 0,
        amount: "",
        unit: dimConfig.defaultUnit,
        packCount: "1",
      },
    ]);
    setNextId((n) => n + 1);
  };

  const removeItem = (id: string) => {
    if (items.length <= 2) return;
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const comparison = useMemo(() => {
    const calcItems: UnitPriceItemInput[] = items.map((it) => ({
      id: it.id,
      name: it.name,
      price: it.price,
      shipping: useExtras ? it.shipping : 0,
      discount: useExtras ? it.discount : 0,
      amount: num(it.amount),
      unit: it.unit,
      packCount: Math.max(1, num(it.packCount) || 1),
    }));
    return compareUnitPrices({ dimension, displayBase, items: calcItems });
  }, [dimension, displayBase, items, useExtras]);

  const resultById = useMemo(
    () => new Map(comparison.items.map((r) => [r.id, r])),
    [comparison.items],
  );

  const bestItems = comparison.items.filter((x) => x.valid && x.isBest);
  const validItems = comparison.items.filter((x) => x.valid);

  const copyText = useMemo(() => {
    if (comparison.validCount === 0) return "";
    const lines = validItems.map((it) => {
      const tag = it.isBest && !comparison.allTied && comparison.validCount >= 2 ? " [최저가]" : "";
      const diff = !it.isBest && comparison.validCount >= 2 ? ` (+${it.diffPct.toFixed(1)}%)` : "";
      return `${it.name}: ${comparison.displayUnitLabel}당 ${formatUnitPrice(it.unitPriceExact)} (실결제 ${won(it.effectivePrice)} / 총 ${formatTotalQty(it.totalBaseQty, dimension, it.unit)})${tag}${diff}`;
    });
    return `단위가격 비교 (${comparison.displayUnitLabel} 기준)\n${lines.join("\n")}`;
  }, [comparison, validItems, dimension]);

  return (
    <div>
      {/* 1. 비교 단위 종류 */}
      <div className="field">
        <span className="field-label">비교 기준</span>
        <Segmented
          label="비교 기준 단위"
          value={dimension}
          onChange={handleDimensionChange}
          options={DIMENSION_LIST.map((d) => ({ value: d.id, label: d.shortLabel }))}
        />
        <div className="chips" style={{ marginTop: -8 }}>
          {SHOPPING_PRESETS.map((p) => (
            <button key={p.id} type="button" className="chip" onClick={() => applyPreset(p)}>
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* 2. 표시 기준단위 + 배송비·할인 옵션 */}
      <div className="field" style={{ marginBottom: 16 }}>
        <span className="field-label">단위가격 표시 기준</span>
        <div className="chips" style={{ marginTop: 0 }}>
          {dimConfig.displayBases.map((b) => {
            const active = displayBase === b.baseAmount;
            return (
              <button
                key={b.baseAmount}
                type="button"
                className="chip"
                aria-pressed={active}
                onClick={() => setDisplayBase(b.baseAmount)}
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
                {b.label}당
              </button>
            );
          })}
        </div>
        <div className="input-help">
          {dimConfig.displayBases.find((b) => b.baseAmount === displayBase)?.hint ?? ""}
        </div>

        <label className="check" style={{ marginTop: 8 }}>
          <input
            type="checkbox"
            checked={useExtras}
            onChange={(e) => setUseExtras(e.target.checked)}
          />
          <span>배송비·쿠폰 할인도 함께 계산하기</span>
        </label>
      </div>

      {/* 3. 상품 입력 카드 목록 (2~4개) */}
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {items.map((item, idx) => {
          const res = resultById.get(item.id);
          const highlightBest = Boolean(
            res?.valid && res.isBest && comparison.validCount >= 2 && !comparison.allTied,
          );
          return (
            <div
              key={item.id}
              style={{
                border: `1.5px solid ${highlightBest ? "var(--good)" : "var(--line)"}`,
                borderRadius: "var(--r)",
                padding: 14,
                background: "var(--surface)",
              }}
            >
              {/* 카드 상단: 상품명 + 실시간 단가 배지 + 삭제 */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  marginBottom: 10,
                }}
              >
                <input
                  type="text"
                  aria-label={`상품 ${idx + 1} 이름`}
                  value={item.name}
                  placeholder={`상품 ${String.fromCharCode(65 + idx)}`}
                  onChange={(e) => updateItem(item.id, { name: e.target.value })}
                  style={{
                    flex: 1,
                    minWidth: 0,
                    border: "1px solid transparent",
                    borderBottomColor: "var(--line)",
                    background: "transparent",
                    fontSize: 15,
                    fontWeight: 700,
                    padding: "4px 2px",
                  }}
                />
                <div style={{ display: "flex", alignItems: "center", gap: 6, flex: "none" }}>
                  {res?.valid && (
                    <span className={`badge ${highlightBest ? "badge-good" : ""}`}>
                      {highlightBest ? "최저가 · " : ""}
                      {formatUnitPrice(res.unitPriceExact)}
                    </span>
                  )}
                  {items.length > 2 && (
                    <button
                      type="button"
                      aria-label={`${item.name || `상품 ${idx + 1}`} 삭제`}
                      onClick={() => removeItem(item.id)}
                      className="chip"
                      style={{ height: 30, padding: "0 8px" }}
                    >
                      <Icon name="trash" size={14} />
                    </button>
                  )}
                </div>
              </div>

              {/* 판매가 */}
              <div style={{ marginBottom: 10 }}>
                <label className="tiny" htmlFor={`${item.id}-price`} style={{ display: "block", marginBottom: 4 }}>
                  판매가
                </label>
                <div className="input-wrap">
                  <input
                    id={`${item.id}-price`}
                    className="input input-has-suffix"
                    style={{ height: 46, fontSize: 17 }}
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="0"
                    value={item.price ? comma(item.price) : ""}
                    onChange={(e) => updateItem(item.id, { price: parseAmount(e.target.value) })}
                  />
                  <span className="input-suffix">원</span>
                </div>
              </div>

              {/* 1개당 용량 + 단위 / 묶음 수량 */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "minmax(0, 1.45fr) minmax(0, 0.85fr)",
                  gap: 8,
                }}
              >
                <div>
                  <label className="tiny" htmlFor={`${item.id}-amount`} style={{ display: "block", marginBottom: 4 }}>
                    {dimConfig.amountLabel}
                  </label>
                  <div style={{ display: "flex", gap: 4 }}>
                    <input
                      id={`${item.id}-amount`}
                      className="input"
                      style={{ height: 46, fontSize: 16, padding: "0 10px", textAlign: "right", minWidth: 0, flex: 1 }}
                      inputMode="decimal"
                      autoComplete="off"
                      placeholder="0"
                      value={item.amount}
                      onChange={(e) => updateItem(item.id, { amount: cleanDecimal(e.target.value, 2) })}
                    />
                    <select
                      aria-label={`${item.name || `상품 ${idx + 1}`} 단위`}
                      value={item.unit}
                      onChange={(e) => updateItem(item.id, { unit: e.target.value as UnitCode })}
                      className="input"
                      style={{
                        height: 46,
                        width: 64,
                        flex: "none",
                        padding: "0 6px",
                        fontSize: 15,
                        textAlign: "center",
                      }}
                    >
                      {dimConfig.units.map((u) => (
                        <option key={u.code} value={u.code}>
                          {u.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="tiny" htmlFor={`${item.id}-pack`} style={{ display: "block", marginBottom: 4 }}>
                    {dimConfig.packLabel}
                  </label>
                  <div className="input-wrap">
                    <input
                      id={`${item.id}-pack`}
                      className="input input-has-suffix"
                      style={{ height: 46, fontSize: 16, paddingLeft: 10, paddingRight: 30 }}
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder="1"
                      value={item.packCount}
                      onChange={(e) => updateItem(item.id, { packCount: cleanDecimal(e.target.value, 0) })}
                    />
                    <span className="input-suffix" style={{ right: 10, fontSize: 14 }}>개</span>
                  </div>
                </div>
              </div>

              {/* 배송비 · 할인 (옵션 켜진 경우) */}
              {useExtras && (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                    gap: 8,
                    marginTop: 10,
                  }}
                >
                  <div>
                    <label className="tiny" htmlFor={`${item.id}-ship`} style={{ display: "block", marginBottom: 4 }}>
                      배송비 (+)
                    </label>
                    <div className="input-wrap">
                      <input
                        id={`${item.id}-ship`}
                        className="input input-has-suffix"
                        style={{ height: 44, fontSize: 15, paddingLeft: 10, paddingRight: 28 }}
                        inputMode="numeric"
                        autoComplete="off"
                        placeholder="0"
                        value={item.shipping ? comma(item.shipping) : ""}
                        onChange={(e) => updateItem(item.id, { shipping: parseAmount(e.target.value) })}
                      />
                      <span className="input-suffix" style={{ right: 10, fontSize: 14 }}>원</span>
                    </div>
                  </div>
                  <div>
                    <label className="tiny" htmlFor={`${item.id}-disc`} style={{ display: "block", marginBottom: 4 }}>
                      할인·쿠폰 (−)
                    </label>
                    <div className="input-wrap">
                      <input
                        id={`${item.id}-disc`}
                        className="input input-has-suffix"
                        style={{ height: 44, fontSize: 15, paddingLeft: 10, paddingRight: 28 }}
                        inputMode="numeric"
                        autoComplete="off"
                        placeholder="0"
                        value={item.discount ? comma(item.discount) : ""}
                        onChange={(e) => updateItem(item.id, { discount: parseAmount(e.target.value) })}
                      />
                      <span className="input-suffix" style={{ right: 10, fontSize: 14 }}>원</span>
                    </div>
                  </div>
                </div>
              )}

              {/* 상품별 요약 한 줄 */}
              {res?.valid && (
                <div className="tiny num" style={{ marginTop: 8 }}>
                  총 {formatTotalQty(res.totalBaseQty, dimension, res.unit)}
                  {useExtras && (res.shipping > 0 || res.discount > 0)
                    ? ` · 실결제 ${won(res.effectivePrice)}`
                    : ""}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* 상품 추가 버튼 */}
      {items.length < MAX_ITEMS && (
        <div style={{ marginTop: 10 }}>
          <button type="button" className="btn btn-ghost btn-sm" onClick={addItem}>
            <Icon name="plus" size={16} />
            비교 상품 추가 ({items.length}/{MAX_ITEMS})
          </button>
        </div>
      )}

      {/* 4. 비교 결과 패널 */}
      <div className="result" aria-live="polite">
        {comparison.validCount === 0 ? (
          <div className="result-sub">가격과 용량을 입력하면 {comparison.displayUnitLabel}당 단위가격을 바로 비교합니다.</div>
        ) : comparison.validCount === 1 ? (
          <>
            <div className="result-label">{validItems[0].name} · {comparison.displayUnitLabel}당 단위가격</div>
            <div className="result-big">{formatUnitPrice(validItems[0].unitPriceExact)}</div>
            <div className="result-sub">
              표시단위 반올림 {won(validItems[0].unitPriceRounded)} · 다른 상품의 가격과 용량도 입력하면 최저가를 바로 비교합니다.
            </div>
          </>
        ) : (
          <>
            <div className="result-label">
              {comparison.allTied
                ? `비교한 ${comparison.validCount}개 상품의 ${comparison.displayUnitLabel}당 단위가격이 같습니다`
                : `${bestItems.map((b) => b.name).join(" · ")} 기준 최저가`}
            </div>
            <div className="result-big">
              {comparison.displayUnitLabel}당 {formatUnitPrice(comparison.bestUnitPriceExact)}
            </div>
            <div className="result-sub">
              {comparison.allTied ? (
                <>법정 표시 기준(1원 미만 반올림) {won(comparison.bestUnitPriceRounded)} · 총 용량과 보관 편의성을 기준으로 고르세요.</>
              ) : (
                <>
                  가장 비싼 상품보다 <strong>{comparison.savingPctVsWorst.toFixed(1)}%</strong> 저렴합니다
                  {comparison.maxSavingAtLargestQty > 0 && (
                    <> · 동일 총량({formatTotalQty(comparison.maxBaseQty, dimension, bestItems[0]?.unit)}) 기준 최대 <strong>{won(comparison.maxSavingAtLargestQty)}</strong> 절약</>
                  )}
                </>
              )}
            </div>

            {comparison.shippingFlipped && (
              <div className="note">
                <Icon name="info" size={16} />
                <span>
                  배송비·할인을 포함하니 최저가 상품이 바뀌었습니다. 판매가만 보면 다른 상품이 저렴하지만, 실제 결제 금액 기준으로는{" "}
                  <strong>{bestItems.map((b) => b.name).join(" · ")}</strong>이 더 유리합니다.
                </span>
              </div>
            )}

            <div className="g-table" style={{ marginTop: 14, marginBottom: 4 }}>
              <table>
                <caption className="sr-only">상품별 단위가격 비교표</caption>
                <thead>
                  <tr>
                    <th>상품</th>
                    <th>실결제</th>
                    <th>총량</th>
                    <th>{comparison.displayUnitLabel}당</th>
                    <th>최저가 대비</th>
                  </tr>
                </thead>
                <tbody>
                  {validItems.map((it) => (
                    <tr key={it.id} className={it.isBest && !comparison.allTied ? "strong" : undefined}>
                      <th>
                        {it.name}
                        {it.isBest && !comparison.allTied && (
                          <span className="badge badge-good" style={{ marginLeft: 6, padding: "2px 6px", fontSize: 11 }}>
                            최저가
                          </span>
                        )}
                      </th>
                      <td>{won(it.effectivePrice)}</td>
                      <td>{formatTotalQty(it.totalBaseQty, dimension, it.unit)}</td>
                      <td>{formatUnitPrice(it.unitPriceExact)}</td>
                      <td>
                        {it.isBest
                          ? comparison.allTied
                            ? "동일"
                            : "기준"
                          : `+${formatUnitPrice(it.diffPerUnit)} (+${it.diffPct.toFixed(1)}%)`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ResultActions text={copyText} />
          </>
        )}
      </div>

      {/* 5. 접는 공식 표시단위 기준표 */}
      <details className="more" style={{ marginTop: 14 }}>
        <summary>품목별 공식 단위가격 표시단위 보기 (가격표시제 실시요령 별표 2)</summary>
        <div className="g-table" style={{ marginTop: 8 }}>
          <table>
            <caption>산업통상자원부 고시 「가격표시제 실시요령」 [별표 2] 주요 품목 기준</caption>
            <thead>
              <tr>
                <th>품목 분류</th>
                <th>표시단위</th>
                <th>대표 품목</th>
              </tr>
            </thead>
            <tbody>
              {STATUTORY_UNIT_TABLE.map((row) => (
                <tr key={row.group}>
                  <th>{row.group}</th>
                  <td>{row.unit}</td>
                  <td style={{ whiteSpace: "normal", textAlign: "left" }}>{row.examples}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>

      <p className="tiny" style={{ marginTop: 8 }}>
        100원 미만 단가는 소수 첫째 자리까지 정밀 표시하며, 산업통상자원부 「가격표시제 실시요령」 제8조에 따른 1원 미만 반올림 기준을 함께 반영합니다.
      </p>
    </div>
  );
}
