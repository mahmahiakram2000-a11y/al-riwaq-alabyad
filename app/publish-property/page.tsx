import Link from "next/link";

import { getPublicPricing } from "@/lib/db/public-pricing";

export const dynamic = "force-dynamic";

const localDurations = [
  { duration_months: 6, display_label: "6 أشهر", sort_order: 1 },
  { duration_months: 12, display_label: "سنة واحدة", sort_order: 2 },
];

const localPrices = [
  { category_slug: "lands-for-sale", duration_months: 6, base_amount_dzd: 1000 },
  { category_slug: "lands-for-sale", duration_months: 12, base_amount_dzd: 2000 },
  { category_slug: "buildings-for-sale", duration_months: 6, base_amount_dzd: 1000 },
  { category_slug: "buildings-for-sale", duration_months: 12, base_amount_dzd: 2000 },
  { category_slug: "projects-for-sale", duration_months: 6, base_amount_dzd: 2500 },
  { category_slug: "projects-for-sale", duration_months: 12, base_amount_dzd: 5000 },
  { category_slug: "properties-for-rent", duration_months: 6, base_amount_dzd: 1000 },
  { category_slug: "properties-for-rent", duration_months: 12, base_amount_dzd: 2000 },
  { category_slug: "wedding-halls-for-rent", duration_months: 6, base_amount_dzd: 2500 },
  { category_slug: "wedding-halls-for-rent", duration_months: 12, base_amount_dzd: 5000 },
  { category_slug: "under-construction-and-reservation", duration_months: 6, base_amount_dzd: 5000 },
  { category_slug: "under-construction-and-reservation", duration_months: 12, base_amount_dzd: 10000 },
];

const pricingRows = [
  { slug: "lands-for-sale", label: "الأراضي المعروضة للبيع" },
  { slug: "buildings-for-sale", label: "المباني المعروضة للبيع" },
  { slug: "projects-for-sale", label: "المشاريع المعروضة للبيع" },
  { slug: "properties-for-rent", label: "العقارات المعروضة للكراء" },
  { slug: "wedding-halls-for-rent", label: "قاعات الأفراح للكراء" },
  { slug: "under-construction-and-reservation", label: "العقارات قيد الإنجاز والحجز" },
];

function formatDzd(amount: string | number | undefined) {
  if (amount === undefined || !Number.isFinite(Number(amount))) return "—";
  return `${new Intl.NumberFormat("fr-DZ", { maximumFractionDigits: 0 }).format(Number(amount))} دج`;
}

export default async function PublishPropertyPage() {
  const databaseConfigured = Boolean(process.env.RIWAQ_PUBLIC_DATABASE_URL?.trim());
  let prices: { category_slug: string; duration_months: number; base_amount_dzd: string | number }[] = localPrices;
  let durations: { duration_months: number; display_label: string; sort_order: number }[] = localDurations;
  let pricingUnavailable = false;

  if (databaseConfigured) {
    try {
      const pricing = await getPublicPricing();
      prices = pricing.prices;
      durations = pricing.durations;
    } catch (error) {
      console.error("Unable to load public pricing and duration options.", error);
      prices = [];
      durations = [];
      pricingUnavailable = true;
    }
  }

  const visiblePricingRows = pricingRows.filter((row) =>
    prices.some((price) => price.category_slug === row.slug),
  );
  const priceFor = (slug: string, duration: number) =>
    prices.find((price) => price.category_slug === slug && price.duration_months === duration)?.base_amount_dzd;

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

      <section className="mx-auto max-w-5xl px-5 py-12 md:py-16">
        <div className="rounded-3xl border border-[#B8C9BC] bg-[#FFFEFB] p-7 shadow-sm md:p-10">
          <span className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8F0E9] text-[#285C49]">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7">
              <path d="M3 10.5 12 3l9 7.5M5 9v12h14V9m-9 12v-7h4v7" />
            </svg>
          </span>
          <p className="text-sm font-bold text-[#285C49]">الرواق الأبيض للترقية العقارية</p>
          <h1 className="mt-3 text-2xl font-bold leading-relaxed text-ink md:text-3xl">طلب نشر عقار</h1>
          <p className="mt-4 text-base leading-8 text-stone-600">
            تعرّف على رسوم نشر الإعلانات ومدد النشر المتاحة قبل تقديم طلبك. مراجعة الطلب ونشر الإعلان يتمان من طرف إدارة الرواق الأبيض.
          </p>

          <div className="mt-10 border-t border-[#DCE5DE] pt-8">
            <h2 className="text-xl font-bold text-[#203D31] md:text-2xl">رسوم نشر الإعلانات</h2>
            <p className="mt-2 text-sm leading-7 text-stone-600">
              تختلف الرسوم حسب المجموعة العقارية، مع تسعيرة خاصة لقاعات الأفراح. يوضح الجدول المبلغ الموافق لكل مدة نشر متاحة.
            </p>

            {pricingUnavailable && (
              <div role="alert" className="mt-5 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 text-sm leading-7 text-amber-900">
                تعذر تحميل الرسوم ومدد النشر حالياً. أوقفنا عرض الأسعار حتى لا نقدم معلومات قديمة أو غير صحيحة.
              </div>
            )}

            {!pricingUnavailable && (
              <div className="mt-6 overflow-x-auto rounded-2xl border border-[#D3DED5]">
                <table className="w-full min-w-[520px] border-collapse text-right text-sm">
                  <thead className="bg-[#EAF0EB] text-[#203D31]">
                    <tr>
                      <th scope="col" className="px-4 py-4 font-bold">نوع الإعلان</th>
                      {durations.map((duration) => (
                        <th key={duration.duration_months} scope="col" className="px-4 py-4 font-bold">
                          {duration.display_label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {visiblePricingRows.map((row, index) => (
                      <tr key={row.slug} className={index % 2 === 0 ? "bg-white" : "bg-[#F7F9F6]"}>
                        <th scope="row" className="border-t border-[#E3EAE4] px-4 py-4 font-semibold text-[#34483A]">
                          {row.label}
                        </th>
                        {durations.map((duration) => (
                          <td key={duration.duration_months} className="border-t border-[#E3EAE4] px-4 py-4 font-bold tabular-nums text-[#285C49]">
                            {formatDzd(priceFor(row.slug, duration.duration_months))}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {!pricingUnavailable && durations.length === 0 && (
              <p className="mt-4 text-sm text-stone-600">لا توجد مدد نشر متاحة حالياً.</p>
            )}
            {!pricingUnavailable && prices.length === 0 && (
              <p className="mt-4 text-sm text-stone-600">لا توجد رسوم منشورة حالياً.</p>
            )}
            <p className="mt-4 text-xs leading-6 text-stone-500">
              المبالغ بالدينار الجزائري. الأسعار المعروضة هي رسوم نشر الإعلان فقط، ولا تعني قبول الطلب أو نشره تلقائياً.
            </p>
          </div>

          <div className="mt-10 border-t border-[#DCE5DE] pt-8">
            <h2 className="text-xl font-bold text-[#203D31]">كيف يتم النشر؟</h2>
            <p className="mt-3 text-sm leading-8 text-stone-600">
              بعد تجهيز طلب النشر، ستراجعه الإدارة وتتحقق من المعلومات وإثبات الدفع قبل اتخاذ قرار النشر. لا يتم أي دفع إلكتروني داخل الموقع، ولا يُنشر الإعلان تلقائياً بمجرد إرسال الطلب.
            </p>
            <Link href="/properties" className="mt-7 inline-flex items-center rounded-xl bg-[#285C49] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#1F4939]">
              العودة إلى تصفح العروض
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
