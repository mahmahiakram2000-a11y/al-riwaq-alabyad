import type { Metadata } from "next";
import { Roboto, Tajawal } from "next/font/google";
import "./globals.css";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { SiteInfoBar } from "@/components/site-info-bar";

const arabicFont = Tajawal({ subsets: ["arabic", "latin"], weight: ["400", "500", "700", "800", "900"], variable: "--font-arabic", display: "swap" });
const latinFont = Roboto({ subsets: ["latin"], weight: ["400", "500", "700", "900"], variable: "--font-latin", display: "swap" });

export const metadata: Metadata = {
  title: "الرواق الأبيض | بوابتك العقارية في الجزائر",
  description:
    "الرواق الأبيض منصة جزائرية للعروض العقارية والمهنيين والتجهيزات والمعرفة العقارية.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl">
      <body className={`${arabicFont.variable} ${latinFont.variable}`}><SiteHeader /><SiteInfoBar />{children}<SiteFooter /></body>
    </html>
  );
}
