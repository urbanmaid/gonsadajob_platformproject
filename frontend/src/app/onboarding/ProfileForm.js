"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import styles from "../login/login.module.css";
import profile from "./onboarding.module.css";
import { CATEGORIES, RESIDENCES, profilePayload } from "../../lib/contracts";
import { useApi, request } from "../../lib/useApi";
import ApiState from "../ApiState";

export default function ProfileForm({ isSettings = false }) {
  const router = useRouter();
  const resource = useApi("/users/me", { authenticated: true });
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const saved = resource.data;
  async function handleSave(event) {
    event.preventDefault();
    const payload = profilePayload(new FormData(event.currentTarget));
    if (!payload.department) { setMessage("학과를 입력해 주세요."); return; }
    setBusy(true); setMessage("");
    try {
      await request("/users/me", { method: "PATCH", body: payload });
      router.push("/dashboard");
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  }
  async function handleReset() {
    if (!window.confirm("개인화 프로필을 초기화하시겠습니까?")) return;
    setBusy(true); setMessage("");
    try {
      await request("/users/me", { method: "PATCH", body: {
        campus: null, department: null, year: null, residence: null, interests: [], onboarding_completed: false,
      } });
      resource.reload();
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  }
  return <main className={styles.page}><div className={styles.card} style={{ maxWidth: 650 }}>
    <Link href="/" className={styles.brand}><div className={styles.logo}>✓</div><h1>공사다잡</h1><p>공지사항 다 잡아</p></Link>
    <div className={styles.heading}><h2>{isSettings ? "마이페이지" : "나에게 맞는 공지 찾기"}</h2><p>대학생활 정보와 관심 분야를 설정하세요.</p></div>
    <ApiState resource={resource} />
    {saved && <form key={saved.updated_at} className={styles.form} onSubmit={handleSave}>
      <fieldset disabled={busy} className={profile.group}><legend>개인화 프로필</legend>
        <label className={styles.field}>소속 대학교<input value="단국대학교" readOnly /></label>
        <fieldset className={profile.group}><legend>소속 캠퍼스</legend><div className={profile.twoColumns}>
          {["죽전캠퍼스", "천안캠퍼스"].map((campus) => <label key={campus} className={profile.option}><input type="radio" name="campus" value={campus} defaultChecked={saved.campus === campus} required />{campus}</label>)}
        </div></fieldset>
        <label className={styles.field}>학과<input name="department" maxLength={100} defaultValue={saved.department || ""} placeholder="예: 소프트웨어학과" required /></label>
        <label className={styles.field}>학년<select name="year" className={profile.select} defaultValue={saved.year || ""} required><option value="" disabled>학년을 선택해 주세요</option>{[1, 2, 3, 4, 5, 6].map((year) => <option key={year} value={year}>{year}학년</option>)}</select></label>
        <fieldset className={profile.group}><legend>관심 분야</legend><p className={profile.help}>여러 분야를 선택할 수 있습니다. 선택하지 않으면 전체 분야를 대상으로 합니다.</p><div className={profile.interestGrid}>
          {CATEGORIES.map((interest) => <label key={interest} className={profile.option}><input type="checkbox" name="interests" value={interest} defaultChecked={saved.interests.includes(interest)} />{interest}</label>)}
        </div></fieldset>
        <fieldset className={profile.group}><legend>거주 방식</legend><div className={profile.threeColumns}>
          {Object.entries(RESIDENCES).map(([value, label]) => <label key={value} className={profile.option}><input type="radio" name="residence" value={value} defaultChecked={saved.residence === value} required />{label}</label>)}
        </div></fieldset>
        <div className={profile.info}>프로필은 로그인한 계정에 저장되며 공지 추천과 참여 조건 확인에 사용됩니다. 학점·어학점수 등 입력되지 않은 자격은 추가 확인이 필요한 것으로 표시됩니다.</div>
        <button type="submit" className={styles.submit}>{busy ? "저장 중…" : "프로필 저장하고 맞춤 공지 보기 →"}</button>
        {isSettings && <button type="button" onClick={handleReset}>개인화 프로필 초기화</button>}
      </fieldset>
    </form>}
    {message && <p className={styles.message} role="alert">{message}</p>}
    <Link href="/" className={styles.back}>← 메인 화면으로 돌아가기</Link>
  </div></main>;
}
