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
        <SiteBreadcrumb className="site-page-breadcrumb" items={[{ label: "الرواق الأبيض", href: "/" }, { label: "سوق البناء" }]} />
        <SitePageHero className="site-page-hero site-page-hero--market relative mb-8 overflow-hidden text-white">
          <h1 className="text-3xl font-black leading-tight md:text-5xl">سوق البناء</h1>
          <p className="mt-4 max-w-4xl text-base font-semibold leading-8 text-white/90">فضاء متخصص لاستكشاف مواد البناء والتشييد والتشطيب، ومختلف التجهيزات والأدوات والمعدات وقطع غيار الآليات الثقيلة المعروضة في الجزائر. يتيح السوق تصفح المنتجات بحسب مجالاتها وتصنيفاتها، والتعرف إلى حالتها ومواصفاتها ومواقعها وأسعارها المعلنة، بما يساعد الأفراد والمهنيين والمؤسسات على الوصول إلى احتياجات مشاريعهم ومقارنة العروض المتاحة في مكان واحد.</p>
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
