"use client";

import { useState } from "react";

export function ArticleShareActions({ title }: { title: string }) {
  const [feedback, setFeedback] = useState("");

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setFeedback("تم نسخ رابط المقال.");
    } catch {
      setFeedback("تعذر النسخ تلقائياً؛ يمكنك نسخ الرابط من شريط العنوان.");
    }
  }

  async function shareArticle() {
    if (navigator.share) {
      try {
        await navigator.share({ title, url: window.location.href });
        setFeedback("تم فتح خيارات المشاركة.");
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
      }
    }
    await copyLink();
  }

  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="مشاركة المقال">
      <button type="button" onClick={copyLink} className="rounded-xl border border-[#C8D8CD] bg-white px-4 py-2.5 text-xs font-extrabold text-[#285C49] transition hover:-translate-y-0.5 hover:bg-[#F3F8F4] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#286448]">
        نسخ الرابط
      </button>
      <button type="button" onClick={shareArticle} className="rounded-xl border border-[#285C49] bg-[#285C49] px-4 py-2.5 text-xs font-extrabold text-white transition hover:-translate-y-0.5 hover:bg-[#1D4938] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C7A45E]">
        مشاركة المقال
      </button>
      <span className="text-xs font-semibold text-[#64756A]" role="status" aria-live="polite">{feedback}</span>
    </div>
  );
}
