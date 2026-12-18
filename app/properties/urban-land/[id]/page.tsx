import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicListingsRepository } from "../../../../lib/db/public-listings";
import locations from "../../../../data/algeria-locations.json";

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
