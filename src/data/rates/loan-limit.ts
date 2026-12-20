/**
 * 주택담보대출 한도 규제 (DSR·LTV·가격별 상한)
 *
 * 근거 (2026-12-21 확인)
 * - 금융위원회 10·15 대책(2025-10-15, 정책브리핑 2025-10-17): 규제지역 LTV 40%, 수도권·규제지역 가격별 한도(2025-10-16~), 스트레스금리 3.0%
 * - 금융위원회 6·27 대책(2025-06-27): 수도권·규제지역 주담대 6억 원 상한, 생애최초 LTV 70%
 * - 은행연합회 2026년 하반기 스트레스 DSR 운영방안(2026-06-30, 적용 2026-07-01~12-31): 수도권·규제지역 3단계 100%, 지방 2단계(1.5%×50%) 유지
 * - 은행업감독규정: DSR 은행 40%, 비은행 50%
 * 2027년 운영방안이 나오면 여기만 고친다. 규제 지역 목록은 수시로 바뀌므로 화면에서 직접 고르게 한다.
 */

export type LoanRegion = "regulated" | "capital" | "local";

export const DSR_LIMIT = { bank: 0.4, nonBank: 0.5 } as const;

/** DSR 심사용 가산 스트레스 금리(%p). 지방은 1.5%p × 기본 적용비율 50% */
export const STRESS_RATE_PCT: Record<LoanRegion, number> = { regulated: 3.0, capital: 3.0, local: 0.75 };

/** LTV 한도. 규제지역 일반 40%, 그 밖 70%, 생애최초는 어디서나 70%(규제지역은 6개월 내 전입 조건) */
export const LTV: Record<LoanRegion, { normal: number; firstTime: number }> = {
  regulated: { normal: 0.4, firstTime: 0.7 },
  capital: { normal: 0.7, firstTime: 0.7 },
  local: { normal: 0.7, firstTime: 0.7 },
};

/** 수도권·규제지역 주택 구입용 주담대 가격별 상한 (시세 기준, 원). 지방은 상한 없음 */
export const PRICE_CAPS = [
  { max: 1_500_000_000, cap: 600_000_000 },
  { max: 2_500_000_000, cap: 400_000_000 },
  { max: Infinity, cap: 200_000_000 },
] as const;
