/**
 * 부양가족 공제 자격 — 2026년 귀속 (2027년 1~2월 연말정산)
 *
 * 근거: 국가법령정보센터 원문 (2026-12-14 확인)
 * - 소득세법 [시행 2026.7.1.] 제50조(기본공제) 제51조(추가공제) 제53조(생계) 제14조 제3항(분리과세) 제47조의2(연금소득공제)
 *   제59조의4 제2·3항: 의료비·교육비는 나이와 소득 제한 없음(교육비 소득 제한 폐지는 부칙 제21221호 제5조, 2026년 지급분부터)
 * - 소득세법 시행령 제106조, 조세특례제한법 시행령 제121조의2 제3항(카드)
 *
 * 개정 예정: 소득요건 100만→300만 원(총급여 500만→750만 원)이 2026-12-02 국회 본회의를 통과했다(보도).
 * 정부안은 2027년 과세기간부터 적용. 12-14 현재 국가법령정보센터에는 공포된 조문이 없어 부칙을 확인하지 못했다.
 * 공포되면 2027년 귀속용 값을 따로 추가한다 (2026년 귀속 값은 그대로 둔다).
 */
export const DEPENDENT_YEAR = 2026;

export const DEPENDENT = {
  incomeMax: 1_000_000,
  grossMax: 5_000_000,
  childAgeMax: 20,
  elderAgeMin: 60,
  seniorAgeMin: 70,
  /** 자녀세액공제: 2026년 귀속은 이 해까지 태어난 자녀 */
  childCreditBornMax: 2016,
} as const;

/** 연금소득공제 (소득세법 제47조의2) */
export const PENSION_DEDUCTION = [
  { over: 0, base: 0, rate: 1 },
  { over: 3_500_000, base: 3_500_000, rate: 0.4 },
  { over: 7_000_000, base: 4_900_000, rate: 0.2 },
  { over: 14_000_000, base: 6_300_000, rate: 0.1 },
];
export const PENSION_DEDUCTION_MAX = 9_000_000;

export const DEPENDENT_META = {
  lastVerified: "2026-12-14",
  sources: {
    law: { name: "소득세법 제50조·제51조·제53조 — 기본공제·추가공제와 생계 요건 (국가법령정보센터)", url: "https://www.law.go.kr/법령/소득세법/제50조" },
    decree: { name: "소득세법 시행령 제106조 — 여러 사람이 공제하려 할 때의 순서", url: "https://www.law.go.kr/법령/소득세법시행령/제106조" },
    special: { name: "소득세법 제59조의4 — 보험료·의료비·교육비·기부금 세액공제", url: "https://www.law.go.kr/법령/소득세법/제59조의4" },
    childAge: { name: "소득세법 부칙 제21548호(2026.4.21.) 제2조 — 자녀세액공제 나이 기준", url: "https://www.law.go.kr/법령/소득세법" },
    ntsParents: { name: "국세상담센터 — 직계존속 기본공제 자주 묻는 질문", url: "https://call.nts.go.kr/call/qna/selectQnaInfo.do?mi=1318&ctgId=CTG11923" },
    ntsMedical: { name: "국세상담센터 — 맞벌이 부부 의료비 공제", url: "https://call.nts.go.kr/call/qna/selectQnaInfo.do?mi=1318&ctgId=CTG11909" },
    ntsEducation: { name: "국세상담센터 — 맞벌이 부부 자녀 교육비 공제", url: "https://call.nts.go.kr/call/qna/selectQnaInfo.do?mi=1318&ctgId=CTG11910" },
    ntsInsurance: { name: "국세상담센터 — 맞벌이 부부 보험료 공제", url: "https://call.nts.go.kr/call/qna/selectQnaInfo.do?mi=1318&ctgId=CTG11908" },
    ntsCard: { name: "국세상담센터 — 맞벌이 부부와 자녀의 신용카드 사용액", url: "https://call.nts.go.kr/call/qna/selectQnaInfo.do?mi=1318&ctgId=CTG11898" },
    reform: { name: "부양가족 소득 기준 상향 국회 통과 보도 (국제뉴스, 2026.12.3.)", url: "https://www.gukjenews.com/news/articleView.html?idxno=3770910" },
    reformGov: { name: "법제처 — 소득세법 일부개정법률안 입법예고", url: "https://www.moleg.go.kr/lawinfo/makingInfo.mo?lawCd=0&lawSeq=87942&lawType=TYPE5&mid=a10104010000" },
  },
};
