import Link from "next/link";
import { SiteBreadcrumb } from "@/components/site-breadcrumb";
import { SitePageHero } from "@/components/site-page-hero";

export const metadata = {
  title: "سوق البناء | الرواق الأبيض",
  description: "سوق متخصص لمواد البناء والأشغال الهيكلية في الجزائر.",
};

const MATERIAL_SPECIALTIES = [
  { id: "ciment", title: "الإسمنت", french: "Ciment" },
  { id: "platre", title: "الجبس", french: "Plâtre" },
  { id: "chaux", title: "الجير", french: "Chaux" },
  {
    id: "injection-traitement-fissures",
    title: "مواد الحقن ومعالجة الشقوق",
    french: "Produits d’injection et de traitement des fissures",
  },
  { id: "sables-de-construction", title: "الرمل بأنواعه", french: "Sables de construction" },
  { id: "graviers-et-granulats", title: "الحصى والركام", french: "Graviers et granulats" },
  { id: "pierres-de-construction", title: "الحجارة", french: "Pierres de construction" },
  { id: "briques-de-construction", title: "لَبِنات البناء", french: "Briques de construction" },
  { id: "hourdis-de-plancher", title: "لَبِنات السقف", french: "Hourdis de plancher" },
  { id: "aciers-pour-beton-arme", title: "حديد التسليح", french: "Aciers pour béton armé" },
  { id: "coffrages-et-accessoires", title: "القوالب ومستلزمات الصب", french: "Coffrages et accessoires" },
];

export default async function MarketPage({
  searchParams,
}: {
  searchParams: Promise<{ specialty?: string }>;
}) {
  const { specialty = "" } = await searchParams;

  return (
    <main dir="rtl" className="page-surface page-surface--market min-h-screen px-4 py-8 text-[#EAF0F3] sm:px-6 md:py-12">
      <div className="mx-auto max-w-7xl">
        <SiteBreadcrumb
          className="site-page-breadcrumb"
          items={[
            { label: "الرواق الأبيض", href: "/" },
            { label: "سوق البناء", href: "/market" },
          ]}
        />

        <SitePageHero className="site-page-hero site-page-hero--market market-empty-hero relative mb-9 overflow-hidden text-white">{null}</SitePageHero>

        <section id="market-categories" className="market-section-panel">
          <div className="market-section-heading">
            <h1>مواد البناء والأشغال الهيكلية</h1>
            <p dir="ltr">Matériaux de construction & Gros œuvre</p>
          </div>

          <div className="market-specialty-grid">
            {MATERIAL_SPECIALTIES.map((item) => {
              const selected = specialty === item.id;
              return (
                <Link
                  key={item.id}
                  href={`/market?specialty=${item.id}#market-categories`}
                  aria-current={selected ? "page" : undefined}
                  className={`market-specialty-card${selected ? " is-selected" : ""}`}
                >
                  <div className="market-specialty-image">
                    <div className="market-specialty-copy">
                      <h2>{item.title}</h2>
                      <p dir="ltr">{item.french}</p>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}
