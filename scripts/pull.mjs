/**
 * 자동 Pull: npm run pull (npm run deploy 마지막에도 실행된다)
 *
 * Cloudways API로 deploy 브랜치를 Pull 하고, 새 빌드가 util4u.kr 에 뜰 때까지 확인한다.
 * 토큰은 .env.cloudways 에만 둔다(git 제외). 토큰 값은 출력하지 않는다.
 * 연결 전이거나 실패하면 PC 알림으로 직접 Pull 을 요청한다.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { parseEnv } from "node:util";

const ROOT = path.resolve(import.meta.dirname, "..");
const ENV = path.join(ROOT, ".env.cloudways");
const STATIC = path.join(ROOT, ".deploy", "_next", "static");
const API = "https://api.cloudways.com/api/v1/git/pull";
const GIT_URL = "git@github.com:kkunz2010-debug/util4u-site.git";

/** Pull 을 요청하고 buildId 가 공개될 때까지 기다린다. 실패하면 이유를 담아 throw. */
export async function pull({ token, serverId, appId, buildId, tries = 30, waitMs = 10_000 }) {
  const res = await fetch(API, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: new URLSearchParams({ server_id: serverId, app_id: appId, git_url: GIT_URL, branch_name: "deploy" }),
    signal: AbortSignal.timeout(60_000),
  });
  if (res.status === 401 || res.status === 403) throw new Error("Cloudways 토큰이 만료됐거나 Git Pull 권한이 없습니다.");
  if (!res.ok) throw new Error(`Cloudways 응답 오류 ${res.status}: ${(await res.text()).slice(0, 300)}`);

  // 빌드마다 이름이 바뀌는 파일이 열리면 새 빌드가 공개된 것이다
  for (let i = 0; i < tries; i++) {
    const url = `https://util4u.kr/_next/static/${buildId}/_buildManifest.js?t=${Date.now()}`;
    const live = await fetch(url, { signal: AbortSignal.timeout(15_000) }).catch(() => null);
    if (live?.ok) return;
    await new Promise((r) => setTimeout(r, waitMs));
  }
  throw new Error("Pull 은 요청했지만 새 빌드가 사이트에 나타나지 않습니다.");
}

function askManualPull(reason) {
  console.error(`\n자동 Pull 안 됨: ${reason}\n아직 공개되지 않았습니다. Cloudways > Util4u-next > Deployment via Git > Pull 을 눌러야 합니다.`);
  spawnSync("python", [
    path.resolve(ROOT, "../../_shared/notify_pc.py"), "--site", "유틸4U", "--platform", "배포 프로그램", "--type", "승인요청",
    "--title", "유틸4U Pull 필요", "--message", `${reason} Cloudways > Util4u-next > Deployment via Git 에서 Pull 을 눌러 주세요.`,
  ], { stdio: "inherit" });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const env = existsSync(ENV) ? parseEnv(readFileSync(ENV, "utf8").replace(/^\uFEFF/, "")) : {};
  const { CLOUDWAYS_TOKEN: token, CLOUDWAYS_SERVER_ID: serverId, CLOUDWAYS_APP_ID: appId } = env;
  const buildId = existsSync(STATIC) && readdirSync(STATIC).find((d) => existsSync(path.join(STATIC, d, "_buildManifest.js")));
  try {
    if (!token || !serverId || !appId) throw new Error(".env.cloudways 에 토큰이나 서버·앱 번호가 없습니다.");
    if (!buildId) throw new Error("배포된 빌드를 찾지 못했습니다. npm run deploy 를 먼저 실행해야 합니다.");
    console.log("Cloudways Pull 요청 중...");
    await pull({ token, serverId, appId, buildId });
    console.log("✓ 공개 완료: 새 빌드가 util4u.kr 에 반영됐습니다.");
  } catch (e) {
    askManualPull(e.message);
    process.exitCode = 1;
  }
}
