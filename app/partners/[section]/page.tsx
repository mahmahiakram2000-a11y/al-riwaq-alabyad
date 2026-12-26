import Link from "next/link";
import { notFound } from "next/navigation";
import { partnerSections } from "@/data/partners/sections";
export function generateStaticParams(){return partnerSections.map(s=>({section:s.slug}));}
export default async function PartnerSectionPage({params}:{params:Promise<{section:string}>}){
 const {section:slug}=await params; const section=partnerSections.find(s=>s.slug===slug); if(!section) notFound();
 return <main className="partners-page min-h-screen px-4 py-9 md:px-6 md:py-12"><div className="mx-auto max-w-7xl">
 <nav className="mb-6 text-sm font-bold text-[#66766C]"><Link href="/">الرواق الأبيض</Link><span className="mx-2">/</span><Link href="/partners">الشركاء والمهنيون</Link><span className="mx-2">/</span><span className="text-[#245B47]">{section.title}</span></nav>
 <header className="partners-hero mb-8 p-7 text-center text-white md:p-10"><span className="partners-hero-fr text-sm font-black">القسم {section.number}</span><h1 className="mt-3 text-[clamp(1.85rem,3vw,2.35rem)] font-extrabold leading-relaxed">{section.title}</h1><p dir="ltr" className="partners-hero-fr mt-2 font-bold">{section.french}</p><p className="mx-auto mt-5 max-w-4xl text-[15px] leading-[1.75] text-white/90">{section.description}</p></header>
 <h2 className="partners-specialties-heading mb-6 text-center">التخصصات</h2><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{section.specialties.map((sp,i)=><Link key={sp.slug} href={`/partners/${section.slug}/${sp.slug}`} className="partners-specialty-card flex min-h-[135px] flex-col items-center justify-center p-5 text-center"><span className="partners-number">{String(i+1).padStart(2,"0")}</span><h3 className="partners-specialty-title mt-2">{sp.ar}</h3><p dir="ltr" className="partners-specialty-fr mt-1">{sp.fr}</p></Link>)}</div>
 </div></main>;
}