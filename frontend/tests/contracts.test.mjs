import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { CATEGORIES, profilePayload, safeUrl, formatDate } from "../src/lib/contracts.js";

test("category choices stay in sync with the AI prompt", async () => {
  const prompt = await readFile(new URL("../../crawler/app/prompts/notice_v1.txt", import.meta.url), "utf8");
  assert.equal(prompt.split(/\r?\n/).find((line) => line.startsWith("category:")), `category: ${CATEGORIES.join(", ")} 중 가장 가까운 분류를 사용한다.`);
});
test("profile only sends server fields and uses numeric year and residence enum", () => {
  const form = new FormData();
  for (const [key, value] of Object.entries({ campus: "죽전캠퍼스", department: " 소프트웨어학과 ", year: "3", residence: "DORM", doubleMajor: "이전 예시값", grade: "3학년" })) form.set(key, value);
  form.append("interests", "취업"); form.append("interests", "기숙사");
  assert.deepEqual(profilePayload(form), { campus: "죽전캠퍼스", department: "소프트웨어학과", year: 3, residence: "DORM", interests: ["취업"], onboarding_completed: true });
});
test("untrusted notice links and Korean date display", () => {
  assert.equal(safeUrl("javascript:alert(1)"), null);
  assert.equal(safeUrl("data:text/html,test"), null);
  assert.equal(safeUrl("https://example.com/notice"), "https://example.com/notice");
  assert.equal(formatDate(null), "미정");
  assert.match(formatDate("2026-11-29T16:00:00Z"), /2026.*11.*30/);
});
