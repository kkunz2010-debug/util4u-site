/**
 * Pretendard 웹폰트를 public/fonts 로 복사 (빌드·개발 전 자동 실행).
 * 폰트 CSS(@font-face 약 50KB)를 메인 CSS에 넣으면 첫 화면이 늦어지므로,
 * 별도 파일로 두고 layout.tsx 에서 비차단(non-blocking)으로 불러온다.
 */
import { existsSync, promises as fs } from "node:fs";
import path from "node:path";

const SRC = path.resolve("node_modules/pretendard/dist/web/variable");
const DEST = path.resolve("public/fonts/pretendard");
if (existsSync(path.join(DEST, "pretendard.css"))) process.exit(0);
await fs.mkdir(DEST, { recursive: true });
await fs.cp(path.join(SRC, "woff2-dynamic-subset"), path.join(DEST, "woff2-dynamic-subset"), { recursive: true });
await fs.copyFile(path.join(SRC, "pretendardvariable-dynamic-subset.css"), path.join(DEST, "pretendard.css"));
console.log("[copy-fonts] Pretendard 복사 완료");
