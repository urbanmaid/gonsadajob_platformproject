"use client";

import { useState } from "react";
import Link from "next/link";
import styles from "./page.module.css";
import { useSession } from "./SessionProvider";
import { useApi, request } from "../lib/useApi";
import { getSupabase } from "../lib/supabase";
import { CATEGORIES, RESIDENCES, ELIGIBILITY_LABELS, formatDate } from "../lib/contracts";
import ApiState from "./ApiState";
import Pagination from "./Pagination";

export default function Dashboard({ initialMenu = "dashboard" }) {
  const { session, ready } = useSession();
  const profile = useApi("/users/me", { authenticated: true });
  const userProfile = profile.data;
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [includeNeedsCheck, setIncludeNeedsCheck] = useState(true);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(null);
  const personal = initialMenu === "dashboard" && Boolean(session);
  const bookmarks = initialMenu === "bookmarks";
  const params = new URLSearchParams({ page: String(page), limit: "20" });
  if (personal) params.set("include_needs_check", String(includeNeedsCheck));
  if (!personal && !bookmarks) {
    if (query) params.set("q", query);
    if (category) params.set("category", category);
  }
  const endpoint = bookmarks ? "/bookmarks" : personal ? "/recommendations" : "/notices";
  const resource = useApi(`${endpoint}?${params}`, { authenticated: bookmarks || personal });
  const entries = resource.data?.items || [];
  const notices = entries.map((item) => item.notice || item);

  async function toggleBookmark(notice) {
    if (!session) { setMessage("북마크는 로그인 후 사용할 수 있습니다."); return; }
    setPending(notice.id); setMessage("");
    try {
      await request(notice.bookmarked ? `/bookmarks/${notice.id}` : "/bookmarks", {
        method: notice.bookmarked ? "DELETE" : "POST",
        ...(notice.bookmarked ? {} : { body: { notice_id: notice.id } }),
      });
      if (bookmarks && notices.length === 1 && page > 1) setPage(page - 1);
      else resource.reload();
    } catch (error) { setMessage(error.message); }
    finally { setPending(null); }
  }
  async function logout() {
    try {
      const { error } = await getSupabase().auth.signOut();
      if (error) throw error;
      setPage(1); setMessage("");
    } catch { setMessage("로그아웃하지 못했습니다. 다시 시도해 주세요."); }
  }
  return <div className={styles.page}>
    <header className={styles.header}>
      <Link href="/" className={styles.brand}><div className={styles.logo}>✓</div><div><h1>공사다잡</h1><p>공지사항 다 잡아</p></div></Link>
      <nav className={styles.navigation}>
        <Link href="/dashboard" className={initialMenu === "dashboard" ? styles.active : ""}>대시보드</Link>
        <Link href="/notices" className={initialMenu === "all" ? styles.active : ""}>전체 공지</Link>
        <Link href="/bookmarks" className={bookmarks ? styles.active : ""}>북마크</Link>
        <Link href="/tasks">일정 및 To-do</Link>
      </nav>
    </header>
    <main className={styles.dashboard}>
      <aside className={styles.sidebar}>
        <section className={styles.taskSection}>
          <p className={styles.eyebrow}>MY PROFILE</p><h2>나의 대학생활</h2>
          {session && <ApiState resource={profile} />}
          {userProfile && <div className={styles.account}><div>
            <p>{userProfile.campus || "캠퍼스 미설정"}</p>
            <p>{userProfile.department || "학과 미설정"}</p>
            <p>{userProfile.year ? `${userProfile.year}학년` : "학년 미설정"} · {RESIDENCES[userProfile.residence] || "거주 방식 미설정"}</p>
            <p>관심 분야: {userProfile.interests.join(", ") || "전체"}</p>
          </div></div>}
          <p><Link href="/settings">프로필 설정 →</Link></p>
          <p><Link href="/tasks">나의 일정 및 준비 사항 →</Link></p>
          {ready && (session ? <button onClick={logout}>로그아웃</button> : <p><Link href="/login">로그인</Link> · <Link href="/register">회원가입</Link></p>)}
        </section>
      </aside>
      <section className={styles.content}>
        <div className={styles.welcome}><p className={styles.eyebrow}>DANKOOK UNIVERSITY · CAMPUS NOTICE</p><h2>학교 소식, 이제 한곳에서.</h2><p>나에게 필요한 단국대학교 공지사항을 확인하세요.</p></div>
        {initialMenu === "dashboard" && <div className={styles.profileBanner}>
          <div><strong>{personal ? "나의 프로필에 맞춘 추천" : "로그인하고 맞춤 공지를 만나보세요"}</strong>
            <p>{personal ? "참여 조건, 관심 분야, 학과, 마감일을 바탕으로 추천합니다. 분석 전 공지는 전체 공지에서 확인하세요." : "지금은 전체 공지를 보여드립니다. 프로필을 저장하면 맞춤 추천을 이용할 수 있습니다."}</p></div>
          <Link href={session ? "/settings" : "/login"}>{session ? "프로필 수정 →" : "로그인 →"}</Link>
        </div>}
        <div className={styles.noticeHeader}><div><h2>{bookmarks ? "저장한 공지사항" : personal ? "맞춤 공지사항" : "전체 공지사항"}</h2>
          {resource.data && <p>총 {resource.data.total}개의 공지사항</p>}</div></div>
        {!personal && !bookmarks && <form className={styles.filters} onSubmit={(event) => { event.preventDefault(); setQuery(search.trim()); setPage(1); }}>
          <label>검색<input className={styles.search} type="search" maxLength={100} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="제목·본문 검색" /></label>
          <label>분류<select value={category} onChange={(event) => { setCategory(event.target.value); setPage(1); }}><option value="">전체</option>{CATEGORIES.map((item) => <option key={item}>{item}</option>)}</select></label>
          <button type="submit">검색</button>
        </form>}
        {personal && <label><input type="checkbox" checked={includeNeedsCheck} onChange={(event) => { setIncludeNeedsCheck(event.target.checked); setPage(1); }} /> 추가 확인이 필요한 공지도 포함</label>}
        {message && <p role="alert">{message}</p>}
        <ApiState resource={resource} />
        <div className={styles.noticeGrid}>
          {notices.map((notice, index) => <article className={styles.noticeCard} key={notice.id}>
            <div className={styles.cardTop}><span className={styles.category} data-category={notice.category}>{notice.category || "분석 대기"}</span>
              <button className={styles.bookmark} disabled={pending !== null} aria-label={notice.bookmarked ? "북마크 해제" : "북마크 추가"} aria-pressed={notice.bookmarked} onClick={() => toggleBookmark(notice)}>{notice.bookmarked ? "★" : "☆"}</button></div>
            <h3>{notice.title}</h3>
            <span className={styles.aiLabel}>{notice.analysis_status === "REVIEW_REQUIRED" ? "AI 요약 · 원문 확인 필요" : "AI 요약"}</span>
            <p className={styles.summary}>{notice.summary_lines.join(" ") || "아직 분석 결과가 없습니다. 원문을 확인해 주세요."}</p>
            {personal && <div><strong>{ELIGIBILITY_LABELS[entries[index].eligibility]}</strong><p>{entries[index].reasons.join(" · ")}</p></div>}
            <div className={styles.cardMeta}><span>{notice.source.board_name}</span><span>{formatDate(notice.published_at)}</span></div>
            <div className={styles.cardBottom}><strong>마감 {formatDate(notice.deadline)}</strong><Link href={`/notices/${notice.id}`}>자세히 보기 →</Link></div>
          </article>)}
        </div>
        {resource.data && notices.length === 0 && <div className={styles.empty}>{personal ? "현재 추천할 분석 완료 공지가 없습니다. 전체 공지를 확인하거나 프로필을 설정해 주세요." : "표시할 공지사항이 없습니다."}</div>}
        <Pagination page={page} total={resource.data?.total || 0} onChange={setPage} />
        <footer className={styles.footer}>공사다잡 · 단국대학교 인공지능융합플랫폼 프로젝트</footer>
      </section>
    </main>
  </div>;
}
