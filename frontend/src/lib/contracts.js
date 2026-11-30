// crawler/app/prompts/notice_v1.txt 및 server/app/schemas.py와 같은 계약.
export const CATEGORIES = ["학사", "장학", "취업", "비교과", "행사", "일반"];
export const RESIDENCES = { DORM: "기숙사", OFF_CAMPUS: "자취", HOME: "통학" };
export const ELIGIBILITY_LABELS = {
  ELIGIBLE: "참여 조건 충족", NOT_ELIGIBLE: "참여 조건 불충족",
  NEEDS_CHECK: "추가 확인 필요", NO_REQUIREMENTS: "별도 참여 조건 없음",
  NOT_ANALYZED: "분석 대기 중",
};
export function profilePayload(form) {
  return {
    campus: form.get("campus"), department: String(form.get("department") || "").trim(),
    year: Number(form.get("year")), residence: form.get("residence"),
    interests: form.getAll("interests").filter((value) => CATEGORIES.includes(value)),
    onboarding_completed: true,
  };
}
export function formatDate(value) {
  if (!value) return "미정";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "미정" : new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(date);
}
export function safeUrl(value) {
  try { const url = new URL(value); return ["http:", "https:"].includes(url.protocol) ? url.href : null; }
  catch { return null; }
}
