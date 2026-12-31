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
      { title: "أراض في منطقة حضرية", slug: "urban-land" },
      { title: "أراض في منطقة فلاحية", slug: "agricultural-land" },
      { title: "أراض في منطقة صناعية", slug: "industrial-land" },
      { title: "أراض في منطقة سياحية", slug: "tourist-land" },
    ],
  },
  {
    number: "02",
    title: "المباني المعروضة للبيع",
    slug: "buildings-for-sale",
    description:
      "يعرض هذا المسار العقارات القائمة والجاهزة للتملك، من الشقق والمنازل المستقلة إلى المحلات التجارية والمكاتب المهنية، مع إبراز بيانات كل عقار وموقعه وطبيعته لتسهيل استكشاف الخيارات المتاحة أمام الأفراد والمهنيين.",
    categories: [
      { title: "شقق داخل العمارات", slug: "apartments-for-sale" },
      { title: "منازل مستقلة", slug: "independent-houses-for-sale" },
      { title: "محلات تجارية", slug: "commercial-shops-for-sale" },
      { title: "مكاتب خدماتية", slug: "service-offices-for-sale" },
    ],
  },
  {
    number: "03",
    title: "المشاريع المعروضة للبيع",
    slug: "projects-for-sale",
    description:
      "يجمع هذا المسار الفرص الاستثمارية المعروضة للبيع أو التنازل، بما يشمل المشاريع الفلاحية وغير الفلاحية والتجهيزات الطبية والأصول التجارية، مع تقديم تصور واضح عن مكونات كل فرصة وبياناتها الأساسية وشروطها المعلنة.",
    categories: [
      { title: "المشاريع الاستثمارية", slug: "investment-projects" },
      { title: "المشاريع الفلاحية", slug: "agricultural-projects" },
      { title: "التجهيزات الطبية", slug: "medical-equipment" },
      { title: "الأصول التجارية", slug: "commercial-assets" },
    ],
  },
  {
    number: "04",
    title: "العقارات المعروضة للكراء",
    slug: "properties-for-rent",
    description:
      "يتيح هذا المسار استكشاف العقارات المتاحة للكراء، من المحلات والمكاتب إلى الشقق والمنازل وقاعات الأفراح، مع تنظيم المعلومات المتعلقة بالموقع والمساحة وطبيعة العقار وشروط الإيجار لتسهيل المقارنة بين الخيارات.",
    categories: [
      { title: "محلات تجارية", slug: "commercial-shops-for-rent" },
      { title: "شقق داخل العمارات", slug: "apartments-for-rent" },
      { title: "منازل مستقلة", slug: "independent-houses-for-rent" },
      { title: "قاعات الأفراح", slug: "wedding-halls-for-rent" },
    ],
  },
  {
    number: "05",
    title: "العقارات قيد الإنجاز والحجز",
    slug: "under-construction-and-reservation",
    description:
      "يعرض هذا المسار مشاريع الترقية العقارية التي تتيح الحجز أو الاقتناء أثناء الإنجاز، مع توضيح الصيغ المعتمدة مثل عقد حفظ الحق والبيع على التصاميم، وتقديم المعلومات الأساسية للزائر ضمن الأطر القانونية السارية.",
    categories: [
      { title: "عقد حفظ الحق", slug: "reservation-contracts" },
      { title: "عقد البيع على التصاميم", slug: "plan-sales" },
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

            </section>
          ))}
        </div>
      </div>

      </main>
  );
}
