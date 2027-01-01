/**
 * 계산기 페이지의 "예시로 보기" 섹션 (slug → 예시 목록).
 * 숫자는 계산기와 같은 함수로 뽑는다. 설명을 늘리려고 넣지 말고, 실제로 헷갈리는 경우만 넣는다.
 */
import { bmi, percent, sqmToPyeong, textStats } from "@/lib/calc/life";
import { nthDay } from "@/lib/calc/dday";
import { addMonths, formatKoreanDate, parseYMD } from "@/lib/date";
import { comma } from "@/lib/format";
import { EMPTY_YEAR_END, cardDeduction, rentCredit, yearEndTax } from "@/lib/calc/year-end";
import { earlyRepaymentFee } from "@/lib/calc/early-repayment";
import { acquisitionTax } from "@/lib/calc/acquisition-tax";
import { depositToMonthly, legalCapPct } from "@/lib/calc/rent-conversion";
import { loanLimit } from "@/lib/calc/loan-limit";
import { carTax } from "@/lib/calc/car-tax";
import { fuelCost } from "@/lib/calc/fuel-cost";
import { ECC_LIST, buildVcardPayload, buildWifiPayload, generateQr } from "@/lib/calc/qr-code";
import { dependentIncome } from "@/lib/calc/dependent";
import { ordinaryWage } from "@/lib/calc/ordinary-wage";
import { unemploymentBenefit } from "@/lib/calc/unemployment";
import { earnedIncomeCredit } from "@/lib/calc/earned-income-credit";
import { medianBase100, medianThreshold } from "@/lib/calc/median-income";
import { DEFAULT_GLOBAL_TAX_INPUT, globalIncomeTax } from "@/lib/calc/global-income-tax";
import { housingScoreQuick } from "@/lib/calc/housing-score";
import { addBusinessDays, civilDeadline, monthBusinessSummary } from "@/lib/calc/business-days";
import { compareUnitPrices, formatTotalQty, formatUnitPrice } from "@/lib/calc/unit-price";
import { calculateApplianceSizing } from "@/lib/calc/aircon-size";
import { calculateMeatServing, calculateRiceBagDuration, calculateRiceServing, formatWeight } from "@/lib/calc/serving-size";
import { calculateMonthlyBill, calculateSingleAppliance } from "@/lib/calc/appliance-electricity";

export interface Example {
  title: string;
  body: string[];
  table?: { caption: string; head: string[]; rows: string[][] };
  after?: string[];
}

const py = (sqm: number) => sqmToPyeong(sqm).toFixed(1);
const SUPPLY_RATIO = 0.75;
const PRICE = 600_000_000;
const perPy = (sqm: number) => `${comma(Math.round(PRICE / sqmToPyeong(sqm) / 10_000))}만 원`;
const start = parseYMD("2027-01-01")!;
const SMS = "[안내] 12월 20일(일) 오후 2시 모임 장소가 강남역 3번 출구로 바뀌었어요. 늦으시면 연락 주세요.";
const sms = textStats(SMS);
const INTRO = "고객 문의 응답 시간을 줄이기 위해 답변 양식 12개를 만들었습니다.";
const intro = textStats(INTRO);

/** 1억 원을 빌려 mo개월 뒤 모두 갚을 때 (부과기간 3년) */
const repayFee = (ratePct: number, mo: number) => {
  const start = { y: 2026, m: 1, d: 1 };
  return earlyRepaymentFee({ amount: 100_000_000, ratePct, start, maturity: addMonths(start, 360), repay: addMonths(start, mo), periodYears: 3 });
};

/** 1,234만 원 (만 원 미만 반올림) */
const man = (n: number) => `${comma(Math.round(n / 10_000))}만 원`;
const ye = (o: Partial<typeof EMPTY_YEAR_END>) => yearEndTax({ ...EMPTY_YEAR_END, ...o });
/** 공제를 하나 추가했을 때 줄어드는 세금 (지방소득세 포함) */
const cut = (base: Partial<typeof EMPTY_YEAR_END>, add: Partial<typeof EMPTY_YEAR_END>) => (ye(base).finalTax - ye({ ...base, ...add }).finalTax) * 1.1;
const noCard = { credit: 0, debit: 0, market: 0, transit: 0, culture: 0 };
const signed = (n: number) => (n >= 0 ? `${man(n)} 환급` : `${man(-n)} 납부`);

const car = (cc: number, regYear: number, regHalf: 1 | 2 = 1) => carTax({ kind: "car", cc, loadKg: 0, taxYear: 2027, regYear, regHalf });
const inc = (o: { gross?: number; pension?: number; other?: number }) => dependentIncome({ gross: 0, pension: 0, other: 0, ...o });
const FAMILY: [string, Parameters<typeof inc>[0]][] = [
  ["어머니, 연금 월 40만", { pension: 4_800_000 }],
  ["아버지, 연금 월 50만", { pension: 6_000_000 }],
  ["자녀, 알바 급여 480만", { gross: 4_800_000 }],
  ["배우자, 급여 400만·퇴직금 150만", { gross: 4_000_000, other: 1_500_000 }],
  ["아버지, 급여 300만·연금 300만", { gross: 3_000_000, pension: 3_000_000 }],
];

const ow = (baseMonthly: number, extra: Partial<Parameters<typeof ordinaryWage>[0]> = {}) =>
  ordinaryWage({ mode: "monthly", baseMonthly, monthlyHours: 209, dailyHours: 8, workplaceSize: "5plus", year: 2026, ...extra });
const feb2027Base = parseYMD("2027-02-05")!;

const qrSample = (payload: string, ecc: "L" | "M" | "Q" | "H" = "M") => {
  const r = generateQr(payload, { ecc, border: 4 });
  if (!r.ok) throw new Error(r.error);
  return r;
};
const qrWifiSample = buildWifiPayload({ ssid: "Cafe_Guest_5G", password: "welcome2026", auth: "WPA" });
const qrVcardSample = buildVcardPayload({
  name: "홍길동",
  org: "유틸상사",
  title: "팀장",
  phone: "010-1234-5678",
  email: "hong@example.com",
});
const qrLongUrl = "https://util4u.kr/tools/qr-code/?utm_source=print&utm_medium=poster";

export const EXAMPLES: Record<string, Example[]> = {
  "business-days": [
    {
      title: "2027년 월별 영업일 수와 평일 공휴일 (연간 246영업일)",
      body: [
        "우주항공청 2027년 월력요항 기준으로 1년 365일 중 주 5일제 휴일은 119일, 실제 영업일은 246일입니다. 2026년 5월 시행된 노동절(5월 1일)과 제헌절(7월 17일)이 모두 토요일과 겹쳐 월요일 대체공휴일이 생겼습니다.",
      ],
      table: {
        caption: "2027년 주 5일제·관공서 공휴일 기준 (단위: 일)",
        head: ["월", "전체 일수", "영업일", "주말", "평일 공휴일"],
        rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((m) => {
          const r = monthBusinessSummary(2027, m);
          return [`${m}월`, `${r.totalDays}일`, `${r.businessDays}일`, `${r.weekendDays}일`, `${r.weekdayHolidayDays}일`];
        }),
      },
      after: [
        "5월(노동절 대체공휴일·어린이날·부처님오신날)과 9월(추석 연휴 3일)은 평일 공휴일이 3일씩 끼어 있어 영업일이 18~19일로 가장 적어요. 급여·정산 마감이나 프로젝트 일정을 잡을 때 월별 영업일 편차를 미리 확인하세요.",
      ],
    },
    {
      title: "연휴 직전에 신청하면 ‘N영업일 이내’와 ‘민법 N일 이내’가 크게 달라집니다",
      body: [
        "2027년 설 연휴(2월 6일 토요일~2월 9일 화요일 대체공휴일) 바로 전날인 2월 5일(금)에 배송·환불이나 서류를 접수한 사례입니다. 같은 숫자라도 ‘영업일 기준’과 ‘민법 달력 일수 기준’은 마감일이 최대 6일까지 벌어집니다.",
      ],
      table: {
        caption: "기준일 2027년 2월 5일(금) · 설 연휴 4일(2/6~2/9) 포함",
        head: ["기한", "N영업일 뒤 (주말·공휴일 제외)", "민법 N일 뒤 (말일만 익일 연장)"],
        rows: [3, 5, 7, 10].map((days) => [
          `${days}일`,
          formatKoreanDate(addBusinessDays(feb2027Base, days).target),
          formatKoreanDate(civilDeadline(feb2027Base, days).finalEnd),
        ]),
      },
      after: [
        "민법 기한은 중간에 낀 설 연휴를 그대로 날짜에 포함하고 마지막 날이 휴일일 때만 다음 평일로 미룹니다. 계약서나 공고문에 ‘영업일’ 단어가 적혀 있는지 먼저 확인하는 편이 안전해요.",
      ],
    },
  ],
  "ordinary-wage": [
    {
      title: "월 통상임금별 통상시급과 1시간 수당 단가",
      body: ["주 40시간(월 209시간), 상시 5인 이상 사업장 기준입니다. 월 통상임금에는 기본급과 매월 정기·일률적으로 받는 고정수당, 연간 정기상여금의 1/12이 포함됩니다."],
      table: {
        caption: "209시간·5인 이상 사업장 기준 (단위: 원)",
        head: ["월 통상임금", "통상시급", "1일(8시간)", "연장 1시간(1.5배)", "연장+야간 1시간(2배)"],
        rows: [2_500_000, 3_000_000, 3_500_000, 4_000_000, 5_000_000].map((m) => {
          const r = ow(m);
          return [`${comma(m / 10_000)}만 원`, comma(r.hourlyWage), comma(r.dailyWage), comma(r.unitRates.overtime), comma(r.unitRates.overtimeNight)];
        }),
      },
      after: ["정기상여금이 연 600만 원 있다면 월 통상임금이 50만 원 늘어납니다. 월 300만 원 기준으로 연장 1시간 단가가 약 3,588원 올라가니 상여금 항목을 빠뜨리지 마세요."],
    },
    {
      title: "밤 10시 이후 야근과 휴일 10시간 근무, 중복 가산 계산",
      body: [
        `월 통상임금 300만 원(통상시급 ${comma(ow(3_000_000).hourlyWage)}원) 직장인이 평일 밤 9시부터 자정까지 3시간 야근한 경우입니다. 전체 3시간이 연장근로(1.5배)이고, 그중 밤 10시~자정 2시간은 야간근로(+0.5배)와 겹칩니다. 연장수당 ${comma(ow(3_000_000, { overtimeHours: 3, nightHours: 2 }).overtimePay)}원에 야간 가산 ${comma(ow(3_000_000, { overtimeHours: 3, nightHours: 2 }).nightPay)}원이 더해져 총 ${comma(ow(3_000_000, { overtimeHours: 3, nightHours: 2 }).totalExtraPay)}원이 됩니다.`,
        `휴일에 10시간을 근무하고 마지막 2시간이 밤 10시 이후였다면 8시간 이내분(1.5배) ${comma(ow(3_000_000, { holidayWithin8Hours: 8, holidayOver8Hours: 2, nightHours: 2 }).holidayWithin8Pay)}원, 8시간 초과분(2.0배) ${comma(ow(3_000_000, { holidayWithin8Hours: 8, holidayOver8Hours: 2, nightHours: 2 }).holidayOver8Pay)}원, 야간 가산(+0.5배) ${comma(ow(3_000_000, { holidayWithin8Hours: 8, holidayOver8Hours: 2, nightHours: 2 }).nightPay)}원을 합산해 ${comma(ow(3_000_000, { holidayWithin8Hours: 8, holidayOver8Hours: 2, nightHours: 2 }).totalExtraPay)}원으로 계산돼요.`,
      ],
    },
  ],
  "early-repayment": [
    {
      title: "언제 받은 대출인지에 따라 수수료가 얼마나 다른가요?",
      body: ["1억 원을 대출받고 1년 뒤 모두 갚으면 2025년 1월 개편 전 대출은 80만~93만 원대, 개편 뒤 대출은 47만~63만 원대입니다. 우리은행 가계 부동산담보대출 요율로 계산했어요."],
      table: {
        caption: "우리은행 요율, 원금 1억 원을 1년 뒤 상환 (2026년 12월 20일 확인)",
        head: ["대출받은 때", "고정금리", "변동금리"],
        rows: ([["2025년 1월 12일까지", 1.4, 1.2], ["2025년 1월 13일부터", 0.74, 0.74], ["2025년 10월 1일부터", 0.73, 0.73], ["2026년 1월 1일부터", 0.71, 0.95]] as const).map(
          ([when, fixed, floating]) => [when, `${fixed}% · ${comma(repayFee(fixed, 12).fee)}원`, `${floating}% · ${comma(repayFee(floating, 12).fee)}원`],
        ),
      },
      after: ["은행마다 요율이 다르므로 내 약정서의 숫자를 넣어야 정확합니다. 우리은행은 2026년부터 변동금리 요율이 고정금리보다 높지만, 다른 은행은 반대일 수 있습니다."],
    },
    {
      title: "1억 원을 갚는 시점에 따라 수수료가 얼마나 줄어드나요?",
      body: ["수수료는 남은 일수에 비례해 줄고, 3년이 되는 날 0원이 됩니다. 요율 0.7%와 개편 전 수준인 1.4%를 나란히 비교했어요."],
      table: {
        caption: "부과기간 3년, 원금 1억 원 (단위: 원)",
        head: ["갚는 시점", "남은 일수", "0.7%", "1.4%"],
        rows: [0, 6, 12, 24, 30, 36].map((mo) => [
          mo === 0 ? "실행 당일" : `${mo}개월 뒤`,
          comma(repayFee(0.7, mo).remainDays),
          comma(repayFee(0.7, mo).fee),
          comma(repayFee(1.4, mo).fee),
        ]),
      },
    },
  ],
  "loan-limit": [
    {
      title: "연봉이 같아도 사는 집값에 따라 한도가 달라져요",
      body: ["서울(규제지역) 무주택자가 연소득 8천만 원, 금리 4%, 30년으로 은행에서 받는 경우예요. 집값이 낮으면 LTV가, 높으면 DSR이 한도를 정합니다."],
      table: {
        caption: "규제지역, 기존 대출 없음 (단위: 원)",
        head: ["집값", "LTV 한도", "DSR 한도", "최종 한도"],
        rows: [500_000_000, 800_000_000, 1_200_000_000, 2_000_000_000].map((p) => {
          const r = loanLimit({ price: p, region: "regulated", firstTime: false, income: 80_000_000, existingAnnual: 0, ratePct: 4, years: 30, bank: true });
          return [comma(p), comma(r.ltvLimit), comma(r.dsrLimit), comma(r.limit)];
        }),
      },
      after: ["집값이 10억 원 안팎을 넘으면 LTV가 아니라 소득(DSR)이 한도를 정해서, 집값이 더 올라도 한도는 그대로예요. 한도를 키우려면 대출 기간이나 기존 대출 상환을 조정해야 합니다."],
    },
  ],
  "acquisition-tax": [
    {
      title: "집값별로 내는 취득세는 이만큼이에요",
      body: ["전용 84㎡ 이하 1주택을 살 때 집값별 세금이에요. 6억 원을 넘으면 세율이 조금씩 올라 9억 원부터 3%가 됩니다."],
      table: {
        caption: "1주택, 전용 85㎡ 이하 (단위: 원)",
        head: ["집값", "취득세", "지방교육세", "합계"],
        rows: [400_000_000, 600_000_000, 750_000_000, 900_000_000, 1_200_000_000].map((p) => {
          const r = acquisitionTax({ price: p, houses: 1, adjusted: false, temporary: false, area: 84 });
          return [comma(p), comma(r.acquisition), comma(r.education), comma(r.total)];
        }),
      },
      after: ["같은 10억 원 집도 조정대상지역에서 2주택자가 사면 취득세만 8%인 8,000만 원이에요. 보유 주택 수와 지역을 먼저 확인하세요."],
    },
  ],
  "rent-conversion": [
    {
      title: "보증금을 줄이면 월세는 이만큼이에요",
      body: ["법정 상한 전환율로 보증금을 줄였을 때 받을 수 있는 월세 최대치예요. 상한을 넘기면 초과분을 돌려받을 수 있습니다."],
      table: {
        caption: `전환율 ${legalCapPct()}% 기준 (단위: 원)`,
        head: ["줄이는 보증금", "월세 상한"],
        rows: [50_000_000, 100_000_000, 200_000_000, 300_000_000].map((d) => [comma(d), comma(depositToMonthly(d, legalCapPct()))]),
      },
      after: ["기준금리가 오르면 상한도 같이 올라갑니다. 다만 이미 맺은 계약의 월세가 자동으로 오르지는 않아요."],
    },
  ],
  "fuel-cost": [
    {
      title: "월 1,000km 타면 이만큼 들어요",
      body: ["휘발유 1,834원/L, 경유 1,824원/L, 전기차 공공 급속 347.2원/kWh를 기준으로 계산했습니다."],
      table: {
        caption: "월 1,000km 주행 기준 (단위: 원)",
        head: ["차종", "연비·전비", "월 비용", "1km당"],
        rows: [
          ["휘발유차", "12km/L", fuelCost({ monthlyKm: 1000, efficiency: 12, unitPrice: 1834 })],
          ["경유차", "14km/L", fuelCost({ monthlyKm: 1000, efficiency: 14, unitPrice: 1824 })],
          ["전기차", "5km/kWh", fuelCost({ monthlyKm: 1000, efficiency: 5, unitPrice: 347.2 })],
        ].map(([n, e, r]) => [n as string, e as string, comma((r as ReturnType<typeof fuelCost>).monthly), comma((r as ReturnType<typeof fuelCost>).perKm)]),
      },
      after: ["집 완속 충전은 단가가 더 낮을 수 있어요. 실제 단가를 넣어 다시 계산해 보세요."],
    },
  ],
  "qr-code": [
    {
      title: "오류 복원율(L·M·Q·H)별 복구 범위와 코드 밀도 차이",
      body: [
        "ISO/IEC 18004 표준은 4단계 오류 복원율을 제공합니다. 복원율을 높이면 긁힘·오염에 강해지지만, 같은 링크를 담아도 격자(버전)가 더 촘촘해집니다.",
      ],
      table: {
        caption: `같은 URL(${qrLongUrl.length}자) 기준 비교`,
        head: ["복원율", "손상 복구", "최대 용량", "버전·격자"],
        rows: ECC_LIST.map((s) => {
          const r = qrSample(qrLongUrl, s.level);
          return [`${s.level}`, `약 ${s.recoveryPct}%`, `${comma(s.maxBytes)}바이트`, `V${r.version} (${r.moduleCount}×${r.moduleCount})`];
        }),
      },
      after: [
        "명함이나 포스터 같은 일반 인쇄물은 기본값 M(약 15%)으로 충분합니다. 야외 표지판처럼 오염 가능성이 클 때만 Q나 H로 올리세요.",
      ],
    },
    {
      title: "용도별 QR코드 크기와 권장 최소 인쇄 크기",
      body: [
        "같은 오류 복원율 M 단계라도 링크보다 명함(vCard)처럼 항목이 많은 정보가 격자 칸 수가 크게 늘어납니다. 인쇄할 때는 격자가 촘촘할수록 출력 크기를 넉넉하게 잡아야 해요.",
      ],
      table: {
        caption: "오류 복원율 M · 여백 4칸 기준 (실제 생성 결과)",
        head: ["용도", "용량", "버전·격자", "권장 인쇄 크기"],
        rows: (
          [
            ["짧은 웹 주소 (util4u.kr)", "https://util4u.kr"],
            ["매장 손님용 와이파이", qrWifiSample],
            ["명함 연락처 (vCard 5항목)", qrVcardSample],
          ] as const
        ).map(([label, sample]) => {
          const r = qrSample(sample, "M");
          return [label, `${r.byteLength}바이트`, `V${r.version} (${r.moduleCount}×${r.moduleCount})`, `${r.minPrintMm}mm 이상`];
        }),
      },
      after: [
        "명함에 넣는 vCard QR코드는 직함·회사·웹사이트를 모두 넣으면 3cm 이상 키워야 안정적으로 읽힙니다. 작은 공간에 인쇄할 때는 이름과 전화번호 등 핵심 항목만 남기는 편이 좋아요.",
      ],
    },
  ],
  "car-tax": [
    {
      title: "같은 차도 해마다 세금이 줄어요",
      body: ["1,998cc 승용차를 상반기에 등록했을 때 2027년에 내는 세금이에요. 처음 2년은 그대로고, 3년째부터 5%씩 빠져요."],
      table: {
        caption: "1,998cc, 지방교육세 포함 (단위: 원)",
        head: ["처음 등록한 해", "할인", "1년 세금", "1월에 내면"],
        rows: [2026, 2025, 2023, 2021, 2018, 2016, 2010].map((y) => {
          const r = car(1998, y);
          return [`${y}년`, `${Math.round(r.first.cut * 100)}%`, comma(r.total), comma(r.prepay[0].yearTotal)];
        }),
      },
      after: ["12년째부터는 더 줄지 않아요. 2016년에 등록한 차와 2010년에 등록한 차의 세금이 같은 이유예요."],
    },
    {
      title: "배기량 1cc 차이로 세금이 껑충 뛰기도 해요",
      body: [`cc당 세액은 배기량 전체에 곱해요. 1,600cc 새 차는 1년에 ${comma(car(1600, 2026).total)}원인데 1,601cc라면 ${comma(car(1601, 2026).total)}원이에요. 중고차를 고를 때 1,600cc 안팎이라면 등록증의 배기량을 꼭 확인하세요.`],
    },
    {
      title: "1월에 내는 것과 은행에 넣어 두는 것",
      body: [
        `2021년 상반기에 등록한 1,998cc 차라면 1월에 ${comma(car(1998, 2021).prepay[0].yearTotal)}원을 내고 ${comma(car(1998, 2021).prepay[0].saved)}원을 아껴요. 어차피 절반은 6월에, 나머지는 12월에 낼 돈이라 실제로 미리 내는 기간은 평균 8개월 정도예요.`,
        "그래서 같은 돈을 그 기간 동안 예금에 넣었을 때의 이자보다 연납 할인이 큰 경우가 많아요. 다만 카드 할부 수수료를 내면서까지 연납하면 아끼는 금액보다 수수료가 더 클 수 있어요.",
      ],
    },
  ],
  "dependent-check": [
    {
      title: "소득이 조금 있는 가족, 되는 경우와 안 되는 경우",
      body: ["받은 돈이 아니라 공제나 경비를 뺀 소득금액으로 봐요. 연금은 국민연금 중 세금을 매기는 금액이고, 나이와 함께 사는 조건은 모두 맞는다고 가정했어요."],
      table: {
        caption: "2026년 귀속, 소득 조건만 판정 (단위: 원)",
        head: ["가족과 소득", "소득금액", "결과"],
        rows: FAMILY.map(([name, o]) => {
          const r = inc(o);
          return [name, comma(r.total), r.ok ? "가능" : "안 됨"];
        }),
      },
      after: ["급여 480만 원인 자녀는 소득금액이 100만 원을 넘지만 급여만 있어서 총급여 500만 원 기준을 쓰기 때문에 가능해요. 급여 400만 원인 배우자는 퇴직금이 함께 있어서 이 기준을 쓸 수 없고, 합계가 100만 원을 넘어서 안 돼요."],
    },
    {
      title: "부모님 한 분을 올리면 세금이 얼마나 줄까요",
      body: ["다른 공제 없이 본인만 있던 직장인이 부모님 한 분을 추가했을 때예요. 70세 이상이면 100만 원을 더 빼요."],
      table: {
        caption: "지방소득세 포함, 2026년 귀속 (단위: 원)",
        head: ["내 총급여", "60~69세 부모님", "70세 이상 부모님"],
        rows: [30, 40, 50, 70, 90].map((m) => {
          const gross = m * 1_000_000;
          return [`${comma(m * 100)}만 원`, comma(Math.floor(cut({ gross }, { otherDependents: 1 }))), comma(Math.floor(cut({ gross }, { otherDependents: 1, seniors: 1 })))];
        }),
      },
      after: ["세율이 높을수록 많이 줄어요. 형제가 함께 부모님을 모신다면 세율이 높은 사람이 공제받는 편이 가족 전체로는 유리해요."],
    },
  ],
  "year-end-tax": [
    {
      title: "같은 총급여라도 공제에 따라 이만큼 달라져요",
      body: ["카드는 총급여의 45%를 신용카드와 체크카드로 절반씩 썼다고 봤어요. 월급에서 뗀 세금은 간이세액표로 추정했고 지방소득세까지 더한 금액이에요."],
      table: {
        caption: "본인 1명, 2026년 귀속 예상 결과",
        head: ["총급여", "공제 없음", "카드만", "카드 + 연금저축 300만"],
        rows: [30, 40, 50, 60, 70].map((m) => {
          const gross = m * 1_000_000;
          const card = { ...noCard, credit: gross * 0.225, debit: gross * 0.225 };
          return [`${comma(m * 100)}만 원`, signed(ye({ gross }).refund), signed(ye({ gross, card }).refund), signed(ye({ gross, card, pensionSavings: 3_000_000 }).refund)];
        }),
      },
      after: ["매달 세금을 간이세액표대로 냈다면, 공제받을 지출이 거의 없는 1인 가구는 오히려 더 내는 경우가 많아요."],
    },
    {
      title: "공제 하나가 줄여 주는 세금",
      body: ["총급여 5,000만 원인 직장인이 공제를 하나씩 추가했을 때 실제로 줄어드는 세금이에요. 소득공제는 세율만큼, 세액공제는 그 금액이 그대로 줄어요."],
      table: {
        caption: "총급여 5,000만 원, 본인 1명 기준 (지방소득세 포함)",
        head: ["추가한 공제", "줄어드는 세금"],
        rows: ([
          ["부모님 1명 기본공제", { otherDependents: 1 }],
          ["체크카드로 2,000만 원 사용", { card: { ...noCard, debit: 20_000_000 } }],
          ["연금저축 600만 원", { pensionSavings: 6_000_000 }],
          ["월세 50만 원씩 12개월", { rent: 6_000_000 }],
          ["보장성 보험료 100만 원", { insurance: 1_000_000 }],
          ["본인 의료비 200만 원", { medicalOwn: 2_000_000 }],
          ["고향사랑기부금 10만 원", { hometown: 100_000 }],
        ] as [string, Partial<typeof EMPTY_YEAR_END>][]).map(([label, add]) => [label, `${comma(Math.floor(cut({ gross: 50_000_000 }, add)))}원`]),
      },
      after: ["의료비는 총급여의 3%(150만 원)를 넘긴 50만 원만 공제돼서, 200만 원을 써도 줄어드는 세금이 작아요."],
    },
  ],
  "card-deduction": [
    {
      title: "총급여별로 한도를 채우는 데 필요한 사용액",
      body: ["신용카드로 총급여의 25%를 채우고, 나머지를 모두 체크카드나 현금영수증으로 쓴 경우예요. 자녀가 없을 때를 기준으로 했어요."],
      table: {
        caption: "기본한도를 꽉 채우는 1년 사용액",
        head: ["총급여", "25% 기준", "필요한 체크카드", "합계", "공제 한도"],
        rows: [30, 40, 50, 70, 80].map((m) => {
          const gross = m * 1_000_000;
          const { threshold, limit } = cardDeduction({ ...noCard, gross, children: 0 });
          const need = limit / 0.3;
          return [`${comma(m * 100)}만 원`, man(threshold), man(need), man(threshold + need), man(limit)];
        }),
      },
      after: ["한도를 채웠다면 카드를 더 써도 기본공제는 늘지 않아요. 전통시장, 대중교통, 문화비만 추가한도로 더 받아요."],
    },
    {
      title: "2,000만 원을 어떻게 나눠 썼는지에 따른 차이",
      body: ["총급여 4,000만 원인 사람이 똑같이 2,000만 원을 썼을 때예요. 신용카드 1,000만 원은 25%를 채우는 데 쓰이니 그 이상을 체크카드로 바꾸는 게 핵심이에요."],
      table: {
        caption: "총급여 4,000만 원, 사용액 2,000만 원",
        head: ["신용카드", "체크카드", "소득공제액"],
        rows: [20, 15, 10, 5, 0].map((c) => {
          const r = cardDeduction({ ...noCard, gross: 40_000_000, children: 0, credit: c * 1_000_000, debit: (20 - c) * 1_000_000 });
          return [c ? `${comma(c * 100)}만 원` : "0원", c < 20 ? `${comma((20 - c) * 100)}만 원` : "0원", man(r.deduction)];
        }),
      },
      after: ["신용카드를 1,000만 원보다 적게 써도 공제액은 같아요. 25%까지는 혜택이 좋은 신용카드를 써도 손해가 없다는 뜻이에요."],
    },
  ],
  "rent-credit": [
    {
      title: "월세별 세액공제액",
      body: ["12개월 내내 월세를 낸 경우예요. 지방소득세는 세액공제액의 10%만큼 더 줄어요."],
      table: {
        caption: "2026년에 낸 월세 기준",
        head: ["월세", "1년 월세", "총급여 5,500만 이하", "5,500만~8,000만"],
        rows: [40, 50, 60, 70, 80, 90].map((w) => {
          const y = w * 120_000;
          return [`${w}만 원`, `${comma(w * 12)}만 원`, `${comma(rentCredit(50_000_000, y).credit)}원`, `${comma(rentCredit(60_000_000, y).credit)}원`];
        }),
      },
      after: ["월세가 약 83만 원을 넘으면 1년 합계가 1,000만 원 한도를 넘어서 공제액이 더 늘지 않아요."],
    },
    {
      title: "총급여가 낮으면 다 돌려받지 못할 수 있어요",
      body: ["월세 60만 원을 12개월 냈을 때, 계산된 공제액과 실제로 줄어드는 소득세를 비교했어요. 본인 기본공제와 4대보험만 있는 경우예요."],
      table: {
        caption: "월세 60만 원 × 12개월",
        head: ["총급여", "계산된 공제액", "줄어드는 소득세"],
        rows: [20, 24, 28, 32, 40].map((m) => {
          const gross = m * 1_000_000;
          return [`${comma(m * 100)}만 원`, `${comma(rentCredit(gross, 7_200_000).credit)}원`, `${comma(ye({ gross }).finalTax - ye({ gross, rent: 7_200_000 }).finalTax)}원`];
        }),
      },
      after: ["세액공제는 낼 세금까지만 줄여 줘요. 총급여가 낮다면 월세 공제만으로 세금이 0원이 될 수 있으니, 연금저축처럼 돈을 묶어 두는 공제를 더 채우기 전에 남은 세금을 먼저 확인하세요."],
    },
  ],
  area: [
    {
      title: "아파트 면적별 평수",
      body: ["등기부와 계약서에는 전용면적이 ㎡로 적혀요. 공급면적은 단지마다 달라서, 전용률이 75%라고 가정하고 계산했어요."],
      table: {
        caption: "공급면적은 전용면적 ÷ 0.75로 추정한 값",
        head: ["전용면적", "전용 평수", "공급면적(추정)", "공급 평수"],
        rows: [39, 49, 59, 74, 84, 101, 114].map((s) => [`${s}㎡`, `${py(s)}평`, `${(s / SUPPLY_RATIO).toFixed(1)}㎡`, `${py(s / SUPPLY_RATIO)}평`]),
      },
      after: ["실제 공급면적은 분양공고나 건축물대장에서 확인하세요. 오피스텔은 주차장까지 더한 계약면적으로 광고하는 경우가 많아서, 같은 평형이라도 실제로 쓰는 공간이 아파트보다 좁을 수 있어요."],
    },
    {
      title: "평당 가격은 어떤 면적으로 나눴는지 확인하세요",
      body: [
        `전용 84㎡, 공급 112㎡인 아파트가 6억 원이라면 공급면적 기준 평당 ${perPy(112)}, 전용면적 기준 평당 ${perPy(84)}이에요. 같은 집인데 숫자가 크게 달라져요.`,
        "두 집의 평당 가격을 비교할 때는 한쪽은 공급, 다른 쪽은 전용으로 계산한 숫자가 아닌지 먼저 보세요. 아파트와 오피스텔을 비교할 때 특히 실수하기 쉬워요.",
      ],
    },
  ],
  percent: [
    {
      title: "떨어진 만큼 올라도 원래 값이 되지 않아요",
      body: ["10만 원이 20% 떨어지면 8만 원이에요. 여기서 20% 오르면 9만 6,000원이고, 10만 원이 되려면 25%가 올라야 해요. 많이 떨어질수록 되돌아가는 데 필요한 상승률이 빠르게 커져요."],
      table: {
        caption: "100,000원에서 떨어진 뒤 원래 값으로 돌아오려면",
        head: ["하락률", "남은 금액", "필요한 상승률"],
        rows: [10, 20, 30, 50, 70].map((d) => {
          const left = percent.down(100_000, d);
          return [`−${d}%`, `${comma(Math.round(left))}원`, `+${percent.change(left, 100_000).toFixed(1)}%`];
        }),
      },
    },
    {
      title: "30% 할인에 10% 추가 할인은 40%가 아니에요",
      body: [
        `5만 원짜리를 30% 할인하면 ${comma(percent.down(50_000, 30))}원, 여기서 10%를 더 할인하면 ${comma(percent.down(percent.down(50_000, 30), 10))}원이에요. 전체 할인율은 37%예요. 두 번째 할인은 이미 내려간 값에 적용되기 때문이에요.`,
        "할인 순서를 바꿔도 결과는 같아요. 다만 정해진 금액을 빼 주는 쿠폰이 섞이면 순서에 따라 달라져요. 5만 원에서 5,000원 쿠폰을 먼저 쓰고 30%를 할인하면 31,500원, 30%를 먼저 할인하고 쿠폰을 쓰면 30,000원이에요.",
      ],
    },
    {
      title: "퍼센트와 퍼센트포인트",
      body: [`대출금리가 4%에서 5%로 오르면 1%포인트 올랐다고 해요. 비율로는 ${percent.change(4, 5)}% 오른 거라, 1억 원을 빌렸다면 1년 이자가 400만 원에서 500만 원으로 늘어요. 뉴스에서 어느 쪽으로 말하는지에 따라 느낌이 크게 다르니 원래 숫자를 함께 보세요.`],
    },
  ],
  "char-count": [
    {
      title: "같은 글도 세는 방법에 따라 숫자가 달라요",
      body: [`“${INTRO}” 이 한 문장을 여러 방법으로 세어 봤어요.`],
      table: {
        caption: "세는 방법별 결과",
        head: ["방법", "결과"],
        rows: [
          ["공백 포함", `${intro.withSpaces}자`],
          ["공백 제외", `${intro.withoutSpaces}자`],
          ["바이트 (한글 2)", `${intro.bytesKorean2}바이트`],
          ["바이트 (UTF-8)", `${intro.bytesUtf8}바이트`],
        ],
      },
      after: ["지원서에 “1,000바이트 이내”라고 적혀 있으면 한글을 2바이트로 세는지 3바이트로 세는지에 따라 쓸 수 있는 글자가 약 500자와 약 330자로 달라져요. 안내가 없다면 입력창에 한글 한 글자를 넣어 숫자가 얼마나 늘어나는지 보면 바로 알 수 있어요."],
    },
    {
      title: "문자 한 통에 들어갈까요?",
      body: [
        `“${SMS}” 이 안내 문자는 ${sms.withSpaces}자, ${sms.bytesKorean2}바이트예요. 단문 한도인 90바이트를 ${sms.bytesKorean2 > 90 ? "넘어서 장문으로 보내져요" : "넘지 않아 단문으로 보낼 수 있어요"}.`,
        "숫자, 영어, 띄어쓰기는 1바이트라서 한글보다 자리를 적게 차지해요. 단체 문자 서비스는 단문과 장문의 요금이 다른 경우가 많으니, 조금만 넘는다면 문장을 줄여 보세요.",
      ],
    },
    {
      title: "문서 프로그램과 숫자가 다를 때",
      body: ["줄바꿈을 글자로 세는지가 다르면 문단 수만큼 차이가 날 수 있어요. 이 계산기는 공백 포함 값에 줄바꿈도 한 글자로 넣어요. 제출할 곳의 입력창에서 보이는 숫자가 최종 기준이니, 한도에 딱 맞추기보다 10자 정도 여유를 두는 게 안전해요."],
    },
  ],
  dday: [
    {
      title: "첫날을 세는지에 따라 하루가 달라져요",
      body: ["2027년 1월 1일에 시작했다면 100일은 언제일까요? 기념일은 보통 첫날을 1일째로 세고, 기간은 다음 날부터 세요."],
      table: {
        caption: "시작일 2027년 1월 1일",
        head: ["기간", "첫날을 1일째로", "다음 날부터"],
        rows: [50, 100, 200, 365, 500, 1000].map((n) => [`${comma(n)}일`, formatKoreanDate(nthDay(start, n, true)), formatKoreanDate(nthDay(start, n, false))]),
      },
    },
    {
      title: "계약이나 신청 기한은 다음 날부터 세요",
      body: [
        "“받은 날부터 14일 이내”처럼 날짜로 정한 기한은 원칙적으로 첫날을 세지 않아요(민법 제157조). 1월 5일에 받았다면 1월 6일이 1일째라서 1월 19일까지예요. 이럴 때는 계산기에서 ‘시작일 포함’을 끄고 계산하세요.",
        "마지막 날이 토요일이나 공휴일이면 그다음 날까지로 늘어나요(민법 제161조). 다만 법이나 계약에서 따로 정한 경우도 있으니, 중요한 신청은 안내문에 적힌 날짜를 먼저 확인하세요.",
      ],
    },
  ],
  vat: [
    {
      title: "합계에서 10%를 빼면 틀려요",
      body: ["부가세가 포함된 11만 원에서 공급가액을 구하려고 10%를 빼면 9만 9,000원이 나와요. 맞는 값은 10만 원이에요. 부가세는 합계의 10%가 아니라 공급가액의 10%이기 때문이에요."],
      table: {
        caption: "부가세 포함 금액에서 공급가액 구하기 (단위: 원)",
        head: ["합계", "×0.9 (잘못된 계산)", "÷1.1 (맞는 계산)", "차이"],
        rows: [110_000, 550_000, 1_100_000, 3_300_000, 11_000_000].map((t) => {
          const right = t - Math.floor(t / 11);
          const wrong = Math.round(t * 0.9);
          return [comma(t), comma(wrong), comma(right), comma(right - wrong)];
        }),
      },
    },
    {
      title: "견적서에 ‘부가세 별도’가 있는지 보세요",
      body: [
        "견적 300만 원에 부가세가 별도라면 실제로 내는 돈은 330만 원이에요. 다른 업체의 견적 320만 원이 부가세 포함이라면 이쪽이 10만 원 더 저렴해요. 견적을 비교할 때는 모두 포함 금액으로 맞추세요.",
        "사업자가 사업에 쓰려고 산 것은 낸 부가세를 신고할 때 공제받을 수 있는 경우가 많아요. 그래서 사업자끼리는 별도 금액으로, 일반 소비자는 포함 금액으로 보는 게 실제 부담에 가까워요.",
      ],
    },
    {
      title: "모든 물건에 부가세가 붙지는 않아요",
      body: ["가공하지 않은 쌀, 채소, 고기 같은 식품과 병원 진료, 도서, 시내버스 요금 등은 부가세가 면제돼요. 마트 영수증에 과세 금액과 면세 금액이 나뉘어 있는 이유예요. 이때는 전체 금액이 아니라 과세 금액만 11로 나눠야 부가세가 맞아요."],
    },
  ],
  bmi: [
    {
      title: "키별 정상 체중 범위",
      body: ["한국 기준 정상 범위인 BMI 18.5~22.9에 해당하는 몸무게예요. 25 이상이면 비만으로 봐요."],
      table: {
        caption: "성인 기준 (단위: kg)",
        head: ["키", "정상 범위", "비만 시작"],
        rows: [150, 155, 160, 165, 170, 175, 180, 185].map((h) => {
          const r = bmi(h, 60)!;
          return [`${h}cm`, `${r.normalMin.toFixed(1)}~${r.normalMax.toFixed(1)}`, (25 * (h / 100) ** 2).toFixed(1)];
        }),
      },
    },
    {
      title: "BMI로 판단하기 어려운 경우",
      body: [
        "아이와 청소년은 성장 중이라 성인 기준을 쓰지 않고, 같은 나이와 성별의 성장도표와 비교해요. 임신 중에도 이 계산기의 범위를 그대로 적용하지 않아요.",
        "키 175cm에 80kg이면 BMI가 26.1이라 1단계 비만으로 나와요. 하지만 근육량이 많은 사람과 뱃살이 많은 사람의 건강 상태는 다를 수 있어요. 허리둘레나 혈압, 혈당을 함께 보고, 걱정되는 점이 있으면 의료진과 상의하세요.",
      ],
    },
  ],
  "korean-age": [
    {
      title: "상황마다 쓰는 나이가 달라요",
      body: ["대부분은 만 나이지만, 같은 해에 태어난 사람을 한꺼번에 보는 제도는 연 나이를 써요."],
      table: {
        caption: "자주 찾는 나이 기준",
        head: ["상황", "기준"],
        rows: [
          ["투표", "선거일에 만 18세 이상"],
          ["술·담배 구매", "만 19세가 되는 해의 1월 1일부터"],
          ["병역판정검사", "19세가 되는 해 (연 나이)"],
          ["보통 운전면허", "만 18세 이상"],
          ["초등학교 입학", "만 6세가 된 해의 다음 해 3월"],
          ["기초연금", "만 65세 이상 (소득 조건 별도)"],
        ],
      },
    },
    {
      title: "2008년생이 2027년에 겪는 일",
      body: [
        "2008년 9월 10일생을 예로 들어 볼게요. 2027년 1월 1일에 만 나이는 18세지만 연 나이는 19세예요. 그래서 술과 담배는 1월 1일부터 살 수 있어요.",
        "반면 민법에서 성년은 만 19세라서, 부모 동의 없이 혼자 계약하는 건 생일인 9월 10일부터 자유로워져요. 휴대폰 개통이나 월세 계약이 여기에 해당해요.",
      ],
    },
  ],
  unemployment: [
    {
      title: "2026년 vs 2027년 월급별 1일 구직급여와 총 수령액 비교",
      body: [
        "1일 8시간 근무·고용보험 가입기간 3~5년(만 50세 미만 180일) 기준으로 월급별 예상 수령액을 비교했습니다. 2026년에는 월 330만 원 이하가 하한액(66,048원), 월 341만 원 이상이 상한액(68,100원) 구간에 해당합니다.",
      ],
      table: {
        caption: "주 40시간(1일 8시간)·가입 3~5년·50세 미만(180일) 기준",
        head: ["퇴직 전 월급", "2026년 1일", "2026년 총액", "2027년 1일", "2027년 총액"],
        rows: [2_500_000, 3_350_000, 4_000_000].map((w) => {
          const r26 = unemploymentBenefit({ year: 2026, ageGroup: "under50", tenure: "3to5", monthlyWage: w, periodDays: 90, dailyHours: 8 });
          const r27 = unemploymentBenefit({ year: 2027, ageGroup: "under50", tenure: "3to5", monthlyWage: w, periodDays: 90, dailyHours: 8 });
          return [
            `${comma(w / 10_000)}만 원`,
            `${comma(r26.dailyBenefit)}원`,
            `${comma(r26.totalBenefit)}원`,
            `${comma(r27.dailyBenefit)}원`,
            `${comma(r27.totalBenefit)}원`,
          ];
        }),
      },
      after: [
        "2027년에는 최저임금(10,700원) 연동 하한액이 68,480원으로 올라 현행 시행령 상한액(68,100원)을 넘습니다. 법 제46조 제2항에 따라 하한액이 우선 적용되므로 8시간 근로자는 월급과 무관하게 1일 68,480원이 산출되며, 상한액 연동 시행령이 공포되면 고임금 구간 금액이 상향될 수 있어요.",
      ],
    },
    {
      title: "1일 4시간·6시간 단시간 근로자의 하한액 차이",
      body: [
        "단시간 근로자는 8시간 기준 하한액을 그대로 받지 않고, 근로계약서상 1일 소정근로시간에 비례해 하한액이 정해집니다. 2023년 12월 개정으로 3시간 이하를 4시간으로 쳐주던 규정도 폐지되어 실제 계약 시간만큼만 적용됩니다.",
      ],
      table: {
        caption: "2026·2027년 1일 소정근로시간별 하한액 비교 (120일 기준)",
        head: ["1일 소정근로시간", "2026년 1일 하한", "2026년 120일", "2027년 1일 하한", "2027년 120일"],
        rows: [4, 6, 8].map((h) => {
          const r26 = unemploymentBenefit({ year: 2026, ageGroup: "under50", tenure: "under1", monthlyWage: 1_000_000, dailyHours: h });
          const r27 = unemploymentBenefit({ year: 2027, ageGroup: "under50", tenure: "under1", monthlyWage: 1_000_000, dailyHours: h });
          return [
            `${h}시간`,
            `${comma(r26.lowerDaily)}원`,
            `${comma(r26.lowerDaily * 120)}원`,
            `${comma(r27.lowerDaily)}원`,
            `${comma(r27.lowerDaily * 120)}원`,
          ];
        }),
      },
      after: [
        "하루 4시간 근무자는 8시간 전일제 하한액의 절반, 6시간 근무자는 75% 수준입니다. 퇴사 전 근로계약서와 이직확인서에 적힌 1일 소정근로시간이 실제 근무 형태와 일치하는지 꼭 확인하세요.",
      ],
    },
  ],
  "earned-income-credit": [
    {
      title: "2026년 귀속 vs 2027년 개정 연소득별 근로장려금 비교",
      body: [
        "재산 합계액 1억 7,000만 원 미만(감액 없음)·정기 신청 기준으로 가구 유형별 연소득에 따른 근로장려금을 비교했습니다. 2026년 12월 세법개정으로 2027년 귀속부터 소득 상한과 최대 지급액이 함께 올라갑니다.",
      ],
      table: {
        caption: "재산 1억 7,000만 원 미만 · 정기 신청 기준 (단위: 원)",
        head: ["가구 · 연소득", "2026년 귀속 (2027.5 신청)", "2027년 귀속 (개정 확대)", "차이"],
        rows: (
          [
            ["단독 · 1,500만 원", "single", 15_000_000],
            ["단독 · 2,300만 원", "single", 23_000_000],
            ["홑벌이 · 2,500만 원", "singleEarner", 25_000_000],
            ["맞벌이 · 1,750만 원", "dualEarner", 17_500_000],
            ["맞벌이 · 3,500만 원", "dualEarner", 35_000_000],
            ["맞벌이 · 4,600만 원", "dualEarner", 46_000_000],
          ] as const
        ).map(([label, household, earnedIncome]) => {
          const r26 = earnedIncomeCredit({ year: 2026, household, earnedIncome, assets: 100_000_000 });
          const r27 = earnedIncomeCredit({ year: 2027, household, earnedIncome, assets: 100_000_000 });
          const diff = r27.eitc.finalAmount - r26.eitc.finalAmount;
          return [
            label,
            r26.eitc.eligible ? `${comma(r26.eitc.finalAmount)}원` : "대상 아님",
            r27.eitc.eligible ? `${comma(r27.eitc.finalAmount)}원` : "대상 아님",
            diff > 0 ? `+${comma(diff)}원` : "0원",
          ];
        }),
      },
      after: [
        "단독 2,300만 원이나 맞벌이 4,600만 원처럼 종전 기준에서는 탈락하던 구간도 2027년 귀속부터는 수급 대상에 포함됩니다. 맞벌이 1,750만 원은 평탄구간이 1,800만 원으로 넓어져 최대액 360만 원을 그대로 받아요.",
      ],
    },
    {
      title: "부양자녀 2명 가구의 근로·자녀장려금 합산과 재산 50% 감액 차이",
      body: [
        "만 18세 미만 부양자녀가 2명인 홑벌이 가구(2026년 귀속·정기 신청·자녀세액공제 미적용 기준)의 연소득별 수령액입니다. 근로장려금 상한(3,200만 원)을 넘어도 자녀장려금은 7,000만 원 미만까지 지급됩니다.",
      ],
      table: {
        caption: "홑벌이 · 자녀 2명 · 2026년 귀속 기준 (단위: 원)",
        head: ["연소득", "근로장려금", "자녀장려금 (2명)", "재산 1.7억 미만 합계", "재산 1.7억~2.4억 합계"],
        rows: [12_000_000, 20_000_000, 30_000_000, 40_000_000, 60_000_000].map((earnedIncome) => {
          const full = earnedIncomeCredit({ year: 2026, household: "singleEarner", earnedIncome, childrenCount: 2, assets: 100_000_000 });
          const half = earnedIncomeCredit({ year: 2026, household: "singleEarner", earnedIncome, childrenCount: 2, assets: 180_000_000 });
          return [
            `${comma(earnedIncome / 10_000)}만 원`,
            full.eitc.eligible ? `${comma(full.eitc.finalAmount)}원` : "0원",
            `${comma(full.ctc.finalAmount)}원`,
            `${comma(full.totalFinal)}원`,
            `${comma(half.totalFinal)}원`,
          ];
        }),
      },
      after: [
        "재산 합계액이 1억 7,000만 원을 넘으면 근로장려금과 자녀장려금이 모두 절반으로 줄어듭니다. 부채는 차감되지 않으므로 전세보증금과 예금·차량 시가표준액을 합쳐 기준선(1억 7,000만·2억 4,000만 원)을 미리 확인하세요.",
      ],
    },
  ],
  "median-income": [
    {
      title: "2027년 1~6인 가구 기준 중위소득과 기초생활보장 4대 급여 기준표",
      body: [
        "보건복지부고시 제2026-157호에 따른 2027년 1~6인 가구 기준 중위소득 100%와 생계(32%)·의료(40%)·주거(48%)·교육(50%) 급여 선정기준입니다. 모든 금액은 월 소득인정액 상한이며 전년 대비 6.70% 인상되었습니다.",
      ],
      table: {
        caption: "2027년 기준 중위소득 및 급여별 선정기준 (월, 단위: 원)",
        head: ["가구원 수", "기준 중위소득 100%", "생계급여 (32%)", "의료급여 (40%)", "주거급여 (48%)", "교육급여 (50%)"],
        rows: [1, 2, 3, 4, 5, 6].map((sz) => [
          `${sz}인 가구`,
          `${comma(medianBase100(2027, sz))}원`,
          `${comma(medianThreshold(2027, sz, 32))}원`,
          `${comma(medianThreshold(2027, sz, 40))}원`,
          `${comma(medianThreshold(2027, sz, 48))}원`,
          `${comma(medianThreshold(2027, sz, 50))}원`,
        ]),
      },
      after: [
        "7인 가구 기준 중위소득은 10,152,665원이며, 8인 이상은 1명 늘어날 때마다 1,023,464원이 더해집니다. 생계급여는 선정기준에서 가구 소득인정액을 뺀 차액을 매월 현금으로 지급해요.",
      ],
    },
    {
      title: "2026년 vs 2027년 주요 복지 비율별 월 소득 상한 비교 (1인 · 4인 가구)",
      body: [
        "한부모가족 지원, 긴급복지, 산모·신생아 건강관리, 아이돌봄서비스 등 복지사업 공고에서 자주 쓰이는 비율(66%·75%·120%·150%·200%)의 2026년과 2027년 월 기준액을 비교했습니다.",
      ],
      table: {
        caption: "1인·4인 가구 주요 비율별 월 기준액 비교 (단위: 원)",
        head: ["비율", "1인 (2026년)", "1인 (2027년)", "4인 (2026년)", "4인 (2027년)"],
        rows: [66, 75, 100, 120, 150, 200].map((pct) => [
          `${pct}%`,
          `${comma(medianThreshold(2026, 1, pct))}원`,
          `${comma(medianThreshold(2027, 1, pct))}원`,
          `${comma(medianThreshold(2026, 4, pct))}원`,
          `${comma(medianThreshold(2027, 4, pct))}원`,
        ]),
      },
      after: [
        "2027년 4인 가구 기준 중위소득 150%는 월 1,039만 원(연 약 1억 2,474만 원)을 넘어섭니다. 2026년에 간발의 차로 탈락했던 가구라면 2027년 상향 기준에 해당하는지 다시 확인해 보세요.",
      ],
    },
  ],
  "global-income-tax": [
    {
      title: "프리랜서(940909) 연 수입별 종합소득세와 3.3% vs 2.2% 정산 비교",
      body: [
        "기타 자영업(940909, 단순경비율 4,000만 원 이하 64.1% · 초과분 49.7%) 본인 1명·표준세액공제 7만 원·전자신고 2만 원 기준입니다. 2026년 귀속(3.3% 원천징수)과 2027년 귀속(2.2% 원천징수)은 총 결정세액이 같고 5월 정산 금액만 달라집니다.",
      ],
      table: {
        caption: "단순경비율(940909) · 본인 1명 · 지방소득세 포함 (단위: 원)",
        head: ["연 수입금액", "과세표준", "총 결정세액", "2026년 (3.3%) 정산", "2027년 (2.2%) 정산"],
        rows: [20_000_000, 30_000_000, 36_000_000, 50_000_000, 70_000_000].map((rev) => {
          const r33 = globalIncomeTax({
            ...DEFAULT_GLOBAL_TAX_INPUT,
            mode: "simpleRate",
            grossRevenue: rev,
            presetCode: "940909",
            prepaidMode: "auto33",
          });
          const r22 = globalIncomeTax({
            ...DEFAULT_GLOBAL_TAX_INPUT,
            mode: "simpleRate",
            grossRevenue: rev,
            presetCode: "940909",
            prepaidMode: "auto22",
          });
          const fmt = (n: number) => (n < 0 ? `${comma(-n)} 환급` : n > 0 ? `${comma(n)} 납부` : "0원");
          return [
            `${comma(rev / 10_000)}만 원`,
            comma(r33.taxBase),
            comma(r33.totalFinalTax),
            fmt(r33.totalPayable),
            fmt(r22.totalPayable),
          ];
        }),
      },
      after: [
        "연 수입 5,000만 원 프리랜서는 2026년(3.3%) 기준으로 환급이 나오지만, 2027년(2.2%) 기준에서는 미리 뗀 세금이 55만 원 적어져 오히려 추가 납부로 전환됩니다. 2027년 이후에는 매달 실수령액이 늘어난 만큼 5월 세금 납부 자금을 따로 모아 두는 편이 안전해요.",
      ],
    },
    {
      title: "노란우산공제 · 연금저축을 추가했을 때 줄어드는 종합소득세",
      body: [
        "연 매출 7,000만 원·실제 경비 2,500만 원(사업소득금액 4,500만 원, 본인 1명)인 개인사업자가 노란우산공제(한도 500만 원)와 연금저축·IRP를 활용했을 때의 절세 효과입니다. 소득공제는 한계세율(15% + 지방세 1.5%)만큼, 연금계좌 세액공제는 15%(지방세 포함 16.5%)만큼 세금이 줄어듭니다.",
      ],
      table: {
        caption: "사업소득금액 4,500만 원 · 본인 1명 · 지방소득세 포함 (단위: 원)",
        head: ["절세 항목", "총 결정세액", "절감 세액"],
        rows: (
          [
            ["기본 공제만 적용", {}],
            ["노란우산공제 500만 원 납입", { yellowUmbrella: 5_000_000 }],
            ["연금저축 600만 원 납입", { pensionSavings: 6_000_000 }],
            ["노란우산 500만 + 연금저축·IRP 900만", { yellowUmbrella: 5_000_000, pensionSavings: 6_000_000, irp: 3_000_000 }],
          ] as [string, Partial<typeof DEFAULT_GLOBAL_TAX_INPUT>][]
        ).map(([label, extra]) => {
          const base = globalIncomeTax({
            ...DEFAULT_GLOBAL_TAX_INPUT,
            mode: "actual",
            grossRevenue: 70_000_000,
            actualExpense: 25_000_000,
            prepaidMode: "none",
          });
          const cur = globalIncomeTax({
            ...DEFAULT_GLOBAL_TAX_INPUT,
            mode: "actual",
            grossRevenue: 70_000_000,
            actualExpense: 25_000_000,
            prepaidMode: "none",
            ...extra,
          });
          const saved = base.totalFinalTax - cur.totalFinalTax;
          return [label, `${comma(cur.totalFinalTax)}원`, saved > 0 ? `−${comma(saved)}원` : "기준"];
        }),
      },
      after: [
        "사업소득금액이 4,500만 원 이하라면 연금계좌 공제율이 15%로 유지되고, 노란우산공제도 연 500만~600만 원까지 소득공제를 받을 수 있습니다. 두 제도를 함께 활용하면 지방소득세 포함 230만 원 넘게 세금을 줄일 수 있으니 연말 전에 납입 한도를 점검하세요.",
      ],
    },
  ],
  "housing-score": [
    {
      title: "가구 유형별 대표 청약 가점 예시 (1인 · 신혼 · 자녀 · 부모 동거)",
      body: [
        "부양가족 수 1명당 5점씩 크게 벌어지기 때문에 같은 무주택·통장 기간이라도 가구 구성에 따라 총점 차이가 큽니다. 기혼 가구는 배우자 청약통장 2년 이상 보유(+3점) 기준으로 비교했습니다.",
      ],
      table: {
        caption: "주택공급에 관한 규칙 별표 1 기준 (84점 만점)",
        head: ["가구 예시", "무주택", "부양가족", "청약통장 (합산)", "총점"],
        rows: (
          [
            ["만 32세 미혼 · 무주택 2년 · 통장 7년", { homelessBandId: 3, dependents: 0, accountBandId: 9, spouseAccountBand: "none" }],
            ["신혼 2인 · 무주택 5년 · 통장 8년+배우자 2년+", { homelessBandId: 6, dependents: 1, accountBandId: 10, spouseAccountBand: "2yPlus" }],
            ["3인(자녀 1) · 무주택 8년 · 통장 10년+배우자 2년+", { homelessBandId: 9, dependents: 2, accountBandId: 12, spouseAccountBand: "2yPlus" }],
            ["4인(자녀 2) · 무주택 10년 · 통장 12년+배우자 2년+", { homelessBandId: 11, dependents: 3, accountBandId: 14, spouseAccountBand: "2yPlus" }],
            ["5인(자녀 2·부모 1) · 무주택 15년+ · 통장 15년+", { homelessBandId: 16, dependents: 4, accountBandId: 17, spouseAccountBand: "2yPlus" }],
          ] as const
        ).map(([label, input]) => {
          const r = housingScoreQuick(input);
          return [
            label,
            `${r.homelessScore}점`,
            `${r.dependentsCount}명 (${r.dependentsScore}점)`,
            r.appliedSpouseBonus > 0
              ? `${r.accountTotalScore}점 (${r.selfAccountScore}+${r.appliedSpouseBonus})`
              : `${r.accountTotalScore}점`,
            `${r.totalScore}점`,
          ];
        }),
      },
      after: [
        "부양가족이 없는 1인 가구는 무주택 15년(32점)과 통장 15년(17점)을 모두 채워도 최고점이 54점입니다. 수도권 인기 단지 가점제 커트라인과 차이가 크다면 추첨제 물량(전용 85㎡ 초과 또는 비규제지역 중소형)을 함께 노리는 편이 현실적이에요.",
      ],
    },
    {
      title: "배우자 청약통장 합산 전·후 점수 변화 (최대 +3점 · 17점 상한)",
      body: [
        "본인 청약통장 가입기간에 배우자 통장 기간의 50%(1년 미만 +1점 · 1~2년 +2점 · 2년 이상 +3점)를 더했을 때의 최종 통장 점수입니다. 본인 점수가 15점 이상이면 합산 한도(17점)가 먼저 작동합니다.",
      ],
      table: {
        caption: "민영주택 일반공급 가점제 기준 (최고 17점)",
        head: ["본인 통장 가입기간", "배우자 없음", "배우자 1년 미만", "배우자 1~2년", "배우자 2년 이상"],
        rows: [
          { label: "5년 이상 ~ 6년 미만 (7점)", bandId: 7 },
          { label: "10년 이상 ~ 11년 미만 (12점)", bandId: 12 },
          { label: "13년 이상 ~ 14년 미만 (15점)", bandId: 15 },
          { label: "14년 이상 ~ 15년 미만 (16점)", bandId: 16 },
          { label: "15년 이상 (17점)", bandId: 17 },
        ].map(({ label, bandId }) => [
          label,
          `${housingScoreQuick({ homelessBandId: 0, dependents: 1, accountBandId: bandId, spouseAccountBand: "none" }).accountTotalScore}점`,
          `${housingScoreQuick({ homelessBandId: 0, dependents: 1, accountBandId: bandId, spouseAccountBand: "under1y" }).accountTotalScore}점`,
          `${housingScoreQuick({ homelessBandId: 0, dependents: 1, accountBandId: bandId, spouseAccountBand: "1to2y" }).accountTotalScore}점`,
          `${housingScoreQuick({ homelessBandId: 0, dependents: 1, accountBandId: bandId, spouseAccountBand: "2yPlus" }).accountTotalScore}점`,
        ]),
      },
      after: [
        "본인 통장이 12년 이하라면 배우자가 2년 이상 통장을 유지했을 때 +3점을 온전히 받아 청약 기간 3년을 앞당기는 효과가 있습니다. 당첨 후 계약 체결 전에 배우자 통장을 해지하면 부적격 처리되니 순위확인서 발급과 통장 유지를 꼭 챙기세요.",
      ],
    },
  ],
  "unit-price": [
    {
      title: "배송비 하나 때문에 최저가 상품이 뒤바뀌는 경우",
      body: [
        "온라인 장보기에서 흔히 겪는 상황입니다. 상품가만 비교하면 500g 5,000원 상품이 100g당 1,000원으로 1kg 11,000원 상품(1,100원)보다 싸 보이지만, 배송비 3,000원을 더하는 순간 순위가 뒤집힙니다.",
      ],
      table: {
        caption: "무게 기준 · 100g당 단위가격 비교 (배송비 제외 vs 포함)",
        head: ["상품", "판매가", "배송비", "상품가만 100g당", "실결제 100g당"],
        rows: (() => {
          const cmp = compareUnitPrices({
            dimension: "weight",
            displayBase: 100,
            items: [
              { id: "a", name: "500g 소용량", price: 5_000, shipping: 3_000, amount: 500, unit: "g", packCount: 1 },
              { id: "b", name: "1kg 대용량 (무료배송)", price: 11_000, shipping: 0, amount: 1, unit: "kg", packCount: 1 },
              { id: "c", name: "500g × 2개 (배송비 1회)", price: 10_000, shipping: 3_000, amount: 500, unit: "g", packCount: 2 },
            ],
          });
          return cmp.items.map((it) => [
            it.name,
            `${comma(it.price)}원`,
            it.shipping > 0 ? `${comma(it.shipping)}원` : "무료",
            formatUnitPrice(it.priceOnlyUnitExact),
            `${formatUnitPrice(it.unitPriceExact)}${it.isBest ? " (최저가)" : ""}`,
          ]);
        })(),
      },
      after: [
        "500g 상품을 2개 묶어 배송비를 한 번만 내더라도 실결제 100g당 1,300원이므로 무료배송 1kg 상품(1,100원)보다 비쌉니다. 온라인 쇼핑몰 화면에 적힌 단위가격은 배송비가 빠져 있으니 결제 직전 배송비·쿠폰을 꼭 함께 넣어 비교하세요.",
      ],
    },
    {
      title: "화장지는 ‘30롤’ 숫자보다 ‘총 길이(m)’와 10m당 단가를 보세요",
      body: [
        "두루마리 화장지는 같은 30롤 묶음이라도 롤당 길이가 25m·27m·30m로 제각각입니다. 산업통상자원부 「가격표시제 실시요령」 별표 2의 공식 표시단위인 10m 기준으로 비교한 예시입니다.",
      ],
      table: {
        caption: "롤 화장지 · 10m당 단위가격 비교 (무료배송 기준)",
        head: ["상품 구성", "판매가", "총 길이", "10m당 가격", "최저가 대비"],
        rows: (() => {
          const cmp = compareUnitPrices({
            dimension: "length",
            displayBase: 10,
            items: [
              { id: "a", name: "25m × 30롤", price: 15_500, amount: 25, unit: "m", packCount: 30 },
              { id: "b", name: "27m × 30롤", price: 16_900, amount: 27, unit: "m", packCount: 30 },
              { id: "c", name: "30m × 24롤", price: 13_900, amount: 30, unit: "m", packCount: 24 },
            ],
          });
          return cmp.items.map((it) => [
            it.name,
            `${comma(it.price)}원`,
            formatTotalQty(it.totalBaseQty, "length"),
            formatUnitPrice(it.unitPriceExact),
            it.isBest ? "최저가" : `+${it.diffPct.toFixed(1)}%`,
          ]);
        })(),
      },
      after: [
        "24롤 묶음이 30롤 묶음보다 롤 수는 6개 적지만 롤당 길이가 30m로 길어 10m당 단가가 가장 저렴합니다. 다만 3겹·2겹 여부나 평량(두께)에 따라 체감 사용 기간이 달라지므로 같은 겹 수 제품끼리 비교하는 편이 정확해요.",
      ],
    },
  ],
  "aircon-size": [
    {
      title: "아파트 평형별(전용 59·74·84·102㎡) 3대 가전 적정 규격 비교",
      body: [
        "남향·일반 층 아파트 기준입니다. 거실 스탠드 에어컨은 공급면적의 절반(KS C 9306 123W/㎡), 제습기는 전용면적 전체(0.232L/㎡), 공기청정기는 거실 기준 면적의 1.3배(CA 인증 표준사용면적)로 산출했습니다.",
      ],
      table: {
        caption: "일반 아파트 · 환경 보정 미적용 기준 (KS C 9306 · KS C 9317 · KACA)",
        head: ["아파트 평형", "에어컨 (냉방능력)", "제습기 (1일 필요량)", "공기청정기 (거실 1대)"],
        rows: (
          [
            ["24평 (전용 59㎡)", 59],
            ["30평 (전용 74㎡)", 74],
            ["34평 (전용 84㎡)", 84],
            ["42평 (전용 102㎡)", 102],
          ] as const
        ).map(([label, exclusiveSqm]) => {
          const r = calculateApplianceSizing({
            spaceMode: "wholeHome",
            areaBasis: "exclusive",
            areaValue: exclusiveSqm,
            areaUnit: "sqm",
            housingType: "apartment",
          });
          return [
            label,
            `${r.aircon.rangeLabel} (${comma(r.aircon.coolingWatts)}W)`,
            `${r.dehumidifier.rangeLabel} (${r.dehumidifier.requiredLiters}L)`,
            `${r.purifier.rangeLabel} (${r.purifier.requiredSqm}㎡+)`,
          ];
        }),
      },
      after: [
        "34평(전용 84㎡) 이상 아파트는 공기청정기 1대로 모든 방을 커버하기 어렵습니다. 거실에 20~25평형 1대를 두고 안방이나 아이 방에 10~12평형 1대를 추가 배치하는 편이 소음과 청정 속도 모두 유리해요.",
      ],
    },
    {
      title: "같은 34평(전용 84㎡)이라도 서향·최상층·단독주택이면 한 단계 올라갑니다",
      body: [
        "면적이 같아도 열 부하와 습기 유입 조건에 따라 필요한 용량이 크게 달라집니다. 일반 남향 아파트와 서향·최상층 아파트, 같은 전용면적의 단독주택을 나란히 비교했습니다.",
      ],
      table: {
        caption: "전용 84㎡(약 25.4평) 기준 · 주거 형태 및 환경 조건별 비교",
        head: ["주거·환경 조건", "에어컨", "제습기", "공기청정기"],
        rows: (
          [
            ["일반 남향 아파트", "apartment", {}],
            [
              "서향 + 최상층 + 빨래건조·반려동물",
              "apartment",
              { strongSunlight: true, topOrHighCeiling: true, indoorLaundryOrDamp: true, petOrQuietPurifier: true },
            ],
            ["단독주택 · 구축 빌라", "house", {}],
          ] as const
        ).map(([label, housingType, options]) => {
          const r = calculateApplianceSizing({
            spaceMode: "wholeHome",
            areaBasis: "exclusive",
            areaValue: 84,
            areaUnit: "sqm",
            housingType,
            options,
          });
          return [
            label,
            `${r.aircon.rangeLabel} (${comma(r.aircon.coolingWatts)}W)`,
            `${r.dehumidifier.rangeLabel} (${r.dehumidifier.requiredLiters}L)`,
            `${r.purifier.rangeLabel} (${r.purifier.multiplier}배)`,
          ];
        }),
      },
      after: [
        "서향과 최상층 조건이 겹치면 냉방 부하가 25% 늘어나 17평형 대신 20~23평형 스탠드 에어컨이 필요해집니다. 여름철 한낮에 에어컨을 최대로 틀어도 덜 시원한 집은 대부분 환경 부하를 빼고 평형을 맞춘 경우이므로, 설치 전 채광과 단열 상태를 먼저 반영해 보세요.",
      ],
    },
  ],
  "serving-size": [
    {
      title: "성인 4명 기준 고기 종류별 구매량과 조리 후 실중량 비교",
      body: [
        "같은 4명이라도 어떤 요리를 하느냐에 따라 사야 할 생고기 무게가 2배 이상 차이 납니다. 뼈와 지방 손질이 큰 갈비찜과 삶으면 수축하는 수육은 생고기 기준으로 넉넉히 준비해야 합니다.",
      ],
      table: {
        caption: "성인 4명 · 보통 식사량 · 곁들임 미반영 기준 (정육 1근 = 600g)",
        head: ["요리 · 고기 종류", "1인 기준", "4명 구매량", "정육 근 환산", "조리·손질 후"],
        rows: (
          [
            ["삼겹살·목살 구이", "porkBelly"],
            ["소고기 구이", "beefGrill"],
            ["갈비·갈비찜 (뼈 포함)", "galbi"],
            ["수육·보쌈", "suyuk"],
            ["불고기·제육볶음", "bulgogi"],
            ["샤브샤브·전골", "shabu"],
          ] as const
        ).map(([label, meatType]) => {
          const r = calculateMeatServing({ meatType, adults: 4, children: 0, appetite: "normal" });
          return [
            label,
            `${r.perAdultGrams}g`,
            `${formatWeight(r.totalGrams)} (${comma(r.totalGrams)}g)`,
            `${r.geun}근`,
            `약 ${comma(r.cookedGrams)}g (${r.cookedYieldPct}%)`,
          ];
        }),
      },
      after: [
        "삼겹살 1kg을 구우면 기름과 수분이 빠져 약 720g이 되고, 수육 1.2kg을 삶으면 약 860g으로 줄어듭니다. 명절 갈비찜이나 캠핑처럼 오래 먹는 자리는 식사량을 '넉넉히(×1.25)'로 올려 1근 반~2근 이상 여유 있게 준비하세요.",
      ],
    },
    {
      title: "가구 인원별 쌀 10kg·20kg 소비 기간과 한 번에 짓는 쌀 계량",
      body: [
        "식약처 1회 섭취참고량(밥 210g = 생쌀 90g)과 통계청 양곡소비량조사(1인 하루 평균 147.7g)를 적용해 가구 규모별 적정 쌀 포대 크기와 1끼 밥 짓기 계량을 비교했습니다.",
      ],
      table: {
        caption: "1끼 표준 백미(생쌀 90g) · 통계청 1인 일평균(147.7g) 소비 기간 기준",
        head: ["가구 구성", "1끼 생쌀 (종이컵)", "10kg 소비", "20kg 소비", "신선 권장 포대"],
        rows: (
          [
            ["1인 가구", 1, 0],
            ["2인 부부", 2, 0],
            ["4인 가족 (성인 2·아이 2)", 2, 2],
            ["4인 성인 가구", 4, 0],
          ] as const
        ).map(([label, adults, children]) => {
          const meal = calculateRiceServing({ adults, children, portion: "standard", cookMode: "whiteElectric" });
          const b10 = calculateRiceBagDuration({
            bagKg: 10,
            adults,
            children,
            useKostatAverage: true,
            mealsPerDay: 1.5,
            portion: "standard",
          });
          const b20 = calculateRiceBagDuration({
            bagKg: 20,
            adults,
            children,
            useKostatAverage: true,
            mealsPerDay: 1.5,
            portion: "standard",
          });
          return [
            label,
            `${comma(meal.rawRiceGrams)}g (${meal.riceCups}컵)`,
            `약 ${Math.round(b10.days)}일`,
            `약 ${Math.round(b20.days)}일`,
            `${b10.recommendedBagKg}kg 이하`,
          ];
        }),
      },
      after: [
        "1인 가구가 20kg 쌀을 사면 평균 4개월 넘게 먹게 되어 도정 후 60일을 훌쩍 넘깁니다. 1~2인 가구는 4kg~10kg 소포장을 자주 구매하고, 여름철에는 지퍼백이나 페트병에 나눠 냉장 보관하는 편이 밥맛을 지키는 데 유리해요.",
      ],
    },
  ],
  "appliance-electricity": [
    {
      title: "같은 가전(스탠드 에어컨 · 전기히터)도 기존 사용량에 따라 추가 요금이 2배 이상 벌어집니다",
      body: [
        "인버터 스탠드 에어컨(평균 900W, 하루 8시간·30일 = 216kWh, 하계)과 전기히터(1,500W, 하루 4시간·30일 = 180kWh, 동계)를 주택용 저압 가구에 추가했을 때의 실질 증가 요금입니다. 기존 사용량이 높아 누진 구간이 3단계로 넘어가면 기본요금 인상(+5,700원)까지 겹쳐 부담이 크게 커집니다.",
      ],
      table: {
        caption: "주택용 저압 · 복지할인 미적용 · 부가가치세(10%) 및 전력산업기반기금(2.7%) 포함",
        head: ["기존 월 사용량", "스탠드 에어컨 (+216kWh·하계)", "에어컨 구간 변화", "전기히터 (+180kWh·동계)", "히터 구간 변화"],
        rows: [150, 250, 350, 450].map((baseKwh) => {
          const ac = calculateSingleAppliance({
            watts: 900,
            hoursPerDay: 8,
            daysPerMonth: 30,
            baseKwh,
            voltage: "low",
            season: "summer",
          });
          const heater = calculateSingleAppliance({
            watts: 1_500,
            hoursPerDay: 4,
            daysPerMonth: 30,
            baseKwh,
            voltage: "low",
            season: "winter",
          });
          return [
            `${comma(baseKwh)}kWh`,
            `+${comma(ac.addedMonthlyCost)}원`,
            `${ac.baseBill.tierLabel} → ${ac.combinedBill.tierLabel}`,
            `+${comma(heater.addedMonthlyCost)}원`,
            `${heater.baseBill.tierLabel} → ${heater.combinedBill.tierLabel}`,
          ];
        }),
      },
      after: [
        "동계(12~2월)는 하계와 달리 누진 구간 완화(300·450kWh)가 없고 200·400kWh 기준이 그대로 적용됩니다. 기존 250~350kWh를 쓰는 가구가 전기히터를 매일 4시간씩 켜면 바로 3단계에 진입해 월 6만 원 안팎의 추가 요금이 나오므로, 난방비 절감용으로 전열기기를 고를 때 누진 구간을 먼저 확인하세요.",
      ],
    },
    {
      title: "주택용 저압(단독·빌라) vs 고압(아파트) · 하계 누진 완화 요금 차이",
      body: [
        "같은 전력량을 사용해도 계약 종별과 계절에 따라 고지서 금액이 크게 달라집니다. 2027년 1분기 한전 요금표(기후환경요금 9원 · 연료비조정단가 +5원 · 부가세 10% · 전력기금 2.7%)로 주요 사용량별 청구금액을 비교했습니다.",
      ],
      table: {
        caption: "2027년 1분기 한국전력 주택용 전기요금 기준 (복지할인 없음 · TV수신료 별도)",
        head: ["월 사용량", "저압 (기타·동계)", "저압 (하계 7~8월)", "고압 (기타·동계)", "고압 (하계 7~8월)"],
        rows: [200, 300, 400, 500, 700].map((kwh) => {
          const lo = calculateMonthlyBill({ kwh, voltage: "low", season: "other" });
          const ls = calculateMonthlyBill({ kwh, voltage: "low", season: "summer" });
          const ho = calculateMonthlyBill({ kwh, voltage: "high", season: "other" });
          const hs = calculateMonthlyBill({ kwh, voltage: "high", season: "summer" });
          return [
            `${comma(kwh)}kWh`,
            `${comma(lo.totalBill)}원`,
            `${comma(ls.totalBill)}원`,
            `${comma(ho.totalBill)}원`,
            `${comma(hs.totalBill)}원`,
          ];
        }),
      },
      after: [
        "월 500kWh를 쓰는 가구라면 하계(7~8월) 누진 완화로 저압 기준 기타계절 대비 약 2만 2천 원 이상 줄어들고, 같은 조건의 아파트(고압)는 단독·빌라(저압)보다 약 2만 1천 원 이상 저렴합니다. 5인 이상 대가족·다자녀·출산가구라면 복지할인(30%, 월 최대 16,000원)까지 꼭 챙기세요.",
      ],
    },
  ],
};
