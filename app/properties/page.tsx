import Link from "next/link";

import { getPublicCategories } from "@/lib/db/public-categories";

const groups = [
  {
    number: "01",
    title: "الأراضي المعروضة للبيع",
    slug: "lands-for-sale",
    description:
      "تضم هذه المجموعة الأراضي المعروضة للبيع بمختلف طبيعتها ومواقعها، سواء كانت داخل النسيج العمراني أو مخصصة للنشاط الفلاحي أو الصناعي أو السياحي. وتهدف إلى مساعدة الباحثين عن الأراضي على استكشاف الخيارات المتاحة والتعرف على خصائص كل عرض وموقعه واستعماله المعلن.",
    icon: "map",
    categories: [
      { title: "أراضٍ في منطقة حضرية", slug: "urban-land", icon: "map-pin", description: "قطع أراضٍ تقع داخل النسيج العمراني للمدن والتجمعات السكنية." },
      { title: "أراضٍ في منطقة فلاحية", slug: "agricultural-land", icon: "wheat", description: "أراضٍ ذات موقع أو طابع فلاحي، مخصصة أو قابلة للاستغلال في الأنشطة الزراعية وفق وضعيتها." },
      { title: "أراضٍ في منطقة صناعية", slug: "industrial-land", icon: "factory", description: "قطع أراضٍ تقع ضمن المناطق الصناعية أو فضاءات النشاط المخصصة للاستعمالات الصناعية." },
      { title: "أراضٍ في منطقة سياحية", slug: "tourist-land", icon: "palm-tree", description: "أراضٍ تقع في مناطق ذات طابع سياحي أو ضمن فضاءات موجهة للأنشطة السياحية." },
    ],
  },
  {
    number: "02",
    title: "المباني المعروضة للبيع",
    slug: "buildings-for-sale",
    description:
      "تجمع هذه المجموعة العقارات المبنية المعروضة للبيع، بما يشمل الشقق السكنية والمنازل المستقلة والمحلات التجارية والمكاتب الخدماتية. وهي موجهة للأفراد والمهنيين الراغبين في اقتناء عقارات جاهزة أو قائمة، وفق المواصفات والمعلومات الواردة في كل إعلان.",
    icon: "building",
    categories: [
      { title: "شقق داخل العمارات", slug: "apartments-for-sale", icon: "apartment", description: "شقق سكنية مستقلة ضمن مبانٍ جماعية، بمختلف المساحات والتقسيمات." },
      { title: "منازل مستقلة", slug: "independent-houses-for-sale", icon: "house", description: "منازل منفصلة عن المباني الجماعية، بمختلف أنواعها ومساحاتها." },
      { title: "محلات تجارية", slug: "commercial-shops-for-sale", icon: "store", description: "فضاءات مهيأة أو قابلة للاستغلال في الأنشطة التجارية." },
      { title: "مكاتب خدماتية", slug: "service-offices-for-sale", icon: "briefcase", description: "مكاتب مخصصة لممارسة الأنشطة المهنية والخدماتية والإدارية." },
    ],
  },
  {
    number: "03",
    title: "المشاريع المعروضة للبيع",
    slug: "projects-for-sale",
    description:
      "تضم هذه المجموعة المشاريع الاستثمارية غير الفلاحية والمشاريع الفلاحية والتجهيزات الطبية والأصول التجارية المعروضة للبيع، وتتيح للمهتمين التعرف على طبيعة كل عرض ومكوناته وموقعه وشروطه.",
    icon: "factory",
    categories: [
      { title: "المشاريع الاستثمارية", slug: "investment-projects", icon: "chart", description: "مشاريع استثمارية غير فلاحية قائمة ومتكاملة، معروضة للبيع كوحدة استثمارية واحدة." },
      { title: "المشاريع الفلاحية", slug: "agricultural-projects", icon: "sprout", description: "مزارع ومستثمرات ومشاريع مرتبطة بالإنتاج والاستغلال الفلاحي." },
      { title: "التجهيزات الطبية", slug: "medical-equipment", icon: "briefcase", description: "أجهزة ومعدات وتجهيزات طبية معروضة للبيع." },
      { title: "الأصول التجارية", slug: "commercial-assets", icon: "briefcase", description: "محلات وأنشطة تجارية مجهزة ومعروضة للبيع، تشمل المعدات والتجهيزات والعناصر المرتبطة بقيمتها التجارية وسمعتها في السوق." },
    ],
  },
  {
    number: "04",
    title: "العقارات المعروضة للكراء",
    slug: "properties-for-rent",
    description:
      "تضم هذه المجموعة العقارات المعروضة للإيجار بمختلف استعمالاتها، من محلات تجارية وشقق سكنية ومنازل مستقلة إلى قاعات الأفراح. وتساعد الباحثين عن عقار للكراء على الاطلاع على العروض المتاحة ومقارنة المواقع والمساحات والشروط المعلنة.",
    icon: "key",
    categories: [
      { title: "محلات تجارية", slug: "commercial-shops-for-rent", icon: "store", description: "محلات معروضة للكراء من أجل ممارسة الأنشطة التجارية والمهنية." },
      { title: "شقق داخل العمارات", slug: "apartments-for-rent", icon: "apartment", description: "شقق سكنية متاحة للكراء، بمختلف المساحات والمواقع والتجهيزات." },
      { title: "منازل مستقلة", slug: "independent-houses-for-rent", icon: "house", description: "منازل مستقلة معروضة للكراء السكني، سواء كانت مفروشة أو غير مفروشة." },
      { title: "قاعات الأفراح", slug: "wedding-halls-for-rent", icon: "landmark", description: "اكتشفوا قاعات الأفراح المتاحة للحجز في مختلف ولايات الوطن، واختاروا القاعة المناسبة لإقامة مناسباتكم وأفراحكم." },
    ],
  },
  {
    number: "05",
    title: "العقارات قيد الإنجاز والحجز",
    slug: "under-construction-and-reservation",
    description:
      "تخصص هذه المجموعة للمشاريع السكنية والعقارية التي لا تزال في طور الإنجاز أو التي يفتح المرقّون العقاريون المؤهلون قانوناً باب الحجز فيها. وتتيح للراغبين في الاقتناء الاطلاع على المشاريع ومواقعها ومواصفاتها، والتعرف على صيغ التعاقد المعروضة، بما فيها عقد حفظ الحق وعقد البيع على التصاميم، وفق الشروط والأحكام القانونية والتنظيمية المعمول بها.",
    icon: "hard-hat",
    categories: [
      { title: "عقد حفظ الحق", slug: "reservation-contracts", icon: "file-check", description: "عروض عقارية يُقترح فيها حجز العقار وفق صيغة عقد حفظ الحق." },
      { title: "عقد البيع على التصاميم", slug: "plan-sales", icon: "file-text", description: "عروض لاقتناء عقارات في إطار البيع على التصاميم، وفق الصيغة التعاقدية المعتمدة." },
    ],
  },
];

const iconPaths: Record<string, string> = {
  map: "M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3V6zm6-3v15m6-12v15",
  "map-pin": "M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0z M12 10a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  wheat: "M12 22V8m0 5C7 13 5 10 5 6c4 0 7 2 7 7zm0-3c0-4 2-7 7-7 0 4-2 7-7 7zM8 22h8",
  factory: "M3 21V9l6 3V9l6 3V5h6v16H3zm12-12h2m-2 4h2m-2 4h2M6 16h2m3 0h2",
  "palm-tree": "M12 22V11m0 0C7 11 4 8 4 5c4 0 7 2 8 6m0 0c0-5 3-8 8-8 0 4-3 7-8 8zm0 0C9 8 8 4 10 2c3 2 4 5 2 9z",
  apartment: "M4 21V4l8-2 8 2v17M2 21h20M8 7h2m4 0h2M8 11h2m4 0h2M8 15h2m4 0h2M10 21v-3h4v3",
  house: "M3 10.5 12 3l9 7.5M5 9v12h14V9m-9 12v-7h4v7",
  store: "M3 10h18l-2-7H5l-2 7zm2 0v11h14V10M9 21v-7h6v7M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0",
  briefcase: "M3 7h18v14H3zM8 7V4h8v3M3 12h18m-11 0v2h4v-2",
  chart: "M3 3v18h18M7 14l4-4 4 3 6-7",
  sprout: "M12 22v-9m0 3C6 16 4 12 4 8c5 0 8 3 8 8zm0-4c0-5 3-8 8-8 0 5-3 8-8 8z",
  landmark: "M3 9h18M4 21h16M5 9v12m4-12v12m6-12v12m4-12v12M2 9l10-6 10 6",
  key: "M21 2l-2 2m-7.6 7.6a5 5 0 1 1-7.1-7.1 5 5 0 0 1 7.1 7.1zM15 9l6 6m-3-3 3-3",
  "hard-hat": "M2 18a10 10 0 0 1 20 0H2zm10-14v8m-6-6 2 6m10-6-2 6M2 21h20",
  "file-check": "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6m-12 5 2 2 4-4",
  "file-text": "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8m-8 4h8",
  "arrow-left": "M19 12H5m7 7-7-7 7-7",
};

function Icon({ name, className = "h-6 w-6" }: { name: string; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d={iconPaths[name] ?? iconPaths.map} />
    </svg>
  );
}

export default async function PropertiesPage() {
  const hasDatabaseConnection = Boolean(process.env.RIWAQ_PUBLIC_DATABASE_URL?.trim());
  let visibleCategorySlugs: Set<string> | undefined;
  let catalogueUnavailable = false;

  if (hasDatabaseConnection) {
    try {
      const catalogue = await getPublicCategories();
      visibleCategorySlugs = new Set(catalogue.map((category) => category.slug));
    } catch (error) {
      console.error("Unable to load the public category catalogue.", error);
      visibleCategorySlugs = new Set();
      catalogueUnavailable = true;
    }
  }

  const visibleGroups = groups
    .filter((group) => visibleCategorySlugs === undefined || visibleCategorySlugs.has(group.slug))
    .map((group) => ({
      ...group,
      categories: group.categories.filter(
        (category) => visibleCategorySlugs === undefined || visibleCategorySlugs.has(category.slug),
      ),
    }));

  return (
    <main className="min-h-screen bg-[#E3E9E3] selection:bg-[#285C49] selection:text-white">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4">
          <Link href="/" className="flex items-center gap-3" aria-label="الرواق الأبيض - الرئيسية">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand text-2xl font-bold text-white">ر</span>
            <span>
              <span className="block text-lg font-bold text-ink">الرواق الأبيض</span>
              <span className="block text-xs text-stone-500">للترقية العقارية</span>
            </span>
          </Link>
          <Link href="/" className="rounded-lg px-4 py-2 text-sm font-semibold text-brand transition hover:bg-brand-soft">
            العودة إلى الرئيسية
          </Link>
        </div>
      </header>

      <section className="bg-brand-dark text-white">
        <div className="mx-auto max-w-7xl px-5 py-14 md:py-20">
          <p className="mb-4 text-sm font-semibold text-emerald-200">تصفح العقارات</p>
          <h1 className="text-3xl font-bold leading-tight md:text-5xl">العروض العقارية</h1>
          <p className="mt-5 max-w-2xl text-base leading-8 text-white/75 md:text-lg">
            اكتشف الأراضي والمباني والمشاريع والعقارات المعروضة للكراء، إضافة إلى العقارات قيد الإنجاز والحجز.
          </p>
          <div className="mt-8 flex flex-wrap gap-2">
            {visibleGroups.map((group) => (
              <a
                key={group.number}
                href={`#group-${group.number}`}
                className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm text-white transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-dark"
              >
                {group.title}
              </a>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-5 py-8">
        <nav aria-label="مسار التصفح" className="mb-8 text-sm text-stone-500">
          <Link href="/" className="transition hover:text-brand">الرئيسية</Link>
          <span className="mx-2">/</span>
          <span className="font-semibold text-brand">العروض العقارية</span>
        </nav>

        <div className="mb-10 overflow-hidden rounded-3xl border border-[#AFC2B4] bg-gradient-to-l from-[#D5E3D9] via-[#EAF0E9] to-[#F4EBDD] p-6 shadow-sm md:flex md:items-center md:justify-between md:gap-8 md:p-8">
          <div className="flex items-start gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#285C49] text-white shadow-sm">
              <Icon name="house" className="h-7 w-7" />
            </span>
            <div>
              <h2 className="text-xl font-bold text-[#203D31] md:text-2xl">هل تريد نشر عقارك على الموقع؟</h2>
              <p className="mt-2 max-w-2xl text-sm leading-7 text-[#42594B] md:text-base">
                قدّم طلبك لعرض عقارك، وسيتولى فريق الرواق الأبيض مراجعته قبل نشره.
              </p>
            </div>
          </div>
          <Link href="/publish-property" className="mt-5 inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#285C49] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#1F4939] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#285C49] focus-visible:ring-offset-2 md:mt-0">
            <span>قدّم طلب نشر عقارك</span>
            <Icon name="arrow-left" className="h-4 w-4" />
          </Link>
        </div>

        {catalogueUnavailable && (
          <div role="alert" className="mb-8 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 text-sm leading-7 text-amber-900">
            تعذر تحميل التصنيفات حالياً. أوقفنا عرض القائمة بدلاً من إظهار تصنيفات قد تكون مخفية أو غير مفعّلة.
          </div>
        )}

        <div className="space-y-12 pb-12">
          {groups.map((group, index) => (
            <section key={group.number} id={`group-${group.number}`} className={`scroll-mt-24 rounded-3xl border border-[#C7D2C9] p-5 shadow-sm md:p-8 ${index % 2 === 0 ? "bg-[#E8EEE9]" : "bg-[#F4F1E8]"}`}>
              <div className="mb-6 h-px w-full bg-[#AAB9AE]" />
              <div className="mb-6 flex items-start gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#C7D7CB] bg-white text-brand">
                  <Icon name={group.icon} className="h-6 w-6" />
                </span>
                <div>
                  <div className="mb-1 text-xs font-bold tracking-wider text-brand">المجموعة {group.number}</div>
                  <h2 className="text-xl font-bold text-[#203D31] md:text-2xl">{group.title}</h2>
                  <p className="mt-2 max-w-4xl text-sm leading-8 text-[#4D5D52] md:text-base">{group.description}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 md:grid-cols-4 md:gap-4">
                {group.categories.map((category) => (
                  <article
                    key={category.title}
                    className="group relative flex min-h-44 select-none flex-col items-stretch rounded-2xl border border-[#C8D4CB] bg-white p-4 text-[#263D31] shadow-[0_3px_10px_rgba(31,48,43,0.08)] transition duration-200 ease-out hover:-translate-y-1 hover:border-[#789783] hover:bg-[#FBFDFC] hover:shadow-[0_12px_26px_rgba(31,48,43,0.14)] active:scale-[0.98] md:min-h-48 md:p-5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-sm font-bold leading-6 text-[#263D31] md:text-base">{category.title}</h3>
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#D8E2DA] bg-[#EEF3EF] text-[#285C49] transition-colors duration-200 group-hover:border-[#B9CDBF] group-hover:bg-[#DCE9DF]">
                        <Icon name={category.icon} className="h-5 w-5" />
                      </span>
                    </div>
                    <p className="mt-3 text-xs leading-6 text-[#59675D] md:text-sm md:leading-7">{category.description}</p>
                    {category.title === "أراضٍ في منطقة حضرية" && (
                      <Link href="/properties/urban-land" aria-label="فتح قسم أراضٍ في منطقة حضرية" className="absolute inset-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-white" />
                    )}
                    {category.title === "أراضٍ في منطقة فلاحية" && (
                      <Link href="/properties/rural-land" aria-label="فتح قسم أراضٍ في منطقة فلاحية" className="absolute inset-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#30483D]" />
                    )}
                    {category.title === "أراضٍ في منطقة صناعية" && (
                      <Link href="/properties/industrial-land" aria-label="فتح قسم أراضٍ في منطقة صناعية" className="absolute inset-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#30483D]" />
                    )}
                    {category.title === "مكاتب خدماتية" && group.title === "المباني المعروضة للبيع" && (
                      <Link href="/properties/service-offices" aria-label="فتح قسم مكاتب خدماتية" className="absolute inset-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#30483D]" />
                    )}
                    {category.title === "محلات تجارية" && group.title === "المباني المعروضة للبيع" && (
                      <Link href="/properties/commercial-shops" aria-label="فتح قسم محلات تجارية" className="absolute inset-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#30483D]" />
                    )}
                    {category.title === "منازل مستقلة" && group.title === "المباني المعروضة للبيع" && (
                      <Link href="/properties/independent-houses" aria-label="فتح قسم منازل مستقلة" className="absolute inset-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#30483D]" />
                    )}
                    {category.title === "شقق داخل العمارات" && group.title === "المباني المعروضة للبيع" && (
                      <Link href="/properties/apartments" aria-label="فتح قسم شقق داخل العمارات" className="absolute inset-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#30483D]" />
                    )}
                    {category.title === "أراضٍ في منطقة سياحية" && (
                      <Link href="/properties/tourist-land" aria-label="فتح قسم أراضٍ في منطقة سياحية" className="absolute inset-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#30483D]" />
                    )}

                    {category.title === "المشاريع الاستثمارية" && (
                      <Link href="/properties/investment-projects" aria-label="فتح قسم المشاريع الاستثمارية" className="absolute inset-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#30483D]" />
                    )}

                    {category.title === "المشاريع الفلاحية" && (
                      <Link href="/properties/agricultural-projects" aria-label="فتح قسم المشاريع الفلاحية" className="absolute inset-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#30483D]" />
                    )}

                    {category.title === "التجهيزات الطبية" && (
                      <Link href="/properties/medical-equipment" aria-label="فتح قسم التجهيزات الطبية" className="absolute inset-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#30483D]" />
                    )}

                    {category.title === "الأصول التجارية" && (
                      <Link href="/properties/commercial-assets" aria-label="فتح قسم الأصول التجارية" className="absolute inset-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#30483D]" />
                    )}

                    {category.title === "عقد حفظ الحق" && (
                      <Link href="/properties/reservation-contracts" aria-label="فتح قسم عقد حفظ الحق" className="absolute inset-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#30483D]" />
                    )}
                    {category.title === "عقد البيع على التصاميم" && (
                      <Link href="/properties/plan-sales" aria-label="فتح قسم عقد البيع على التصاميم" className="absolute inset-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#30483D]" />
                    )}
                    {category.title === "محلات تجارية" && group.title === "العقارات المعروضة للكراء" && (
                      <Link href="/properties/rental-commercial-shops" aria-label="فتح قسم محلات تجارية للكراء" className="absolute inset-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#30483D]" />
                    )}

                    {category.title === "منازل مستقلة" && group.title === "العقارات المعروضة للكراء" && (
                      <Link href="/properties/rental-independent-houses" aria-label="فتح قسم منازل مستقلة للكراء" className="absolute inset-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#30483D]" />
                    )}
                    {category.title === "شقق داخل العمارات" && group.title === "العقارات المعروضة للكراء" && (
                      <Link href="/properties/rental-apartments" aria-label="فتح قسم شقق داخل العمارات للكراء" className="absolute inset-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#30483D]" />
                    )}
                    {category.title === "قاعات الأفراح" && (
                      <Link href="/properties/rental-wedding-halls" aria-label="فتح قسم قاعات الأفراح للكراء" className="absolute inset-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#30483D]" />
                    )}
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>

      <footer className="bg-[#1f302b] text-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-bold">الرواق الأبيض</p>
            <p className="mt-1 text-sm text-white/60">للترقية العقارية — بوابتك العقارية في الجزائر</p>
          </div>
          <p className="text-xs text-white/50">© {new Date().getFullYear()} الرواق الأبيض. جميع الحقوق محفوظة.</p>
        </div>
      </footer>
    </main>
  );
}
