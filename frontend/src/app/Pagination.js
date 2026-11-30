export default function Pagination({ page, total, limit = 20, onChange }) {
  if (total <= limit) return null;
  return <nav aria-label="페이지 이동" style={{ display: "flex", gap: 16, margin: "24px 0" }}>
    <button disabled={page <= 1} onClick={() => onChange(page - 1)}>이전</button>
    <span>{page} / {Math.ceil(total / limit)}</span>
    <button disabled={page * limit >= total} onClick={() => onChange(page + 1)}>다음</button>
  </nav>;
}
