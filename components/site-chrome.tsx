"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";

const navigation = [
  ["الواجهة", "/"],
  ["العروض العقارية", "/properties"],
  ["الشركاء والمهنيون", "/partners"],
  ["سوق البناء", "/market"],
  ["الموسوعة العقارية", "/encyclopedia"],
  ["عروض العمل", "/jobs"],
];

function BrandLogo() {
  return (
    <span className="site-logo-frame">
      <img src="/riwaq-logo.svg" alt="شعار الرواق الأبيض" width="512" height="468" className="site-logo-image" />
    </span>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const isActive = (href: string) => href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
  return (
    <header className="site-header sticky top-0 z-50 border-b border-[#477568] bg-[#153B2E]/98 shadow-[0_8px_28px_rgba(19,59,46,0.12)] backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-3">
        <Link href="/" className="flex items-center gap-3" aria-label="الرواق الأبيض - الواجهة">
          <BrandLogo />
        </Link>
        <nav className="site-primary-nav hidden flex-wrap items-center gap-2 xl:flex" aria-label="القائمة الرئيسية">
          {navigation.map(([label, href]) => (
            <Link key={href} href={href} className={`site-nav-link${isActive(href) ? " is-active" : ""}`} aria-current={isActive(href) ? "page" : undefined}>{label}</Link>
          ))}
        </nav>
        <details className="relative xl:hidden">
          <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl border border-[#AFC3B7] bg-white px-4 py-3 text-sm font-extrabold text-[#174B43] shadow-sm transition hover:bg-[#E7F0EA] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176B65]">
            <span aria-hidden="true" className="text-lg leading-none">☰</span>
            <span>القائمة</span>
          </summary>
          <nav aria-label="القائمة الرئيسية" className="absolute left-0 top-[calc(100%+12px)] z-50 grid min-w-[250px] gap-1 rounded-2xl border border-[#C7D6CD] bg-[#FBFCFA] p-3 text-sm font-bold text-[#25483B] shadow-[0_18px_40px_rgba(24,44,67,.2)]">
            {navigation.map(([label, href]) => (
              <Link key={href} href={href} onClick={(event) => event.currentTarget.closest("details")?.removeAttribute("open")} className={`site-mobile-nav-link rounded-xl border px-4 py-3 transition${isActive(href) ? " is-active" : " border-transparent"}`} aria-current={isActive(href) ? "page" : undefined}>{label}</Link>
            ))}
          </nav>
        </details>
        <Link href="/publish" className="rounded-xl border border-[#D5BD84] bg-[#D5BD84] px-5 py-3 text-sm font-extrabold text-[#183B30] shadow-md transition hover:-translate-y-0.5 hover:bg-[#E5D4AB]">انشر إعلانك</Link>
      </div>
    </header>
  );
}

function SocialMark({ name }: { name: "facebook" | "instagram" | "whatsapp" | "youtube" }) {
  if (name === "facebook") return <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13.4 21v-8.2h2.8l.4-3.2h-3.2V7.5c0-.9.3-1.6 1.6-1.6h1.7V3.1c-.3 0-1.4-.1-2.6-.1-2.6 0-4.3 1.6-4.3 4.5v2.1H7v3.2h2.8V21h3.6Z"/></svg>;
  if (name === "instagram") return <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.2" y="3.2" width="17.6" height="17.6" rx="5.1" fill="none" stroke="currentColor" strokeWidth="2"/><circle cx="12" cy="12" r="4.1" fill="none" stroke="currentColor" strokeWidth="2"/><circle cx="17.7" cy="6.6" r="1.2" fill="currentColor"/></svg>;
  if (name === "whatsapp") return <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" d="M20.2 11.7a8.2 8.2 0 0 1-12.1 7.2L3 20l1.2-4.8a8.2 8.2 0 1 1 16-3.5Z"/><path fill="currentColor" d="M9.1 7.7c-.2-.5-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.3s1 2.7 1.2 2.9c.1.2 1.9 3 4.7 4.1 2.3.9 2.8.7 3.3.6.5-.1 1.6-.7 1.8-1.3.2-.6.2-1.1.1-1.2-.1-.1-.3-.2-.6-.4l-1.8-.9c-.2-.1-.4-.1-.6.2l-.8 1c-.1.2-.3.2-.6.1-.3-.1-1.2-.4-2.2-1.3-.8-.7-1.3-1.6-1.5-1.9-.2-.3 0-.4.1-.6l.5-.6c.2-.2.2-.4.3-.5.1-.2 0-.4 0-.5l-.8-1.9Z"/></svg>;
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.6 7.1a2.7 2.7 0 0 0-1.9-1.9C18 4.8 12 4.8 12 4.8s-6 0-7.7.4a2.7 2.7 0 0 0-1.9 1.9A28 28 0 0 0 2 12a28 28 0 0 0 .4 4.9 2.7 2.7 0 0 0 1.9 1.9c1.7.4 7.7.4 7.7.4s6 0 7.7-.4a2.7 2.7 0 0 0 1.9-1.9A28 28 0 0 0 22 12a28 28 0 0 0-.4-4.9ZM10 15.2V8.8l5.5 3.2-5.5 3.2Z"/></svg>;
}

export function SiteFooter() {
  return (
    <footer id="contact" className="site-footer bg-[#132F40] text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 md:grid-cols-[1.2fr_1fr_1fr]">
        <div>
          <Link href="/" className="inline-flex items-center gap-3" aria-label="العودة إلى الواجهة">
            <BrandLogo />
            <b className="max-w-[220px] text-lg leading-7">الرواق الأبيض للترقية العقارية</b>
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-8 text-[#D5E2E9]/85">منصة عقارية جزائرية تجمع الفرص والمعرفة، وتقرّب بين المواطن والمستثمر والمهني عبر فضاء رقمي منظم للعقار والبناء.</p>
        </div>
        <div>
          <h3 className="font-black">روابط المنصة</h3>
          <div className="mt-4 grid grid-cols-2 gap-3 text-sm text-[#D5E2E9]/85">
            <Link href="/#about" className="hover:text-white">من نحن</Link>
            <Link href="/#contact" className="hover:text-white">اتصل بنا</Link>
            <Link href="/#terms" className="hover:text-white">شروط الاستخدام</Link>
            <Link href="/#privacy" className="hover:text-white">سياسة الخصوصية</Link>
          </div>
          <p id="terms" className="mt-4 text-xs leading-6 text-[#D5E2E9]/65">سيُنشر النص المعتمد لشروط الاستخدام بعد استكمال مراجعته.</p>
          <p id="privacy" className="mt-2 text-xs leading-6 text-[#D5E2E9]/65">سيُنشر النص المعتمد لسياسة الخصوصية بعد استكمال مراجعته.</p>
        </div>
        <div>
          <h3 className="font-black">تواصل</h3>
          <p className="mt-4 text-sm leading-8 text-[#D5E2E9]/85">البريد الإلكتروني: سيُعلن عنه قريباً<br/>الهاتف: سيُعلن عنه قريباً</p>
          <div className="mt-4 flex flex-wrap items-center gap-3" aria-label="أيقونات منصات التواصل الاجتماعي">
            {(["facebook", "instagram", "whatsapp", "youtube"] as const).map((name) => (
              <span key={name} className="social-brand-mark" aria-label={name}><SocialMark name={name}/></span>
            ))}
            <small className="text-xs text-[#D5E2E9]/65">سيتم تفعيل حسابات التواصل لاحقاً</small>
          </div>
        </div>
      </div>
      <div className="border-t border-white/15">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-5 text-xs text-[#D5E2E9]/75">
          <span>© {new Date().getFullYear()} الرواق الأبيض للترقية العقارية — جميع الحقوق محفوظة.</span>
          <Link href="/#sections" className="font-bold hover:text-white">العودة إلى الأعلى ↑</Link>
        </div>
      </div>
    </footer>
  );
}
