import type { Metadata } from "next";
import "./globals.css";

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
      <body>{children}</body>
    </html>
  );
}
