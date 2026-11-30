import Link from "next/link";

export default function ApiState({ resource }) {
  if (resource.loading) return <p role="status">불러오는 중입니다…</p>;
  if (resource.loginRequired || resource.error?.status === 401) {
    return <p role="status">로그인 후 이용할 수 있습니다. <Link href="/login">로그인 →</Link></p>;
  }
  if (resource.error) return <div role="alert"><p>{resource.error.message}</p><button onClick={resource.reload}>다시 시도</button></div>;
  return null;
}
