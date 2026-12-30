"use client";

import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { DateField, ResultActions, Segmented, Stepper } from "@/components/ui";
import {
  ACCOUNT_PERIOD_BANDS,
  DEPENDENT_BANDS,
  HOMELESS_PERIOD_BANDS,
  HOUSING_SCORE_MAX,
  SPOUSE_ACCOUNT_BANDS,
  type SpouseAccountBand,
} from "@/data/rates/housing-score";
import {
  DEFAULT_QUICK_INPUT,
  formatYearsMonths,
  housingScoreDetailed,
  housingScoreQuick,
  type HousingScoreQuickInput,
} from "@/lib/calc/housing-score";
import { formatKoreanDate, parseYMD, todayLocal, toYMDString } from "@/lib/date";

type Mode = "quick" | "date";

export default function HousingScoreCalculator() {
  const [mode, setMode] = useState<Mode>("quick");

  // 간편 선택 모드 상태
  const [quick, setQuick] = useState<HousingScoreQuickInput>(DEFAULT_QUICK_INPUT);

  // 날짜 정밀 계산 모드 상태
  const [noticeStr, setNoticeStr] = useState("2026-12-28");
  const [birthStr, setBirthStr] = useState("1991-05-15");
  const [married, setMarried] = useState<"yes" | "no">("yes");
  const [marriageStr, setMarriageStr] = useState("2020-10-10");
  const [currentlyOwns, setCurrentlyOwns] = useState(false);
  const [hadHousingBefore, setHadHousingBefore] = useState(false);
  const [disposalStr, setDisposalStr] = useState("2022-03-01");
  const [childrenCount, setChildrenCount] = useState(1);
  const [parentsCount, setParentsCount] = useState(0);
  const [hasSelfAccount, setHasSelfAccount] = useState(true);
  const [selfJoinStr, setSelfJoinStr] = useState("2017-04-01");
  const [hasSpouseAccount, setHasSpouseAccount] = useState(true);
  const [spouseJoinStr, setSpouseJoinStr] = useState("2022-06-01");

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- 입주자모집공고일 기본값을 방문자 오늘 날짜로 맞춤 */
    setNoticeStr(toYMDString(todayLocal()));
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const quickResult = useMemo(() => housingScoreQuick(quick), [quick]);

  const detailedResult = useMemo(() => {
    const noticeDate = parseYMD(noticeStr);
    const birthDate = parseYMD(birthStr);
    if (!noticeDate || !birthDate) return null;
    return housingScoreDetailed({
      noticeDate,
      birthDate,
      married: married === "yes",
      marriageDate: married === "yes" ? parseYMD(marriageStr) : null,
      currentlyOwns,
      hadHousingBefore,
      disposalDate: hadHousingBefore ? parseYMD(disposalStr) : null,
      childrenCount,
      parentsCount,
      selfJoinDate: hasSelfAccount ? parseYMD(selfJoinStr) : null,
      spouseJoinDate: married === "yes" && hasSpouseAccount ? parseYMD(spouseJoinStr) : null,
    });
  }, [
    noticeStr,
    birthStr,
    married,
    marriageStr,
    currentlyOwns,
    hadHousingBefore,
    disposalStr,
    childrenCount,
    parentsCount,
    hasSelfAccount,
    selfJoinStr,
    hasSpouseAccount,
    spouseJoinStr,
  ]);

  const active = mode === "quick" ? quickResult : detailedResult;

  const copySummary = active
    ? `청약 가점 총 ${active.totalScore}점 / 84점 만점 (무주택기간 ${active.homelessScore}/32점 · 부양가족 ${active.dependentsCount}명 ${active.dependentsScore}/35점 · 청약통장 ${active.accountTotalScore}/17점${
        active.appliedSpouseBonus > 0 ? ` [본인 ${active.selfAccountScore}+배우자 ${active.appliedSpouseBonus}]` : ""
      })`
    : "";

  const isDateMode = mode === "date";
  const detail = isDateMode ? detailedResult : null;

  return (
    <div>
      <div className="field">
        <span className="field-label">계산 방식</span>
        <Segmented<Mode>
          label="계산 방식"
          value={mode}
          onChange={setMode}
          options={[
            { value: "quick", label: "간편 선택 (빠른 계산)" },
            { value: "date", label: "날짜로 정밀 계산" },
          ]}
        />
      </div>

      {mode === "quick" ? (
        <>
          <div className="field">
            <label className="field-label" htmlFor="homeless-band">
              무주택기간 (최고 32점)
            </label>
            <select
              id="homeless-band"
              className="input"
              style={{ fontSize: 16 }}
              value={quick.homelessBandId}
              onChange={(e) => setQuick((p) => ({ ...p, homelessBandId: Number(e.target.value) }))}
            >
              {HOMELESS_PERIOD_BANDS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.label} — {b.points}점
                </option>
              ))}
            </select>
            <div className="input-help">
              만 30세(30세 전 혼인 시 혼인신고일)와 최근 주택 처분일 중 늦은 날부터 공고일까지 기간입니다.
            </div>
          </div>

          <Stepper
            id="dependents-quick"
            label="부양가족 수 (본인 제외 · 최고 35점)"
            value={quick.dependents}
            onChange={(n) => setQuick((p) => ({ ...p, dependents: n }))}
            min={0}
            max={10}
            unit="명"
            help="배우자(분리세대 포함), 미혼 자녀(만 30세 이상은 1년 동거), 3년 이상 동거한 무주택 직계존속을 합산하세요."
          />

          <div className="field">
            <label className="field-label" htmlFor="account-band">
              본인 청약통장 가입기간 (최고 17점)
            </label>
            <select
              id="account-band"
              className="input"
              style={{ fontSize: 16 }}
              value={quick.accountBandId}
              onChange={(e) => setQuick((p) => ({ ...p, accountBandId: Number(e.target.value) }))}
            >
              {ACCOUNT_PERIOD_BANDS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.label} — {b.points}점
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <span className="field-label">배우자 청약통장 가입기간 합산 (민영주택 가점제 · 최대 +3점)</span>
            <Segmented<SpouseAccountBand>
              label="배우자 청약통장 가입기간"
              value={quick.spouseAccountBand}
              onChange={(v) => setQuick((p) => ({ ...p, spouseAccountBand: v }))}
              options={SPOUSE_ACCOUNT_BANDS.map((b) => ({ value: b.value, label: b.shortLabel }))}
            />
            <div className="input-help">
              배우자 통장 가입기간의 50%를 최대 3점까지 합산하며, 본인 점수와 합쳐 17점이 상한입니다.
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="field-row">
            <DateField
              id="notice-date"
              label="입주자모집공고일 (기준일)"
              value={noticeStr}
              onChange={setNoticeStr}
              help="모든 기간과 나이 판정의 기준일입니다."
            />
            <DateField
              id="birth-date"
              label="본인 생년월일"
              value={birthStr}
              onChange={setBirthStr}
              help="만 30세 무주택 기산일·미성년 통장 한도 판정에 사용합니다."
            />
          </div>

          <div className="field">
            <span className="field-label">혼인 여부</span>
            <Segmented<"yes" | "no">
              label="혼인 여부"
              value={married}
              onChange={setMarried}
              options={[
                { value: "yes", label: "기혼 (배우자 있음)" },
                { value: "no", label: "미혼" },
              ]}
            />
          </div>

          {married === "yes" && (
            <DateField
              id="marriage-date"
              label="혼인신고일"
              value={marriageStr}
              onChange={setMarriageStr}
              help="만 30세 이전에 혼인신고한 경우 혼인신고일부터 무주택기간을 인정받습니다."
            />
          )}

          <label className="check" style={{ marginTop: 0, marginBottom: 10 }}>
            <input
              type="checkbox"
              checked={currentlyOwns}
              onChange={(e) => setCurrentlyOwns(e.target.checked)}
            />
            현재 본인 또는 세대원이 주택을 소유하고 있음 (유주택자 → 무주택 0점)
          </label>

          {!currentlyOwns && (
            <>
              <label className="check" style={{ marginTop: 0, marginBottom: 14 }}>
                <input
                  type="checkbox"
                  checked={hadHousingBefore}
                  onChange={(e) => setHadHousingBefore(e.target.checked)}
                />
                과거에 본인 또는 배우자가 주택을 소유했다가 처분한 이력이 있음
              </label>

              {hadHousingBefore && (
                <DateField
                  id="disposal-date"
                  label="최근 주택 처분일 (무주택자가 된 날)"
                  value={disposalStr}
                  onChange={setDisposalStr}
                  help="만 30세(또는 조기 혼인신고일)와 최근 주택 처분일 중 더 늦은 날부터 무주택기간이 시작됩니다."
                />
              )}
            </>
          )}

          <details className="more" open>
            <summary>
              부양가족 구성 (현재 합계 {(married === "yes" ? 1 : 0) + childrenCount + parentsCount}명)
            </summary>
            <div>
              {married === "yes" && (
                <div className="input-help" style={{ marginBottom: 12 }}>
                  배우자 <strong>1명 자동 포함</strong> (세대가 분리되어 있어도 부양가족으로 인정됩니다).
                </div>
              )}
              <div className="field-row">
                <Stepper
                  id="children-count"
                  label="미혼 직계비속 (자녀·손자녀)"
                  value={childrenCount}
                  onChange={setChildrenCount}
                  min={0}
                  max={8}
                  unit="명"
                  help="만 30세 이상 미혼 자녀는 1년 이상 동일 세대 등재 시에만 포함"
                />
                <Stepper
                  id="parents-count"
                  label="직계존속 (부모·조부모)"
                  value={parentsCount}
                  onChange={setParentsCount}
                  min={0}
                  max={6}
                  unit="명"
                  help="3년 이상 계속 동일 주민등록표 등재 · 무주택 요건 충족 시"
                />
              </div>
            </div>
          </details>

          <details className="more" open>
            <summary>청약통장 가입일 (미성년자 5년 · 배우자 합산 반영)</summary>
            <div>
              <label className="check" style={{ marginTop: 0, marginBottom: 10 }}>
                <input
                  type="checkbox"
                  checked={hasSelfAccount}
                  onChange={(e) => setHasSelfAccount(e.target.checked)}
                />
                본인 청약통장 가입
              </label>
              {hasSelfAccount && (
                <DateField
                  id="self-join-date"
                  label="본인 청약통장 가입일"
                  value={selfJoinStr}
                  onChange={setSelfJoinStr}
                  help="만 19세 미만 가입분은 2023.12.31 이전 최대 2년, 2024.01.01 이후 합산 최대 5년 한도를 자동 적용합니다."
                />
              )}

              {married === "yes" && (
                <>
                  <label className="check" style={{ marginTop: 6, marginBottom: 10 }}>
                    <input
                      type="checkbox"
                      checked={hasSpouseAccount}
                      onChange={(e) => setHasSpouseAccount(e.target.checked)}
                    />
                    배우자 청약통장 합산 적용 (50% · 최대 +3점)
                  </label>
                  {hasSpouseAccount && (
                    <DateField
                      id="spouse-join-date"
                      label="배우자 청약통장 가입일"
                      value={spouseJoinStr}
                      onChange={setSpouseJoinStr}
                      help="공고일 현재 유효한 통장이어야 하며, 당첨 후 계약 체결 전까지 해지하면 부적격 처리됩니다."
                    />
                  )}
                </>
              )}
            </div>
          </details>
        </>
      )}

      {active && (
        <div className="result" aria-live="polite">
          <div className="result-label">민영주택 일반공급 청약 가점 (84점 만점)</div>
          <div className="result-big">
            {active.totalScore}점{" "}
            <span style={{ fontSize: "0.45em", fontWeight: 500, opacity: 0.72 }}>
              / {active.maxScore}점
            </span>
          </div>
          <div className="result-sub">
            무주택기간 <strong>{active.homelessScore}점</strong> · 부양가족{" "}
            <strong>{active.dependentsScore}점</strong> · 청약통장{" "}
            <strong>{active.accountTotalScore}점</strong> (만점 대비{" "}
            <strong>{active.percentOfMax.toFixed(1)}%</strong>)
          </div>

          {active.accountCappedByMax && (
            <p className="note">
              <Icon name="info" size={16} />
              <span>
                본인 통장 점수({active.selfAccountScore}점)와 배우자 합산 점수(
                {active.rawSpouseBonus}점)의 합계가 17점을 넘어, 법정 상한인{" "}
                <strong>17점</strong>까지만 반영되었습니다 (실제 배우자 가산{" "}
                <strong>+{active.appliedSpouseBonus}점</strong>).
              </span>
            </p>
          )}

          {detail?.selfAccountDetail.minorNote && (
            <p className="note">
              <Icon name="info" size={16} />
              <span>{detail.selfAccountDetail.minorNote}</span>
            </p>
          )}

          {detail && currentlyOwns && (
            <p className="note">
              <Icon name="info" size={16} />
              <span>
                유주택자는 민영주택 일반공급 가점제 1순위(무주택세대구성원) 신청 대상이 아니므로,
                추첨제 물량이나 처분 조건부 청약 요건을 공고문에서 별도로 확인하세요.
              </span>
            </p>
          )}

          <table className="result-table">
            <tbody>
              <tr>
                <th>
                  무주택기간 (최고 {HOUSING_SCORE_MAX.homeless}점)
                  {detail && (
                    <div className="input-help" style={{ marginTop: 2 }}>
                      {detail.homelessDetail.startDate
                        ? `기산일 ${formatKoreanDate(detail.homelessDetail.startDate)} · 인정 ${formatYearsMonths(detail.homelessDetail.months ?? 0)} (${detail.homelessDetail.basisReason})`
                        : detail.homelessDetail.basisReason}
                    </div>
                  )}
                </th>
                <td>
                  <strong>{active.homelessScore}점</strong>
                </td>
              </tr>
              <tr>
                <th>
                  부양가족 수 ({active.dependentsCount}명 · 최고 {HOUSING_SCORE_MAX.dependents}점)
                  {detail && (
                    <div className="input-help" style={{ marginTop: 2 }}>
                      {detail.spouseDependentIncluded ? "배우자 1명" : "배우자 없음"}
                      {childrenCount > 0 ? ` · 미혼 비속 ${childrenCount}명` : ""}
                      {parentsCount > 0 ? ` · 직계존속 ${parentsCount}명` : ""}
                    </div>
                  )}
                </th>
                <td>
                  <strong>{active.dependentsScore}점</strong>
                </td>
              </tr>
              <tr>
                <th>
                  본인 청약통장 가입기간
                  {detail && hasSelfAccount && (
                    <div className="input-help" style={{ marginTop: 2 }}>
                      인정 기간 {formatYearsMonths(detail.selfAccountDetail.recognizedMonths)} (
                      {detail.selfAccountDetail.label})
                    </div>
                  )}
                </th>
                <td>{active.selfAccountScore}점</td>
              </tr>
              <tr>
                <th>
                  배우자 청약통장 합산 (최대 +{HOUSING_SCORE_MAX.spouseBonus}점)
                  {detail && detail.spouseAccountMonths !== null && (
                    <div className="input-help" style={{ marginTop: 2 }}>
                      배우자 가입 {formatYearsMonths(detail.spouseAccountMonths)} (50% 환산 → +
                      {active.rawSpouseBonus}점)
                    </div>
                  )}
                </th>
                <td>
                  {active.appliedSpouseBonus > 0
                    ? `+${active.appliedSpouseBonus}점`
                    : active.rawSpouseBonus > 0
                      ? "+0점 (17점 상한)"
                      : "0점"}
                </td>
              </tr>
              <tr>
                <th>청약통장 합계 (최고 {HOUSING_SCORE_MAX.account}점)</th>
                <td>
                  <strong>{active.accountTotalScore}점</strong>
                </td>
              </tr>
              <tr className="total">
                <th>청약 가점 총점 (84점 만점)</th>
                <td>
                  <strong>{active.totalScore}점</strong>
                </td>
              </tr>
            </tbody>
          </table>

          {detail &&
            (detail.homelessDetail.monthsToNext !== null ||
              (detail.selfAccountDetail.monthsToNext !== null &&
                detail.accountTotalScore < HOUSING_SCORE_MAX.account) ||
              (detail.spouseMonthsToNext !== null &&
                detail.accountTotalScore < HOUSING_SCORE_MAX.account)) && (
              <p className="note" style={{ marginTop: 12 }}>
                <Icon name="calendarCheck" size={16} />
                <span>
                  <strong>다음 가점 상승 시점:</strong>{" "}
                  {[
                    detail.homelessDetail.monthsToNext !== null
                      ? `무주택기간 +2점까지 ${detail.homelessDetail.monthsToNext}개월`
                      : null,
                    detail.selfAccountDetail.monthsToNext !== null &&
                    detail.accountTotalScore < HOUSING_SCORE_MAX.account
                      ? `본인 통장 +1점까지 ${detail.selfAccountDetail.monthsToNext}개월`
                      : null,
                    detail.spouseMonthsToNext !== null &&
                    detail.accountTotalScore < HOUSING_SCORE_MAX.account
                      ? `배우자 통장 +1점까지 ${detail.spouseMonthsToNext}개월`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </p>
            )}

          <details className="more" style={{ marginTop: 14 }}>
            <summary>청약 가점제 전체 배점표 보기 (주택공급에 관한 규칙 별표 1)</summary>
            <div>
              <table className="result-table">
                <thead>
                  <tr>
                    <th scope="col">부양가족 수 (본인 제외)</th>
                    <td>배점 (최고 35점)</td>
                  </tr>
                </thead>
                <tbody>
                  {DEPENDENT_BANDS.map((d) => {
                    const isCurrent = Math.min(6, active.dependentsCount) === d.count;
                    return (
                      <tr key={d.count} className={isCurrent ? "total" : undefined}>
                        <th>{isCurrent ? <strong>{d.label}</strong> : d.label}</th>
                        <td>{d.points}점</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              <table className="result-table" style={{ marginTop: 14 }}>
                <thead>
                  <tr>
                    <th scope="col">기간 구간</th>
                    <th scope="col">무주택 (32점)</th>
                    <td>청약통장 (17점)</td>
                  </tr>
                </thead>
                <tbody>
                  <tr className={active.selfAccountBandId === 1 ? "total" : undefined}>
                    <th>6개월 미만</th>
                    <th>2점 (1년 미만)</th>
                    <td>1점</td>
                  </tr>
                  <tr className={active.selfAccountBandId === 2 ? "total" : undefined}>
                    <th>6개월 이상 ~ 1년 미만</th>
                    <th>2점 (1년 미만)</th>
                    <td>2점</td>
                  </tr>
                  {Array.from({ length: 15 }, (_, idx) => {
                    const yr = idx + 1;
                    const hBand = HOMELESS_PERIOD_BANDS[yr + 1];
                    const aBand = ACCOUNT_PERIOD_BANDS[yr + 2];
                    const highlight =
                      active.homelessBandId === hBand.id || active.selfAccountBandId === aBand.id;
                    return (
                      <tr key={yr} className={highlight ? "total" : undefined}>
                        <th>{yr === 15 ? "15년 이상 (만점)" : `${yr}년 이상 ~ ${yr + 1}년 미만`}</th>
                        <th>{hBand.points}점</th>
                        <td>{aBand.points}점</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              <table className="result-table" style={{ marginTop: 14 }}>
                <thead>
                  <tr>
                    <th scope="col">배우자 통장 가입기간</th>
                    <th scope="col">50% 환산 구간</th>
                    <td>합산 점수 (최대 3점)</td>
                  </tr>
                </thead>
                <tbody>
                  {SPOUSE_ACCOUNT_BANDS.map((s) => (
                    <tr key={s.value}>
                      <th>{s.label}</th>
                      <th>{s.halfEquivalent}</th>
                      <td>+{s.points}점</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>

          <ResultActions text={copySummary} />
        </div>
      )}

      <p className="tiny" style={{ marginTop: 10 }}>
        주택공급에 관한 규칙 별표 1 기준 모의계산입니다. 소형·저가주택 무주택 간주, 직계존속 60세 이상 주택 소유 예외, 부양가족 세대 분리 요건 등 세부 자격은 청약 신청 전 반드시 한국부동산원 청약홈과 해당 입주자모집공고문에서 확인하세요.
      </p>
    </div>
  );
}
