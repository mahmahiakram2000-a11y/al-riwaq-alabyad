import Link from "next/link";
import { partnerSections } from "./partners-data";

export default function PartnersPage() {
  return (
    <main className="min-h-screen bg-[#E9EEE9] px-5 py-10 text-[#1D3029] md:py-14">
      <div className="mx-auto max-w-7xl">
        <header className="mb-10 rounded-[28px] border border-[#C4D1C7] bg-white p-7 text-center shadow-[0_14px_34px_rgba(24,44,35,.10)] md:p-10">
          <p className="text-sm font-extrabold text-[#9A7136]">دليل الشركاء والمهنيين</p>
          <h1 className="mt-3 text-3xl font-black text-[#173B30] md:text-5xl">الشركاء والمهنيون</h1>
        </header>

        <section aria-label="الأقسام الرئيسية" className="grid gap-5 md:grid-cols-2">
          {partnerSections.map((section) => (
            <Link
              key={section.slug}
              href={`/partners/${section.slug}`}
              className="group flex min-h-[205px] flex-col items-center justify-center rounded-[24px] border-2 border-[#789887] bg-gradient-to-br from-[#1B4438] via-[#204B3F] to-[#16372F] p-6 text-center shadow-[0_16px_34px_rgba(16,49,38,.20)] transition duration-200 hover:-translate-y-1 hover:border-[#D6BD83] hover:shadow-[0_22px_42px_rgba(16,49,38,.28)] md:p-8"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D6BD83]/65 bg-[#D6BD83]/10 text-sm font-black text-[#F0D99F]">{section.number}</span>
              <h2 className="mt-5 text-xl font-black leading-9 text-white md:text-2xl">{section.title}</h2>
              <p className="mt-2 text-sm font-extrabold leading-7 text-[#E7D5A9] md:text-base" dir="ltr">{section.french}</p>
              <span className="mt-5 text-sm font-black text-[#F0D99F]">استكشف التخصصات ←</span>
            </Link>
          ))}
        </section>
      </div>
    </main>
  );
}
