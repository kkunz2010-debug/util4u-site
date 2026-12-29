import { describe, expect, it } from "vitest";
import {
  buildDownscaleSteps,
  buildOutputFilename,
  calcReduction,
  fitDimensions,
  formatBytes,
  isSupportedImageFile,
  sanitizeQualityPct,
  sanitizeTargetKb,
  searchQualityForTarget,
} from "./image-compress";

describe("이미지 용량 줄이기 핵심 로직", () => {
  it("종횡비를 유지해 최대 가로·세로 제한 이하로 축소하며 업스케일하지 않는다", () => {
    expect(fitDimensions(4000, 3000, 1280)).toEqual({ width: 1280, height: 960, resized: true });
    expect(fitDimensions(800, 600, 1280)).toEqual({ width: 800, height: 600, resized: false });
    expect(fitDimensions(1920, 1080, 0)).toEqual({ width: 1920, height: 1080, resized: false });
    expect(fitDimensions(1000, 2000, 1200, 1000)).toEqual({ width: 500, height: 1000, resized: true });
  });

  it("바이트 크기를 1024 기준 B·KB·MB 단위로 보기 좋게 포맷한다", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(1536)).toBe("1.5 KB");
    expect(formatBytes(204800)).toBe("200 KB");
    expect(formatBytes(1024 * 1024 * 1.5)).toBe("1.50 MB");
  });

  it("원본 대비 절감 바이트와 절감률(%)을 정확히 계산한다", () => {
    const r = calcReduction(1_000_000, 250_000);
    expect(r.savedBytes).toBe(750_000);
    expect(r.savedPct).toBe(75);
    expect(r.increased).toBe(false);

    const inc = calcReduction(100_000, 120_000);
    expect(inc.savedBytes).toBe(-20_000);
    expect(inc.savedPct).toBe(-20);
    expect(inc.increased).toBe(true);
  });

  it("출력 파일명에서 기존 확장자를 교체하고 금지 문자를 정리한다", () => {
    expect(buildOutputFilename("vacation.photo.PNG", "image/jpeg")).toBe("vacation.photo-compressed.jpg");
    expect(buildOutputFilename("banner.jpg", "image/webp")).toBe("banner-compressed.webp");
    expect(buildOutputFilename("noext", "image/png")).toBe("noext-compressed.png");
    expect(buildOutputFilename("a:b*c.jpg", "image/jpeg")).toBe("a_b_c-compressed.jpg");
  });

  it("지원 이미지 형식과 미지원 형식(HEIC 등)을 올바르게 판별한다", () => {
    expect(isSupportedImageFile("image/jpeg", "a.jpg")).toBe(true);
    expect(isSupportedImageFile("image/png", "a.png")).toBe(true);
    expect(isSupportedImageFile("image/webp", "a.webp")).toBe(true);
    expect(isSupportedImageFile("image/heic", "IMG_0001.heic")).toBe(false);
    expect(isSupportedImageFile("application/pdf", "doc.pdf")).toBe(false);
    expect(isSupportedImageFile("", "photo.jpeg")).toBe(true);
  });

  it("이진 탐색으로 목표 바이트 이하의 최고 화질을 찾는다", async () => {
    // 모의 인코더: quality(0.1~0.95)에 비례해 50KB ~ 500KB 생성
    const mockEncode = async (q: number) => {
      const size = Math.round(50_000 + q * 500_000);
      return { size, payload: `q=${q}` };
    };

    const target = 250_000; // q <= 0.40 에서 만족 (50_000 + 0.4*500_000 = 250_000)
    const res = await searchQualityForTarget(mockEncode, target);
    expect(res.metTarget).toBe(true);
    expect(res.size).toBeLessThanOrEqual(target);
    expect(res.quality).toBeGreaterThanOrEqual(0.38);
    expect(res.quality).toBeLessThanOrEqual(0.40);
  });

  it("최고 화질이 이미 목표 이하이거나 최저 화질도 초과하는 경계 조건을 처리한다", async () => {
    const smallEncode = async (q: number) => ({ size: Math.round(q * 100_000), payload: q });
    const easy = await searchQualityForTarget(smallEncode, 200_000);
    expect(easy.metTarget).toBe(true);
    expect(easy.quality).toBe(0.92);
    expect(easy.attempts).toBe(1);

    const hugeEncode = async (q: number) => ({ size: Math.round(500_000 + q * 500_000), payload: q });
    const hard = await searchQualityForTarget(hugeEncode, 100_000);
    expect(hard.metTarget).toBe(false);
    expect(hard.quality).toBe(0.12);
    expect(hard.attempts).toBe(2);
  });

  it("해상도 단계 축소 목록을 단조 감소하도록 생성한다", () => {
    const steps = buildDownscaleSteps(2000, 1000);
    expect(steps.length).toBeGreaterThanOrEqual(4);
    expect(steps[0]).toEqual({ width: 1640, height: 820 });
    for (let i = 1; i < steps.length; i++) {
      expect(steps[i].width).toBeLessThan(steps[i - 1].width);
      expect(steps[i].height).toBeLessThan(steps[i - 1].height);
    }
    // 아주 작은 이미지는 최소 변 미만으로 과도하게 줄이지 않음
    expect(buildDownscaleSteps(200, 150, [0.8, 0.5], 160)).toEqual([{ width: 160, height: 120 }]);
  });

  it("화질(%)과 목표 용량(KB) 입력값을 안전 범위로 보정한다", () => {
    expect(sanitizeQualityPct(120)).toBe(95);
    expect(sanitizeQualityPct(5)).toBe(10);
    expect(sanitizeQualityPct(NaN)).toBe(80);
    expect(sanitizeTargetKb(0)).toBe(200);
    expect(sanitizeTargetKb(5)).toBe(10);
    expect(sanitizeTargetKb(100_000)).toBe(51200);
  });
});
