import Link from "next/link";
import { partnerSections, totalPartnerSpecialties } from "@/data/partners/sections";

export default function PartnersPage() {
 return <main className="min-h-screen bg-[#EEF3F0] px-4 py-8 text-[#1D3029] md:px-6 md:py-12">
  <div className="mx-auto max-w-7xl">
   <section className="mb-9 rounded-3xl border border-[#B8C9BE] bg-gradient-to-br from-[#173D31] to-[#245B47] p-7 text-center text-white shadow-[0_16px_36px_rgba(19,57,43,.18)] md:p-11">
    <p className="text-sm font-extrabold tracking-wide text-[#E6D2A1]">دليل الرواق الأبيض</p>
    <h1 className="mt-3 text-3xl font-black leading-relaxed md:text-5xl">الشركاء والمهنيون والمتدخلون العقاريون</h1>
    <p className="mx-auto mt-5 max-w-4xl text-base leading-9 text-white/90 md:text-lg">تجمع هذه الصفحة مختلف الكفاءات والجهات الفاعلة في منظومة الترقية العقارية بالجزائر، من المتابعة القانونية والمالية إلى الدراسات الهندسية والمقاولات والتنفيذ والأنظمة التقنية، لتسهيل الوصول إلى الشريك المناسب في كل مرحلة من مراحل المشروع.</p>
    <div className="mt-6 flex flex-wrap justify-center gap-3 text-sm font-bold"><span className="rounded-full border border-white/25 bg-white/10 px-4 py-2">7 أقسام رئيسية</span><span className="rounded-full border border-white/25 bg-white/10 px-4 py-2">{totalPartnerSpecialties} تخصصاً وخدمة</span><Link href="/partners/register" className="rounded-xl bg-[#E6D2A1] px-5 py-2.5 text-[#173D31] shadow hover:bg-[#F1E4C2]">سجّل نشاطك المهني</Link></div>
   </section>
   <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
    {partnerSections.map(s=><Link key={s.slug} href={`/partners/${s.slug}`} className="group flex min-h-[235px] flex-col rounded-2xl border-2 border-[#C5D3C9] bg-white p-6 shadow-[0_8px_22px_rgba(26,57,42,.09)] transition hover:-translate-y-1 hover:border-[#9B8351] hover:shadow-[0_15px_30px_rgba(26,57,42,.15)]">
     <div className="flex items-center justify-between"><span className="text-sm font-black text-[#A17D3D]">{s.number}</span><span className="rounded-full bg-[#EDF4EF] px-3 py-1 text-xs font-bold text-[#315E49]">{s.specialties.length} تخصصات</span></div>
     <h2 className="mt-5 text-xl font-black leading-9 text-[#173D31]">{s.title}</h2><p dir="ltr" className="mt-1 text-sm font-bold leading-7 text-[#738078]">{s.french}</p><p className="mt-4 line-clamp-3 text-sm leading-8 text-[#52645A]">{s.description}</p><span className="mt-auto pt-5 text-sm font-extrabold text-[#286348]">استكشف القسم ←</span>
    </Link>)}
   </div>
  </div>
 </main>;
}