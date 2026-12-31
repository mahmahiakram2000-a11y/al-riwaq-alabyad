import Link from "next/link";
import { SiteBreadcrumb } from "@/components/site-breadcrumb";
import { SitePageHero } from "@/components/site-page-hero";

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
      { title: "أراض في منطقة حضرية", slug: "urban-land", description: "أراضٍ داخل النسيج العمراني، مع إبراز المساحة والواجهة والموقع والبيانات الأساسية." },
      { title: "أراض في منطقة فلاحية", slug: "agricultural-land", description: "أراضٍ مخصصة أو قابلة للاستغلال الفلاحي، مع توضيح المساحة وطبيعة النشاط ومصدر المياه." },
      { title: "أراض في منطقة صناعية", slug: "industrial-land", description: "قطع وعقارات موجهة للنشاط الصناعي ومناطق النشاط، بحسب الموقع والمساحة والاستعمال." },
      { title: "أراض في منطقة سياحية", slug: "tourist-land", description: "أراضٍ موجهة للاستثمار السياحي والأنشطة المرتبطة به، وفق طبيعة الموقع والاستعمال." },
    ],
  },
  {
    number: "02",
    title: "المباني المعروضة للبيع",
    slug: "buildings-for-sale",
    description:
      "يعرض هذا المسار العقارات القائمة والجاهزة للتملك، من الشقق والمنازل المستقلة إلى المحلات التجارية والمكاتب المهنية، مع إبراز بيانات كل عقار وموقعه وطبيعته لتسهيل استكشاف الخيارات المتاحة أمام الأفراد والمهنيين.",
    categories: [
      { title: "شقق داخل العمارات", slug: "apartments", description: "شقق سكنية معروضة للبيع، بمعلومات المساحة والطابق وعدد الغرف والموقع." },
      { title: "منازل مستقلة", slug: "independent-houses", description: "منازل مستقلة معروضة للبيع، مع تفاصيل المساحة والبنية والموقع." },
      { title: "محلات تجارية", slug: "commercial-shops", description: "محلات تجارية معروضة للبيع لمختلف الأنشطة والاستعمالات المهنية." },
      { title: "مكاتب خدماتية", slug: "service-offices", description: "مكاتب وفضاءات خدماتية معروضة للبيع للأنشطة المهنية والإدارية." },
    ],
  },
  {
    number: "03",
    title: "المشاريع المعروضة للبيع",
    slug: "projects-for-sale",
    description:
      "يجمع هذا المسار الفرص الاستثمارية المعروضة للبيع أو التنازل، بما يشمل المشاريع الفلاحية وغير الفلاحية والتجهيزات الطبية والأصول التجارية، مع تقديم تصور واضح عن مكونات كل فرصة وبياناتها الأساسية وشروطها المعلنة.",
    categories: [
      { title: "المشاريع الاستثمارية", slug: "investment-projects", description: "مشاريع استثمارية قائمة أو قيد التطوير معروضة للبيع أو التنازل." },
      { title: "المشاريع الفلاحية", slug: "agricultural-projects", description: "مشاريع فلاحية وأنشطة إنتاجية مرتبطة بالاستغلال الزراعي والحيواني." },
      { title: "التجهيزات الطبية", slug: "medical-equipment", description: "تجهيزات وأصول طبية معروضة للبيع ضمن الأنشطة الصحية وشبه الصحية." },
      { title: "الأصول التجارية", slug: "commercial-assets", description: "أصول وتجهيزات تجارية ومهنية معروضة للبيع أو التنازل." },
    ],
  },
  {
    number: "04",
    title: "العقارات المعروضة للكراء",
    slug: "properties-for-rent",
    description:
      "يتيح هذا المسار استكشاف العقارات المتاحة للكراء، من المحلات والمكاتب إلى الشقق والمنازل وقاعات الأفراح، مع تنظيم المعلومات المتعلقة بالموقع والمساحة وطبيعة العقار وشروط الإيجار لتسهيل المقارنة بين الخيارات.",
    categories: [
      { title: "محلات تجارية", slug: "rental-commercial-shops", description: "محلات تجارية متاحة للكراء مع عرض الموقع والمساحة وشروط الإيجار." },
      { title: "شقق داخل العمارات", slug: "rental-apartments", description: "شقق سكنية متاحة للكراء مع معلومات المساحة وعدد الغرف وشروط الإيجار." },
      { title: "منازل مستقلة", slug: "rental-independent-houses", description: "منازل مستقلة متاحة للكراء مع تفاصيل العقار وموقعه وشروطه." },
      { title: "قاعات الأفراح", slug: "rental-wedding-halls", description: "قاعات أفراح متاحة للكراء مع معلومات السعة والتجهيزات والموقع." },
    ],
  },
  {
    number: "05",
    title: "العقارات قيد الإنجاز والحجز",
    slug: "under-construction-and-reservation",
    description:
      "يعرض هذا المسار مشاريع الترقية العقارية التي تتيح الحجز أو الاقتناء أثناء الإنجاز، مع توضيح الصيغ المعتمدة مثل عقد حفظ الحق والبيع على التصاميم، وتقديم المعلومات الأساسية للزائر ضمن الأطر القانونية السارية.",
    categories: [
      { title: "عقد حفظ الحق", slug: "reservation-contracts", description: "مشاريع ترقية عقارية تتيح الحجز وفق صيغة عقد حفظ الحق." },
      { title: "عقد البيع على التصاميم", slug: "plan-sales", description: "سكنات ومشاريع تُعرض للبيع على التصاميم وفق الصيغة القانونية المعتمدة." },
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
    <main className="page-surface page-surface--properties min-h-screen px-4 py-8 selection:bg-[#285C49] selection:text-white sm:px-6 md:py-12">
      <div className="mx-auto max-w-7xl">
        <SiteBreadcrumb ariaLabel="مسار التصفح" separator="←" className="site-page-breadcrumb" items={[{ label: "الرواق الأبيض", href: "/" }, { label: "العروض العقارية" }]} />
        <SitePageHero as="section" className="site-page-hero site-page-hero--properties relative mb-9 overflow-hidden text-white">
        <div className="relative mx-auto flex w-full max-w-7xl flex-col justify-center px-5">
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
        </SitePageHero>
      </div>

      <div className="mx-auto max-w-7xl px-5 py-8">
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
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {group.categories.map((category) => (
                  <Link
                    key={category.slug}
                    href={`/properties/${category.slug}`}
                    className="property-category-card group flex min-h-[156px] flex-col justify-between rounded-2xl border border-[#B7CBBE] bg-[#F8FBF8] p-5 text-[#203D31] shadow-[0_5px_16px_rgba(14,48,33,.10)] transition duration-200 hover:-translate-y-1 hover:border-[#668C74] hover:bg-white hover:shadow-[0_12px_24px_rgba(14,48,33,.16)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#285C49] focus-visible:ring-offset-2"
                  >
                    <div>
                      <h3 className="text-base font-extrabold leading-7 text-[#173F70]">{category.title}</h3>
                      <p className="mt-2 text-sm font-medium leading-7 text-[#426451]">{category.description}</p>
                    </div>
                    <span className="mt-4 inline-flex items-center gap-2 text-xs font-extrabold text-[#285C49]">
                      استكشف العروض
                      <span aria-hidden="true">←</span>
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>

      </main>
  );
}
