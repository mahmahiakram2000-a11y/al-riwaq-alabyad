import Link from "next/link";

export const metadata = {
  title: "عروض العمل | الرواق الأبيض",
  description: "فرص العمل في مجالات البناء والتهيئة والعقار في الجزائر.",
};

const categories = [
  { title: "الهندسة ومكاتب الدراسات", description: "فرص المهندسين ومكاتب الدراسات والتخطيط." },
  { title: "البناء والأشغال", description: "فرص عمال البناء والتنفيذ والتخصصات المعمارية." },
  { title: "التركيبات والتجهيزات", description: "فرص التقنيين والحرفيين ومختصي التجهيزات." },
  { title: "التسيير والمتابعة", description: "فرص الإدارة والتسيير ومتابعة المشاريع والسلامة." },
  { title: "الآليات والمعدات", description: "فرص سائقي ومشغلي الآليات والمعدات الثقيلة." },
  { title: "العقار والخدمات", description: "فرص المبيعات والتسويق والخدمات المرتبطة بالعقار." },
];

export default function JobsPage() {
  return (
    <main dir="rtl" className="min-h-screen bg-[#F0F4F1] px-4 py-8 text-[#24392F] sm:px-6 md:py-12">
      <div className="mx-auto max-w-7xl">
        <nav aria-label="مسار التنقل" className="mb-6 flex flex-wrap items-center gap-2 rounded-xl border border-[#CEDBD2] bg-white px-4 py-3 text-xs font-bold text-[#63766A] shadow-sm">
          <Link href="/" className="hover:text-[#17634C]">الرواق الأبيض</Link><span>←</span><span className="text-[#245B43]">عروض العمل</span>
        </nav>
        <header className="relative mb-9 overflow-hidden rounded-[30px] border-2 border-[#5D477A] bg-gradient-to-l from-[#302347] via-[#493460] to-[#665080] px-6 py-10 text-white shadow-[0_18px_44px_rgba(48,35,71,.2)] md:px-10 md:py-14">
          <div aria-hidden="true" className="pointer-events-none absolute -left-12 -top-20 h-64 w-64 rotate-12 rounded-[48px] border border-white/10" />
          <div className="relative max-w-4xl">
            <p className="text-xs font-black tracking-[.16em] text-[#E6D7F3]">فرص مهنية في الجزائر</p>
            <h1 className="mt-3 text-3xl font-black md:text-5xl">عروض العمل</h1>
            <p className="mt-5 max-w-3xl text-sm leading-8 text-white/90 md:text-base">فضاء يجمع فرص العمل المرتبطة بقطاعات البناء والتهيئة والعقار، ويساعد أصحاب المشاريع على الوصول إلى الكفاءات والباحثين عن فرص مهنية مناسبة.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="#job-listings" className="inline-flex min-h-12 items-center rounded-xl border border-white/30 bg-white px-6 text-sm font-black text-[#3B2A52] transition hover:bg-[#F0E8F6]">استكشف الفرص</a>
              <Link href="/publish" className="inline-flex min-h-12 items-center rounded-xl border border-[#E2D2A9] bg-[#E2D2A9] px-6 text-sm font-black text-[#3A3040] transition hover:bg-[#F0E6CD]">أعلن عن فرصة عمل</Link>
            </div>
          </div>
        </header>
        <section className="mb-10">
          <div className="mb-5"><h2 className="text-2xl font-black text-[#38294D] md:text-3xl">مجالات العمل</h2><p className="mt-2 text-sm leading-7 text-[#68766D]">تعرّف على المجالات المهنية التي تغطيها المنصة.</p></div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {categories.map((category, index) => (
              <article key={category.title} className="group rounded-[22px] border-2 border-[#D8D0E2] bg-white p-5 shadow-[0_8px_22px_rgba(48,35,71,.07)] transition hover:-translate-y-1 hover:border-[#9B83B3] hover:shadow-lg">
                <span className="text-xs font-black tracking-widest text-[#8A70A2]">{String(index + 1).padStart(2, "0")}</span>
                <h3 className="mt-3 text-lg font-black text-[#38294D]">{category.title}</h3>
                <p className="mt-2 text-sm leading-7 text-[#687083]">{category.description}</p>
              </article>
            ))}
          </div>
        </section>
        <section id="job-listings" className="scroll-mt-28 rounded-[28px] border-2 border-[#D7D0E0] bg-white p-6 shadow-[0_12px_32px_rgba(48,35,71,.07)] md:p-9">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div><h2 className="text-2xl font-black text-[#38294D]">فرص العمل المنشورة</h2><p className="mt-2 text-sm leading-7 text-[#687083]">ستظهر هنا الإعلانات التي استكملت مراجعتها واعتمدت للنشر.</p></div>
            <span className="rounded-full border border-[#DED5E7] bg-[#F6F2F8] px-4 py-2 text-xs font-bold text-[#69527D]">النشر مجاني خلال السنة الأولى</span>
          </div>
          <div className="mt-7 rounded-2xl border border-dashed border-[#CFC5D9] bg-[#FAF8FB] px-5 py-12 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#DED5E7] bg-white text-2xl text-[#745B8A]" aria-hidden="true">▤</div>
            <h3 className="mt-4 text-lg font-black text-[#38294D]">لا توجد عروض عمل منشورة حالياً</h3>
            <p className="mx-auto mt-2 max-w-xl text-sm leading-7 text-[#687083]">ستُعرض الفرص هنا بعد استقبالها ومراجعتها واعتمادها من إدارة الرواق الأبيض.</p>
          </div>
        </section>
        <aside className="mt-8 rounded-[24px] border border-[#CFC5D9] bg-[#EEE8F3] p-6 text-[#453653]">
          <h2 className="text-lg font-black">هل تبحث عن موظفين أو كفاءات مهنية؟</h2>
          <p className="mt-2 text-sm leading-7">يمكنك الانتقال إلى بوابة النشر لاختيار المسار المناسب. ستُستكمل استمارة عروض العمل ضمن المرحلة الوظيفية للمنصة.</p>
          <Link href="/publish" className="mt-4 inline-flex rounded-xl bg-[#493460] px-5 py-3 text-sm font-black text-white transition hover:bg-[#5B4273]">انتقل إلى بوابة النشر ←</Link>
        </aside>
      </div>
    </main>
  );
}
