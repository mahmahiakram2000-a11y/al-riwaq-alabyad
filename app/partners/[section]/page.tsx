import Link from "next/link";
import { notFound } from "next/navigation";
import { partnerSections } from "@/data/partners/sections";

export function generateStaticParams(){return partnerSections.map(s=>({section:s.slug}));}

type Specialty=(typeof partnerSections)[number]["specialties"][number];

const HEAVY_ART: Record<string, { column:number; row:number }> = {
 "Pelle hydraulique": {column:0,row:0},
 "Bulldozer hydraulique": {column:1,row:0},
 "Chargeuse sur pneus": {column:2,row:0},
 "Chargeuse-pelleteuse": {column:3,row:0},
 "Niveleuse": {column:4,row:0},
 "Compacteur / Rouleau compacteur": {column:5,row:0},
 "Engin de fonçage de pieux / Mouton de battage": {column:0,row:1},
 "Trancheuse": {column:1,row:1},
 "Grue à tour": {column:2,row:1},
 "Grue mobile télescopique": {column:3,row:1},
 "Nacelle élévatrice télescopique": {column:4,row:1},
 "Nacelle élévatrice articulée": {column:5,row:1},
 "Chariot télescopique (Manitou)": {column:0,row:2},
 "Chariot élévateur frontal (Clark)": {column:1,row:2},
 "Camion-benne": {column:2,row:2},
 "Camion malaxeur à béton (Toupie)": {column:3,row:2},
 "Camion pompe à béton": {column:4,row:2},
 "Centrale à béton": {column:5,row:2},
 "Porte-engin / Porte-char": {column:0,row:3},
 "Camion-citerne (eau)": {column:1,row:3},
 "Camion-citerne (carburant)": {column:2,row:3},
 "Foreuse de fondations / Sondeuse": {column:3,row:3},
 "Finisseur d'enrobé / Raboteuse": {column:4,row:3},
 "BRH (Brise-Roche Hydraulique)": {column:5,row:3},
};

function HeavyEquipmentArt({sp}:{sp:Specialty}){
 const art=HEAVY_ART[sp.fr];
 if(!art) return null;
 const x=(art.column/5)*100, y=(art.row/3)*100;
 return <div role="img" aria-label={`رسم توضيحي: ${sp.ar} — ${sp.fr}`} className="partners-heavy-art h-[132px] w-[36%] min-w-[112px] shrink-0 overflow-hidden rounded-xl border border-[#D4DCD6] bg-white sm:h-[142px] sm:w-[30%]" style={{backgroundImage:"url('/images/partners/heavy-equipment-sprite.png')",backgroundRepeat:"no-repeat",backgroundSize:"600% 400%",backgroundPosition:`${x}% ${y}%`}} />;
}

function SpecialtyCard({sectionSlug,sp,index,illustrated=false}:{sectionSlug:string;sp:Specialty;index:number;illustrated?:boolean}){
 return <Link href={`/partners/${sectionSlug}/${sp.slug}`} className="partners-specialty-card partners-heavy-card flex min-h-[174px] items-center gap-5 p-4 text-right sm:gap-7 sm:p-5">
  {illustrated ? <HeavyEquipmentArt sp={sp}/> : <div className="partners-heavy-art flex h-[132px] w-[36%] min-w-[112px] shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#D4DCD6] bg-[#F5F6F4] p-2 sm:h-[142px] sm:w-[30%]"><span className="text-center text-xs font-bold leading-6 text-[#8A948E]">خدمة مهنية</span></div>}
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
 const services=section.specialties.filter(sp=>sp.group==="related");
 const machines=section.specialties.filter(sp=>sp.group!=="related");
 const earthmoving=machines.slice(0,11), lifting=machines.slice(11,17), transport=machines.slice(17,22), concrete=machines.slice(22);
 const renderCards=(items:Specialty[],offset:number,showArt=false)=><div className="mx-auto grid max-w-5xl grid-cols-1 gap-4">{items.map((sp,i)=><SpecialtyCard key={sp.slug} sectionSlug={section.slug} sp={sp} index={offset+i} illustrated={showArt}/>)}</div>;
 return <main className="partners-page min-h-screen px-4 py-9 md:px-6 md:py-12"><div className="mx-auto max-w-7xl">
  <nav className="mb-6 text-sm font-bold text-[#66766C]"><Link href="/">الرواق الأبيض</Link><span className="mx-2">/</span><Link href="/partners">الشركاء والمهنيون</Link><span className="mx-2">/</span><span className="text-[#245B47]">{section.title}</span></nav>
  <header className="partners-hero mb-8 p-7 text-center text-white md:p-10"><span className="partners-hero-fr text-sm font-black">القسم {section.number}</span><h1 className="mt-3 text-[clamp(1.85rem,3vw,2.35rem)] font-extrabold leading-relaxed">{section.title}</h1><p dir="ltr" className="partners-hero-fr mt-2 font-bold">{section.french}</p><p className="mx-auto mt-5 max-w-4xl text-[15px] leading-[1.75] text-white/90">{section.description}</p></header>
  {!isHeavy ? <><h2 className="partners-specialties-heading mb-6 text-center">{section.specialtyHeading}</h2><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{section.specialties.map((sp,i)=><Link key={sp.slug} href={`/partners/${section.slug}/${sp.slug}`} className="partners-specialty-card flex min-h-[135px] flex-col items-center justify-center p-5 text-center"><span className="partners-number">{String(i+1).padStart(2,"0")}</span><h3 className="partners-specialty-title mt-2">{sp.ar}</h3><p dir="ltr" className="partners-specialty-fr mt-1">{sp.fr}</p></Link>)}</div></> :
  <div className="space-y-10">
   <section>
    <div className="mb-5 text-center"><h2 className="partners-specialties-heading">خدمات النقل وتشغيل الآليات وصيانتها</h2><p className="mx-auto mt-3 max-w-3xl text-sm leading-7 text-[#5B6862]">خدمات نقل الآليات الثقيلة وتشغيلها وصيانتها، إضافة إلى توفير ملحقاتها وقطع غيارها.</p></div>
    {<div className="mx-auto grid max-w-5xl grid-cols-1 gap-4">{services.map((sp,i)=><SpecialtyCard key={sp.slug} sectionSlug={section.slug} sp={sp} index={i} illustrated={Boolean(HEAVY_ART[sp.fr])}/>)}</div>}
   </section>
   <section>
    <div className="mb-5 text-center"><h2 className="partners-specialties-heading">الآليات الثقيلة</h2><p className="mx-auto mt-3 max-w-3xl text-sm leading-7 text-[#5B6862]">الآليات والمعدات المستخدمة في مواقع العمل، مرتبة حسب طبيعة الاستخدام.</p></div>
    <div className="mb-8"><h3 className="mb-4 text-center text-lg font-extrabold text-[#245B47]">آليات الحفر والتسوية والطرقات</h3>{renderCards(earthmoving,services.length,true)}</div>
    <div className="mb-8"><h3 className="mb-4 text-center text-lg font-extrabold text-[#245B47]">آليات الرفع والوصول والعمل على الارتفاعات</h3>{renderCards(lifting,services.length+earthmoving.length,true)}</div>
    <div className="mb-8"><h3 className="mb-4 text-center text-lg font-extrabold text-[#245B47]">شاحنات النقل والخرسانة</h3>{renderCards(transport,services.length+earthmoving.length+lifting.length,true)}</div>
    <div><h3 className="mb-4 text-center text-lg font-extrabold text-[#245B47]">محطات وتجهيزات إنتاج الخرسانة</h3>{renderCards(concrete,services.length+earthmoving.length+lifting.length+transport.length,true)}</div>
   </section>
  </div>}
 </div></main>;
}
