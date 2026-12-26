import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { partnerSections } from "@/data/partners/sections";

export function generateStaticParams(){return partnerSections.map(s=>({section:s.slug}));}

function SpecialtyCard({sectionSlug,sp,index,illustrated=false}:{sectionSlug:string;sp:(typeof partnerSections)[number]["specialties"][number];index:number;illustrated?:boolean}){
 return <Link key={sp.slug} href={`/partners/${sectionSlug}/${sp.slug}`} className={`partners-specialty-card flex min-h-[174px] items-center gap-5 p-4 text-right sm:gap-7 sm:p-5 ${sectionSlug==="heavy-equipment"?"partners-heavy-card":""}`}>
  {sectionSlug==="heavy-equipment" && <div className="partners-heavy-art flex h-[132px] w-[36%] min-w-[112px] shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#D4DCD6] bg-[#F5F6F4] p-2 sm:h-[142px] sm:w-[30%]">
   {illustrated ? <Image src="/images/partners/hydraulic-excavator.svg" alt="رسم توضيحي للحفارة الهيدروليكية" width={640} height={360} className="h-full w-full object-contain" priority /> : <span className="text-center text-xs font-bold leading-6 text-[#8A948E]">الرسم التوضيحي قيد الإعداد</span>}
  </div>}
  <div className="min-w-0 flex-1">
   <span className="partners-number">{String(index+1).padStart(2,"0")}</span>
   <h3 className="partners-specialty-title mt-2">{sp.ar}</h3>
   <p dir="ltr" className="partners-specialty-fr mt-1 text-right">{sp.fr}</p>
  </div>
 </Link>;
}

export default async function PartnerSectionPage({params}:{params:Promise<{section:string}>}){
 const {section:slug}=await params; const section=partnerSections.find(s=>s.slug===slug); if(!section) notFound();
 const isHeavy=section.slug==="heavy-equipment";
 const machines=section.specialties.filter(sp=>sp.group!=="related");
 const related=section.specialties.filter(sp=>sp.group==="related");
 return <main className="partners-page min-h-screen px-4 py-9 md:px-6 md:py-12"><div className="mx-auto max-w-7xl">
  <nav className="mb-6 text-sm font-bold text-[#66766C]"><Link href="/">الرواق الأبيض</Link><span className="mx-2">/</span><Link href="/partners">الشركاء والمهنيون</Link><span className="mx-2">/</span><span className="text-[#245B47]">{section.title}</span></nav>
  <header className="partners-hero mb-8 p-7 text-center text-white md:p-10"><span className="partners-hero-fr text-sm font-black">القسم {section.number}</span><h1 className="mt-3 text-[clamp(1.85rem,3vw,2.35rem)] font-extrabold leading-relaxed">{section.title}</h1><p dir="ltr" className="partners-hero-fr mt-2 font-bold">{section.french}</p><p className="mx-auto mt-5 max-w-4xl text-[15px] leading-[1.75] text-white/90">{section.description}</p></header>
  {!isHeavy ? <><h2 className="partners-specialties-heading mb-6 text-center">{section.specialtyHeading}</h2><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{section.specialties.map((sp,i)=><Link key={sp.slug} href={`/partners/${section.slug}/${sp.slug}`} className="partners-specialty-card flex min-h-[135px] flex-col items-center justify-center p-5 text-center"><span className="partners-number">{String(i+1).padStart(2,"0")}</span><h3 className="partners-specialty-title mt-2">{sp.ar}</h3><p dir="ltr" className="partners-specialty-fr mt-1">{sp.fr}</p></Link>)}</div></> :
  <div className="space-y-10">
   <section>
    <div className="mb-5 text-center"><h2 className="partners-specialties-heading">الآليات الثقيلة</h2><p className="mx-auto mt-3 max-w-3xl text-sm leading-7 text-[#5B6862]">الآليات والمعدات المخصصة لأعمال الحفر والتسوية والرفع والنقل والخرسانة والطرقات.</p></div>
    <div className="mx-auto grid max-w-5xl grid-cols-1 gap-4">{machines.map((sp,i)=><SpecialtyCard key={sp.slug} sectionSlug={section.slug} sp={sp} index={i} illustrated={i===0}/>)}</div>
   </section>
   <section>
    <div className="mb-5 text-center"><h3 className="text-xl font-extrabold text-[#245B47]">المهن التابعة لها</h3><p className="mx-auto mt-3 max-w-3xl text-sm leading-7 text-[#5B6862]">الخدمات المهنية المرتبطة بتشغيل الآليات الثقيلة وصيانتها وتوفير ملحقاتها وقطع غيارها وفحصها.</p></div>
    <div className="mx-auto grid max-w-5xl grid-cols-1 gap-4">{related.map((sp,i)=><SpecialtyCard key={sp.slug} sectionSlug={section.slug} sp={sp} index={machines.length+i}/>)}</div>
   </section>
  </div>}
 </div></main>;
}