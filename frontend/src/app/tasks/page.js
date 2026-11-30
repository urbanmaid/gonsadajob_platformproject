
"use client";

import { useState } from "react";
import Link from "next/link";
import { useApi, request } from "../../lib/useApi";
import { formatDate } from "../../lib/contracts";
import ApiState from "../ApiState";
import Pagination from "../Pagination";
import styles from "./tasks.module.css";

export default function TasksPage() {
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const params = new URLSearchParams({ page: String(page), limit: "20" });
  if (filter !== "all") params.set("done", String(filter === "completed"));
  const resource = useApi(`/todos?${params}`, { authenticated: true });
  const tasks = resource.data?.items || [];
  const completedCount = tasks.filter((task) => task.done).length;
  const remainingCount = tasks.length - completedCount;
  const progress = tasks.length ? Math.round(completedCount / tasks.length * 100) : 0;
  async function mutateTask(id, remove = false) {
    if (remove && !window.confirm("해당 준비 사항을 삭제하시겠습니까?")) return;
    setBusy(true); setMessage("");
    try {
      await request(`/todos/${id}`, { method: remove ? "DELETE" : "PATCH",
        ...(remove ? {} : { body: { done: !tasks.find((task) => task.id === id).done } }),
      });
      if (tasks.length === 1 && page > 1) setPage(page - 1);
      else resource.reload();
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  }
  function toggleTask(id) { return mutateTask(id); }
  function removeTask(id) { return mutateTask(id, true); }

  const filteredTasks = tasks;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Link href="/" className={styles.brand}>
          <div className={styles.logo}>✓</div>

          <div>
            <h1>공사다잡</h1>
            <p>공지사항 다 잡아</p>
          </div>
        </Link>

        <nav className={styles.navigation}>
          <Link href="/dashboard">대시보드</Link>
          <Link href="/notices">전체 공지</Link>
          <Link href="/bookmarks">북마크</Link>
          <Link
            href="/tasks"
            className={styles.active}
            aria-current="page"
          >
            일정 및 To-do
          </Link>
        </nav>
      </header>

      <main className={styles.container}>
        <section className={styles.hero}>
          <p>MY SCHEDULE & TO-DO</p>
          <h2>나의 일정 및 준비 사항</h2>
          <span>
            중요한 공지의 마감일과 준비 사항을
            한곳에서 관리하세요.
          </span>
        </section>

        <div className={styles.stats}>
          <div className={styles.stat}>
            <p>현재 페이지 준비 사항</p>
            <strong>{tasks.length}개</strong>
          </div>

          <div className={styles.stat}>
            <p>준비 중</p>
            <strong style={{ color: "#315bea" }}>
              {remainingCount}개
            </strong>
          </div>

          <div className={styles.stat}>
            <p>준비 완료</p>
            <strong style={{ color: "#198754" }}>
              {completedCount}개
            </strong>
          </div>
        </div>

        <section className={styles.progressCard}>
          <div className={styles.progressHeader}>
            <h3>현재 페이지 준비 진행률</h3>
            <strong>{progress}%</strong>
          </div>

          <div
            className={styles.progressTrack}
            role="progressbar"
            aria-label="준비 진행률"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className={styles.progressBar}
              style={{ width: `${progress}%` }}
            />
          </div>
        </section>

        <ApiState resource={resource} />
        {message && <p role="alert">{message}</p>}
        <section className={styles.listCard}>
          <div className={styles.listHeader}>
            <div>
              <h3>준비 사항 목록</h3>
              <p>마감일이 빠른 순서대로 표시됩니다.</p>
            </div>

            <div className={styles.filters}>
              {[
                ["all", "전체"],
                ["pending", "준비 중"],
                ["completed", "완료"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  className={
                    filter === value
                      ? styles.selected
                      : ""
                  }
                  aria-pressed={filter === value}
                  onClick={() => { setFilter(value); setPage(1); }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {resource.data && filteredTasks.length === 0 && (
            <div className={styles.empty}>
              <p>표시할 준비 사항이 없습니다.</p>
              <Link href="/notices">
                공지사항 확인하기 →
              </Link>
            </div>
          )}

          {filteredTasks.map((task) => {
            const noticeId = task.notice_id;

            return (
              <article
                key={task.id}
                className={styles.task}
                data-done={task.done}
              >
                <label className={styles.taskCheck}>
                  <input
                    type="checkbox"
                    checked={task.done}
                    disabled={busy}
                    onChange={() => toggleTask(task.id)}
                  />

                  <div>
                    <strong
                      className={
                        task.done
                          ? styles.completed
                          : ""
                      }
                    >
                      {task.title}
                    </strong>

                    <p>
                      마감일 {formatDate(task.due_at)}
                    </p>
                  </div>
                </label>

                <div className={styles.taskActions}>
                  {noticeId && (
                    <Link href={`/notices/${noticeId}`}>
                      관련 공지 →
                    </Link>
                  )}

                  <button
                    disabled={busy}
                    onClick={() => removeTask(task.id)}
                  >
                    삭제
                  </button>
                </div>
              </article>
            );
          })}
        </section>

        <Pagination page={page} total={resource.data?.total || 0} onChange={setPage} />
        <div className={styles.info}>준비 사항은 로그인한 계정에 저장됩니다. 총 {resource.data?.total || 0}개 · 날짜는 한국 시간 기준입니다.</div>

        <Link
          href="/dashboard"
          className={styles.back}
        >
          ← 대시보드로 돌아가기
        </Link>

        <footer className={styles.footer}>
          공사다잡 · 단국대학교 인공지능융합플랫폼 프로젝트
        </footer>
      </main>
    </div>
  );
}
