import Link from "next/link";
import { MARKET_CATEGORIES } from "@/types/market";
import { MarketBrowser } from "@/components/market/market-browser";
import { SiteBreadcrumb } from "@/components/site-breadcrumb";
import { SitePageHero } from "@/components/site-page-hero";

export const metadata = {
  title: "سوق البناء | الرواق الأبيض",
  description: "سوق متخصص لمواد البناء والتشطيب والتجهيزات والأدوات وقطع غيار الآليات الثقيلة في الجزائر.",
};

export default async function MarketPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const { category: selectedCategory = "" } = await searchParams;
  return (
    <main dir="rtl" className="page-surface page-surface--market min-h-screen px-4 py-8 text-[#20392D] sm:px-6 md:py-12">
      <div className="mx-auto max-w-7xl">
        <SiteBreadcrumb className="mb-6 flex flex-wrap items-center gap-2 rounded-xl border border-[#C8D7CC] bg-white px-4 py-3 text-xs font-bold text-[#52675A] shadow-sm" items={[{ label: "الرواق الأبيض", href: "/" }, { label: "سوق البناء" }]} />
        <SitePageHero className="site-page-hero site-page-hero--market relative mb-8 overflow-hidden text-white">
          <div className="pointer-events-none absolute -left-12 -top-20 h-64 w-64 rotate-12 rounded-[44px] border border-white/10" />
          <div className="pointer-events-none absolute -left-4 -top-12 h-52 w-52 rotate-12 rounded-[38px] border border-white/10" />
          <p className="text-xs font-black tracking-[.16em] text-[#E3C995]">مواد وتجهيزات البناء في الجزائر</p>
          <h1 className="mt-3 text-3xl font-black leading-tight md:text-5xl">سوق البناء</h1>
          <p className="mt-4 max-w-3xl text-sm font-medium leading-8 text-[#E6F0E9] md:text-base">فضاء للتعرّف على مواد البناء والتشطيب والتجهيزات التقنية والأدوات وقطع غيار الآليات الثقيلة، مع إمكانية مقارنة العروض حسب المنتج والحالة والموقع والسعر.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/market/publish" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#E7D4A8] bg-[#E7D4A8] px-6 text-sm font-black text-[#243E31] shadow-md transition hover:-translate-y-0.5 hover:bg-[#F0E2C3]">أضف إعلاناً</Link>
            <a href="#market-categories" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-white/40 bg-white/10 px-6 text-sm font-extrabold text-white transition hover:bg-white/15">استكشف الأقسام</a>
          </div>
        </SitePageHero>
        <section id="market-categories" className="mb-9">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div><p className="text-xs font-black text-[#9A743C]">تصفح حسب المجال</p><h2 className="mt-1 text-xl font-black text-[#214632] md:text-2xl">أقسام سوق البناء</h2></div>
            <p className="text-xs font-bold text-[#718176]">ستة أقسام متخصصة</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {MARKET_CATEGORIES.map((category, index) => (
              <a key={category.id} href={`/market?category=${category.id}#market-products`} className="group rounded-2xl border-2 border-[#C8D8CD] bg-white p-5 shadow-[0_7px_18px_rgba(27,63,48,.07)] transition hover:-translate-y-1 hover:border-[#6E9C7E] hover:shadow-lg">
                <div className="flex items-center justify-between"><span className="text-xs font-black text-[#A27B42]">{category.number}</span><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: ["#2D7963","#3E6E9B","#9A7441","#795A91","#3B8285","#A66B48"][index] }} /></div>
                <h3 className="mt-4 text-base font-black leading-7 text-[#244735]">{category.title}</h3>
                <p dir="ltr" className="mt-1 text-[11px] font-bold text-[#8A7652]">{category.french}</p>
                <p className="mt-3 text-xs leading-6 text-[#66776C]">{category.description}</p>
              </a>
            ))}
          </div>
        </section>
        <section id="market-products" className="scroll-mt-28">
          <div className="mb-5"><p className="text-xs font-black text-[#9A743C]">العروض المتاحة للمعاينة</p><h2 className="mt-1 text-xl font-black text-[#214632] md:text-2xl">المنتجات والمواد المعروضة</h2></div>
          <MarketBrowser initialCategory={selectedCategory} />
        </section>
      </div>
    </main>
  );
}
