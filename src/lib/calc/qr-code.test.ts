import { describe, expect, it } from "vitest";
import {
  buildPhonePayload,
  buildVcardPayload,
  buildWifiPayload,
  escapeVcardField,
  escapeWifiField,
  generateQr,
  hexContrastRatio,
  qrToSvgString,
  relativeLuminance,
  utf8ByteLength,
} from "./qr-code";

describe("QR코드 생성 및 페이로드 포맷", () => {
  it("표준 URL을 ISO/IEC 18004 규격 격자로 인코딩한다", () => {
    const r = generateQr("https://util4u.kr", { ecc: "M", border: 4 });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.version).toBe(2);
    expect(r.moduleCount).toBe(25);
    expect(r.totalSize).toBe(33); // 25 + 4*2
    expect(r.data.length).toBe(33);
    expect(r.data[0].length).toBe(33);
    expect(r.byteLength).toBe(17);
    expect(r.minPrintMm).toBe(20);
  });

  it("오류 복원율이 높아질수록 같은 입력의 버전이 유지되거나 커진다", () => {
    const sample = "https://util4u.kr/tools/qr-code/?ref=print-sample-2026";
    const versions = (["L", "M", "Q", "H"] as const).map((ecc) => {
      const r = generateQr(sample, { ecc });
      expect(r.ok).toBe(true);
      return r.ok ? r.version : 0;
    });
    expect(versions[0]).toBeLessThanOrEqual(versions[1]);
    expect(versions[1]).toBeLessThanOrEqual(versions[2]);
    expect(versions[2]).toBeLessThanOrEqual(versions[3]);
  });

  it("한글 문자열을 UTF-8 바이트 기준으로 계산해 인코딩한다", () => {
    expect(utf8ByteLength("유틸4U")).toBe(8); // 한글 2자(6B) + 4U(2B)
    const r = generateQr("유틸4U 무료 QR코드", { ecc: "M" });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.byteLength).toBe(utf8ByteLength("유틸4U 무료 QR코드"));
    expect(r.pathD.length).toBeGreaterThan(20);
  });

  it("빈 문자열이나 최대 바이트 초과 입력에는 오류를 반환한다", () => {
    expect(generateQr("").ok).toBe(false);
    const tooLong = "a".repeat(1300);
    expect(generateQr(tooLong, { ecc: "H" }).ok).toBe(false);
    expect(generateQr(tooLong, { ecc: "L" }).ok).toBe(true);
  });

  it("와이파이 페이로드를 ZXing 규격으로 생성하고 특수문자를 이스케이프한다", () => {
    expect(escapeWifiField('My;Cafe:"Net",\\1')).toBe('My\\;Cafe\\:\\"Net\\"\\,\\\\1');
    expect(buildWifiPayload({ ssid: "Cafe_Guest", password: "pass;1234", auth: "WPA" })).toBe(
      "WIFI:T:WPA;S:Cafe_Guest;P:pass\\;1234;;",
    );
    expect(buildWifiPayload({ ssid: "OpenWifi", password: "ignored", auth: "nopass", hidden: true })).toBe(
      "WIFI:T:nopass;S:OpenWifi;H:true;;",
    );
    expect(buildWifiPayload({ ssid: "   ", auth: "WPA" })).toBe("");
  });

  it("명함(vCard 3.0) 페이로드를 RFC 2426 규격으로 생성한다", () => {
    expect(escapeVcardField("A;B,C\\D\nE")).toBe("A\\;B\\,C\\\\D\\nE");
    const v = buildVcardPayload({
      name: "홍길동",
      phone: "010-1234-5678",
      email: "hong@example.com",
      org: "유틸상사",
      title: "팀장",
      url: "https://util4u.kr",
    });
    expect(v).toContain("BEGIN:VCARD\nVERSION:3.0");
    expect(v).toContain("FN:홍길동");
    expect(v).toContain("TEL;TYPE=CELL:010-1234-5678");
    expect(v).toContain("ORG:유틸상사");
    expect(v).toContain("END:VCARD");
    expect(buildVcardPayload({ name: "" })).toBe("");
  });

  it("전화번호 페이로드를 tel: URI로 정리한다", () => {
    expect(buildPhonePayload("010-1234-5678")).toBe("tel:01012345678");
    expect(buildPhonePayload("+82 10-9876-5432")).toBe("tel:+821098765432");
    expect(buildPhonePayload("   ")).toBe("");
  });

  it("SVG 문자열과 명암비를 정확히 생성·계산한다", () => {
    const r = generateQr("https://util4u.kr", { ecc: "M", border: 4 });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const svg = qrToSvgString(r, { fg: "#16181c", bg: "#ffffff", sizePx: 512 });
    expect(svg).toContain('viewBox="0 0 33 33"');
    expect(svg).toContain('width="512" height="512"');
    expect(svg).toContain('fill="#ffffff"');
    expect(svg).toContain('fill="#16181c"');

    expect(hexContrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 1);
    expect(hexContrastRatio("#ffffff", "#ffffff")).toBeCloseTo(1, 2);
    expect(relativeLuminance("#ffffff")).toBeGreaterThan(relativeLuminance("#16181c"));
  });
});
