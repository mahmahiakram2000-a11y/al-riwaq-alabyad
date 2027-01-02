import Link from "next/link";
import { SiteBreadcrumb } from "@/components/site-breadcrumb";
import { SitePageHero } from "@/components/site-page-hero";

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
    <main dir="rtl" className="page-surface page-surface--jobs min-h-screen px-4 py-8 text-[#24392F] sm:px-6 md:py-12">
      <div className="mx-auto max-w-7xl">
        <SiteBreadcrumb className="site-page-breadcrumb" items={[{ label: "الرواق الأبيض", href: "/" }, { label: "عروض العمل", href: "/jobs" }]} />
        <SitePageHero className="site-page-hero site-page-hero--jobs relative mb-9 overflow-hidden text-white">
          <div className="relative w-full max-w-4xl">
            <h1 className="text-3xl font-black md:text-5xl">عروض العمل</h1>
            <p className="mt-4 max-w-4xl text-base font-semibold leading-8 text-white/90">مساحة مهنية تجمع فرص التوظيف المرتبطة بقطاعات العقار والبناء والتهيئة والأشغال والتجهيزات والخدمات ذات الصلة في الجزائر. تساعد الباحثين عن عمل على استكشاف المجالات المهنية التي تناسب خبراتهم، وتمكّن المؤسسات وأصحاب المشاريع من التعريف باحتياجاتهم من الكفاءات والعمال المتخصصين. تُعرض الفرص بعد استقبالها ومراجعتها واعتمادها من إدارة الرواق الأبيض.</p>
          </div>
        </SitePageHero>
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
