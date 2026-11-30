
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSupabase } from "../../lib/supabase";
import styles from "./login.module.css";

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");

  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleLogin(event) {
    event.preventDefault();

    const client = getSupabase();
    if (!client) { setMessage("로그인 서비스가 아직 설정되지 않았습니다. 관리자에게 문의해 주세요."); return; }
    const form = new FormData(event.currentTarget);
    setBusy(true); setMessage("");
    try {
      const { error } = await client.auth.signInWithPassword({ email: form.get("email"), password: form.get("password") });
      if (error) throw error;
      router.push("/dashboard");
    } catch { setMessage("로그인하지 못했습니다. 이메일·비밀번호와 이메일 인증 여부를 확인해 주세요."); }
    finally { setBusy(false); }
  }

  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <Link href="/" className={styles.brand}>
          <div className={styles.logo}>✓</div>
          <h1>공사다잡</h1>
          <p>공지사항 다 잡아</p>
        </Link>

        <div className={styles.school}>
          단국대학교 공지사항 개인화 서비스
        </div>

        <div className={styles.heading}>
          <h2>로그인</h2>
          <p>
            나에게 필요한 학교 소식을 만나보세요.
          </p>
        </div>

        <form
          className={styles.form}
          onSubmit={handleLogin}
        >
          <label className={styles.field}>
            이메일
            <input
              type="email"
              name="email"
              placeholder="이메일을 입력해 주세요"
              autoComplete="email"
              required
            />
          </label>

          <div className={styles.field}>
            <label htmlFor="password">
              비밀번호
            </label>

            <div className={styles.passwordBox}>
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                placeholder="비밀번호를 입력해 주세요"
                autoComplete="current-password"
                required
              />

              <button
                type="button"
                className={styles.toggle}
                onClick={() =>
                  setShowPassword(!showPassword)
                }
              >
                {showPassword ? "숨기기" : "보기"}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className={styles.submit}
          >
            로그인
          </button>

          {message && (
            <p
              className={styles.message}
              role="status"
            >
              {message}
            </p>
          )}
        </form>

        <div className={styles.signup}>
          아직 계정이 없으신가요?
          <Link href="/register">
            회원가입
          </Link>
        </div>

        <Link
          href="/"
          className={styles.back}
        >
          ← 메인 화면으로 돌아가기
        </Link>
      </div>

      <footer className={styles.footer}>
        공사다잡 · 인공지능융합플랫폼 프로젝트
      </footer>
    </main>
  );
}
