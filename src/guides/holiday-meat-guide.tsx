import Link from "next/link";
import {
  CHILD_MEAT_RATIO,
  GEUN_GRAMS,
  MEAT_TYPE_LIST,
  MEAT_TYPES,
  RICE_CUP_GRAMS,
  SIDE_DISH_DISCOUNT,
  type MeatCategoryId,
} from "@/data/rates/serving-size";
import {
  calculateMeatServing,
  calculateRiceServing,
  formatWeight,
} from "@/lib/calc/serving-size";
import type { Guide } from "./types";
import { GTable } from "./ui";

const meat = (
  meatType: MeatCategoryId,
  adults: number,
  children = 0,
  withRichSides = true,
  appetite: "light" | "normal" | "hearty" = "normal",
) => calculateMeatServing({ meatType, adults, children, appetite, withRichSides });

const rice = (adults: number, children = 0) =>
  calculateRiceServing({ adults, children, portion: "standard", cookMode: "whiteElectric" });

const round100 = (grams: number) => Math.max(100, Math.round(grams / 100) * 100);
const toGeun = (grams: number) => Math.round((grams / GEUN_GRAMS) * 10) / 10;
const wtGeun = (grams: number, geun: number) => `${formatWeight(grams)} (${geun}근)`;
const fmtSplit = (grams: number) => `${formatWeight(grams)} (${toGeun(grams)}근)`;

/** 1. 요리별 성인 1인 기준 및 조리 후 실중량 비교 */
const DISH_ROWS = MEAT_TYPE_LIST.map((spec) => {
  const solo = meat(spec.id, 1, 0, false);
  const holiday = meat(spec.id, 1, 0, true);
  const holidayPerGeun = Math.round((GEUN_GRAMS / holiday.perAdultGrams) * 10) / 10;
  return { spec, solo, holiday, holidayPerGeun };
});

const DISH_GALBI = DISH_ROWS.find((d) => d.spec.id === "galbi")!;
const DISH_SUYUK = DISH_ROWS.find((d) => d.spec.id === "suyuk")!;
const DISH_BEEF = DISH_ROWS.find((d) => d.spec.id === "beefGrill")!;
const DISH_BULGOGI = DISH_ROWS.find((d) => d.spec.id === "bulgogi")!;

/** 2. 성인 인원수별 명절 상차림(곁들임 -15% 적용) 구매표 */
const ADULT_COUNTS = [4, 6, 8, 10, 12] as const;

const ADULT_ROWS = ADULT_COUNTS.map((n) => ({
  n,
  galbi: meat("galbi", n, 0, true),
  suyuk: meat("suyuk", n, 0, true),
  beef: meat("beefGrill", n, 0, true),
  bulgogi: meat("bulgogi", n, 0, true),
  rice: rice(n, 0),
}));

const ADULT_4 = ADULT_ROWS.find((r) => r.n === 4)!;
const ADULT_8 = ADULT_ROWS.find((r) => r.n === 8)!;
const ADULT_12 = ADULT_ROWS.find((r) => r.n === 12)!;

/** 3. 어른·어린이 혼합 가족 모임별 실전 구매표 */
const FAMILY_GROUPS = [
  { label: "소규모 4명 (어른 2 · 아이 2)", adults: 2, children: 2 },
  { label: "양가 모임 6명 (어른 4 · 아이 2)", adults: 4, children: 2 },
  { label: "대표 명절 8명 (어른 6 · 아이 2)", adults: 6, children: 2 },
  { label: "대가족 10명 (어른 7 · 아이 3)", adults: 7, children: 3 },
  { label: "큰집 모임 12명 (어른 9 · 아이 3)", adults: 9, children: 3 },
] as const;

const FAMILY_ROWS = FAMILY_GROUPS.map((g) => ({
  ...g,
  galbi: meat("galbi", g.adults, g.children, true),
  suyuk: meat("suyuk", g.adults, g.children, true),
  bulgogi: meat("bulgogi", g.adults, g.children, true),
  beefSolo: meat("beefGrill", g.adults, g.children, false),
  rice: rice(g.adults, g.children),
}));

const FAMILY_8 = FAMILY_ROWS[2];
const FAMILY_8_GALBI_SOLO = meat("galbi", 6, 2, false);

/** 4. 명절 2가지 고기 메뉴 동시 상차림 6:4 배분표 (전·나물 곁들임 1끼 기준) */
const COMBO_ROWS = FAMILY_GROUPS.map((g) => {
  const galbiFull = meat("galbi", g.adults, g.children, true).totalGrams;
  const bulgogiFull = meat("bulgogi", g.adults, g.children, true).totalGrams;
  const suyukFull = meat("suyuk", g.adults, g.children, true).totalGrams;
  const beefFull = meat("beefGrill", g.adults, g.children, true).totalGrams;

  const comboAGalbi = round100(galbiFull * 0.6);
  const comboABulgogi = round100(bulgogiFull * 0.4);
  const comboBSu = round100(suyukFull * 0.6);
  const comboBBeef = round100(beefFull * 0.4);

  return {
    label: g.label,
    comboAGalbi,
    comboABulgogi,
    comboATotal: comboAGalbi + comboABulgogi,
    comboBSu,
    comboBBeef,
    comboBTotal: comboBSu + comboBBeef,
  };
});

const COMBO_8 = COMBO_ROWS[2];

/** 5. 선물세트 1.8kg(3근) 기준 인원 환산 (FAQ·본문용) */
const GIFT_GRAMS = 1800;
const GIFT_BEEF_HOLIDAY = Math.round((GIFT_GRAMS / DISH_BEEF.holiday.perAdultGrams) * 10) / 10;
const GIFT_BEEF_SOLO = Math.round((GIFT_GRAMS / DISH_BEEF.solo.perAdultGrams) * 10) / 10;
const GIFT_GALBI_HOLIDAY = Math.round((GIFT_GRAMS / DISH_GALBI.holiday.perAdultGrams) * 10) / 10;

const SIDE_DISCOUNT_PCT = Math.round((1 - SIDE_DISH_DISCOUNT) * 100);
const CHILD_PCT = Math.round(CHILD_MEAT_RATIO * 100);

function Body() {
  return (
    <>
      <h2>명절 요리별 성인 1인 생고기 기준과 조리 후 실중량</h2>
      <p>
        명절 고기 구매량은 요리 방식과 뼈·수분 감량에 따라 성인 1인당 생고기 무게가 두 배 가까이 차이 납니다. 뼈와 지방 손질이 많은 <strong>갈비찜</strong>은 일반 식사 기준 성인 1인 <strong>{DISH_GALBI.solo.perAdultGrams}g</strong>(명절 상차림 {DISH_GALBI.holiday.perAdultGrams}g), 삶으면서 수축하는 <strong>수육</strong>은 <strong>{DISH_SUYUK.solo.perAdultGrams}g</strong>(명절 상차림 {DISH_SUYUK.holiday.perAdultGrams}g)이 표준이며, 채소와 밥을 함께 먹는 <strong>불고기</strong>와 마블링 포만감이 높은 <strong>소고기 구이</strong>는 <strong>{DISH_BULGOGI.solo.perAdultGrams}g</strong>(명절 상차림 {DISH_BULGOGI.holiday.perAdultGrams}g)이면 충분합니다.
      </p>
      <p>
        설·추석에는 전, 잡채, 나물, 떡국·송편 등 곁들임 음식이 상에 함께 오르므로 평소 고기만 구워 먹을 때보다 1인당 소비량이 약 <strong>{SIDE_DISCOUNT_PCT}%</strong> 줄어듭니다. 아래 표에서 고기 단독 메인 기준과 명절 상차림 기준, 조리 후 실제 먹는 가식부 무게를 함께 확인해 보세요.
      </p>
      <GTable
        caption={`요리별 성인 1인 생고기 구매량, 조리 후 실중량(가식부) 및 정육 1근(${GEUN_GRAMS}g) 환산 인분`}
        head={[
          "요리 종류",
          "고기 메인 (1인)",
          `명절 상차림 (-${SIDE_DISCOUNT_PCT}%)`,
          "조리 후 가식부",
          "1근(600g) 명절 인분",
        ]}
        rows={DISH_ROWS.map(({ spec, solo, holiday, holidayPerGeun }) => [
          spec.label,
          `${solo.perAdultGrams}g`,
          `${holiday.perAdultGrams}g`,
          `${holiday.cookedGrams}g (${holiday.cookedYieldPct}%)`,
          `약 ${holidayPerGeun}인분`,
        ])}
        strong={[2, 3, 4]}
      />
      <p>
        「계량에 관한 법률」에 따라 정육점과 마트의 공식 거래 단위는 <strong>g·kg</strong>이며 100g당 가격을 표시해야 합니다. 현장에서는 관습적으로 <strong>고기 1근 = {GEUN_GRAMS}g</strong>을 많이 부르지만 채소·과일 1근(375g)과 기준이 다르므로, 주문할 때는 근수보다 최종 그램(g)이나 킬로그램(kg)으로 맞춰 확인하는 편이 정확합니다.
      </p>

      <h2>성인 인원수별 명절 고기 구매표 (4명·6명·8명·10명·12명)</h2>
      <p>
        전·나물·국과 함께 차리는 명절 상차림(곁들임 -{SIDE_DISCOUNT_PCT}% 적용)에서 성인 4명이 모이면 갈비찜은 <strong>{wtGeun(ADULT_4.galbi.totalGrams, ADULT_4.galbi.geun)}</strong>, 수육은 <strong>{wtGeun(ADULT_4.suyuk.totalGrams, ADULT_4.suyuk.geun)}</strong>, 불고기나 소고기 구이는 <strong>{wtGeun(ADULT_4.bulgogi.totalGrams, ADULT_4.bulgogi.geun)}</strong>이 적정합니다. 성인 8명 기준으로는 갈비찜 <strong>{wtGeun(ADULT_8.galbi.totalGrams, ADULT_8.galbi.geun)}</strong>, 수육 <strong>{wtGeun(ADULT_8.suyuk.totalGrams, ADULT_8.suyuk.geun)}</strong>, 불고기 <strong>{wtGeun(ADULT_8.bulgogi.totalGrams, ADULT_8.bulgogi.geun)}</strong>으로 준비하면 모자라지 않게 한 끼를 치를 수 있습니다.
      </p>
      <GTable
        caption={`성인 인원수별 명절 상차림(-${SIDE_DISCOUNT_PCT}%) 고기 구매표 및 함께 지을 밥 계량 (1근 = ${GEUN_GRAMS}g)`}
        head={[
          "인원 (성인)",
          "갈비찜 (뼈 포함)",
          "수육·보쌈",
          "소고기 구이",
          "불고기·제육",
          `함께 지을 쌀 (${RICE_CUP_GRAMS}g/컵)`,
        ]}
        rows={ADULT_ROWS.map((r) => [
          `${r.n}명`,
          wtGeun(r.galbi.totalGrams, r.galbi.geun),
          wtGeun(r.suyuk.totalGrams, r.suyuk.geun),
          wtGeun(r.beef.totalGrams, r.beef.geun),
          wtGeun(r.bulgogi.totalGrams, r.bulgogi.geun),
          `${formatWeight(r.rice.rawRiceGrams)} (${r.rice.riceCups}컵)`,
        ])}
        strong={[0, 2, 4]}
      />
      <p>
        12명 이상 대가족 모임에서는 갈비찜만 해도 <strong>{wtGeun(ADULT_12.galbi.totalGrams, ADULT_12.galbi.geun)}</strong>에 달하므로 한 번에 끓일 수 있는 냄비·압력솥 용량을 먼저 점검하세요. 반대로 전이나 나물 없이 고기 한 가지를 중심으로 먹는 저녁 자리라면 표의 명절 상차림 수량보다 약 18% 늘려(1인당 곁들임 보정 제외) 구매하는 편이 넉넉합니다.
      </p>

      <h2>어른과 아이가 섞인 가족 모임별 실전 구매표</h2>
      <p>
        명절 모임은 대부분 성인과 초등학생 이하 어린이, 소식하는 어르신이 함께 앉습니다. 어린이나 소식 인원은 성인의 <strong>{CHILD_PCT}%</strong>로 환산하면 실제 소비량에 가까워지며, 대표 명절 구성인 <strong>어른 6명·아이 2명(총 8명, 성인 환산 {FAMILY_8.galbi.effectiveAdults}명)</strong> 기준 갈비찜은 <strong>{wtGeun(FAMILY_8.galbi.totalGrams, FAMILY_8.galbi.geun)}</strong>, 수육은 <strong>{wtGeun(FAMILY_8.suyuk.totalGrams, FAMILY_8.suyuk.geun)}</strong>, 불고기는 <strong>{wtGeun(FAMILY_8.bulgogi.totalGrams, FAMILY_8.bulgogi.geun)}</strong>이 알맞습니다.
      </p>
      <GTable
        caption={`가족·친척 혼합 인원별 명절 고기 구매표 (어린이 ${CHILD_PCT}% 환산 · 명절 상차림 기준)`}
        head={[
          "모임 구성",
          "갈비찜 (명절상)",
          "수육 (명절상)",
          "불고기 (명절상)",
          "소고기 구이 (단독)",
          "함께 지을 쌀",
        ]}
        rows={FAMILY_ROWS.map((r) => [
          `${r.label}`,
          wtGeun(r.galbi.totalGrams, r.galbi.geun),
          wtGeun(r.suyuk.totalGrams, r.suyuk.geun),
          wtGeun(r.bulgogi.totalGrams, r.bulgogi.geun),
          wtGeun(r.beefSolo.totalGrams, r.beefSolo.geun),
          `${formatWeight(r.rice.rawRiceGrams)} (${r.rice.riceCups}컵)`,
        ])}
        strong={[1, 2]}
      />
      <p>
        같은 8명이라도 어른 6명·아이 2명이 갈비찜을 고기 메인 단독으로 먹는다면 <strong>{wtGeun(FAMILY_8_GALBI_SOLO.totalGrams, FAMILY_8_GALBI_SOLO.geun)}</strong>까지 올라갑니다. 중·고등학생이나 20~30대 식사량이 큰 가족이 많다면 어린이 칸이 아니라 성인 인원에 포함하고, 식사량이 적은 어르신은 어린이 기준({CHILD_PCT}%)으로 잡아 계산해 보세요.
      </p>

      <h2>갈비찜과 불고기를 함께 낼 때 2가지 메뉴 배분 기준</h2>
      <p>
        명절 장보기에서 음식이 가장 많이 남는 원인은 고기 요리를 두 가지 이상 준비하면서 각 메뉴를 1인분 100% 기준으로 따로 사는 경우입니다. 전·나물·국이 함께 오르는 한 끼 상차림에서 두 가지 고기를 동시에 낸다면 <strong>메인 요리 60% + 보조 요리 40%</strong> 비율로 나눠 구매하는 것이 가장 깔끔합니다.
      </p>
      <GTable
        caption="명절 2가지 고기 메뉴 동시 상차림 6:4 권장 배분표 (1끼 · 전·나물 곁들임 기준, 100g 단위)"
        head={[
          "모임 구성",
          "조합 A: 갈비찜 (60%)",
          "조합 A: 불고기 (40%)",
          "조합 B: 수육 (60%)",
          "조합 B: 소고기 구이 (40%)",
        ]}
        rows={COMBO_ROWS.map((r) => [
          r.label,
          fmtSplit(r.comboAGalbi),
          fmtSplit(r.comboABulgogi),
          fmtSplit(r.comboBSu),
          fmtSplit(r.comboBBeef),
        ])}
        strong={[1, 2]}
      />
      <p>
        어른 6명·아이 2명 모임에서 갈비찜과 불고기를 함께 낼 때는 갈비찜 <strong>{fmtSplit(COMBO_8.comboAGalbi)}</strong>과 불고기 <strong>{fmtSplit(COMBO_8.comboABulgogi)}</strong>(총 {fmtSplit(COMBO_8.comboATotal)}) 조합이면 한 끼를 넉넉히 채우면서도 남은 음식이 쌓이지 않습니다. 다만 점심과 저녁 두 끼를 이어 먹거나 가족들이 집에 싸 갈 반찬까지 준비한다면 1끼 배분표의 1.5~1.8배 수준으로 늘려 잡으세요.
      </p>

      <h2>명절 요리별 정육 부위 선택과 보관·해동 체크포인트</h2>
      <p>
        같은 소고기·돼지고기라도 부위에 따라 조리 후 수축률과 식감이 크게 달라집니다. 농촌진흥청 국립축산과학원과 축산물품질평가원 안내 기준으로 명절 대표 요리에 맞는 부위와 손질 요령을 정리했습니다.
      </p>
      <GTable
        caption="명절 대표 요리별 추천 소고기·돼지고기 부위 및 선택 기준 (농촌진흥청 기준)"
        head={["명절 요리", "추천 부위", "고를 때 확인할 점"]}
        rows={[
          [
            "소갈비찜 · LA갈비",
            "소 참갈비 (5~8번) · 꽃갈비",
            "지방과 힘줄이 과하지 않은 것, 참갈비가 조리 후 수축 적음",
          ],
          [
            "탕국 · 떡국 국거리",
            "소 양지 · 사태",
            "선홍색 살코기에 지방과 근막이 적당히 섞여야 국물 감칠맛 풍부",
          ],
          [
            "산적 · 꼬치 · 잡채",
            "소 우둔·설도·홍두깨 / 돼지 등심·안심",
            "지방이 적고 결이 균일한 살코기, 결 직각 방향으로 칼집 권장",
          ],
          [
            "수육 · 보쌈",
            "돼지 삼겹살 · 목심 · 앞다리살",
            "기름기를 줄이려면 앞다리·목심, 부드러운 식감은 통삼겹 선택",
          ],
          [
            "불고기 · 제육볶음",
            "소 앞다리·설도·목심 / 돼지 앞다리·뒷다리",
            "육수 불고기 2~3mm, 양념 구이용 4~5mm 두께가 간 배임에 적당",
          ],
        ]}
        strong={[0, 3]}
      />
      <ul>
        <li>
          <strong>선물세트·정육점 단가 비교:</strong> 마트·온라인몰·정육점의 가격이 헷갈릴 때는 법정 표시 단위인 100g당 가격으로 환산해 비교. 양념육이나 뼈 포함 세트는 양념·뼈 무게를 감안해 순살 단가를 따로 따져 볼 필요 존재.
        </li>
        <li>
          <strong>신선한 고기 구별법:</strong> 소고기는 밝은 선홍색 살코기와 유백색 지방, 돼지고기는 밝은 미홍색과 단단한 흰 지방이 정상. 포장 바닥에 핏물(드립)이 과도하게 고인 제품은 신선도가 떨어졌을 가능성 높음.
        </li>
        <li>
          <strong>남은 생고기 보관과 해동:</strong> 냉장 생고기는 4℃ 이하에서 랩이나 진공 포장으로 공기를 차단해 보관하고, 연휴 안에 먹지 못할 양은 1회 분량씩 소분해 냉동. 냉동 고기는 실온 해동을 피하고 조리 하루 전 냉장실로 옮겨 저온 해동해야 육즙 손실과 변질 위험 감소.
        </li>
        <li>
          <strong>조리 완료 고기 보관:</strong> 갈비찜·불고기·수육처럼 익힌 음식은 생고기보다 산화가 빠르므로 완전히 식힌 뒤 밀폐 용기에 소분해 냉장·냉동 보관하고, 가급적 2~3일 안에 재가열해 섭취 권장.
        </li>
      </ul>

      <h2>자주 묻는 질문</h2>
      <h3>어른 6명·아이 2명(총 8명)이 모이는 설날에 갈비찜은 몇 근 사야 하나요?</h3>
      <p>
        전·나물·떡국이 함께 오르는 명절 상차림 기준이라면 생갈비 <strong>{wtGeun(FAMILY_8.galbi.totalGrams, FAMILY_8.galbi.geun)}</strong>이 표준입니다. 갈비찜이 사실상 유일한 메인 요리이거나 대식가가 많다면 곁들임 보정을 뺀 <strong>{wtGeun(FAMILY_8_GALBI_SOLO.totalGrams, FAMILY_8_GALBI_SOLO.geun)}</strong>까지 넉넉히 준비하세요.
      </p>

      <h3>LA갈비와 일반 소갈비찜은 같은 무게로 구매해도 되나요?</h3>
      <p>
        생고기 상태의 뼈 포함 가식부 비율은 두 요리 모두 약 65% 안팎으로 비슷해 같은 1인 기준({DISH_GALBI.holiday.perAdultGrams}~{DISH_GALBI.solo.perAdultGrams}g)을 적용할 수 있습니다. 다만 양념에 재워 파는 완제품 LA갈비는 전체 표기 중량에 양념 국물이 15~20% 포함되는 경우가 많으므로, 양념 완제품이라면 생고기 표보다 15~20% 더 사야 실제 고기 양이 맞아요.
      </p>

      <h3>명절 선물세트로 받은 한우 1.8kg(3근)은 몇 명이 먹을 수 있나요?</h3>
      <p>
        등심·채끝 같은 구이용 한우 {formatWeight(GIFT_GRAMS)}(3근)은 전과 반찬이 있는 명절 상차림 기준 성인 약 <strong>{GIFT_BEEF_HOLIDAY}명</strong>, 고기만 집중해서 구워 먹는 저녁 자리라면 성인 약 <strong>{GIFT_BEEF_SOLO}명</strong> 분량입니다. 반면 뼈가 붙은 한우 갈비찜 세트 {formatWeight(GIFT_GRAMS)}은 명절 상차림 기준 성인 약 <strong>{GIFT_GALBI_HOLIDAY}명</strong>이 먹기 알맞은 양이에요.
      </p>

      <h3>갈비찜과 불고기를 둘 다 만들 때 두 메뉴 합산은 어느 정도가 적당한가요?</h3>
      <p>
        한 끼 식사 기준으로는 갈비찜을 단일 기준의 60%, 불고기를 40%로 배분하면 총량이 과도하게 불어나지 않습니다. 어른 6명·아이 2명이라면 갈비찜 {fmtSplit(COMBO_8.comboAGalbi)}과 불고기 {fmtSplit(COMBO_8.comboABulgogi)} 조합이 적당하며, 남은 고기를 다음 날 반찬이나 볶음밥으로 활용할 계획이 있다면 불고기만 1근(600g) 정도 더 얹어 두는 편이 실용적입니다.
      </p>

      <h3>고기 1근은 600g인데 마트에서는 왜 100g 단위로만 적혀 있나요?</h3>
      <p>
        「계량에 관한 법률」상 근·돈·평 같은 관습 단위는 상거래 공식 표기에 쓸 수 없으며, 식육은 g·kg 중량과 100g당 가격을 함께 표시하는 것이 원칙입니다. 정육 관습 1근(600g)은 참고 환산으로만 활용하고, 여러 팩을 비교할 때는 총 중량(g)과 100g당 단가를 기준으로 확인하세요.
      </p>

      <p>
        우리 가족의 정확한 성인·어린이 인원수와 식사량(가볍게·보통·넉넉히), 100g당 예상 단가까지 넣어 총 구매량과 예산을 바로 계산하려면{" "}
        <Link href="/living/serving-size/">고기·쌀 인분 계산기</Link>를 이용해 보세요. 명절 선물세트나 마트 정육 팩의 100g당 실제 최저가를 비교하려면{" "}
        <Link href="/living/unit-price/">단위가격 비교 계산기</Link>가 함께 도움이 됩니다.
      </p>
    </>
  );
}

export const guide: Guide = {
  slug: "holiday-meat-guide",
  category: "living",
  short: "명절 고기, 인원수별로 얼마나 살까",
  h1: "명절 고기, 인원수별로 얼마나 살까 — 갈비찜·수육·불고기·구이 몇 근 구매표",
  title: "명절 고기 인원수별 구매표 — 갈비찜·수육·불고기·소고기 몇 근 살까",
  description:
    "설·추석 명절 4명부터 12명까지 갈비찜·수육·불고기·소고기 구이 적정 구매량(g·kg·근)을 곁들임 상차림 기준으로 정리했습니다. 어른·아이 혼합 구성, 2가지 메뉴 6:4 배분, 부위 선택과 보관법까지 확인하세요.",
  lead: "명절에는 전·나물·떡국이 함께 올라와 평소처럼 사면 남고, 뼈 무게와 수축률을 빼먹으면 모자랍니다. 인원수와 요리 종류별 생고기 구매량(g·kg·근)과 함께 지을 쌀 계량까지 한눈에 정리합니다.",
  keywords: [
    "명절 고기 인원수별",
    "설날 고기 몇근",
    "명절 갈비찜 몇인분",
    "8명 갈비찜 몇근",
    "명절 수육 양",
    "명절 불고기 양",
    "고기 1근 몇인분",
    "소고기 갈비찜 1인분",
    "명절 고기 보관법",
  ],
  assumptions: `성인 1인 생고기 표준(갈비찜 ${MEAT_TYPES.galbi.basePerAdultG}g · 수육 ${MEAT_TYPES.suyuk.basePerAdultG}g · 삼겹·목살 ${MEAT_TYPES.porkBelly.basePerAdultG}g · 소고기 구이 ${MEAT_TYPES.beefGrill.basePerAdultG}g · 불고기 ${MEAT_TYPES.bulgogi.basePerAdultG}g · 샤브 ${MEAT_TYPES.shabu.basePerAdultG}g), 명절 곁들임 보정 -${SIDE_DISCOUNT_PCT}%, 어린이 ${CHILD_PCT}% 환산, 정육 관습 1근 ${GEUN_GRAMS}g, 쌀 1인분 생쌀 90g·종이컵 ${RICE_CUP_GRAMS}g 기준`,
  summary: [
    `명절 상차림(전·나물 곁들임 -${SIDE_DISCOUNT_PCT}%) 기준 성인 1인 생고기 적정량은 뼈 포함 갈비찜 ${DISH_GALBI.holiday.perAdultGrams}g, 수육 ${DISH_SUYUK.holiday.perAdultGrams}g, 소고기 구이·불고기 ${DISH_BULGOGI.holiday.perAdultGrams}g입니다.`,
    `대표 모임인 어른 6명·아이 2명(총 8명)은 갈비찜 ${wtGeun(FAMILY_8.galbi.totalGrams, FAMILY_8.galbi.geun)}, 수육 ${wtGeun(FAMILY_8.suyuk.totalGrams, FAMILY_8.suyuk.geun)}, 불고기 ${wtGeun(FAMILY_8.bulgogi.totalGrams, FAMILY_8.bulgogi.geun)}이 표준이며, 갈비찜과 불고기를 함께 낼 때는 6:4 비율(갈비찜 ${fmtSplit(COMBO_8.comboAGalbi)} + 불고기 ${fmtSplit(COMBO_8.comboABulgogi)})이 알맞습니다.`,
    `갈비찜은 뼈·지방 손질 후 가식부가 약 ${DISH_GALBI.holiday.cookedYieldPct}%, 수육은 삶은 뒤 무게가 약 ${DISH_SUYUK.holiday.cookedYieldPct}%로 줄어들므로 반드시 생고기 중량(g·kg) 기준으로 주문하고, 남은 생고기는 4℃ 이하 밀착 냉장 또는 1회분 소분 냉동하세요.`,
  ],
  calculators: ["serving-size", "unit-price"],
  sources: [
    {
      name: "산업통상자원부 「계량에 관한 법률」 및 「축산물 위생관리법」 (법정계량단위 g·kg 및 100g당 가격 표시)",
      url: "https://www.law.go.kr/법령/계량에관한법률",
    },
    {
      name: "농촌진흥청 국립축산과학원 — 명절 소고기·돼지고기 부위별 선택 및 보관 요령",
      url: "https://www.nias.go.kr",
    },
    {
      name: "축산물품질평가원 — 소고기·돼지고기 부위별 특성 및 식육 유통 안내",
      url: "https://www.ekape.or.kr",
    },
    {
      name: "농촌진흥청 농사로 — 쌀 계량·물 비율 및 밥 짓기 표준",
      url: "https://www.nongsaro.go.kr",
    },
    {
      name: "식품의약품안전처 고시 「식품등의 표시기준」 [표 3] 1회 섭취참고량",
      url: "https://www.law.go.kr/행정규칙/식품등의표시기준",
    },
  ],
  publishedAt: "2027-01-02",
  updatedAt: "2027-01-02",
  Body,
};
