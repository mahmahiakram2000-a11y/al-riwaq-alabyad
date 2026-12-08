const sections = [
  {
    number: "01",
    title: "العروض العقارية",
    description: "أراضٍ ومبانٍ ومشاريع وعقارات للكراء والحجز.",
    icon: "⌂",
  },
  {
    number: "02",
    title: "الشركاء والمهنيون",
    description: "دليل المهنيين والمتعاملين في المجال العقاري.",
    icon: "◇",
  },
  {
    number: "03",
    title: "سوق الرواق الأبيض",
    description: "تجهيزات ومنتجات مرتبطة بالبناء والعقار.",
    icon: "▦",
  },
  {
    number: "04",
    title: "الموسوعة العقارية",
    description: "مقالات ومصطلحات ومعلومات عقارية مفيدة.",
    icon: "▤",
  },
];

const navigation = [
  "الرئيسية",
  "العروض العقارية",
  "الشركاء والمهنيون",
  "سوق الرواق الأبيض",
  "الموسوعة العقارية",
  "عروض العمل",
];

export default function HomePage() {
  return (
    <main className="min-h-screen">
      <div className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3 text-sm text-stone-600">
          <p>بوابتك العقارية في الجزائر</p>
          <div className="flex items-center gap-5">
            <a href="#about" className="transition hover:text-brand">من نحن</a>
            <a href="#contact" className="transition hover:text-brand">اتصل بنا</a>
            <a href="#faq" className="transition hover:text-brand">الأسئلة الشائعة</a>
          </div>
        </div>
      </div>

      <header className="sticky top-0 z-20 border-b border-stone-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-5 px-5 py-4">
          <a href="#" className="flex items-center gap-3" aria-label="الرواق الأبيض - الرئيسية">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand text-2xl font-bold text-white">ر</span>
            <span>
              <span className="block text-xl font-bold text-ink">الرواق الأبيض</span>
              <span className="block text-xs text-stone-500">للترقية العقارية</span>
            </span>
          </a>

          <nav className="hidden flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium text-stone-700 lg:flex" aria-label="القائمة الرئيسية">
            {navigation.map((item) => (
              <a key={item} href={item === "العروض العقارية" ? "/properties" : "#"} className="transition hover:text-brand">{item}</a>
            ))}
          </nav>

          <a
            href="#publish"
            className="rounded-lg bg-brand px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-dark"
          >
            أنشر إعلانك
          </a>
        </div>
      </header>

      <section className="relative overflow-hidden bg-brand-dark text-white">
        <div className="absolute inset-0 opacity-20" aria-hidden="true">
          <div className="absolute -left-20 -top-32 h-96 w-96 rounded-full border border-white/40" />
          <div className="absolute -left-5 -top-16 h-64 w-64 rounded-full border border-white/40" />
          <div className="absolute -bottom-40 right-1/3 h-96 w-96 rounded-full border border-white/30" />
        </div>
        <div className="relative mx-auto grid max-w-7xl gap-10 px-5 py-24 md:grid-cols-[1.2fr_0.8fr] md:items-center md:py-32">
          <div>
            <p className="mb-5 text-sm font-semibold tracking-wide text-emerald-200">الرواق الأبيض للترقية العقارية</p>
            <h1 className="max-w-2xl text-4xl font-bold leading-tight md:text-6xl">
              بوابتك العقارية
              <span className="mt-2 block text-emerald-200">في الجزائر</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-9 text-white/80">
              بيع، شراء، كراء، ومشاريع عقارية... كل ما تحتاجه في مكان واحد.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <a href="#sections" className="rounded-lg bg-white px-6 py-3.5 font-semibold text-brand-dark transition hover:bg-emerald-50">
                تصفح الأقسام
              </a>
              <a href="#publish" className="rounded-lg border border-white/40 px-6 py-3.5 font-semibold text-white transition hover:bg-white/10">
                أنشر إعلانك
              </a>
            </div>
          </div>
          <div className="hidden md:block">
            <div className="rounded-3xl border border-white/15 bg-white/5 p-7 backdrop-blur-sm">
              <div className="grid grid-cols-2 gap-4">
                <div className="flex h-36 flex-col justify-between rounded-2xl bg-white/10 p-5">
                  <span className="text-3xl">⌂</span><span className="font-semibold">عقارات</span>
                </div>
                <div className="mt-8 flex h-36 flex-col justify-between rounded-2xl bg-white/10 p-5">
                  <span className="text-3xl">◇</span><span className="font-semibold">مهنيون</span>
                </div>
                <div className="-mt-8 flex h-36 flex-col justify-between rounded-2xl bg-white/10 p-5">
                  <span className="text-3xl">▦</span><span className="font-semibold">تجهيزات</span>
                </div>
                <div className="flex h-36 flex-col justify-between rounded-2xl bg-white/10 p-5">
                  <span className="text-3xl">▤</span><span className="font-semibold">معرفة</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="sections" className="mx-auto max-w-7xl px-5 py-20">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-sm font-semibold text-brand">اكتشف الرواق الأبيض</p>
            <h2 className="text-3xl font-bold text-ink">كل ما يهمك في عالم العقار</h2>
          </div>
          <p className="max-w-md text-sm leading-7 text-stone-500">أربعة أقسام تجمع العروض والخدمات والتجهيزات والمعرفة العقارية في منصة واحدة.</p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {sections.map((section) => (
            <a key={section.number} href={section.title === "العروض العقارية" ? "/properties" : "#"} className="group rounded-2xl border border-stone-200 bg-white p-6 transition hover:-translate-y-1 hover:border-brand/40 hover:shadow-lg">
              <div className="mb-8 flex items-center justify-between">
                <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-brand-soft text-3xl text-brand">{section.icon}</span>
                <span className="text-sm font-semibold text-stone-300">{section.number}</span>
              </div>
              <h3 className="text-lg font-bold text-ink transition group-hover:text-brand">{section.title}</h3>
              <p className="mt-3 text-sm leading-7 text-stone-500">{section.description}</p>
              <span className="mt-6 inline-block text-sm font-semibold text-brand">استكشف القسم ←</span>
            </a>
          ))}
        </div>
      </section>

      <section id="publish" className="mx-auto max-w-7xl px-5 pb-20">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-[#eee9df] p-8 md:flex-row md:items-center md:p-12">
          <div>
            <p className="mb-2 text-sm font-semibold text-brand">هل لديك عقار؟</p>
            <h2 className="text-2xl font-bold text-ink md:text-3xl">اعرض عقارك في الرواق الأبيض</h2>
            <p className="mt-3 text-sm leading-7 text-stone-600">ابدأ بإرسال معلومات إعلانك، وسيتولى فريق الرواق الأبيض مراجعته قبل النشر.</p>
          </div>
          <a href="#" className="shrink-0 rounded-lg bg-brand px-6 py-3.5 font-semibold text-white transition hover:bg-brand-dark">أنشر إعلانك الآن</a>
        </div>
      </section>

      <footer id="contact" className="bg-[#1f302b] text-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-10 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xl font-bold">الرواق الأبيض</p>
            <p className="mt-2 text-sm text-white/60">للترقية العقارية — بوابتك العقارية في الجزائر</p>
          </div>
          <p className="text-sm text-white/50">© {new Date().getFullYear()} الرواق الأبيض. جميع الحقوق محفوظة.</p>
        </div>
      </footer>
    </main>
  );
}
