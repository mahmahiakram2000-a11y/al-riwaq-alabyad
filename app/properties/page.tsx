import Link from "next/link";

import { filterVisibleGroups } from "@/lib/db/category-visibility";
import { getPublicCategories } from "@/lib/db/public-categories";

export const dynamic = "force-dynamic";

const groups = [
  {
    number: "01",
    title: "الأراضي المعروضة للبيع",
    slug: "lands-for-sale",
    description:
      "تضم هذه المساحة الأراضي المعروضة للبيع داخل المناطق الحضرية والفلاحية والصناعية والسياحية، مع تنظيم العروض بحسب طبيعة الأرض وموقعها وخصائصها الأساسية، بما يساعد الزائر على استكشاف الخيارات ومقارنة الفرص المتاحة بوضوح.",
    categories: [
      { title: "أراض في منطقة حضرية", slug: "urban-land", description: "قطع أراضٍ داخل النسيج العمراني للمدن والتجمعات السكنية، تتنوع في المواقع والمساحات والواجهات، وتختلف بحسب طبيعة المحيط العمراني وإمكانات الاستغلال والتطوير المتاحة." },
      { title: "أراض في منطقة فلاحية", slug: "agricultural-land", description: "أراضٍ ذات طابع فلاحي، مخصصة أو قابلة للاستغلال الزراعي، تتباين في المساحة والموقع وطبيعة النشاط، وتناسب أنماطاً متعددة من الاستثمار والإنتاج الفلاحي." },
      { title: "أراض في منطقة صناعية", slug: "industrial-land", description: "قطع أراضٍ ضمن المناطق الصناعية وفضاءات النشاط، مهيأة لاستقبال الاستعمالات الصناعية المختلفة، مع تنوع المواقع والمساحات والتهيئة وإمكانات الربط بالشبكات." },
      { title: "أراض في منطقة سياحية", slug: "tourist-land", description: "أراضٍ بمواقع ذات طابع سياحي أو ضمن فضاءات موجهة للاستثمار، تتنوع بحسب الموقع والمساحة والتهيئة، وتتيح فرصاً لمشروعات وأنشطة سياحية متعددة." },
    ],
  },
  {
    number: "02",
    title: "المباني المعروضة للبيع",
    slug: "buildings-for-sale",
    description:
      "يعرض هذا المسار العقارات القائمة والجاهزة للتملك، من الشقق والمنازل المستقلة إلى المحلات التجارية والمكاتب المهنية، مع إبراز بيانات كل عقار وموقعه وطبيعته لتسهيل استكشاف الخيارات المتاحة أمام الأفراد والمهنيين.",
    categories: [
      { title: "شقق داخل العمارات", slug: "apartments-for-sale", description: "شقق سكنية مستقلة داخل مبانٍ جماعية، تتنوع في المساحات والتقسيمات والمواقع والتجهيزات المتاحة." },
      { title: "منازل مستقلة", slug: "independent-houses-for-sale", description: "منازل مستقلة عن المباني الجماعية، تتباين في المساحة والتصميم والموقع والخصائص السكنية." },
      { title: "محلات تجارية", slug: "commercial-shops-for-sale", description: "فضاءات تجارية مهيأة أو قابلة للاستغلال، بمواقع ومساحات مختلفة تناسب أنشطة متعددة، مع خصائص متنوعة من حيث الواجهة والحركة التجارية وإمكانات التهيئة." },
      { title: "مكاتب خدماتية", slug: "service-offices-for-sale", description: "مكاتب مهنية وخدماتية وإدارية، تختلف في المساحة والموقع ومستوى التجهيز وطبيعة الاستعمال." },
    ],
  },
  {
    number: "03",
    title: "المشاريع المعروضة للبيع",
    slug: "projects-for-sale",
    description:
      "يجمع هذا المسار الفرص الاستثمارية المعروضة للبيع أو التنازل، بما يشمل المشاريع الفلاحية وغير الفلاحية والتجهيزات الطبية والأصول التجارية، مع تقديم تصور واضح عن مكونات كل فرصة وبياناتها الأساسية وشروطها المعلنة.",
    categories: [
      { title: "المشاريع الاستثمارية", slug: "investment-projects", description: "مشاريع استثمارية غير فلاحية قائمة ومتكاملة، تعرض كوحدة واحدة بمكوناتها وتجهيزاتها ونشاطها." },
      { title: "المشاريع الفلاحية", slug: "agricultural-projects", description: "مزارع ومستثمرات ومشاريع إنتاج فلاحي، تتنوع بحسب النشاط والمساحة والتجهيزات ومقومات الاستغلال." },
      { title: "التجهيزات الطبية", slug: "medical-equipment", description: "أجهزة ومعدات وتجهيزات طبية معروضة للبيع، تشمل أصنافاً متعددة بحسب الاستخدام والتخصص والحالة." },
      { title: "الأصول التجارية", slug: "commercial-assets", description: "محلات وأنشطة تجارية مجهزة معروضة للبيع، بمعداتها وتجهيزاتها ومقوماتها التشغيلية وقيمتها التجارية." },
    ],
  },
  {
    number: "04",
    title: "العقارات المعروضة للكراء",
    slug: "properties-for-rent",
    description:
      "يتيح هذا المسار استكشاف العقارات المتاحة للكراء، من المحلات والمكاتب إلى الشقق والمنازل وقاعات الأفراح، مع تنظيم المعلومات المتعلقة بالموقع والمساحة وطبيعة العقار وشروط الإيجار لتسهيل المقارنة بين الخيارات.",
    categories: [
      { title: "محلات تجارية", slug: "commercial-shops-for-rent", description: "محلات متاحة للكراء لممارسة الأنشطة التجارية والمهنية، بمواقع ومساحات وتجهيزات متفاوتة." },
      { title: "شقق داخل العمارات", slug: "apartments-for-rent", description: "شقق سكنية متاحة للكراء، تتنوع في المساحات والمواقع والتقسيمات ومستوى التجهيز والخدمات." },
      { title: "منازل مستقلة", slug: "independent-houses-for-rent", description: "منازل مستقلة للكراء السكني، مفروشة أو غير مفروشة، وبمساحات ومواقع وخصائص متنوعة." },
      { title: "قاعات الأفراح", slug: "wedding-halls-for-rent", description: "قاعات أفراح متاحة للحجز في مختلف الولايات، مع خيارات متنوعة للمساحة والتجهيز والمناسبات." },
    ],
  },
  {
    number: "05",
    title: "العقارات قيد الإنجاز والحجز",
    slug: "under-construction-and-reservation",
    description:
      "يعرض هذا المسار مشاريع الترقية العقارية التي تتيح الحجز أو الاقتناء أثناء الإنجاز، مع توضيح الصيغ المعتمدة مثل عقد حفظ الحق والبيع على التصاميم، وتقديم المعلومات الأساسية للزائر ضمن الأطر القانونية السارية.",
    categories: [
      { title: "عقد حفظ الحق", slug: "reservation-contracts", description: "عروض عقارية تتيح حجز العقار وفق صيغة عقد حفظ الحق، مع عرض البيانات الأساسية للمشروع." },
      { title: "عقد البيع على التصاميم", slug: "plan-sales", description: "عروض لاقتناء عقارات قيد الإنجاز بصيغة البيع على التصاميم، مع توضيح بيانات المشروع الأساسية." },
    ],
  },
];

export default async function PropertiesPage() {
  const hasDatabaseConnection = Boolean(process.env.RIWAQ_PUBLIC_DATABASE_URL?.trim());
  let publicCatalogue: { slug: string; sort_order: number }[] | undefined;
  let catalogueUnavailable = false;

  if (hasDatabaseConnection) {
    try {
      const catalogue = await getPublicCategories();
      publicCatalogue = catalogue.map((category) => ({ slug: category.slug, sort_order: category.sort_order }));
    } catch (error) {
      console.error("Unable to load the public category catalogue.", error);
      publicCatalogue = [];
      catalogueUnavailable = true;
    }
  }

  const visibleGroups = filterVisibleGroups(groups, publicCatalogue);

  return (
    <main className="page-surface page-surface--properties min-h-screen selection:bg-[#285C49] selection:text-white">
      <section className="site-page-hero site-page-hero--properties relative overflow-hidden text-white">
        <div className="relative mx-auto flex min-h-[inherit] w-full max-w-7xl flex-col justify-center px-5">
          <p className="mb-4 text-center text-sm font-semibold text-emerald-200">تصفح العقارات</p>
          <h1 className="text-center text-3xl font-bold leading-tight md:text-5xl">العروض العقارية</h1>
          <p className="mx-auto mt-5 max-w-3xl text-center text-base leading-8 text-white/85 md:text-lg">
            دليلك المنظم للوصول إلى الفرص العقارية في الجزائر، من الأراضي والمباني والمشاريع إلى خيارات الكراء والعقارات قيد الإنجاز والحجز.
          </p>
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {visibleGroups.map((group) => (
              <a
                key={group.number}
                href={`#group-${group.number}`}
                className="property-quick-link rounded-xl border border-[#D9C99F] bg-[#F8F4E9] px-3 py-3 text-center text-sm font-extrabold text-[#163D2D] shadow-[0_5px_14px_rgba(0,0,0,.14)] transition hover:-translate-y-0.5 hover:bg-[#E9DDBF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-dark"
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

        <div className="property-publish-callout relative isolate z-0 mb-10 overflow-hidden rounded-3xl border border-[#AFC2B4] bg-gradient-to-l from-[#D5E3D9] via-[#EAF0E9] to-[#F4EBDD] p-6 shadow-[0_12px_28px_rgba(22,61,45,.12)] md:flex md:items-center md:justify-between md:gap-8 md:p-8">
          <div className="flex items-start gap-4">
            <div>
              <h2 className="text-xl font-black text-[#163D2D] md:text-2xl">هل تريد إدراج عقارك ضمن المنصة؟</h2>
              <p className="mt-2 max-w-2xl text-sm leading-7 text-[#304B3D] md:text-base">
                أرسل تفاصيل العرض ليقوم فريق الرواق الأبيض بمراجعته والتحقق من مطابقته قبل ظهوره للزوار.
              </p>
            </div>
          </div>
          <Link href="/publish-property" className="relative z-10 mt-5 inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#285C49] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#1F4939] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#285C49] focus-visible:ring-offset-2 md:mt-0">
            <span>قدّم طلب نشر عقارك</span>
          </Link>
        </div>

        {catalogueUnavailable && (
          <div role="alert" className="mb-8 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 text-sm leading-7 text-amber-900">
            تعذر تحميل التصنيفات حالياً. أوقفنا عرض القائمة بدلاً من إظهار تصنيفات قد تكون مخفية أو غير مفعّلة.
          </div>
        )}

        <div className="space-y-12 pb-12">
          {visibleGroups.map((group) => (
            <section key={group.number} id={`group-${group.number}`} className="property-group-panel scroll-mt-28 rounded-[28px] border-2 p-5 shadow-[0_22px_48px_rgba(12,38,29,.24)] md:p-8">
              <div className="property-group-heading mb-7 border-b border-[#D6BD83]/35 pb-6 text-center">
                <h2 className="text-xl font-black text-white md:text-2xl">{group.title}</h2>
                <p className="property-group-description mx-auto mt-4 max-w-4xl text-sm leading-8 md:text-base md:leading-9">{group.description}</p>
              </div>

              <div className="grid auto-rows-fr grid-cols-2 gap-3 sm:grid-cols-2 md:grid-cols-4 md:gap-4">
                {group.categories.map((category) => (
                  <article
                    key={category.title}
                    className="property-category-card group relative flex min-h-44 select-none flex-col items-stretch rounded-2xl border-2 p-4 text-[#263D31] shadow-[0_8px_20px_rgba(10,34,25,.16)] transition duration-200 ease-out hover:-translate-y-1 hover:shadow-[0_16px_30px_rgba(10,34,25,.24)] active:scale-[0.98] md:min-h-48 md:p-5"
                  >
                    <div className="text-center">
                      <h3 className="text-base font-black leading-7 text-[#263D31] md:text-lg">{category.title}</h3>
                    </div>
                    <p className="property-category-description mt-auto pt-3">{category.description}</p>
                    {category.title === "أراض في منطقة حضرية" && (
                      <Link href="/properties/urban-land" aria-label="فتح قسم أراض في منطقة حضرية" className="absolute inset-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-white" />
                    )}
                    {category.title === "أراض في منطقة فلاحية" && (
                      <Link href="/properties/agricultural-land" aria-label="فتح قسم أراض في منطقة فلاحية" className="absolute inset-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#30483D]" />
                    )}
                    {category.title === "أراض في منطقة صناعية" && (
                      <Link href="/properties/industrial-land" aria-label="فتح قسم أراض في منطقة صناعية" className="absolute inset-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#30483D]" />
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
                    {category.title === "أراض في منطقة سياحية" && (
                      <Link href="/properties/tourist-land" aria-label="فتح قسم أراض في منطقة سياحية" className="absolute inset-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#30483D]" />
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

      </main>
  );
}
