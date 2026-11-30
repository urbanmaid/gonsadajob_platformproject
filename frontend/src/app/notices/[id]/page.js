"use client";

import { useParams } from "next/navigation";
import { Suspense } from "react";
import NoticeDetail from "./NoticeDetail";

function NoticeRoute() {
  const { id } = useParams();
  return <NoticeDetail key={id} id={id} />;
}

export default function NoticePage() {
  return <Suspense fallback={<p role="status">공지를 불러오는 중입니다…</p>}><NoticeRoute /></Suspense>;
}
