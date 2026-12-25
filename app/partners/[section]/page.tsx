import Link from "next/link";
import { notFound } from "next/navigation";
import { partnerSections, specialtySlug } from "../partners-data";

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
    <main className="min-h-screen bg-[#E7EEE9] px-5 py-10 text-[#1D3029] md:py-14">
      <div className="mx-auto max-w-7xl">
        <nav aria-label="مسار التنقل" className="mb-6 rounded-xl border border-[#AFC4B6] bg-white px-4 py-3 text-sm font-bold text-[#344D40] shadow-sm">
          <Link href="/" className="hover:text-[#173B30]">الرواق الأبيض</Link>
          <span className="mx-2">←</span>
          <Link href="/partners" className="hover:text-[#173B30]">الشركاء والمهنيون</Link>
        </nav>

        <header className="mb-9 rounded-[28px] border-2 border-[#789887] bg-white p-7 text-center shadow-[0_16px_36px_rgba(16,49,38,.14)] md:p-10">
          <p className="text-sm font-extrabold text-[#9A7136]">القسم {section.number}</p>
          <h1 className="mt-3 text-2xl font-black leading-10 text-[#173B30] md:text-4xl">{section.title}</h1>
          <p className="mt-2 text-base font-extrabold leading-8 text-[#8B7042] md:text-lg" dir="ltr">{section.french}</p>
          <p className="mx-auto mt-5 max-w-4xl text-sm leading-9 text-[#344D40] md:text-base">{section.description}</p>
          <p className="mt-4 inline-flex rounded-full border border-[#AFC4B6] bg-[#EDF4EE] px-5 py-2 text-sm font-black text-[#285C49]">{section.specialties.length} تخصصاً</p>
        </header>

        <div className="mb-6 flex items-center justify-between gap-4">
          <h2 className="text-xl font-black text-[#173B30] md:text-2xl">التخصصات</h2>
          <span className="text-sm font-bold text-[#52645A]">{section.specialties.length} تخصصاً</span>
        </div>

        <section aria-label="تخصصات القسم" className="grid gap-x-5 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
          {section.specialties.map((specialty, index) => (
            <Link key={specialty.ar} href={"/partners/" + section.slug + "/" + specialtySlug(specialty.fr)} className="group block rounded-[24px] focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-[#B99A5D]">
              <article className="partner-specialty-tile flex min-h-[190px] flex-col items-center justify-center rounded-[24px] border-[3px] p-5 text-center shadow-[0_13px_28px_rgba(16,49,38,.16)] transition duration-300 group-hover:-translate-y-2 group-hover:shadow-[0_23px_42px_rgba(16,49,38,.24)]">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#B99A5D] bg-[#F3EEDF] text-xs font-black text-[#775D2E]">{String(index + 1).padStart(2, "0")}</span>
                <h3 className="mt-4 text-base font-black leading-8 text-[#203C2F] md:text-lg">{specialty.ar}</h3>
                <p className="mt-2 text-sm font-extrabold leading-7 text-[#52645A]" dir="ltr">{specialty.fr}</p>
                <span className="mt-4 text-sm font-black text-[#1C654C] underline-offset-4 group-hover:underline">عرض المهنيين ←</span>
              </article>
            </Link>
          ))}
        </section>

        <div className="mt-10 text-center">
          <Link href="/partners" className="inline-flex rounded-xl border-2 border-[#52796B] bg-white px-6 py-3 font-extrabold text-[#1B4438] shadow-[0_8px_18px_rgba(16,49,38,.12)] hover:bg-[#F1F6F2]">← العودة إلى الشركاء والمهنيين</Link>
        </div>
      </div>
    </main>
  );
}
