import Link from "next/link";
import { notFound } from "next/navigation";
import { partnerSections } from "@/data/partners/sections";

export function generateStaticParams(){return partnerSections.map(s=>({section:s.slug}));}

type Specialty=(typeof partnerSections)[number]["specialties"][number];

const HEAVY_ATLAS_DATA_URL = "data:image/png;base64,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";

const HEAVY_ART: Record<string, { column:number; row:number }> = {
 "Pelle hydraulique": {column:0,row:0},
 "Bulldozer hydraulique": {column:1,row:0},
 "Chargeuse sur pneus": {column:2,row:0},
 "Chargeuse-pelleteuse": {column:3,row:0},
 "Niveleuse": {column:4,row:0},
 "Compacteur / Rouleau compacteur": {column:5,row:0},
 "Engin de fonçage de pieux / Mouton de battage": {column:0,row:1},
 "Trancheuse": {column:1,row:1},
 "Foreuse de fondations / Sondeuse": {column:3,row:3},
 "Finisseur d'enrobé / Raboteuse": {column:4,row:3},
 "BRH (Brise-Roche Hydraulique)": {column:5,row:3},
 "Grue à tour": {column:2,row:1},
 "Grue mobile télescopique": {column:3,row:1},
 "Nacelle élévatrice télescopique": {column:4,row:1},
 "Nacelle élévatrice articulée": {column:5,row:1},
 "Chariot télescopique (Manitou)": {column:0,row:2},
 "Chariot élévateur frontal (Clark)": {column:1,row:2},
 "Camion-benne": {column:2,row:2},
 "Camion malaxeur à béton (Toupie)": {column:3,row:2},
 "Camion pompe à béton": {column:4,row:2},
 "Camion-citerne (eau)": {column:1,row:3},
 "Camion-citerne (carburant)": {column:2,row:3},
 "Centrale à béton": {column:5,row:2},
 "Porte-engin / Porte-char": {column:0,row:3},
};

function HeavyEquipmentArt({sp}:{sp:Specialty}){
 const art=HEAVY_ART[sp.fr];
 if(!art) return null;
 const x=art.column*20, y=art.row*(100/3);
 return <div role="img" aria-label={`رسم توضيحي: ${sp.ar} — ${sp.fr}`} className="partners-heavy-art aspect-[40/31] h-auto w-[36%] min-w-[112px] shrink-0 overflow-hidden rounded-xl border border-[#D4DCD6] bg-white sm:w-[30%]" style={{backgroundImage:'url("' + HEAVY_ATLAS_DATA_URL + '")',backgroundRepeat:"no-repeat",backgroundSize:"600% 400%",backgroundPosition:`${x}% ${y}%`}} />;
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
    <div className="mx-auto grid max-w-5xl grid-cols-1 gap-4">{services.map((sp,i)=><SpecialtyCard key={sp.slug} sectionSlug={section.slug} sp={sp} index={i} illustrated={Boolean(HEAVY_ART[sp.fr])}/>)}</div>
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
