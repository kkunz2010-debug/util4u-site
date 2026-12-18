/**
 * 현황판 만들기: npm run status
 * 계산기·가이드 목록은 코드에서, 공개 여부는 실제 사이트맵에서 읽어 status/index.html 을 만든다.
 * 예정 항목과 할 일은 status/plan.json 만 고치면 된다. 내부용이라 사이트(out/)에는 넣지 않는다.
 */
import { execSync } from "node:child_process";
import { promises as fs } from "node:fs";
import path from "node:path";
import { createServer } from "vite";

const ROOT = path.resolve(import.meta.dirname, "..");
const DIR = path.join(ROOT, "status");
const SITE = "https://util4u.kr";
const sh = (cmd) => execSync(cmd, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
const locs = (xml) => [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1].replace(SITE, ""));

const vite = await createServer({
  root: ROOT, configFile: false, logLevel: "error", appType: "custom",
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  resolve: { alias: { "@": path.join(ROOT, "src") } },
  oxc: { jsx: { runtime: "automatic" } },
});
const load = (p) => vite.ssrLoadModule(p);
const { CALCULATORS, calcPath } = await load("/src/calculators/registry.ts");
const { CATEGORIES } = await load("/src/content/categories.ts");
const { GUIDES, guidePath } = await load("/src/guides/registry.ts");
const rates = [];
for (const [file, key, name] of [
  ["minimum-wage", "MINIMUM_WAGE_META", "최저임금"],
  ["social-insurance", "SOCIAL_INSURANCE_META", "4대보험 요율"],
  ["withholding", "WITHHOLDING_META", "프리랜서 원천징수"],
  ["year-end-tax", "YEAR_END_META", "연말정산 2026년 귀속"],
  ["dependent", "DEPENDENT_META", "부양가족 소득·나이 기준"],
  ["car-tax", "CAR_TAX_META", "자동차세·연납 할인"],
  ["holidays", "HOLIDAYS_META", "법정공휴일·대체공휴일"],
]) rates.push({ name, verified: (await load(`/src/data/rates/${file}.ts`))[key].lastVerified });
await vite.close();

const plan = JSON.parse(await fs.readFile(path.join(DIR, "plan.json"), "utf8"));

// 공개 여부: 실제 사이트 → deploy 브랜치 순으로 확인
let live = null;
try {
  const res = await fetch(`${SITE}/sitemap.xml`, { signal: AbortSignal.timeout(15000) });
  if (res.ok) live = locs(await res.text());
} catch {}
let pushed = [];
try { sh("git fetch -q origin"); } catch {}
try { pushed = locs(sh("git show origin/deploy:sitemap.xml")); } catch {}
const stateOf = (p) => (live?.includes(p) ? "live" : pushed.includes(p) ? "pushed" : "built");

let tests = null;
try {
  const file = path.join(DIR, "tests.json");
  sh(`npx vitest run --reporter=json --outputFile="${file}"`);
  tests = JSON.parse(await fs.readFile(file, "utf8")).numPassedTests;
  await fs.rm(file);
} catch {}

const calcs = CALCULATORS.map((c) => ({ slug: c.slug, category: c.category, name: c.name.replace(/ 계산기$/, ""), path: calcPath(c), updated: c.updatedAt, state: stateOf(calcPath(c)) }));
const guides = GUIDES.map((g) => ({ slug: g.slug, category: g.category, name: g.short, path: guidePath(g), updated: g.updatedAt, state: stateOf(guidePath(g)) }));
const find = (i) => (i.guide ? guides : calcs).find((x) => x.slug === i.slug);
const batches = plan.batches.map((b) => ({ ...b, items: b.items.map((i) => { const f = find(i); return { ...i, state: f?.state ?? "plan", path: f?.path }; }) }));

const data = {
  generated: new Date().toISOString(),
  liveOk: !!live,
  livePages: (live ?? pushed).length,
  other: (live ?? pushed).filter((p) => !calcs.some((c) => c.path === p) && !guides.some((g) => g.path === p)),
  tests,
  categories: [...CATEGORIES, ...plan.newCategories.filter((n) => !CATEGORIES.some((c) => c.slug === n.slug))].map((c) => ({ slug: c.slug, name: c.name })),
  calcs, guides, batches, rates,
  phases: plan.phases, todos: plan.todos, searchConsole: plan.searchConsole,
  deploys: sh("git log origin/deploy --format=%cI~%s").split("\n").map((l) => {
    const [at, msg] = l.split("~");
    const src = msg.match(/source (\w+)/)?.[1];
    let title = "";
    try { title = sh(`git log -1 --format=%s ${src}`); } catch {}
    return { at, title };
  }).slice(0, 8),
};

const tpl = await fs.readFile(path.join(DIR, "template.html"), "utf8");
await fs.writeFile(path.join(DIR, "index.html"), tpl.replace("/*DATA*/null", () => JSON.stringify(data).replace(/</g, "\\u003c")));
console.log(`공개 ${data.livePages}쪽 / 계산기·도구 ${calcs.length} / 가이드 ${guides.length} / 예정 ${batches.flatMap((b) => b.items).filter((i) => i.state === "plan").length} / 테스트 ${tests}`);
console.log("→ status/index.html");
