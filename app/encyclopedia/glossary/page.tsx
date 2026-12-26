import type { Metadata } from "next";
import EncyclopediaGlossary from "@/components/encyclopedia/encyclopedia-glossary";
import { encyclopediaGlossary } from "@/data/mock/encyclopedia-articles";

export const metadata: Metadata = {
  title: "المعجم العقاري | الموسوعة العقارية",
  description: "قاموس تمهيدي للمصطلحات العقارية والإدارية والهندسية المتداولة في الجزائر، بالعربية والفرنسية.",
  keywords: ["المعجم العقاري", "مصطلحات عقارية", "الدفتر العقاري", "الشهر العقاري", "العقار في الجزائر"],
  openGraph: {
    title: "المعجم العقاري | الموسوعة العقارية",
    description: "مصطلحات عقارية وإدارية وهندسية بالعربية والفرنسية مع شروح تمهيدية.",
    type: "website",
  },
};

const glossaryStructuredData = {
  "@context": "https://schema.org",
  "@type": "DefinedTermSet",
  name: "المعجم العقاري - الرواق الأبيض",
  description: "قاموس تمهيدي للمصطلحات العقارية والإدارية والهندسية المتداولة في الجزائر.",
  inLanguage: ["ar", "fr"],
  hasDefinedTerm: encyclopediaGlossary.map(([french, arabic, definition]) => ({
    "@type": "DefinedTerm",
    name: arabic,
    alternateName: french,
    description: definition,
    inDefinedTermSet: "https://al-riwaq-alabyad.vercel.app/encyclopedia/glossary",
  })),
};

export default function EncyclopediaGlossaryPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(glossaryStructuredData).replace(/</g, "\\u003c"),
        }}
      />
      <EncyclopediaGlossary />
    </>
  );
}
