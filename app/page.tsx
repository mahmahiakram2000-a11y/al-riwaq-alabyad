const navigation = [
  ["الواجهة", "/"],
  ["العروض العقارية", "/properties"],
  ["الشركاء والمهنيون", "/partners"],
  ["سوق البناء", "/market"],
  ["الموسوعة العقارية", "/encyclopedia"],
  ["عروض العمل", "/jobs"],
];

const mainSections = [
  {
    number: "01",
    title: "العروض العقارية",
    question: "تبحث عن عقار للبيع أو الكراء أو الحجز؟",
    description: "عروض عقارية مصنّفة وموثّقة.",
    action: "تصفّح العروض",
    href: "/properties",
    icon: "⌂",
    tone: "property",
  },
  {
    number: "02",
    title: "الشركاء والمهنيون",
    question: "تحتاج إلى مهني أو حرفي موثوق؟",
    description: "شبكة الفاعلين في الترقية العقارية.",
    action: "دليل المهنيين",
    href: "/partners",
    icon: "◇",
    tone: "partners",
  },
  {
    number: "03",
    title: "سوق البناء",
    question: "تبحث عن مواد البناء، معدات البناء، الآليات الثقيلة، أو محطات الإنتاج؟",
    description: "كل ذلك في فضاء واحد.",
    action: "سوق البناء",
    href: "/market",
    icon: "▦",
    tone: "market",
  },
  {
    number: "04",
    title: "الموسوعة العقارية",
    question: "تريد معرفة عقارية متخصصة؟",
    description: "مقالات ودراسات ومصطلحات عقارية.",
    action: "الموسوعة العقارية",
    href: "/encyclopedia",
    icon: "▤",
    tone: "knowledge",
  },
];

const veSlots = [
  { number: "01", title: "مساحة VIP الأولى", accent: "gold" },
  { number: "02", title: "مساحة VIP الثانية", accent: "blue" },
  { number: "03", title: "مساحة VIP الثالثة", accent: "violet" },
  { number: "04", title: "مساحة VIP الرابعة", accent: "teal" },
  { number: "05", title: "مساحة VIP الخامسة", accent: "rose" },
];

const jobSlots = [
  { number: "01", title: "فرصة عمل VIP الأولى", accent: "blue" },
  { number: "02", title: "فرصة عمل VIP الثانية", accent: "gold" },
  { number: "03", title: "فرصة عمل VIP الثالثة", accent: "teal" },
  { number: "04", title: "فرصة عمل VIP الرابعة", accent: "violet" },
];

function getDates() {
  const now = new Date();
  const options = { timeZone: "Africa/Algiers" };
  const gregorian = new Intl.DateTimeFormat("ar-DZ", {
    ...options,
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(now);
  let hijri = "التاريخ الهجري";
  try {
    hijri = new Intl.DateTimeFormat("ar-DZ-u-ca-islamic-umalqura", {
      ...options,
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(now);
  } catch {}
  return { gregorian, hijri };
}

export const dynamic = "force-dynamic";

export default function HomePage() {
  const dates = getDates();

  return (
    <main className="min-h-screen overflow-hidden bg-[#EAF0EC] text-[#172B3A]">
      <header className="sticky top-0 z-30 border-b border-[#D9E0E8] bg-white/95 shadow-[0_8px_28px_rgba(24,44,67,0.07)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-3">
          <a href="/" className="flex items-center gap-3" aria-label="الرواق الأبيض - الواجهة">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#176B65] to-[#17445B] text-2xl font-black text-white shadow-lg">ر</span>
            <span>
              <b className="block text-xl font-black text-[#173A4A]">الرواق الأبيض</b>
              <small className="block text-[11px] font-semibold tracking-widest text-[#6B7D8B]">للترقية العقارية</small>
            </span>
          </a>
          <nav className="hidden flex-wrap gap-x-5 gap-y-2 text-[13px] font-bold text-[#46596A] xl:flex" aria-label="القائمة الرئيسية">
            {navigation.map(([label, href]) => (
              <a key={label} href={href} className="transition-colors hover:text-[#176B65]">{label}</a>
            ))}
          </nav>
          <details className="relative xl:hidden">
            <summary className="flex cursor-pointer list-none items-center gap-2 rounded-full border border-[#C9D7D1] bg-[#F3F7F4] px-4 py-3 text-sm font-extrabold text-[#174B43] shadow-sm transition hover:bg-[#E7F0EA] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176B65]">
              <span aria-hidden="true" className="text-lg leading-none">☰</span>
              <span>القائمة</span>
            </summary>
            <nav aria-label="القائمة الرئيسية" className="absolute left-0 top-[calc(100%+12px)] z-50 grid min-w-[230px] gap-1 rounded-2xl border border-[#D5E0DA] bg-white p-3 text-sm font-bold text-[#354E46] shadow-[0_18px_40px_rgba(24,44,67,.18)]">
              {navigation.map(([label, href]) => (
                <a key={label} href={href} className="rounded-xl px-4 py-3 transition-colors hover:bg-[#EAF0EC] hover:text-[#176B65]">{label}</a>
              ))}
            </nav>
          </details>
          <a href="/publish-property" className="rounded-full bg-[#176B65] px-5 py-3 text-sm font-extrabold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-[#10544F]">انشر إعلانك</a>
        </div>
      </header>

      <section aria-label="التاريخ وعدد الزوار" className="border-b border-[#D8E0E7] bg-[#E4ECE7]">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3 sm:gap-5">
            <div className="min-w-[190px] rounded-2xl border border-[#C9D7E1] bg-white px-4 py-3 shadow-sm">
              <span className="block text-xs font-bold text-[#587083]">التاريخ الميلادي</span>
              <strong className="mt-1 block text-base font-black leading-7 text-[#173A4A] sm:text-lg">{dates.gregorian}</strong>
            </div>
            <div className="min-w-[190px] rounded-2xl border border-[#C9D7E1] bg-white px-4 py-3 shadow-sm">
              <span className="block text-xs font-bold text-[#587083]">التاريخ الهجري</span>
              <strong className="mt-1 block text-base font-black leading-7 text-[#173A4A] sm:text-lg">{dates.hijri}</strong>
            </div>
          </div>
          <div className="flex min-h-[68px] items-center gap-3 rounded-2xl border border-[#C9D7E1] bg-[#173A4A] px-5 py-3 text-white shadow-sm sm:min-w-[220px]">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-xl" aria-hidden="true">◉</span>
            <span>
              <span className="block text-xs font-bold text-[#C7DCE7]">عدد الزوار</span>
              <strong className="mt-1 block text-sm font-extrabold">سيُفعّل قريباً</strong>
            </span>
          </div>
        </div>
      </section>

      <section className="hero-mesh relative isolate overflow-hidden text-white">
        <div className="hero-geometry pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="relative mx-auto max-w-7xl px-5 py-20 md:py-28">
          <div className="max-w-4xl">
            <span className="inline-flex rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-bold text-[#E8F3F4]">منصة عقارية جزائرية تجمع الفرص والمعرفة</span>
            <h1 className="mt-7 text-4xl font-black leading-[1.45] sm:text-5xl md:text-6xl">الرواق الأبيض للترقية العقارية</h1>
            <p className="mt-6 max-w-3xl text-lg font-bold leading-9 text-[#E1F0EF] md:text-xl">منصة رقمية متكاملة تجمع العروض العقارية، وشبكة المهنيين، وسوق البناء، والمحتوى المعرفي المتخصص في الجزائر.</p>
            <p className="mt-5 max-w-4xl text-base leading-9 text-white/85 md:text-lg">توفّر منصة «الرواق الأبيض للترقية العقارية» مساراً رقمياً منظماً يبدأ من اكتشاف العقار المناسب، ويمر بالوصول إلى المهني المؤهل، ويصل إلى الاستفادة من معرفة عقارية موثوقة. وتستند المنصة إلى أربع بوابات موضوعاتية متكاملة: العروض العقارية، والشركاء والمهنيون، وسوق البناء، والموسوعة العقارية؛ بما يخدم المستثمر والمهني والمواطن في قطاع العقار والبناء بالجزائر.</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <a href="#sections" className="rounded-full bg-white px-8 py-4 text-sm font-black text-[#173A4A] shadow-xl transition hover:-translate-y-1 hover:bg-[#E7F0F3]">تصفّح الأقسام</a>
              <a href="/publish-property" className="rounded-full border border-white/45 bg-white/10 px-8 py-4 text-sm font-extrabold text-white transition hover:-translate-y-1 hover:bg-white/20">انشر إعلانك</a>
            </div>
          </div>
        </div>
      </section>

      <section id="sections" className="homepage-panel homepage-panel--portals mx-auto my-12 max-w-7xl px-5 py-12 md:my-16 md:px-8 md:py-16">
        <div className="mb-10">
          <p className="mb-3 text-xs font-black tracking-[.18em] text-[#A06B2D]">بوابات الرواق الأبيض</p>
          <h2 className="text-3xl font-black text-[#173A4A] md:text-4xl">اكتشف ما يناسبك</h2>
          <p className="mt-3 max-w-3xl text-sm leading-8 text-[#526678]">اختر وجهتك من الأقسام الأربعة، وانتقل مباشرة إلى المجال الذي تبحث عنه.</p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {mainSections.map((section) => (
            <a key={section.number} href={section.href} className={`main-section-card main-section-card--${section.tone} group flex min-h-[330px] flex-col rounded-[28px] border p-6 shadow-[0_14px_34px_rgba(24,44,67,.12)] transition duration-300 hover:-translate-y-2 hover:shadow-[0_24px_48px_rgba(24,44,67,.2)] focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-[#173A4A]`}>
              <div className="flex items-center justify-between">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/25 bg-white/15 text-3xl text-white">{section.icon}</span>
                <span className="text-sm font-black tracking-widest text-white/75">{section.number}</span>
              </div>
              <h3 className="mt-8 text-xl font-black leading-8 text-white">{section.title}</h3>
              <p className="mt-4 text-sm font-bold leading-7 text-white/95">{section.question}</p>
              <p className="mt-2 text-sm leading-7 text-white/80">{section.description}</p>
              <span className="mt-auto flex items-center gap-2 pt-7 text-sm font-black text-white">{section.action} <span className="transition-transform group-hover:-translate-x-1">←</span></span>
            </a>
          ))}
        </div>
      </section>

      <section className="bg-[#E2EBE5] py-20">
        <div className="homepage-panel homepage-panel--vip mx-auto max-w-7xl rounded-[30px] px-5 py-9 md:px-8 md:py-12">
          <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-black tracking-[.16em] text-[#A06B2D]">اختيارات عقارية مميزة</p>
              <h2 className="mt-3 text-3xl font-black text-[#173A4A] md:text-4xl">احجز عقاراً للبيع على التصاميم</h2>
              <p className="mt-3 max-w-3xl text-sm leading-8 text-[#526678]">مساحات مخصصة للعروض المميزة بنظام VIP، تتيح لأصحاب المشاريع إبراز عقاراتهم قيد الإنجاز والحجز بعد مراجعة الإعلان واعتماده.</p>
            </div>
            <a href="/properties/plan-sales" className="rounded-full bg-[#173A4A] px-6 py-3 text-sm font-extrabold text-white transition hover:bg-[#24566A]">تصفّح عروض البيع على التصاميم ←</a>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {veSlots.map((slot) => (
              <a key={slot.number} href="/properties/plan-sales" className={`vip-slot vip-slot--${slot.accent} group flex min-h-[220px] flex-col rounded-[24px] border bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-xl`}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black tracking-widest text-[#6C7D8B]">VE · {slot.number}</span>
                  <span className="rounded-full bg-[#173A4A] px-3 py-1 text-[10px] font-black text-white">VIP</span>
                </div>
                <div className="mt-7 flex h-12 w-12 items-center justify-center rounded-2xl bg-current/10 text-2xl font-black">✦</div>
                <h3 className="mt-4 text-base font-black text-[#173A4A]">{slot.title}</h3>
                <p className="mt-2 text-xs leading-6 text-[#607282]">مساحة مخصصة لعرض عقار مميز بعد اعتماده.</p>
                <span className="mt-auto pt-4 text-xs font-black text-[#176B65]">اكتشف القسم ←</span>
              </a>
            ))}
          </div>
          <p className="mt-5 text-xs leading-6 text-[#657787]">البطاقات الخمس مساحات افتراضية فارغة وليست عروضاً عقارية منشورة. تُعرض فيها إعلانات أصحاب المشاريع VIP بعد الاتفاق والمراجعة.</p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16">
        <a href="/properties/rental-wedding-halls" className="wedding-card group relative block overflow-hidden rounded-[32px] border-2 p-8 shadow-[0_20px_52px_rgba(95,68,29,.2)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_24px_54px_rgba(95,68,29,.2)] md:p-12">
          <span aria-hidden="true" className="pointer-events-none absolute -left-10 -top-16 text-[190px] leading-none text-[#A97835]/[.12]">♡</span>
          <div className="relative flex flex-col items-start justify-between gap-7 md:flex-row md:items-center">
            <div className="max-w-3xl">
              <span className="inline-flex rounded-full border border-[#B98B45]/40 bg-white/70 px-4 py-2 text-xs font-black text-[#79531F]">💍❤️ مساحات تصنع أجمل الذكريات</span>
              <h2 className="mt-5 text-2xl font-black leading-relaxed text-[#513A1C] md:text-4xl">قاعات الأفراح… اختاروا المكان الذي يليق بفرحتكم</h2>
              <p className="mt-4 max-w-2xl text-sm leading-8 text-[#634F35] md:text-base">ليلة العمر ذكرى تبقى في القلب؛ اختاروا لها قاعة تجمع الأناقة والراحة وتليق بفرحتكم. اكتشفوا قاعات الأفراح في مختلف المدن الجزائرية، وقارنوا الخيارات لتجدوا المكان الذي يحتضن أجمل لحظاتكم ويجعل بداية حكايتكم أكثر جمالاً. 💍❤️</p>
            </div>
            <span className="shrink-0 rounded-full bg-[#80551F] px-7 py-4 text-sm font-black text-white shadow-lg transition group-hover:bg-[#624016]">اكتشف قاعات الأفراح ←</span>
          </div>
        </a>
      </section>

      <section className="bg-[#E8EEE9] py-20">
        <div className="homepage-panel homepage-panel--jobs mx-auto max-w-7xl rounded-[30px] px-5 py-10 md:px-8 md:py-12">
          <div className="mb-9">
            <p className="text-xs font-black tracking-[.16em] text-[#76519A]">فرص مهنية مختارة</p>
            <h2 className="mt-3 text-3xl font-black text-[#302347] md:text-4xl">عروض العمل المميزة</h2>
            <p className="mt-3 max-w-3xl text-sm leading-8 text-[#655A75]">أربع مساحات VIP مخصصة لفرص العمل في مجالات البناء والتهيئة والعقار، وتُملأ بعد مراجعة الإعلانات واعتمادها.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {jobSlots.map((slot) => (
              <a key={slot.number} href="/jobs" className={`job-vip-card job-vip-card--${slot.accent} group flex min-h-[205px] flex-col rounded-[24px] border bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-xl`}>
                <div className="flex items-center justify-between"><span className="text-xs font-black tracking-widest text-[#6B617A]">JOB · {slot.number}</span><span className="rounded-full bg-[#60427E] px-3 py-1 text-[10px] font-black text-white">VIP</span></div>
                <h3 className="mt-8 text-lg font-black text-[#302347]">{slot.title}</h3>
                <p className="mt-2 text-sm leading-7 text-[#655A75]">مساحة مخصصة لإعلان مهني مميز بعد المراجعة.</p>
                <span className="mt-auto pt-5 text-sm font-black text-[#60427E]">اكتشف عروض العمل ←</span>
              </a>
            ))}
          </div>
          <p className="mt-5 text-xs text-[#6C6179]">هذه بطاقات افتراضية فارغة، ولا تمثل وظائف متاحة حالياً.</p>
        </div>
      </section>

      <section className="homepage-panel homepage-panel--faq mx-auto my-12 max-w-7xl rounded-[30px] px-5 py-10 md:my-16 md:px-8 md:py-12">
        <div className="mb-8">
          <p className="text-xs font-black tracking-[.16em] text-[#A06B2D]">إجابات واضحة</p>
          <h2 className="mt-3 text-3xl font-black text-[#173A4A]">أسئلة شائعة</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <article className="faq-card rounded-[24px] border border-[#C7D4DE] bg-white p-6 shadow-md"><h3 className="text-base font-black text-[#173A4A]">كيف أتواصل مع المعلن أو المهني؟</h3><p className="mt-3 text-sm leading-8 text-[#526678]">عبر بيانات التواصل المعروضة في كل إعلان أو بطاقة مهنية.</p></article>
          <article className="rounded-[24px] border border-[#D7E0E7] bg-white p-6 shadow-sm"><h3 className="text-base font-black text-[#173A4A]">هل يمكنني نشر إعلان؟</h3><p className="mt-3 text-sm leading-8 text-[#526678]">نعم، عبر زر «انشر إعلانك» أعلى الصفحة.</p></article>
          <article className="rounded-[24px] border border-[#D7E0E7] bg-white p-6 shadow-sm"><h3 className="text-base font-black text-[#173A4A]">كيف أضيف نشاطي المهني؟</h3><p className="mt-3 text-sm leading-8 text-[#526678]">عبر زر «أضف نشاطك المهني» في الأسفل.</p></article>
        </div>
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-[24px] bg-[#173A4A] p-6 text-white">
          <div><h3 className="text-lg font-black">هل تقدم خدمات مهنية في قطاع العقار أو البناء؟</h3><p className="mt-2 text-sm text-white/75">انضم إلى دليل الشركاء والمهنيين في الرواق الأبيض.</p></div>
          <a href="/partners" className="rounded-full bg-white px-6 py-3 text-sm font-black text-[#173A4A] transition hover:bg-[#E4EEF2]">أضف نشاطك المهني ←</a>
        </div>
      </section>

      <section className="bg-[#E2EBE5] py-16">
        <div className="homepage-panel homepage-panel--updates mx-auto max-w-7xl rounded-[30px] px-5 py-10 md:px-8 md:py-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div><p className="text-xs font-black tracking-[.16em] text-[#A06B2D]">من المعرفة العقارية</p><h2 className="mt-3 text-3xl font-black text-[#173A4A]">آخر المستجدات</h2><p className="mt-3 text-sm leading-7 text-[#526678]">مساحة ستعرض أحدث ما يُنشر في الموسوعة العقارية.</p></div>
            <a href="/encyclopedia" className="text-sm font-black text-[#176B65] hover:underline">زيارة الموسوعة ←</a>
          </div>
          <div className="mt-7 grid gap-4 md:grid-cols-2">
            <article className="rounded-[24px] border border-dashed border-[#B8C7D2] bg-white/80 p-6"><span className="text-xs font-black text-[#A06B2D]">المقال الأحدث</span><h3 className="mt-3 text-lg font-black text-[#173A4A]">أحدث مقالات الموسوعة العقارية</h3><p className="mt-2 text-sm leading-7 text-[#607282]">ستظهر هنا المقالات الجديدة فور بدء نشر المحتوى المعرفي.</p></article>
            <article className="rounded-[24px] border border-dashed border-[#B8C7D2] bg-white/80 p-6"><span className="text-xs font-black text-[#A06B2D]">موضوعات مختارة</span><h3 className="mt-3 text-lg font-black text-[#173A4A]">دراسات ومصطلحات عقارية</h3><p className="mt-2 text-sm leading-7 text-[#607282]">ستُحدّث هذه المساحة تلقائياً عند توفر مقالات منشورة في الموسوعة.</p></article>
          </div>
        </div>
      </section>

      <section id="about" className="about-panel border-y border-[#D8E0E7]">
        <div className="mx-auto grid max-w-7xl gap-6 px-5 py-14 md:grid-cols-[1fr_auto] md:items-center">
          <div><p className="text-xs font-black tracking-[.16em] text-[#A06B2D]">من نحن</p><h2 className="mt-3 text-2xl font-black text-[#173A4A]">الرواق الأبيض للترقية العقارية</h2><p className="mt-3 max-w-3xl text-sm leading-8 text-[#526678]">منصة عقارية جزائرية تجمع الفرص والمعرفة، وتقرّب بين المواطن والمستثمر والمهني عبر فضاء رقمي منظم للعقار والبناء.</p></div>
          <a href="/publish-property" className="rounded-full border border-[#176B65]/30 bg-[#E9F3F1] px-6 py-3.5 text-sm font-black text-[#145A55]">قدّم طلب نشر عقارك</a>
        </div>
      </section>

      <footer id="contact" className="bg-[#132F40] text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 md:grid-cols-[1.2fr_1fr_1fr]">
          <div><div className="flex items-center gap-3"><span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-xl font-black">ر</span><b className="text-xl">الرواق الأبيض للترقية العقارية</b></div><p className="mt-4 max-w-sm text-sm leading-8 text-[#D5E2E9]/75">منصة عقارية جزائرية تجمع الفرص والمعرفة.</p></div>
          <div><h3 className="font-black">روابط المنصة</h3><div className="mt-4 grid grid-cols-2 gap-3 text-sm text-[#D5E2E9]/80"><a href="#about" className="hover:text-white">من نحن</a><a href="#contact" className="hover:text-white">اتصل بنا</a><a href="#terms" className="hover:text-white">شروط الاستخدام</a><a href="#privacy" className="hover:text-white">سياسة الخصوصية</a></div><p id="terms" className="mt-4 text-xs leading-6 text-[#D5E2E9]/55">سيُنشر النص المعتمد لشروط الاستخدام هنا بعد استكمال مراجعته.</p><p id="privacy" className="mt-2 text-xs leading-6 text-[#D5E2E9]/55">سيُنشر النص المعتمد لسياسة الخصوصية هنا بعد استكمال مراجعته.</p></div>
          <div><h3 className="font-black">تواصل</h3><p className="mt-4 text-sm leading-8 text-[#D5E2E9]/80">البريد الإلكتروني: سيُعلن عنه قريباً<br />الهاتف: سيُعلن عنه قريباً</p><div className="mt-4 flex flex-wrap items-center gap-2" aria-label="وسائل التواصل الاجتماعي"><span className="social-chip">f</span><span className="social-chip">◎</span><span className="social-chip">♪</span><span className="social-chip">▶</span><small className="text-xs text-[#D5E2E9]/60">وسائل التواصل قريباً</small></div></div>
        </div>
        <div className="border-t border-white/10"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-5 text-xs text-[#D5E2E9]/65"><span>© {new Date().getFullYear()} الرواق الأبيض للترقية العقارية — جميع الحقوق محفوظة.</span><a href="#sections" className="font-bold hover:text-white">العودة إلى الأعلى ↑</a></div></div>
      </footer>
    </main>
  );
}
