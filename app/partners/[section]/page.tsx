import Link from "next/link";
import { notFound } from "next/navigation";
import { partnerSections } from "@/data/partners/sections";
export function generateStaticParams(){return partnerSections.map(s=>({section:s.slug}));}
export default async function PartnerSectionPage({params}:{params:Promise<{section:string}>}){
 const {section:slug}=await params; const section=partnerSections.find(s=>s.slug===slug); if(!section) notFound();
 return <main className="min-h-screen bg-[#EEF3F0] px-4 py-9 text-[#1D3029] md:px-6 md:py-12"><div className="mx-auto max-w-7xl">
 <nav className="mb-6 text-sm font-bold text-[#66766C]"><Link href="/">الرواق الأبيض</Link><span className="mx-2">/</span><Link href="/partners">الشركاء والمهنيون</Link><span className="mx-2">/</span><span className="text-[#245B47]">{section.title}</span></nav>
 <header className="mb-8 rounded-3xl border border-[#B9CBBF] bg-gradient-to-br from-[#173D31] to-[#245B47] p-7 text-center text-white shadow-lg md:p-10"><span className="text-sm font-black text-[#E6D2A1]">القسم {section.number}</span><h1 className="mt-3 text-2xl font-black leading-relaxed md:text-4xl">{section.title}</h1><p dir="ltr" className="mt-2 font-bold text-[#E6D2A1]">{section.french}</p><p className="mx-auto mt-5 max-w-4xl text-sm leading-9 text-white/90 md:text-base">{section.description}</p></header>
 <h2 className="mb-5 text-xl font-black text-[#173D31]">التخصصات</h2><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{section.specialties.map((sp,i)=><Link key={sp.slug} href={`/partners/${section.slug}/${sp.slug}`} className="flex min-h-[135px] flex-col items-center justify-center rounded-2xl border-2 border-[#CAD7CD] bg-white p-5 text-center shadow-[0_6px_18px_rgba(25,57,43,.08)] transition hover:-translate-y-1 hover:border-[#B99B61] hover:shadow-lg"><span className="text-xs font-black text-[#A17D3D]">{String(i+1).padStart(2,"0")}</span><h3 className="mt-2 text-base font-black leading-8 text-[#243D30]">{sp.ar}</h3><p dir="ltr" className="mt-1 text-sm font-bold leading-7 text-[#66766C]">{sp.fr}</p></Link>)}</div>
 </div></main>;
}