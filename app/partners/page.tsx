import Link from "next/link";
import { partnerSections, totalPartnerSpecialties } from "@/data/partners/sections";
import { SiteBreadcrumb } from "@/components/site-breadcrumb";
import { SitePageHero } from "@/components/site-page-hero";

export default function PartnersPage() {
 return <main className="partners-page min-h-screen px-4 py-8 md:px-6 md:py-12">
  <div className="mx-auto max-w-7xl">
   <SiteBreadcrumb className="mb-6 text-sm font-bold text-[#66766C]" items={[{ label: "الرواق الأبيض", href: "/" }, { label: "الشركاء والمهنيون" }]} />
   <SitePageHero as="section" className="partners-hero site-page-hero site-page-hero--partners relative mb-9 overflow-hidden text-center text-white">
    <p className="partners-hero-fr text-sm font-extrabold tracking-wide">دليل الرواق الأبيض</p>
    <h1 className="mt-3 font-black">الشركاء والمهنيون والمتدخلون العقاريون</h1>
    <p className="mx-auto mt-5 max-w-4xl text-[15px] text-white/90">تجمع هذه الصفحة مختلف الكفاءات والجهات الفاعلة في منظومة الترقية العقارية بالجزائر، من التسيير الإداري والمالي والمتابعة الميدانية والسلامة المهنية، إلى المقاولات والهندسة والبناء والتركيبات والأنظمة التقنية والآليات الثقيلة، لتسهيل الوصول إلى الشريك المناسب في كل مرحلة من مراحل المشروع.</p>
    <div className="mt-6 flex flex-wrap justify-center gap-3 text-sm font-bold"><span className="rounded-full border border-white/25 bg-white/10 px-4 py-2">8 أقسام رئيسية</span><span className="rounded-full border border-white/25 bg-white/10 px-4 py-2">{totalPartnerSpecialties} تخصصاً وخدمة</span><Link href="/partners/register" className="rounded-xl bg-[#E6D2A1] px-5 py-2.5 text-[#173D31] shadow hover:bg-[#F1E4C2]">سجّل نشاطك المهني</Link></div>
   </SitePageHero>
   <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
    {partnerSections.map(s=><Link key={s.slug} href={`/partners/${s.slug}`} className="partners-section-card group flex h-full min-h-[235px] flex-col p-6">
     <div className="flex items-center justify-between"><span className="partners-number">{s.number}</span><span className="partners-count rounded-full px-3 py-1 text-xs">{s.specialties.length} تخصصات</span></div>
     <h2 className="partners-section-title mt-5">{s.title}</h2><p dir="ltr" className="partners-section-fr mt-1">{s.french}</p><p className="partners-description mt-4 line-clamp-3">{s.description}</p><span className="partners-explore mt-auto pt-5">استكشف القسم ←</span>
    </Link>)}
   </div>
  </div>
 </main>;
}