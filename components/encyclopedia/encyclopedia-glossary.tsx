"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { encyclopediaGlossary, encyclopediaArticles } from "@/data/mock/encyclopedia-articles";
import { matchesEncyclopediaSearch, normalizeEncyclopediaSearch } from "@/lib/encyclopedia/search";

export default function EncyclopediaGlossary() {
  const [query, setQuery] = useState("");
  const normalized = normalizeEncyclopediaSearch(query);
  const terms = useMemo(
    () => encyclopediaGlossary.filter(([fr, ar, definition]) =>
      matchesEncyclopediaSearch(normalized, fr, ar, definition)
    ),
    [normalized]
  );
  const related = encyclopediaArticles.filter((article) => article.section === "glossary");

  return (
    <main dir="rtl" className="min-h-screen bg-[#F2F6F3] px-4 py-8 text-[#1D3029] sm:px-6 md:py-12">
      <div className="mx-auto max-w-6xl">
        <nav aria-label="مسار التنقل" className="mb-6 rounded-xl border border-[#DFE8E1] bg-white px-4 py-3 text-xs font-bold text-[#58675D] shadow-sm">
          <Link href="/">الرواق الأبيض</Link><span className="mx-2">←</span><Link href="/encyclopedia">الموسوعة العقارية</Link><span className="mx-2">←</span><span className="text-[#153B2E]">المعجم العقاري</span>
        </nav>

        <header className="mb-8 rounded-[28px] border-2 border-[#5C8190] bg-white p-7 shadow-[0_12px_26px_rgba(24,44,67,.08)] md:p-10">
          <p className="text-xs font-black text-[#5C8190]">GLOSSAIRE IMMOBILIER</p>
          <h1 className="mt-3 text-2xl font-black leading-relaxed text-[#153B2E] md:text-4xl">المعجم العقاري</h1>
          <p className="mt-4 max-w-3xl text-sm leading-8 text-[#58675D]">قاموس تمهيدي للمصطلحات العقارية والإدارية والهندسية المتداولة في الجزائر، مع مقابلاتها باللغة الفرنسية وشروح مبسطة تساعد على فهم السياق.</p>
          <label htmlFor="glossary-search" className="sr-only">ابحث في المصطلحات</label>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            <input id="glossary-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ابحث بالعربية أو الفرنسية..." className="min-h-12 min-w-0 flex-1 rounded-xl border border-[#C8D8DE] bg-[#F5F8F9] px-4 text-sm outline-none focus:border-[#5C8190] focus:ring-2 focus:ring-[#5C8190]/20" />
            {query && <button type="button" onClick={() => setQuery("")} className="min-h-12 rounded-xl border border-[#C8D8DE] bg-white px-5 text-sm font-bold text-[#426875]">مسح البحث</button>}
          </div>
        </header>

        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-black text-[#153B2E]">المصطلحات والتعريفات</h2>
          <span className="rounded-full border border-[#C8D8DE] bg-white px-3 py-2 text-xs font-bold text-[#5C8190]">{terms.length} من {encyclopediaGlossary.length} مصطلحات</span>
        </div>
        {terms.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {terms.map(([french, arabic, definition]) => (
              <article key={french} className="rounded-2xl border border-[#D5E1E5] bg-white p-5 shadow-[0_4px_12px_rgba(24,44,67,.06)]">
                <h3 className="text-lg font-black leading-8 text-[#214632]">{arabic}</h3>
                <p dir="ltr" className="mt-1 text-sm font-bold text-[#5C8190]">{french}</p>
                <p className="mt-4 border-t border-[#E8EEF0] pt-3 text-sm leading-8 text-[#58675D]">{definition}</p>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[#B8CBD2] bg-white p-8 text-center text-sm leading-7 text-[#68796D]">لا توجد مصطلحات مطابقة. جرّب كلمة أخرى بالعربية أو الفرنسية.</div>
        )}

        <section className="mt-10 rounded-[26px] border border-[#D6E1D9] bg-white p-6 shadow-sm md:p-8">
          <h2 className="text-xl font-black text-[#153B2E]">موضوعات تساعد على فهم المصطلحات</h2>
          <p className="mt-2 text-sm leading-7 text-[#68796D]">مواد تمهيدية مرتبطة ببعض المفاهيم الواردة في المعجم، وما تزال مسودات تحريرية غير مراجعة.</p>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {related.map((article) => (
              <Link key={article.slug} href={"/encyclopedia/" + article.section + "/" + article.slug} className="rounded-xl border border-[#DFE8E1] bg-[#F8FAF8] p-4 transition hover:-translate-y-0.5 hover:border-[#5C8190] hover:bg-white">
                <strong className="block text-sm leading-7 text-[#244735]">{article.title}</strong>
                <span className="mt-2 block text-xs leading-6 text-[#68796D]">{article.excerpt}</span>
                <span className="mt-3 block text-xs font-bold text-[#5C8190]">قراءة المسودة ←</span>
              </Link>
            ))}
          </div>
        </section>

        <p className="mt-7 rounded-xl border border-[#E5D9BD] bg-[#FBF8EF] p-4 text-xs leading-7 text-[#74684D]">تنويه: هذه تعريفات تمهيدية لأغراض التثقيف العام، ولا تكفي وحدها لتحديد الوضعية القانونية أو الفنية لعقار بعينه. تخضع المصطلحات ذات الأثر القانوني للمراجعة بالرجوع إلى النصوص الرسمية والمختصين قبل النشر.</p>
      </div>
    </main>
  );
}
