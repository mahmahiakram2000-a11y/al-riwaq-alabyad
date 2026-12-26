import type { Metadata } from "next";
import EncyclopediaGlossary from "@/components/encyclopedia/encyclopedia-glossary";

export const metadata: Metadata = {
  title: "المعجم العقاري | الموسوعة العقارية",
  description: "قاموس تمهيدي للمصطلحات العقارية والإدارية والهندسية المتداولة في الجزائر، بالعربية والفرنسية.",
};

export default function EncyclopediaGlossaryPage() {
  return <EncyclopediaGlossary />;
}
