import type { Metadata } from "next";
import EncyclopediaHome from "@/components/encyclopedia/encyclopedia-home";

export const metadata: Metadata = {
  title: "الموسوعة العقارية | الرواق الأبيض",
  description: "مرجع معرفي مبسط للعقار والبناء والاستثمار والمصطلحات والإرشادات العقارية في الجزائر.",
};

export default function EncyclopediaPage() {
  return <EncyclopediaHome />;
}
