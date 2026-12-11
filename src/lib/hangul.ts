const CHO = ["ㄱ","ㄲ","ㄴ","ㄷ","ㄸ","ㄹ","ㅁ","ㅂ","ㅃ","ㅅ","ㅆ","ㅇ","ㅈ","ㅉ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];

/** "만 나이" → "ㅁ ㄴㅇ" (한글이 아닌 글자는 그대로) */
export function toChosung(s: string): string {
  let out = "";
  for (const ch of s) {
    const code = ch.charCodeAt(0) - 0xac00;
    out += code >= 0 && code <= 11171 ? CHO[Math.floor(code / 588)] : ch;
  }
  return out;
}

const isChosungOnly = (s: string) => /^[ㄱ-ㅎ\s]+$/.test(s);

function normalize(s: string): string {
  return s.toLowerCase().replace(/\s+/g, "");
}

/**
 * 검색어가 대상 문자열에 맞는지 점수로 반환 (0 = 불일치).
 * 초성만 입력하면 초성 비교, 아니면 부분 문자열 비교.
 */
export function matchScore(query: string, target: string): number {
  const q = normalize(query);
  if (!q) return 0;
  const t = normalize(target);
  if (isChosungOnly(q)) {
    const tc = normalize(toChosung(target));
    if (tc.startsWith(q)) return 3;
    return tc.includes(q) ? 2 : 0;
  }
  if (t.startsWith(q)) return 4;
  return t.includes(q) ? 3 : 0;
}
