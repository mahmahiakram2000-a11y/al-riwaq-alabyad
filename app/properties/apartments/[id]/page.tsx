import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicListingsRepository } from "../../../../lib/db/public-listings";
import type { PublicListingImage, PublicListingSummary } from "../../../../lib/db/public-listings-core";
import { resolvePublicListingLocation } from "../../../../lib/public-listing-location-core";
import { formatAlgerianCentimes } from "../../../../lib/format-algerian-centimes";
import locations from "../../../../data/algeria-locations.json";

export const dynamic = "force-dynamic";

function Row({ label, value }: { label: string; value?: string | null }) {
  return value ? <div className="flex flex-wrap justify-between gap-2 border-b border-[#E4EAE5] py-3 text-sm"><span className="text-stone-500">{label}</span><strong className="text-[#30483D]">{value}</strong></div> : null;
}

export default async function ApartmentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[A-Z]{2}-[0-9]{5}$/.test(id)) notFound();

  let result: { listing: PublicListingSummary | null; images: PublicListingImage[] } | null = null;
  try {
    const repository = getPublicListingsRepository();
    const [listing, images] = await Promise.all([repository.detail(id), repository.images(id)]);
    result = { listing, images };
  } catch {
    return (
      <main className="min-h-screen bg-[#E3E9E3] px-5 py-12 text-[#203D31]">
        <section className="mx-auto max-w-3xl rounded-3xl border border-amber-300 bg-amber-50 p-8 text-center">
          <h1 className="text-xl font-bold text-amber-900">تعذر تحميل تفاصيل الشقة حالياً</h1>
          <p className="mt-3 text-sm leading-7 text-amber-800">يرجى المحاولة لاحقاً.</p>
          <Link href="/properties/apartments" className="mt-5 inline-block font-bold text-[#285C49]">العودة إلى الشقق المعروضة للبيع</Link>
        </section>
      </main>
    );
  }

  if (!result?.listing || result.listing.category_slug !== "apartments-for-sale") notFound();
  const listing = result.listing;
  const features = listing.public_features ?? {};
  const priceAmount = features.price_amount_centimes;
  if (typeof priceAmount !== "number" || !Number.isSafeInteger(priceAmount) || priceAmount <= 0) {
    throw new Error("بيانات السعر العام للشقة غير صالحة.");
  }
  const optionalString = (key: string) => typeof features[key] === "string" ? features[key] as string : undefined;
  const optionalBoolean = (key: string) => typeof features[key] === "boolean" ? features[key] as boolean : undefined;
  const area = typeof features.area_m2 === "number" && Number.isFinite(features.area_m2) ? features.area_m2 : undefined;
  const roomCount = typeof features.room_count === "number" ? features.room_count : undefined;
  const floorNumber = typeof features.floor_number === "number" ? features.floor_number : undefined;
  const buildingFloors = typeof features.building_floors === "number" ? features.building_floors : undefined;
  const bathroomCount = typeof features.bathroom_count === "number" ? features.bathroom_count : undefined;
  const location = resolvePublicListingLocation(listing.wilaya_code, listing.commune_code, locations);
  const price = formatAlgerianCentimes(priceAmount);
  const expiry = listing.expires_at ? new Intl.DateTimeFormat("ar-DZ", { dateStyle: "long" }).format(new Date(listing.expires_at)) : "غير متاح";

  return (
    <main className="min-h-screen bg-[#E3E9E3] text-[#203D31]">
      <header className="border-b border-stone-200 bg-white"><div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4">
        <Link href="/" className="font-bold text-brand">الرواق الأبيض</Link>
        <Link href="/properties/apartments" className="text-sm font-semibold text-brand">العودة إلى الشقق</Link>
      </div></header>
      <div className="mx-auto max-w-5xl px-5 py-8">
        <nav aria-label="مسار التصفح" className="mb-6 text-sm text-stone-500">
          <Link href="/">الرئيسية</Link><span className="mx-2">/</span><Link href="/properties">العروض العقارية</Link><span className="mx-2">/</span><Link href="/properties/apartments">شقق داخل العمارات</Link><span className="mx-2">/</span><span className="font-semibold text-brand">تفاصيل الشقة</span>
        </nav>
        <article className="rounded-3xl border border-[#C7D2C9] bg-white p-5 shadow-sm sm:p-8">
          <div className="flex flex-wrap justify-between gap-3"><span className="rounded-full bg-[#E9F1EA] px-3 py-1.5 text-xs font-bold text-[#285C49]">عرض منشور</span><strong className="text-sm">{listing.listing_number}</strong></div>
          <h1 className="mt-4 text-2xl font-bold md:text-3xl">{listing.title}</h1>
          <p className="mt-2 text-sm text-stone-500">{location.wilayaName}{location.communeName ? ` – ${location.communeName}` : ""}{listing.locality ? ` – ${listing.locality}` : ""}</p>

          {result.images.length ? <section className="mt-7"><h2 className="mb-3 font-bold">صور الشقة</h2><div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
            {result.images.map((photo) => <img key={photo.image_id} src={`/api/public/listings/${listing.listing_number}/images/${photo.image_id}`} alt={`صورة للشقة ${listing.listing_number}`} loading="lazy" className="aspect-[4/3] w-full rounded-2xl border object-cover" />)}
          </div></section> : <p className="mt-7 rounded-xl bg-[#F4F6F4] p-4 text-sm text-stone-500">لا توجد صور متاحة لهذه الشقة حالياً.</p>}

          <div className="mt-8 grid gap-4 rounded-2xl bg-[#E8EEE9] p-4 sm:grid-cols-2">
            <div><p className="text-xs text-stone-500">السعر الإجمالي</p><p className="mt-1 text-xl font-extrabold">{price}</p></div>
            {area !== undefined ? <div><p className="text-xs text-stone-500">المساحة</p><p className="mt-1 text-2xl font-extrabold">{area} م²</p></div> : null}
          </div>

          <section className="mt-8"><h2 className="border-r-4 border-[#527B63] pr-3 font-bold">1. الموقع الجغرافي</h2>
            <Row label="الولاية" value={location.wilayaName}/><Row label="البلدية" value={location.communeName}/><Row label="المنطقة والحي" value={listing.locality}/>
          </section>
          <section className="mt-8"><h2 className="border-r-4 border-[#527B63] pr-3 font-bold">2. خصائص الشقة</h2>
            {roomCount !== undefined ? <Row label="عدد الغرف" value={String(roomCount)}/> : null}
            {floorNumber !== undefined && buildingFloors !== undefined ? <Row label="الطابق" value={floorNumber === 0 ? `الطابق الأرضي من ${buildingFloors}` : `الطابق ${floorNumber} من ${buildingFloors}`}/> : null}
            {bathroomCount !== undefined ? <Row label="عدد الحمامات" value={String(bathroomCount)}/> : null}
            <Row label="التدفئة والتبريد" value={optionalString("heating_cooling")}/><Row label="حالة الشقة" value={optionalString("condition_status")}/>
            <Row label="مصعد" value={optionalBoolean("has_elevator") === undefined ? undefined : optionalBoolean("has_elevator") ? "متوفر" : "غير متوفر"}/>
            <Row label="شرفة" value={optionalBoolean("has_balcony") === undefined ? undefined : optionalBoolean("has_balcony") ? "متوفرة" : "غير متوفرة"}/>
            <Row label="موقف سيارات" value={optionalBoolean("has_parking") === undefined ? undefined : optionalBoolean("has_parking") ? "متوفر" : "غير متوفر"}/>
          </section>
          <section className="mt-8"><h2 className="border-r-4 border-[#527B63] pr-3 font-bold">3. الوضعية القانونية والعمرانية</h2>
            <Row label="وثائق الملكية" value={optionalString("ownership_document_status")}/><Row label="وثائق المسح" value={optionalString("survey_status")}/><Row label="رخصة البناء" value={optionalString("building_permit_status")}/>
            <p className="mt-3 rounded-xl bg-[#F4F6F4] p-3 text-xs leading-6 text-stone-500">هذه المعلومات تصريحات صاحب العرض ولا تمثل مصادقة من الموقع على صحتها أو صلاحيتها. يُنصح بالتحقق منها لدى الموثق والجهات المختصة.</p>
          </section>
          <section className="mt-8"><h2 className="border-r-4 border-[#527B63] pr-3 font-bold">4. المعلومات المالية</h2>
            <Row label="السعر الإجمالي" value={price}/><Row label="قابلية التفاوض" value={optionalBoolean("is_negotiable") === undefined ? undefined : optionalBoolean("is_negotiable") ? "قابل للتفاوض" : "غير قابل للتفاوض"}/>
          </section>
          {listing.description ? <section className="mt-8"><h2 className="font-bold">وصف الشقة</h2><p className="mt-3 whitespace-pre-wrap rounded-xl bg-[#F4F6F4] p-4 text-sm leading-7">{listing.description}</p></section> : null}
          <section className="mt-8 rounded-2xl border border-[#C7D2C9] bg-[#F7F9F7] p-4"><h2 className="font-bold">التواصل مع صاحب العرض</h2><p className="mt-2 text-sm text-stone-500">سيُضاف زر التواصل بعد استكمال مسار وسيلة الاتصال العامة المعتمدة.</p></section>
          <div className="mt-8 flex justify-between gap-3 border-t pt-5 text-sm"><span className="text-stone-500">تاريخ انتهاء الإعلان</span><strong>{expiry}</strong></div>
        </article>
      </div>
      <footer className="bg-[#1f302b] px-5 py-7 text-white"><div className="mx-auto max-w-7xl"><strong>الرواق الأبيض</strong><p className="mt-1 text-xs text-white/60">للترقية العقارية — بوابتك العقارية في الجزائر</p></div></footer>
    </main>
  );
}
