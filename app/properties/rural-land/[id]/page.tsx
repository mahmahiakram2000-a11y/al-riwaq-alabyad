import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicListingsRepository } from "../../../../lib/db/public-listings";
import { resolvePublicListingLocation } from "../../../../lib/public-listing-location-core";
import { formatAlgerianCentimes } from "../../../../lib/format-algerian-centimes";
import locations from "../../../../data/algeria-locations.json";

export const dynamic = "force-dynamic";

function Row({ label, value }: { label: string; value?: string | null }) {
  return value ? <div className="flex flex-wrap justify-between gap-2 border-b border-[#E4EAE5] py-3 text-sm"><span className="text-stone-500">{label}</span><strong className="text-[#30483D]">{value}</strong></div> : null;
}

export default async function RuralLandDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[A-Z]{2}-[0-9]{5}$/.test(id)) notFound();
  let listing;
  let images;
  try {
    const repository = getPublicListingsRepository();
    [listing, images] = await Promise.all([repository.detail(id), repository.images(id)]);
  } catch {
    throw new Error("تعذر تحميل تفاصيل العرض حالياً.");
  }
  if (!listing || listing.category_slug !== "agricultural-land") notFound();

  const publicFeatures = listing.public_features ?? {};
  const priceAmount = publicFeatures.price_amount_centimes;
  if (typeof priceAmount !== "number" || !Number.isSafeInteger(priceAmount) || priceAmount <= 0) {
    throw new Error("بيانات السعر العام للعرض غير صالحة.");
  }
  const optionalString = (key: string) =>
    typeof publicFeatures[key] === "string" ? publicFeatures[key] as string : undefined;
  const features = {
    area_m2: typeof publicFeatures.area_m2 === "number" && Number.isFinite(publicFeatures.area_m2)
      ? publicFeatures.area_m2
      : undefined,
    land_use_description: optionalString("land_use_description"),
    water_source: optionalString("water_source"),
    ownership_document_status: optionalString("ownership_document_status"),
    survey_status: optionalString("survey_status"),
    is_negotiable: typeof publicFeatures.is_negotiable === "boolean"
      ? publicFeatures.is_negotiable
      : undefined,
  };
  const location = resolvePublicListingLocation(listing.wilaya_code, listing.commune_code, locations);
  const price = formatAlgerianCentimes(priceAmount);
  const expiry = listing.expires_at
    ? new Intl.DateTimeFormat("ar-DZ", { dateStyle: "long" }).format(new Date(listing.expires_at))
    : "غير متاح";

  return (
    <main className="min-h-screen bg-[#E3E9E3] text-[#203D31]">
      <header className="border-b border-stone-200 bg-white"><div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4">
        <Link href="/" className="font-bold text-brand">الرواق الأبيض</Link>
        <Link href="/properties/rural-land" className="text-sm font-semibold text-brand">العودة إلى العروض</Link>
      </div></header>
      <div className="mx-auto max-w-5xl px-5 py-8">
        <nav className="mb-6 text-sm text-stone-500"><Link href="/">الرئيسية</Link> / <Link href="/properties">العروض العقارية</Link> / <Link href="/properties/rural-land">الأراضي الفلاحية</Link> / تفاصيل العرض</nav>
        <article className="rounded-3xl border border-[#C7D2C9] bg-white p-5 shadow-sm sm:p-8">
          <div className="flex flex-wrap justify-between gap-3"><span className="rounded-full bg-[#E9F1EA] px-3 py-1.5 text-xs font-bold text-[#285C49]">عرض منشور</span><strong className="text-sm">{listing.listing_number}</strong></div>
          <h1 className="mt-4 text-2xl font-bold md:text-3xl">{listing.title}</h1>
          <p className="mt-2 text-sm text-stone-500">{location.wilayaName}{location.communeName ? ` – ${location.communeName}` : ""}{listing.locality ? ` – ${listing.locality}` : ""}</p>
          {images.length ? <section className="mt-7"><h2 className="mb-3 font-bold">صور العقار</h2><div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">{images.map((photo) => <img key={photo.image_id} src={`/api/public/listings/${listing.listing_number}/images/${photo.image_id}`} alt={`صورة للعقار ${listing.listing_number}`} loading="lazy" className="aspect-[4/3] w-full rounded-2xl border object-cover" />)}</div></section> : <p className="mt-7 rounded-xl bg-[#F4F6F4] p-4 text-sm text-stone-500">لا توجد صور متاحة لهذا العرض حالياً.</p>}
          <div className="mt-8 grid gap-4 rounded-2xl bg-[#E8EEE9] p-4 sm:grid-cols-2">
            {typeof features.area_m2 === "number" ? <div><p className="text-xs text-stone-500">المساحة</p><p className="mt-1 text-2xl font-extrabold">{features.area_m2} م²</p></div> : null}
            <div><p className="text-xs text-stone-500">السعر الإجمالي</p><p className="mt-1 text-xl font-extrabold">{price}</p></div>
          </div>
          <section className="mt-8"><h2 className="border-r-4 border-[#527B63] pr-3 font-bold">1. الموقع الجغرافي</h2><Row label="الولاية" value={location.wilayaName}/><Row label="البلدية" value={location.communeName}/><Row label="المنطقة والحي" value={listing.locality}/></section>
          <section className="mt-8"><h2 className="border-r-4 border-[#527B63] pr-3 font-bold">2. خصائص الأرض الفلاحية</h2><Row label="وصف الاستعمال الفلاحي" value={features.land_use_description}/><Row label="مصدر المياه" value={features.water_source}/></section>
          <section className="mt-8"><h2 className="border-r-4 border-[#527B63] pr-3 font-bold">3. الوضعية القانونية والمسح</h2><Row label="وثائق الملكية" value={features.ownership_document_status}/><Row label="وثائق المسح" value={features.survey_status}/><p className="mt-3 rounded-xl bg-[#F4F6F4] p-3 text-xs leading-6 text-stone-500">هذه المعلومات تصريحات صاحب العرض ولا تمثل مصادقة من الموقع على صحتها أو صلاحيتها. يُنصح بالتحقق منها لدى الموثق والجهات المختصة.</p></section>
          <section className="mt-8"><h2 className="border-r-4 border-[#527B63] pr-3 font-bold">4. المعلومات المالية</h2><Row label="السعر الإجمالي" value={price}/><Row label="قابلية التفاوض" value={features.is_negotiable === undefined ? undefined : features.is_negotiable ? "قابل للتفاوض" : "غير قابل للتفاوض"}/></section>
          {listing.description ? <section className="mt-8"><h2 className="font-bold">وصف العرض</h2><p className="mt-3 whitespace-pre-wrap rounded-xl bg-[#F4F6F4] p-4 text-sm leading-7">{listing.description}</p></section> : null}
          <section className="mt-8 rounded-2xl border border-[#C7D2C9] bg-[#F7F9F7] p-4"><h2 className="font-bold">التواصل مع صاحب العرض</h2><p className="mt-2 text-sm text-stone-500">سيُضاف زر التواصل عبر واتساب بعد استكمال مسار وسيلة الاتصال العامة المعتمدة.</p></section>
          <div className="mt-8 flex justify-between gap-3 border-t pt-5 text-sm"><span className="text-stone-500">تاريخ انتهاء الإعلان</span><strong>{expiry}</strong></div>
        </article>
      </div>
      <footer className="bg-[#1f302b] px-5 py-7 text-white"><div className="mx-auto max-w-7xl"><strong>الرواق الأبيض</strong><p className="mt-1 text-xs text-white/60">للترقية العقارية — بوابتك العقارية في الجزائر</p></div></footer>
    </main>
  );
}
