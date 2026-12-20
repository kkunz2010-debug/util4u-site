@AGENTS.md

# util4u 작업 규칙

## 구조
- 정적 사이트: Next.js `output: 'export'` → `out/` → Cloudways(Util4u-next 앱, Apache) `public_html`
- 서버 실행 코드 없음: ISR·Route Handler(동적)·next.config redirects/headers 사용 불가 → `public/.htaccess`
- 계산기 추가: `src/calculators/<slug>/meta.ts` + `Calculator.tsx` → `registry.ts`·`components.tsx` 등록 → 계산 로직은 `src/lib/calc/*.ts` + 테스트
- 세율·요율은 `src/data/rates/*.ts` 한곳에서만 (출처·검증일 포함)

## 명령
- `npm run dev` 개발 / `npm run check` 타입·린트·테스트 / `npm run build` 빌드(Windows 프리페치 파일 보정 포함)
- `npm run deploy` → deploy 브랜치 push 후 Cloudways 자동 Pull·공개 확인("공개 완료"가 나와야 성공). Pull만 실패하면 `npm run pull`로 다시 시도. `.env.cloudways`(토큰)는 열거나 출력하지 않는다. **사용자 승인 없이 실행 금지.**

## 지켜야 할 것
- 공개 연락처는 paikincome@gmail.com 만. 다른 이메일 노출 금지.
- 연예인 페이지 만들지 않음.
- 서버·DB·WP 로그인 정보 요청 금지.
- Varnish 캐시는 끈 상태 유지(과거 장애 2회).
