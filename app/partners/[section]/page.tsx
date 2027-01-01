import Link from "next/link";
import { notFound } from "next/navigation";
import { partnerSections } from "@/data/partners/sections";
import { SiteBreadcrumb } from "@/components/site-breadcrumb";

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
 if(!art) return <div className="partners-heavy-art" aria-hidden="true" />;
 const x=art.column*20, y=art.row*(100/3);
 return <div role="img" aria-label={`رسم توضيحي: ${sp.ar} — ${sp.fr}`} className="partners-heavy-art" style={{backgroundImage:"url(/images/partners/heavy-equipment-sprite.png)",backgroundRepeat:"no-repeat",backgroundSize:"600% 400%",backgroundPosition:`${x}% ${y}%`}} />;
}
function SpecialtyCard({sectionSlug,sp,index,illustrated=false}:{sectionSlug:string;sp:Specialty;index:number;illustrated?:boolean}){
 return <Link dir="rtl" href={`/partners/${sectionSlug}/${sp.slug}`} className="partners-specialty-card partners-heavy-card flex items-center text-right">
  <div className="partners-heavy-info">
   <h3 className="partners-specialty-title">{sp.ar}</h3>
   <p dir="ltr" className="partners-specialty-fr">{sp.fr}</p>
  </div>
  {illustrated ? <HeavyEquipmentArt sp={sp}/> : <div className="partners-heavy-art partners-heavy-service-art" aria-hidden="true"><span>خدمة مهنية</span></div>}
 </Link>;
}

export default async function PartnerSectionPage({params}:{params:Promise<{section:string}>}){
 const {section:slug}=await params; const section=partnerSections.find(s=>s.slug===slug); if(!section) notFound();
 const isHeavy=section.slug==="heavy-equipment";
 const services=section.specialties.filter(sp=>sp.group==="related");
 const machines=section.specialties.filter(sp=>sp.group!=="related");
 const earthmoving=machines.slice(0,12), lifting=machines.slice(12,18), transport=machines.slice(18,23), concrete=machines.slice(23);
 const renderCards=(items:Specialty[],offset:number,showArt=false)=><div className="mx-auto grid max-w-5xl grid-cols-1 gap-4 sm:grid-cols-2">{items.map((sp,i)=><SpecialtyCard key={sp.slug} sectionSlug={section.slug} sp={sp} index={offset+i} illustrated={showArt}/>)}</div>;
 return <main className="partners-page min-h-screen px-4 py-9 md:px-6 md:py-12"><div className="mx-auto max-w-7xl">
  <SiteBreadcrumb className="site-page-breadcrumb" separator="←" items={[{ label: "الرواق الأبيض", href: "/" }, { label: "الشركاء والمهنيون", href: "/partners" }, { label: section.title, href: `/partners/${section.slug}` }]} />
  <header className="partners-hero mb-8 p-7 text-center text-white md:p-10"><h1 className="mt-3 text-[clamp(1.85rem,3vw,2.35rem)] font-extrabold leading-relaxed">{section.title}</h1><p dir="ltr" className="partners-section-hero-fr mt-2">{section.french}</p><p className="mx-auto mt-5 max-w-4xl text-[15px] leading-[1.75] text-white/90">{section.description}</p></header>
  {!isHeavy ? <><div className="mx-auto grid max-w-5xl grid-cols-1 gap-4">{section.specialties.map((sp)=><Link key={sp.slug} href={`/partners/${section.slug}/${sp.slug}`} className="partners-specialty-card flex min-h-[135px] w-full flex-col justify-center p-5"><h3 className="partners-specialty-title">{sp.ar}</h3><p dir="ltr" className="partners-specialty-fr mt-1">{sp.fr}</p></Link>)}</div></> :
  <div className="partners-heavy-directory space-y-10">
   <section className="partners-heavy-group-panel">
    <div className="partners-heavy-group-intro"><h2 className="partners-specialties-heading">خدمات النقل وتشغيل الآليات وصيانتها</h2><p>خدمات متخصصة لمساندة مواقع العمل، تشمل نقل الآليات الثقيلة وتجهيزها، وتشغيلها وصيانتها، وتوفير الملحقات وقطع الغيار اللازمة لاستمرار العمل بكفاءة.</p></div>
    <div className="mx-auto grid max-w-5xl grid-cols-1 gap-4 sm:grid-cols-2">{services.map((sp,i)=><SpecialtyCard key={sp.slug} sectionSlug={section.slug} sp={sp} index={i} illustrated={Boolean(HEAVY_ART[sp.fr])}/>)}</div>
   </section>
   <section className="partners-heavy-groups">
    <div className="partners-heavy-group-intro"><h2 className="partners-specialties-heading">الآليات الثقيلة</h2><p>دليل للآليات والمعدات المستخدمة في مشاريع البناء والأشغال العمومية، مصنّف بحسب طبيعة العمل لتسهيل الوصول إلى التخصص المناسب.</p></div>
    <div className="partners-heavy-group-panel"><div className="partners-heavy-group-intro"><h3 className="partners-heavy-group-heading">آليات الحفر والتسوية والطرقات</h3><p>معدات تهيئة الأرض والحفر ونقل التربة وتسويتها ودكّها، إلى جانب آليات إنجاز وصيانة الطرقات.</p></div>{renderCards(earthmoving,services.length,true)}</div>
    <div className="partners-heavy-group-panel"><div className="partners-heavy-group-intro"><h3 className="partners-heavy-group-heading">آليات الرفع والوصول والعمل على الارتفاعات</h3><p>معدات رفع الأحمال والمواد، والوصول إلى مواقع العمل المرتفعة، ومناولة التجهيزات داخل الورشات.</p></div>{renderCards(lifting,services.length+earthmoving.length,true)}</div>
    <div className="partners-heavy-group-panel"><div className="partners-heavy-group-intro"><h3 className="partners-heavy-group-heading">شاحنات النقل والخرسانة</h3><p>شاحنات مخصصة لنقل المواد والمياه والوقود، ونقل الخرسانة الجاهزة وضخّها إلى مواقع الصب.</p></div>{renderCards(transport,services.length+earthmoving.length+lifting.length,true)}</div>
    <div className="partners-heavy-group-panel"><div className="partners-heavy-group-intro"><h3 className="partners-heavy-group-heading">محطات وتجهيزات إنتاج الخرسانة والإسفلت</h3><p>منشآت ثابتة أو متنقلة لإنتاج مواد البناء، تشمل تحضير وخلط الخرسانة وإنتاج الخلطات الإسفلتية المخصصة لأعمال الطرقات.</p></div>{renderCards(concrete,services.length+earthmoving.length+lifting.length+transport.length,true)}</div>
   </section>
  </div>}
 </div></main>;
}
