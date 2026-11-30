import { test, expect } from "@playwright/test";
import { createHmac, randomUUID } from "node:crypto";

// Only Supabase's external authentication is mocked. All /api/v1 calls go
// through Next's proxy to the real FastAPI app and its isolated memory DB.
async function login(page) {
  const id = randomUUID();
  const now = Math.floor(Date.now() / 1000);
  const payload = { sub: id, email: "student@example.com", aud: "authenticated", iat: now, exp: now + 3600 };
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const unsigned = `${encode({ alg: "HS256", typ: "JWT" })}.${encode(payload)}`;
  const token = `${unsigned}.${createHmac("sha256", "test-secret-at-least-32-characters-long!!").update(unsigned).digest("base64url")}`;
  await page.route("https://auth-test.invalid/auth/v1/**", async (route) => {
    const user = { id, email: payload.email, aud: "authenticated", role: "authenticated", app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() };
    await route.fulfill({ json: { access_token: token, token_type: "bearer", expires_in: 3600, refresh_token: "test-refresh", user } });
  });
  await page.goto("/login");
  await page.getByLabel("이메일", { exact: true }).fill(payload.email);
  await page.getByLabel("비밀번호", { exact: true }).fill("test-password");
  await page.getByRole("button", { name: "로그인", exact: true }).click();
  await expect(page).toHaveURL(/dashboard$/);
  return token;
}

test("guest reads real DB notices, pagination, pending analysis and login gate", async ({ page }) => {
  await page.goto("/notices");
  await expect(page.getByText("총 24개의 공지사항")).toBeVisible();
  await expect(page.locator("article")).toHaveCount(20);
  await expect(page.getByLabel("분류").locator("option")).toHaveText(["전체", "학사", "장학", "취업", "비교과", "행사", "일반"]);
  await page.getByRole("button", { name: "다음", exact: true }).click();
  await expect(page.locator("article")).toHaveCount(4);
  await page.getByRole("link", { name: "자세히 보기 →" }).first().click();
  await expect(page.getByText("아직 분석 결과가 없습니다. 아래 원문을 확인해 주세요.")).toBeVisible();
  await expect(page.getByRole("link", { name: "로그인 →" })).toBeVisible();
  await page.goto("/bookmarks");
  await expect(page.getByText("로그인 후 이용할 수 있습니다.", { exact: false })).toBeVisible();
});

test("profile contract, recommendation, detail eligibility, bookmark and todo persist", async ({ page }) => {
  const token = await login(page);
  await page.goto("/settings");
  await expect(page.getByLabel("학과", { exact: true })).toBeVisible();
  await expect(page.getByText(/복수전공/)).toHaveCount(0);
  await page.getByLabel("죽전캠퍼스", { exact: true }).check();
  await page.getByLabel("학과", { exact: true }).fill("소프트웨어학과");
  await page.getByRole("combobox", { name: "학년", exact: true }).selectOption("3");
  await page.getByLabel("기숙사", { exact: true }).check();
  await page.getByLabel("취업", { exact: true }).check();
  const saved = page.waitForRequest((req) => req.url().endsWith("/api/v1/users/me") && req.method() === "PATCH");
  await page.getByRole("button", { name: "프로필 저장하고 맞춤 공지 보기 →" }).click();
  const saveRequest = await saved;
  expect(saveRequest.headers().authorization).toBe(`Bearer ${token}`);
  expect(saveRequest.postDataJSON()).toEqual({ campus: "죽전캠퍼스", department: "소프트웨어학과", year: 3, residence: "DORM", interests: ["취업"], onboarding_completed: true });
  await expect(page.getByText("참여 조건 충족", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText("소프트웨어학과", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "자세히 보기 →" }).click();
  await expect(page.getByText("참여 조건 충족", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "☆ 북마크 저장" }).click();
  await expect(page.getByRole("button", { name: "★ 북마크 해제" })).toBeVisible();
  await page.getByRole("button", { name: "+ 나의 준비 사항에 추가" }).click();
  await expect(page.getByText("나의 일정 및 To-do에 추가했습니다.")).toBeVisible();
  await page.goto("/bookmarks");
  await expect(page.getByRole("heading", { name: "통합 검증 취업 프로그램" })).toBeVisible();
  await page.reload();
  await expect(page.locator("article")).toHaveCount(1);
  await page.goto("/tasks");
  await expect(page.getByText("통합 검증 취업 프로그램", { exact: true })).toBeVisible();
  await page.getByRole("checkbox").click();
  await expect(page.getByRole("checkbox")).toBeChecked();
  await page.reload();
  await expect(page.getByRole("checkbox")).toBeChecked();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "삭제", exact: true }).click();
  await expect(page.getByText("표시할 준비 사항이 없습니다.")).toBeVisible();
  await page.goto("/settings");
  await expect(page.getByRole("combobox", { name: "학년", exact: true })).toHaveValue("3");
  await expect(page.getByLabel("기숙사", { exact: true })).toBeChecked();
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "로그아웃", exact: true }).click();
  await expect(page.getByText("로그인하고 맞춤 공지를 만나보세요")).toBeVisible();
  await page.goto("/settings");
  await expect(page.getByRole("link", { name: "로그인 →" })).toBeVisible();
});

test("server errors are visible and retry does not fall back to demo data", async ({ page }) => {
  await page.route("**/api/v1/notices?**", (route) => route.fulfill({ status: 503, json: { error: { message: "일시적인 서버 오류" } } }), { times: 1 });
  await page.goto("/notices");
  await expect(page.getByText("일시적인 서버 오류", { exact: true })).toBeVisible();
  await expect(page.locator("article")).toHaveCount(0);
  await page.getByRole("button", { name: "다시 시도", exact: true }).click();
  await expect(page.getByText("총 24개의 공지사항")).toBeVisible();
});

