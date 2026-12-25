import Link from "next/link";
import { notFound } from "next/navigation";
import { partnerSections } from "../partners-data";

export function generateStaticParams() {
  return partnerSections.map((section) => ({ section: section.slug }));
}

export const dynamicParams = false;

export default async function PartnerSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section: slug } = await params;
  const section = partnerSections.find((item) => item.slug === slug);
  if (!section) notFound();

  return (
    <main className="min-h-screen bg-[#E9EEE9] px-5 py-10 text-[#1D3029] md:py-14">
      <div className="mx-auto max-w-7xl">
        <nav aria-label="مسار التنقل" className="mb-6 text-sm font-bold text-[#52645A]">
          <Link href="/" className="hover:text-[#173B30]">الرواق الأبيض</Link>
          <span className="mx-2">←</span>
          <Link href="/partners" className="hover:text-[#173B30]">الشركاء والمهنيون</Link>
        </nav>

        <header className="mb-9 rounded-[28px] border border-[#C4D1C7] bg-white p-7 text-center shadow-[0_14px_34px_rgba(24,44,35,.10)] md:p-10">
          <p className="text-sm font-extrabold text-[#9A7136]">القسم {section.number}</p>
          <h1 className="mt-3 text-2xl font-black leading-10 text-[#173B30] md:text-4xl">{section.title}</h1>
          <p className="mt-2 text-base font-extrabold leading-8 text-[#8B7042] md:text-lg" dir="ltr">{section.french}</p>
          <p className="mx-auto mt-5 max-w-4xl text-base leading-9 text-[#52645A]">{section.description}</p>
          <p className="mt-4 text-sm font-black text-[#285C49]">{section.specialties.length} تخصصاً</p>
        </header>

        <section aria-label="تخصصات القسم" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {section.specialties.map((specialty, index) => (
            <article key={specialty.ar} className="flex min-h-[190px] flex-col rounded-2xl border border-[#B8CDBD] bg-[#F8FAF7] p-5 text-center shadow-[0_8px_18px_rgba(9,35,24,.12)] transition duration-200 hover:-translate-y-1 hover:border-[#B99A5D] hover:bg-white hover:shadow-[0_15px_28px_rgba(5,25,17,.20)]">
              <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl border border-[#D4C39E] bg-[#F3EEDF] text-sm font-black text-[#775D2E]">{String(index + 1).padStart(2, "0")}</span>
              <h2 className="mt-3 text-base font-black leading-8 text-[#243D30] md:text-lg">{specialty.ar}</h2>
              <p className="mt-1 text-sm font-extrabold leading-7 text-[#52645A]" dir="ltr">{specialty.fr}</p>
              <p className="mt-3 text-sm leading-7 text-[#52645A]">{specialty.description}</p>
            </article>
          ))}
        </section>

        <div className="mt-9 text-center">
          <Link href="/partners" className="inline-flex rounded-xl border border-[#52796B] bg-white px-6 py-3 font-extrabold text-[#1B4438] shadow-sm hover:bg-[#F1F6F2]">← العودة إلى الشركاء والمهنيين</Link>
        </div>
      </div>
    </main>
  );
}
