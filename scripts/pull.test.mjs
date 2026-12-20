import { afterEach, expect, it, vi } from "vitest";
import { pull } from "./pull.mjs";

const args = { token: "t", serverId: "1", appId: "2", buildId: "B", tries: 2, waitMs: 0 };
const replies = (...statuses) => {
  const f = vi.fn();
  for (const status of statuses) f.mockResolvedValueOnce(new Response("", { status }));
  vi.stubGlobal("fetch", f);
  return f;
};
afterEach(() => vi.unstubAllGlobals());

it("새 빌드가 열릴 때까지 확인한 뒤 끝난다", async () => {
  const f = replies(200, 404, 200);
  await pull(args);
  expect(f).toHaveBeenCalledTimes(3);
  expect(f.mock.calls[0][1].body.get("branch_name")).toBe("deploy");
});
it("토큰 만료와 미반영을 성공으로 보지 않는다", async () => {
  replies(401);
  await expect(pull(args)).rejects.toThrow("토큰");
  replies(200, 404, 404);
  await expect(pull(args)).rejects.toThrow("나타나지 않습니다");
});
