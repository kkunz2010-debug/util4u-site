/**
 * 배포 스크립트: npm run deploy
 *
 * 1) 테스트·린트·빌드
 * 2) out/ 결과물을 .deploy/ (deploy 브랜치 작업 폴더)에 덮어쓰기
 * 3) deploy 브랜치에 커밋 후 push → Cloudways "Deployment via Git"에서 Pull
 *
 * deploy 브랜치는 히스토리를 유지한다(강제 push 없음). Cloudways가 매번 pull만 하면 되도록.
 * 이 스크립트는 사용자 승인 후에만 실행한다.
 */
import { execSync } from "node:child_process";
import { existsSync, promises as fs } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT = path.join(ROOT, "out");
const WT = path.join(ROOT, ".deploy");
const BRANCH = "deploy";
const run = (cmd, cwd = ROOT) => execSync(cmd, { cwd, stdio: "inherit" });
const sh = (cmd, cwd = ROOT) => execSync(cmd, { cwd, encoding: "utf8" }).trim();

const skipChecks = process.argv.includes("--skip-checks");
if (!skipChecks) run("npm run check");
run("npm run build");

// deploy 브랜치 작업 폴더 준비
if (!existsSync(WT)) {
  run("git fetch origin");
  const remoteHas = sh(`git ls-remote --heads origin ${BRANCH}`).length > 0;
  const localHas = sh(`git branch --list ${BRANCH}`).length > 0;
  if (remoteHas) run(`git worktree add "${WT}" ${localHas ? BRANCH : `-b ${BRANCH} origin/${BRANCH}`}`);
  else if (localHas) run(`git worktree add "${WT}" ${BRANCH}`);
  else {
    run(`git worktree add --detach "${WT}"`);
    run(`git checkout --orphan ${BRANCH}`, WT);
    run("git rm -rf --quiet .", WT);
  }
} else {
  run(`git pull --ff-only origin ${BRANCH}`, WT);
}

// 작업 폴더 비우기 (.git 제외) → out 복사
for (const name of await fs.readdir(WT)) {
  if (name === ".git") continue;
  await fs.rm(path.join(WT, name), { recursive: true, force: true });
}
await fs.cp(OUT, WT, { recursive: true });

run("git add -A", WT);
if (!sh("git status --porcelain", WT)) {
  console.log("변경 사항 없음 — 배포할 것이 없습니다.");
  process.exit(0);
}
const src = sh("git rev-parse --short HEAD");
const stamp = new Date().toISOString().replace("T", " ").slice(0, 16);
run(`git commit -q -m "deploy ${stamp} (source ${src})"`, WT);
run(`git push -u origin ${BRANCH}`, WT);
console.log("\n✓ deploy 브랜치 push 완료. Cloudways > Deployment via Git > Pull 을 누르면 반영됩니다.");
