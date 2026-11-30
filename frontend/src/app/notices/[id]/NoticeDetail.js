"use client";

import { useState } from "react";
import Link from "next/link";
import styles from "./detail.module.css";
import { useApi, request } from "../../../lib/useApi";
import { useSession } from "../../SessionProvider";
import { ELIGIBILITY_LABELS, formatDate, safeUrl } from "../../../lib/contracts";
import ApiState from "../../ApiState";

function ExternalLink({ url, children }) {
  const href = safeUrl(url);
  return href ? <a href={href} target="_blank" rel="noopener noreferrer">{children} ↗</a> : <span>{children}</span>;
}

export default function NoticeDetail({ id }) {
  const { session } = useSession();
  const resource = useApi(`/notices/${encodeURIComponent(id)}`);
  const eligibility = useApi(resource.data ? `/notices/${encodeURIComponent(id)}/eligibility` : null, { authenticated: true });
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [taskAdded, setTaskAdded] = useState(false);
  const notice = resource.data;
  async function mutate(action) {
    if (!session) { setMessage("로그인 후 사용할 수 있습니다."); return; }
    setBusy(true); setMessage("");
    try {
      if (action === "bookmark") {
        await request(notice.bookmarked ? `/bookmarks/${notice.id}` : "/bookmarks", {
          method: notice.bookmarked ? "DELETE" : "POST",
          ...(notice.bookmarked ? {} : { body: { notice_id: notice.id } }),
        });
        resource.reload();
      } else {
        await request("/todos", { method: "POST", body: { notice_id: notice.id } });
        setTaskAdded(true); setMessage("나의 일정 및 To-do에 추가했습니다.");
      }
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  }
  return <div className={styles.page}>
    <header className={styles.header}><Link href="/" className={styles.brand}><div className={styles.logo}>✓</div><strong>공사다잡</strong></Link><Link href="/notices" className={styles.backButton}>← 공지 목록</Link></header>
    <main className={styles.container}>
      <ApiState resource={resource} />
      {notice && <article className={styles.card}>
        <div className={styles.badges}><span className={styles.category}>{notice.category || "분석 대기"}</span></div>
        <h1>{notice.title}</h1>
        <div className={styles.meta}><span>{notice.source.server_name} · {notice.source.board_name}</span><span>{formatDate(notice.published_at)}</span></div>
        <p className={styles.deadline}>신청 마감 <strong>{formatDate(notice.deadline)}</strong></p>
        <div className={styles.actionRow}><button className={styles.saveButton} disabled={busy} aria-pressed={notice.bookmarked} onClick={() => mutate("bookmark")}>{notice.bookmarked ? "★ 북마크 해제" : "☆ 북마크 저장"}</button></div>
        <section className={styles.summaryBox}><h2>AI 요약</h2>
          {notice.summary_lines.length ? notice.summary_lines.map((line, index) => <p key={index}>{line}</p>) : <p>아직 분석 결과가 없습니다. 아래 원문을 확인해 주세요.</p>}
          {(notice.review_required || notice.attachment_check_needed) && <p className={styles.warning}>원문·첨부파일에 추가 조건이 있을 수 있습니다. 신청 전에 반드시 확인해 주세요.</p>}
        </section>
        <section className={styles.section}><h2>나의 참여 가능 여부</h2><ApiState resource={eligibility} />
          {eligibility.data && <div className={styles.eligibility} data-type={eligibility.data.status === "ELIGIBLE" ? "matched" : eligibility.data.status === "NOT_ELIGIBLE" ? "unmatched" : "unknown"}>
            <strong>{ELIGIBILITY_LABELS[eligibility.data.status]}</strong>
            {eligibility.data.notes.map((note, index) => <p key={index}>{note}</p>)}
            {eligibility.data.groups.map((group) => <div key={group.logic_group}><h3>조건 그룹 {group.logic_group} · {ELIGIBILITY_LABELS[group.status]}</h3>
              {group.conditions.map((condition) => <div key={condition.requirement_id} className={styles.condition}><p>{condition.mandatory ? "필수" : "우대"} · {condition.reason}</p>{condition.evidence_text && <p>원문 근거: {condition.evidence_text}</p>}</div>)}
            </div>)}
          </div>}
          <Link className={styles.profileLink} href="/settings">내 프로필 수정 →</Link>
        </section>
        <section className={styles.section}><h2>공지 본문</h2><p style={{ whiteSpace: "pre-wrap" }}>{notice.content_text || "본문 텍스트가 없습니다. 공식 원문과 첨부파일을 확인해 주세요."}</p></section>
        <section className={styles.section}><h2>신청 방법 및 준비 사항</h2><p>{notice.application_method || "공식 원문에서 신청 방법을 확인해 주세요."}</p>
          {notice.documents.map((document, index) => <p key={index} className={styles.todo}>· {document}</p>)}
          <button className={styles.addTaskButton} disabled={busy || taskAdded} onClick={() => mutate("todo")}>{taskAdded ? "준비 사항에 추가됨" : "+ 나의 준비 사항에 추가"}</button> <Link href="/tasks">일정 및 To-do 보기 →</Link>
        </section>
        <section className={styles.section}><h2>일정</h2>{notice.events.length ? notice.events.map((event) => <p key={event.id}>{event.title}: {formatDate(event.start_at || event.end_at)}{event.start_at && event.end_at && event.start_at !== event.end_at ? ` ~ ${formatDate(event.end_at)}` : ""}</p>) : <p>확인된 일정이 없습니다.</p>}</section>
        <section className={styles.sourceBox}><h2>공식 원문 및 첨부파일</h2><p><ExternalLink url={notice.source_url}>공식 공지사항 원문</ExternalLink></p>
          {notice.attachments.map((attachment) => <p key={attachment.id}><ExternalLink url={attachment.file_url}>{attachment.file_name}</ExternalLink></p>)}
        </section>
      </article>}
      {message && <p role="status">{message}</p>}
    </main>
  </div>;
}
