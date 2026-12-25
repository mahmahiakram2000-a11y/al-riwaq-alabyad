import Link from "next/link";
import { partnerSections } from "./partners-data";

export default function PartnersPage() {
  return (
    <main className="min-h-screen bg-[#E7EEE9] px-5 py-10 text-[#1D3029] md:py-14">
      <div className="mx-auto max-w-7xl">
        <header className="mb-10 rounded-[28px] border-2 border-[#789887] bg-white p-7 text-center shadow-[0_16px_36px_rgba(16,49,38,.14)] md:p-10">
          <p className="text-sm font-extrabold text-[#9A7136]">دليل الشركاء والمهنيين</p>
          <h1 className="mt-3 text-3xl font-black text-[#173B30] md:text-5xl">الشركاء والمهنيون</h1>
          <p className="mx-auto mt-4 max-w-3xl text-sm leading-8 text-[#52645A] md:text-base">تعرّف على مجالات العمل والتخصصات المهنية المرتبطة بالبناء والترقية العقارية في الجزائر.</p>
        </header>

        <section aria-label="الأقسام الرئيسية" className="grid gap-x-6 gap-y-8 md:grid-cols-2">
          {partnerSections.map((section) => (
            <div key={section.slug} className="flex flex-col">
              <Link
                href={`/partners/${section.slug}`}
                className="group flex min-h-[205px] flex-col items-center justify-center rounded-[24px] border-[3px] border-[#52796B] bg-gradient-to-br from-[#1B4438] via-[#204B3F] to-[#16372F] p-6 text-center shadow-[0_16px_34px_rgba(16,49,38,.24)] transition duration-200 hover:-translate-y-1 hover:border-[#D6BD83] hover:shadow-[0_22px_42px_rgba(16,49,38,.32)] focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-[#B99A5D] md:p-8"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D6BD83]/75 bg-[#D6BD83]/15 text-sm font-black text-[#F0D99F]">{section.number}</span>
                <h2 className="mt-5 text-xl font-black leading-9 text-white md:text-2xl">{section.title}</h2>
                <p className="mt-2 text-sm font-extrabold leading-7 text-[#F0D99F] md:text-base" dir="ltr">{section.french}</p>
                <span className="mt-5 text-sm font-black text-white">استكشف التخصصات ←</span>
              </Link>
              <p className="mt-3 rounded-xl border border-[#B9C9BE] bg-white/90 px-4 py-3 text-sm leading-8 text-[#344D40] shadow-[0_5px_14px_rgba(16,49,38,.08)] md:text-base">{section.description}</p>
            </div>
          ))}
        </section>
      </div>
    </main>
  );
}
