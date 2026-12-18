import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicListingsRepository } from "../../../../lib/db/public-listings";
import locations from "../../../../data/algeria-locations.json";
import { formatAlgerianCentimes } from "../../../../lib/format-algerian-centimes";

export default async function UrbanLandDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[A-Z]{2}-[0-9]{5}$/.test(id)) notFound();
  let listing = null;
  let unavailable = false;
  try { listing = await getPublicListingsRepository().detail(id); } catch { unavailable = true; }
  if (!listing && !unavailable) notFound();
  if (listing && listing.category_slug !== "urban-land") notFound();
  const listingWilaya = listing ? locations.find((wilaya) => wilaya.code === listing.wilaya_code) : null;
  const listingCommune = listing && listingWilaya ? listingWilaya.communes.find((commune) => commune.code === listing.commune_code) : null;
  const features = (listing?.public_features ?? {}) as Record<string, unknown>;
  return (
    <main className="min-h-screen bg-[#E3E9E3] text-[#203D31]">
      <header className="border-b border-stone-200 bg-white"><div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4">
        <Link href="/" className="flex items-center gap-3"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand text-2xl font-bold text-white">ر</span><span><span className="block text-lg font-bold text-ink">الرواق الأبيض</span><span className="block text-xs text-stone-500">للترقية العقارية</span></span></Link>
        <Link href="/properties/urban-land" className="rounded-lg px-4 py-2 text-sm font-semibold text-brand">العودة إلى العروض</Link>
      </div></header>
      <div className="mx-auto max-w-5xl px-5 py-8">
        <nav aria-label="مسار التصفح" className="mb-6 text-sm text-stone-500"><Link href="/">الرئيسية</Link><span className="mx-2">/</span><Link href="/properties">العروض العقارية</Link><span className="mx-2">/</span><Link href="/properties/urban-land">أراضٍ في منطقة حضرية</Link><span className="mx-2">/</span><span className="font-semibold text-brand">تفاصيل العرض</span></nav>
        {unavailable ? <section className="rounded-3xl border border-amber-300 bg-amber-50 p-6 text-center"><h1 className="text-xl font-bold text-amber-900">تعذر تحميل تفاصيل العرض حالياً</h1><p className="mt-3 text-sm text-amber-800">يرجى المحاولة لاحقاً.</p></section> : listing ? <section className="rounded-3xl border border-[#C7D2C9] bg-white p-5 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3"><span className="rounded-full border border-[#9BB5A2] bg-[#E9F1EA] px-3 py-1.5 text-xs font-bold text-[#285C49]">إعلان منشور</span><span className="text-sm font-bold tracking-wide text-[#52675B]">{listing.listing_number}</span></div>
          <h1 className="mt-4 text-2xl font-bold leading-tight md:text-3xl">{listing.title}</h1>
          <p className="mt-2 text-sm text-stone-500">{listing.locality ?? "الموقع التفصيلي غير محدد"} — الولاية: {listingWilaya?.name ?? "غير محددة"} — البلدية: {listingCommune?.name ?? "غير محددة"}</p>
          <section className="mt-7"><h2 className="mb-3 text-lg font-bold">المعلومات المنشورة</h2>{listing.description ? <p className="rounded-xl bg-[#F4F6F4] p-4 text-sm leading-7 text-[#40564A]">{listing.description}</p> : <p className="rounded-xl bg-[#F4F6F4] p-4 text-sm text-stone-500">لا يوجد وصف إضافي منشور.</p>}
            {Object.keys(features).length > 0 && <section className="mt-5 rounded-2xl border border-[#DCE5DE] bg-[#F8FAF8] p-4">
              <h3 className="font-bold">بيانات الأرض المصرّح بها</h3>
              <p className="mt-2 text-xs leading-6 text-stone-500">هذه المعلومات حسب بيانات صاحب الإعلان، ولا تعني أن الموقع تحقّق من الوثائق أو الخدمات المذكورة.</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {typeof features.area_m2 === "number" && <div className="rounded-xl bg-white p-3"><p className="text-xs text-stone-500">المساحة</p><p className="mt-1 font-bold">{features.area_m2} م²</p></div>}
                {typeof features.frontage_m === "number" && <div className="rounded-xl bg-white p-3"><p className="text-xs text-stone-500">الواجهة</p><p className="mt-1 font-bold">{features.frontage_m} متر</p></div>}
                {typeof features.price_amount_centimes === "number" && <div className="rounded-xl bg-white p-3"><p className="text-xs text-stone-500">السعر الإجمالي</p><p className="mt-1 font-bold">{formatAlgerianCentimes(features.price_amount_centimes)}</p></div>}
                {typeof features.is_negotiable === "boolean" && <div className="rounded-xl bg-white p-3"><p className="text-xs text-stone-500">قابلية التفاوض</p><p className="mt-1 font-bold">{features.is_negotiable ? "قابل للتفاوض" : "غير قابل للتفاوض"}</p></div>}
              </div>
              <div className="mt-3 divide-y divide-[#E4EAE5]">
                {([
                  ["ownership_document_status", "الحالة المصرّح بها لوثيقة الملكية"],
                  ["survey_status", "حالة المسح"],
                  ["permit_status", "حالة رخصة البناء"],
                  ["water_connection", "الماء"],
                  ["electricity_connection", "الكهرباء"],
                  ["gas_connection", "الغاز"],
                  ["sewer_connection", "الصرف الصحي"],
                ] as const).map(([key, label]) => typeof features[key] === "string" ? <div key={key} className="flex justify-between gap-4 py-2 text-sm"><span className="text-stone-500">{label}</span><span className="text-left font-semibold">{features[key] as string}</span></div> : null)}
              </div>
            </section>}
            <div className="mt-4 divide-y divide-[#E4EAE5]">
              <div className="flex justify-between gap-4 py-3 text-sm"><span className="text-stone-500">القسم</span><span className="font-semibold">{listing.category_name}</span></div>
              <div className="flex justify-between gap-4 py-3 text-sm"><span className="text-stone-500">المجموعة</span><span className="font-semibold">{listing.group_name}</span></div>
              <div className="flex justify-between gap-4 py-3 text-sm"><span className="text-stone-500">تاريخ أول نشر</span><span className="font-semibold">{listing.first_published_at ? new Date(listing.first_published_at).toLocaleDateString("ar-DZ") : "غير متوفر"}</span></div>
              <div className="flex justify-between gap-4 py-3 text-sm"><span className="text-stone-500">تاريخ انتهاء الإعلان</span><span className="font-semibold">{listing.expires_at ? new Date(listing.expires_at).toLocaleDateString("ar-DZ") : "غير متوفر"}</span></div>
            </div>
          </section>
        </section> : null}
      </div>
      <footer className="bg-[#1f302b] text-white"><div className="mx-auto max-w-7xl px-5 py-7"><p className="font-bold">الرواق الأبيض</p><p className="mt-1 text-xs text-white/60">للترقية العقارية — بوابتك العقارية في الجزائر</p></div></footer>
    </main>
  );
}
