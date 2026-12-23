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
      "تضم هذا القسم الأراضي المعروضة للبيع بمختلف طبيعتها ومواقعها، سواء كانت داخل النسيج العمراني أو مخصصة للنشاط الفلاحي أو الصناعي أو السياحي. وتهدف إلى مساعدة الباحثين عن الأراضي على استكشاف الخيارات المتاحة والتعرف على خصائص كل عرض وموقعه واستعماله المعلن.",
    icon: "LandPlot",
    categories: [
      { title: "أراض في منطقة حضرية", slug: "urban-land", icon: "UrbanPlotPin", description: "قطع أراضٍ تقع داخل النسيج العمراني للمدن والتجمعات السكنية." },
      { title: "أراض في منطقة فلاحية", slug: "agricultural-land", icon: "AgriculturalSprout", description: "أراضٍ ذات موقع أو طابع فلاحي، مخصصة أو قابلة للاستغلال في الأنشطة الزراعية وفق وضعيتها." },
      { title: "أراض في منطقة صناعية", slug: "industrial-land", icon: "IndustrialFactoryPlot", description: "قطع أراضٍ تقع ضمن المناطق الصناعية أو فضاءات النشاط المخصصة للاستعمالات الصناعية." },
      { title: "أراض في منطقة سياحية", slug: "tourist-land", icon: "TouristPalmPlot", description: "أراضٍ تقع في مناطق ذات طابع سياحي أو ضمن فضاءات موجهة للأنشطة السياحية." },
    ],
  },
  {
    number: "02",
    title: "المباني المعروضة للبيع",
    slug: "buildings-for-sale",
    description:
      "تجمع هذا القسم العقارات المبنية المعروضة للبيع، بما يشمل الشقق السكنية والمنازل المستقلة والمحلات التجارية والمكاتب الخدماتية. وهي موجهة للأفراد والمهنيين الراغبين في اقتناء عقارات جاهزة أو قائمة، وفق المواصفات والمعلومات الواردة في كل إعلان.",
    icon: "Building2",
    categories: [
      { title: "شقق داخل العمارات", slug: "apartments-for-sale", icon: "ApartmentDoor", description: "شقق سكنية مستقلة ضمن مبانٍ جماعية، بمختلف المساحات والتقسيمات." },
      { title: "منازل مستقلة", slug: "independent-houses-for-sale", icon: "IndependentHome", description: "منازل منفصلة عن المباني الجماعية، بمختلف أنواعها ومساحاتها." },
      { title: "محلات تجارية", slug: "commercial-shops-for-sale", icon: "CommercialStorefront", description: "فضاءات مهيأة أو قابلة للاستغلال في الأنشطة التجارية." },
      { title: "مكاتب خدماتية", slug: "service-offices-for-sale", icon: "ServiceOffice", description: "مكاتب مخصصة لممارسة الأنشطة المهنية والخدماتية والإدارية." },
    ],
  },
  {
    number: "03",
    title: "المشاريع المعروضة للبيع",
    slug: "projects-for-sale",
    description:
      "تضم هذا القسم المشاريع الاستثمارية غير الفلاحية والمشاريع الفلاحية والتجهيزات الطبية والأصول التجارية المعروضة للبيع، وتتيح للمهتمين التعرف على طبيعة كل عرض ومكوناته وموقعه وشروطه.",
    icon: "InvestmentGrowth",
    categories: [
      { title: "المشاريع الاستثمارية", slug: "investment-projects", icon: "InvestmentLandmarkChart", description: "مشاريع استثمارية غير فلاحية قائمة ومتكاملة، معروضة للبيع كوحدة استثمارية واحدة." },
      { title: "المشاريع الفلاحية", slug: "agricultural-projects", icon: "AgriculturalTractor", description: "مزارع ومستثمرات ومشاريع مرتبطة بالإنتاج والاستغلال الفلاحي." },
      { title: "التجهيزات الطبية", slug: "medical-equipment", icon: "MedicalStethoscope", description: "أجهزة ومعدات وتجهيزات طبية معروضة للبيع." },
      { title: "الأصول التجارية", slug: "CommercialAssetSeal", icon: "CommercialAssetSeal", description: "محلات وأنشطة تجارية مجهزة ومعروضة للبيع، تشمل المعدات والتجهيزات والعناصر المرتبطة بقيمتها التجارية وسمعتها في السوق." },
    ],
  },
  {
    number: "04",
    title: "العقارات المعروضة للكراء",
    slug: "properties-for-rent",
    description:
      "تضم هذا القسم العقارات المعروضة للإيجار بمختلف استعمالاتها، من محلات تجارية وشقق سكنية ومنازل مستقلة إلى قاعات الأفراح. وتساعد الباحثين عن عقار للكراء على الاطلاع على العروض المتاحة ومقارنة المواقع والمساحات والشروط المعلنة.",
    icon: "RentalKey",
    categories: [
      { title: "محلات تجارية", slug: "commercial-shops-for-rent", icon: "RentalStoreKey", description: "محلات معروضة للكراء من أجل ممارسة الأنشطة التجارية والمهنية." },
      { title: "شقق داخل العمارات", slug: "apartments-for-rent", icon: "RentalApartmentKey", description: "شقق سكنية متاحة للكراء، بمختلف المساحات والمواقع والتجهيزات." },
      { title: "منازل مستقلة", slug: "independent-houses-for-rent", icon: "RentalHomeKey", description: "منازل مستقلة معروضة للكراء السكني، سواء كانت مفروشة أو غير مفروشة." },
      { title: "قاعات الأفراح", slug: "wedding-halls-for-rent", icon: "WeddingHallSparkles", description: "اكتشفوا قاعات الأفراح المتاحة للحجز في مختلف ولايات الوطن، واختاروا القاعة المناسبة لإقامة مناسباتكم وأفراحكم." },
    ],
  },
  {
    number: "05",
    title: "العقارات قيد الإنجاز والحجز",
    slug: "under-construction-and-reservation",
    description:
      "تخصص هذا القسم للمشاريع السكنية والعقارية التي لا تزال في طور الإنجاز أو التي يفتح المرقّون العقاريون المؤهلون قانوناً باب الحجز فيها. وتتيح للراغبين في الاقتناء الاطلاع على المشاريع ومواقعها ومواصفاتها، والتعرف على صيغ التعاقد المعروضة، بما فيها عقد حفظ الحق وعقد البيع على التصاميم، وفق الشروط والأحكام القانونية والتنظيمية المعمول بها.",
    icon: "OffPlanHardHat",
    categories: [
      { title: "عقد حفظ الحق", slug: "reservation-contracts", icon: "ReservationContract", description: "عروض عقارية يُقترح فيها حجز العقار وفق صيغة عقد حفظ الحق." },
      { title: "عقد البيع على التصاميم", slug: "plan-sales", icon: "PlanSaleCompass", description: "عروض لاقتناء عقارات في إطار البيع على التصاميم، وفق الصيغة التعاقدية المعتمدة." },
    ],
  },
];

const iconPaths: Record<string, string[]> = {
"LandPlot":["M3 7 12 3l9 4v13l-9-4-9 4V7Z","M12 3v13","m6 9 2 1","m16 8 2-1"],
"UrbanPlotPin":["M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z","M12 10a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z","M2 3h5v5H2z","M17 3h5v5h-5z","M2 16h5v5H2z","M17 16h5v5h-5z"],
"AgriculturalSprout":["M12 22V8","M12 13C7 13 5 10 5 6c4 0 7 2 7 7Z","M12 10c0-4 2-7 7-7 0 4-2 7-7 7Z","M8 22h8"],
factory:["M3 21V9l6 4V9l6 4V5h6v16H3Z","M17 9h2","M17 13h2","M6 17h2","M11 17h2"],
"TouristPalmPlot":["M12 22V12","M12 12C7 12 4 9 4 5c4 0 7 2 8 7","M12 12c0-5 3-8 8-8 0 4-3 7-8 8Z","M12 12c-3-4-3-8-1-10 3 2 4 6 1 10Z","M5 22h14"],
building2:["M4 21V4l8-2 8 2v17","M2 21h20","M8 7h2","M14 7h2","M8 11h2","M14 11h2","M8 15h2","M14 15h2","M10 21v-3h4v3"],
"ApartmentDoor":["M4 21V4h12v17","M2 21h20","M8 8h2","M8 12h2","M8 16h2","M16 10h4v11","M13 17h1"],
"IndependentHome":["m3 10 9-7 9 7","M5 9v12h14V9","M10 21v-7h4v7"],
store:["M3 10h18l-2-7H5l-2 7Z","M5 10v11h14V10","M9 21v-7h6v7","M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"],
briefcase:["M3 7h18v14H3z","M8 7V4h8v3","M3 12h18","M10 12v2h4v-2"],
"InvestmentGrowth":["M3 8h13v12H3z","M7 8V5h6v3","M3 12h13","M17 16l4-4","M17 12h4v4","M7 16h2"],
"InvestmentLandmarkChart":["M3 9h14","M4 21h13","M5 9v12","M9 9v12","M13 9v12","m2 9 8-6 8 6","M17 21V12","m18 15 2-2 2 2"],
tractor:["M3 15h13l3 3H6a3 3 0 0 1-3-3Z","M7 15V9h7l2 6","M9 9V6h4v3","M19 18h2","M7 18a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z","M17 17a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z"],
stethoscope:["M6 3v5a4 4 0 0 0 8 0V3","M4 3h4","M12 3h4","M10 12v2a5 5 0 0 0 10 0v-2","M17 12h3","M20 12a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z"],
"CommercialAssetSeal":["M12 2 15 5l4-.2.2 4L22 12l-2.8 3.2.2 4-4 .2L12 22l-3.2-2.8-4-.2.2-4L2 12l2.8-3.2-.2-4 4-.2L12 2Z","M9 9h.01","M15 15h.01","m16 8-8 8","M12 12h.01"],
"RentalKey":["M21 2l-2 2","M15.5 8.5a5.5 5.5 0 1 1-7.8-7.8 5.5 5.5 0 0 1 7.8 7.8Z","m14 10 7 7","m18 14 2-2","m20 16 2-2"],
"RentalStoreKey":["M3 10h13l-2-7H5l-2 7Z","M5 10v11h11","M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0","M18 17a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z","m20 17 2 2","M21 19h-2"],
"RentalApartmentKey":["M3 21V4l9-2 5 1v9","M1 21h16","M7 7h2","M7 11h2","M7 15h2","M18 17a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z","m20 17 2 2"],
"RentalHomeKey":["m2 11 9-8 9 8","M4 10v11h12","M8 21v-7h4v7","M19 16a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z","m21 16 2 2"],
sparkles:["M12 3l1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z","m19 14 1.1 2.9L23 18l-2.9 1.1L19 22l-1.1-2.9L15 18l2.9-1.1L19 14Z","m5 2 .8 2.2L8 5l-2.2.8L5 8l-.8-2.2L2 5l2.2-.8L5 2Z"],
"OffPlanHardHat":["M2 18a10 10 0 0 1 20 0H2Z","M12 4v9","M6 7l2 6","M18 7l-2 6","M2 21h20"],
"ReservationContract":["M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z","M14 2v6h6","M7 13h7","m7 18 3-1 5-5-2-2-5 5-1 3Z"],
"PlanSaleCompass":["M4 21 16 3","m8 21 12-18","M4 21h5","M16 3l4 2","M12 12a7 7 0 0 1 9 7","M17 19h4v-4"],
"arrow-left":["M19 12H5","m12 19-7-7 7-7"]
};

Object.assign(iconPaths, {
  LandPlot: iconPaths["LandPlot"], UrbanPlotPin: iconPaths["UrbanPlotPin"], AgriculturalSprout: iconPaths["AgriculturalSprout"],
  IndustrialFactoryPlot: iconPaths.factory, TouristPalmPlot: iconPaths["TouristPalmPlot"],
  Building2: iconPaths.building2, ApartmentDoor: iconPaths["ApartmentDoor"], IndependentHome: iconPaths.house,
  CommercialStorefront: iconPaths.store, ServiceOffice: iconPaths.briefcase,
  InvestmentGrowth: iconPaths["InvestmentGrowth"], InvestmentLandmarkChart: iconPaths["InvestmentLandmarkChart"],
  AgriculturalTractor: iconPaths.tractor, MedicalStethoscope: iconPaths.stethoscope, CommercialAssetSeal: iconPaths["CommercialAssetSeal"],
  RentalKey: iconPaths["RentalKey"], RentalStoreKey: iconPaths["RentalStoreKey"], RentalApartmentKey: iconPaths["RentalApartmentKey"],
  RentalHomeKey: iconPaths["RentalHomeKey"], WeddingHallSparkles: iconPaths.sparkles,
  OffPlanHardHat: iconPaths["OffPlanHardHat"], ReservationContract: iconPaths["ReservationContract"], PlanSaleCompass: iconPaths["PlanSaleCompass"]
});

function Icon({ name, className = "h-6 w-6" }: { name: string; className?: string }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className}>{(iconPaths[name] ?? iconPaths["LandPlot"]).map((path,index)=><path key={index} d={path}/>)}</svg>;
}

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
    <main className="min-h-screen bg-[#E3E9E3] selection:bg-[#285C49] selection:text-white">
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
              <Icon name="IndependentHome" className="h-7 w-7" />
            </span>
            <div>
              <h2 className="text-xl font-black text-white md:text-2xl">هل تريد نشر عقارك على الموقع؟</h2>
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
          {visibleGroups.map((group) => (
            <section key={group.number} id={`group-${group.number}`} className="property-group-panel scroll-mt-28 rounded-[28px] border-2 p-5 shadow-[0_22px_48px_rgba(12,38,29,.24)] md:p-8">
              <div className="property-group-heading mb-7 flex items-start gap-4 border-b border-[#D6BD83]/35 pb-6">
                <span className="property-group-icon flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[#D6BD83]/70 bg-[#D6BD83]/10 text-[#F0D99F] shadow-inner">
                  <Icon name={group.icon} className="h-6 w-6" />
                </span>
                <div>
                  <div className="mb-1 text-xs font-extrabold tracking-wider text-[#E8CF98]">القسم {group.number}</div>
                  <h2 className="text-xl font-black text-white md:text-2xl">{group.title}</h2>
                  <p className="mt-3 max-w-4xl text-sm leading-8 text-[#E1ECE5] md:text-base md:leading-9">{group.description}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 md:grid-cols-4 md:gap-4">
                {group.categories.map((category) => (
                  <article
                    key={category.title}
                    className="property-category-card group relative flex min-h-44 select-none flex-col items-stretch rounded-2xl border-2 p-4 text-[#263D31] shadow-[0_8px_20px_rgba(10,34,25,.16)] transition duration-200 ease-out hover:-translate-y-1 hover:shadow-[0_16px_30px_rgba(10,34,25,.24)] active:scale-[0.98] md:min-h-48 md:p-5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-sm font-bold leading-6 text-[#263D31] md:text-base">{category.title}</h3>
                      <span className="property-category-icon flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 text-[#245B45] shadow-sm transition-colors duration-200 group-hover:bg-[#DCE9DF]">
                        <Icon name={category.icon} className="h-5 w-5" />
                      </span>
                    </div>
                    <p className="mt-3 text-xs leading-6 text-[#59675D] md:text-sm md:leading-7">{category.description}</p>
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
