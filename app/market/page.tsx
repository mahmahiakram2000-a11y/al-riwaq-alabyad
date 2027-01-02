import Link from "next/link";
import { SiteBreadcrumb } from "@/components/site-breadcrumb";
import { SitePageHero } from "@/components/site-page-hero";

export const metadata = {
  title: "سوق البناء | الرواق الأبيض",
  description: "سوق متخصص لمواد البناء والأشغال الهيكلية في الجزائر.",
};

const MATERIAL_SPECIALTIES = [
  {
    id: "ciments",
    title: "الإسمنت",
    french: "Ciments",
    image: "https://images.unsplash.com/photo-1517581177682-a085bb7ffb15?auto=format&fit=crop&w=1000&q=85",
    alt: "مواد إسمنتية وأعمال بناء",
  },
  {
    id: "sables",
    title: "الرمل",
    french: "Sables",
    image: "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1000&q=85",
    alt: "مواد رملية وأشغال بناء",
  },
  {
    id: "granulats",
    title: "الركام",
    french: "Granulats",
    image: "https://images.unsplash.com/photo-1513467655676-561b7d489a88?auto=format&fit=crop&w=1000&q=85",
    alt: "مواد حصوية وركام",
  },
  {
    id: "aciers-pour-beton-arme",
    title: "حديد التسليح",
    french: "Aciers pour béton armé",
    image: "https://images.unsplash.com/photo-1504917595217-d4dc5ebe6122?auto=format&fit=crop&w=1000&q=85",
    alt: "قضبان حديد التسليح",
  },
  {
    id: "coffrage",
    title: "قوالب الخرسانة",
    french: "Coffrage",
    image: "https://images.unsplash.com/photo-1590644365607-1c5a2c5c5a5b?auto=format&fit=crop&w=1000&q=85",
    alt: "قوالب وشدات الخرسانة",
  },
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
                    <img src={item.image} alt={item.alt} loading="lazy" />
                  </div>
                  <div className="market-specialty-copy">
                    <h2>{item.title}</h2>
                    <p dir="ltr">{item.french}</p>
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
