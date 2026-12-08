import Link from "next/link";

export default function PublishPropertyPage() {
  return (
    <main dir="rtl" className="min-h-screen bg-[#E3E9E3]">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-4">
          <Link href="/" className="flex items-center gap-3" aria-label="الرواق الأبيض - الرئيسية">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand text-2xl font-bold text-white">ر</span>
            <span>
              <span className="block text-lg font-bold text-ink">الرواق الأبيض</span>
              <span className="block text-xs text-stone-500">للترقية العقارية</span>
            </span>
          </Link>
          <Link href="/properties" className="rounded-lg px-4 py-2 text-sm font-semibold text-brand transition hover:bg-brand-soft">
            العودة إلى العروض العقارية
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-3xl px-5 py-16 md:py-24">
        <div className="rounded-3xl border border-[#B8C9BC] bg-[#FFFEFB] p-7 shadow-sm md:p-10">
          <span className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8F0E9] text-[#285C49]">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7">
              <path d="M3 10.5 12 3l9 7.5M5 9v12h14V9m-9 12v-7h4v7" />
            </svg>
          </span>
          <p className="text-sm font-bold text-[#285C49]">الرواق الأبيض للترقية العقارية</p>
          <h1 className="mt-3 text-2xl font-bold leading-relaxed text-ink md:text-3xl">طلب نشر عقار</h1>
          <p className="mt-4 text-base leading-8 text-stone-600">
            هذه صفحة مستقلة مخصصة لطلبات نشر العقارات. سنحدد محتواها وخطوات تقديم الطلب معاً في المرحلة القادمة.
          </p>
          <Link href="/properties" className="mt-8 inline-flex items-center rounded-xl bg-[#285C49] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#1F4939]">
            العودة إلى تصفح العروض
          </Link>
        </div>
      </section>
    </main>
  );
}
