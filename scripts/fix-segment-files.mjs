/**
 * Windows 빌드 보정 스크립트 (next build 후 자동 실행: npm run build)
 *
 * Next.js 16 static export는 세그먼트 프리페치 파일을
 *   out/work/__next.$d$category.__PAGE__.txt
 * 처럼 "." 으로 이은 파일 하나로 만들어야 하는데, Windows에서는 경로 구분자(\)를
 * 바꾸지 못해 out/work/__next.$d$category/__PAGE__.txt 같은 폴더 구조로 저장된다.
 * (node_modules/next/dist/export/index.js: convertSegmentPathToStaticExportFilename 이 "/"만 치환)
 * 그러면 브라우저 프리페치 요청이 404가 나므로, 폴더를 풀어 올바른 파일 이름으로 바꾼다.
 * Linux/macOS 빌드에서는 해당 폴더가 없어 아무 일도 하지 않는다.
 */
import { promises as fs } from "node:fs";
import path from "node:path";

const OUT = path.resolve(process.argv[2] ?? "out");
let fixed = 0;

async function flatten(dir, prefix, targetDir) {
  for (const ent of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    const name = `${prefix}.${ent.name}`;
    if (ent.isDirectory()) {
      await flatten(full, name, targetDir);
    } else {
      await fs.rename(full, path.join(targetDir, name));
      fixed++;
    }
  }
}

async function walk(dir) {
  for (const ent of await fs.readdir(dir, { withFileTypes: true })) {
    if (!ent.isDirectory()) continue;
    const full = path.join(dir, ent.name);
    if (ent.name.startsWith("__next.")) {
      await flatten(full, ent.name, dir);
      await fs.rm(full, { recursive: true, force: true });
    } else if (ent.name !== "_next") {
      await walk(full);
    }
  }
}

await walk(OUT);
console.log(`[fix-segment-files] ${fixed}개 프리페치 파일 이름 보정`);
