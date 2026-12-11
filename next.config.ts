import type { NextConfig } from "next";

/**
 * util4u는 Cloudways(Apache+Nginx)에 순수 정적 파일로 배포한다.
 * - output: 'export'  → `out/` 폴더에 HTML/CSS/JS 생성
 * - trailingSlash     → /tax/foo/ → /tax/foo/index.html (Apache 디렉터리 인덱스로 서빙)
 * - 리다이렉트·헤더는 public/.htaccess 에서 관리 (static export에서는 next.config redirects 미지원)
 */
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
