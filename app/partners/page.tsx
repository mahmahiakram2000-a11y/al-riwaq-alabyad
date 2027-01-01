import Link from "next/link";
import { partnerSections } from "@/data/partners/sections";
import { SiteBreadcrumb } from "@/components/site-breadcrumb";
import { SitePageHero } from "@/components/site-page-hero";

export default function PartnersPage() {
 return <main className="partners-page min-h-screen px-4 py-8 md:px-6 md:py-12">
  <div className="mx-auto max-w-7xl">
   <SiteBreadcrumb className="site-page-breadcrumb" items={[{ label: "الرواق الأبيض", href: "/" }, { label: "الشركاء والمهنيون", href: "/partners" }]} />
   <SitePageHero as="section" className="partners-hero site-page-hero site-page-hero--partners relative mb-9 overflow-hidden text-center text-white">
    <h1 className="font-black">الشركاء والمهنيون والمتدخلون العقاريون</h1>
    <p className="mx-auto mt-4 max-w-4xl text-base font-semibold leading-8 text-white/90">دليل مهني يجمع مختلف الكفاءات والجهات الفاعلة في منظومة العقار والبناء والترقية العقارية بالجزائر. يضم المهندسين ومكاتب الدراسات، والمقاولين والمؤسسات المنفذة، والحرفيين والتقنيين، ومختصي التركيبات والتجهيزات والأنظمة التقنية، إلى جانب فرق التسيير والمتابعة والسلامة ومشغلي الآليات الثقيلة. تساعدك التصنيفات على التعرف إلى مجالات عمل كل فئة والوصول إلى الشريك أو مقدم الخدمة المناسب لاحتياجات مشروعك.</p>
   </SitePageHero>
   <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
    {partnerSections.map(s=><article key={s.slug} className="partners-section-card group flex w-full min-h-[190px] flex-col p-6">
     <h2 className="partners-section-title">{s.title}</h2><p dir="ltr" className="partners-section-fr mt-1">{s.french}</p><p className="partners-description mt-4 line-clamp-3">{s.description}</p><Link href={`/partners/${s.slug}`} className="partners-explore partners-explore-link mt-auto">استكشف القسم والدخول إليه ←</Link>
    </article>)}
   </div>
  </div>
 </main>;
}