"use client";

import Link from "next/link";

import { useEffect, useRef, useState } from "react";
import { fetchPublicListings, type PublicListing } from "../../../lib/api/public-listings-client";
import locations from "../../../data/algeria-locations.json";
import { resolvePublicListingLocation } from "../../../lib/public-listing-location-core";
import { formatAlgerianCentimes } from "../../../lib/format-algerian-centimes";

function Icon({ name }: { name: "search" | "map-pin" | "sliders" | "arrow-left" | "land-plot" }) {
  const paths = {
    search: "m21 21-4.3-4.3M10.8 18a7.2 7.2 0 1 0 0-14.4 7.2 7.2 0 0 0 0 14.4Z",
    "map-pin": "M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Zm-5.5 0a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z",
    sliders: "M4 21v-7m0-4V3m8 18v-9m0-4V3m8 18v-5m0-4V3M2 14h4m4-6h4m4 8h4",
    "arrow-left": "M19 12H5m7 7-7-7 7-7",
    "land-plot": "m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Zm6-3v15m6-12v15"
  };
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5"><path d={paths[name]} /></svg>;
}

export default function UrbanLandPage() {
  const [selectedWilayaCode, setSelectedWilayaCode] = useState("");
  const [selectedCommuneCode, setSelectedCommuneCode] = useState("");
  const selectedWilaya = locations.find((wilaya) => wilaya.code === selectedWilayaCode);
  const availableCommunes = selectedWilaya?.communes ?? [];
  const [listings, setListings] = useState<PublicListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState(false);
  const requestSequence = useRef(0);

  useEffect(() => {
    let active = true;
    const requestId = ++requestSequence.current;
    setLoading(true);
    setLoadError(false);
    setListings([]);
    setHasMore(false);
    setLoadingMore(false);
    setLoadMoreError(false);
    fetchPublicListings({
      category: "urban-land",
      wilaya: selectedWilayaCode || null,
      commune: selectedCommuneCode && selectedCommuneCode !== "all" ? selectedCommuneCode : null,
      limit: 20,
      offset: 0,
    })
      .then((result) => {
        if (active && requestSequence.current === requestId) {
          setListings(result.data);
          setHasMore(result.pagination.hasMore);
        }
      })
      .catch(() => {
        if (active && requestSequence.current === requestId) setLoadError(true);
      })
      .finally(() => {
        if (active && requestSequence.current === requestId) setLoading(false);
      });
    return () => { active = false; };
  }, [selectedWilayaCode, selectedCommuneCode]);

  async function loadMoreListings() {
    if (loadingMore || !hasMore) return;
    const requestId = requestSequence.current;
    setLoadingMore(true);
    setLoadMoreError(false);
    try {
      const result = await fetchPublicListings({
        category: "urban-land",
        wilaya: selectedWilayaCode || null,
        commune: selectedCommuneCode && selectedCommuneCode !== "all" ? selectedCommuneCode : null,
        limit: 20,
        offset: listings.length,
      });
      if (requestSequence.current === requestId) {
        setListings((current) => [...current, ...result.data]);
        setHasMore(result.pagination.hasMore);
      }
    } catch {
      if (requestSequence.current === requestId) setLoadMoreError(true);
    } finally {
      if (requestSequence.current === requestId) setLoadingMore(false);
    }
  }
  return (
    <main className="min-h-screen bg-[#E3E9E3] text-[#203D31] selection:bg-[#285C49] selection:text-white">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4">
          <Link href="/" className="flex items-center gap-3" aria-label="الرواق الأبيض - الرئيسية">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand text-2xl font-bold text-white">ر</span>
            <span><span className="block text-lg font-bold text-ink">الرواق الأبيض</span><span className="block text-xs text-stone-500">للترقية العقارية</span></span>
          </Link>
          <Link href="/properties" className="rounded-lg px-4 py-2 text-sm font-semibold text-brand transition hover:bg-brand-soft">العروض العقارية</Link>
        </div>
      </header>

      <section className="bg-brand-dark text-white">
        <div className="mx-auto max-w-7xl px-5 py-12 md:py-16">
          <p className="mb-3 text-sm font-semibold text-emerald-200">الأراضي المعروضة للبيع</p>
          <h1 className="text-3xl font-bold leading-tight md:text-5xl">أراضٍ في منطقة حضرية</h1>
          <p className="mt-4 max-w-3xl text-sm leading-8 text-white/75 md:text-base">
            استكشف الأراضي الواقعة داخل النسيج العمراني، واطّلع على مواقعها ومساحاتها وأسعارها والمعلومات المعلنة عنها.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-5 py-8">
        <nav aria-label="مسار التصفح" className="mb-7 text-sm text-stone-500">
          <Link href="/" className="hover:text-brand">الرئيسية</Link><span className="mx-2">/</span>
          <Link href="/properties" className="hover:text-brand">العروض العقارية</Link><span className="mx-2">/</span>
          <span className="font-semibold text-brand">أراضٍ في منطقة حضرية</span>
        </nav>

        <section className="mb-8 rounded-2xl border border-[#C7D2C9] bg-white p-5 shadow-sm md:p-6" aria-labelledby="filters-title">
          <div className="mb-4 flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E7EFE9] text-brand"><Icon name="sliders" /></span>
            <div><h2 id="filters-title" className="font-bold">تصفية العروض</h2><p className="mt-1 text-xs text-stone-500">حدّد الولاية أولاً، ثم البلدية.</p></div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block"><span className="mb-2 block text-sm font-semibold text-[#30483D]">الولاية</span>
              <select
                value={selectedWilayaCode}
                onChange={(event) => {
                  setSelectedWilayaCode(event.target.value);
                  setSelectedCommuneCode("");
                }}
                className="min-h-12 w-full rounded-xl border border-[#C7D2C9] bg-[#F8FAF8] px-3 text-sm text-[#30483D] outline-none transition focus:border-[#527B63] focus:ring-2 focus:ring-[#527B63]/20"
              >
                <option value="">إختر الولاية</option>
                {locations.map((wilaya) => (
                  <option key={wilaya.code} value={wilaya.code}>{wilaya.name}</option>
                ))}
              </select>
            </label>
            <label className="block"><span className="mb-2 block text-sm font-semibold text-[#30483D]">البلدية</span>
              <select
                value={selectedCommuneCode}
                onChange={(event) => setSelectedCommuneCode(event.target.value)}
                disabled={!selectedWilaya}
                className="min-h-12 w-full rounded-xl border border-[#C7D2C9] bg-[#F8FAF8] px-3 text-sm text-[#30483D] outline-none transition focus:border-[#527B63] focus:ring-2 focus:ring-[#527B63]/20 disabled:cursor-not-allowed disabled:border-[#D8DFD9] disabled:bg-[#F1F4F1] disabled:text-stone-400"
              >
                <option value="">إختر البلدية</option>
                {selectedWilaya && <option value="all">كل البلديات</option>}
                {availableCommunes.map((commune) => (
                  <option key={commune.code} value={commune.code}>{commune.name}</option>
                ))}
              </select>
              <span className="mt-2 block text-xs text-stone-500">
                {selectedWilaya
                  ? `تظهر ${availableCommunes.length} بلدية تابعة لولاية ${selectedWilaya.name}.`
                  : "اختر الولاية أولاً لتظهر قائمة بلدياتها."}
              </span>
            </label>
          </div>
        </section>

        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div><h2 className="text-xl font-bold md:text-2xl">العروض المتاحة</h2><p className="mt-1 text-sm text-stone-600">العروض العقارية المنشورة والمعتمدة في قاعدة البيانات.</p></div>
          <span className="rounded-full border border-[#C7D2C9] bg-white px-3 py-1.5 text-xs font-semibold text-[#52675B]">عروض منشورة</span>
        </div>

        {loading ? <div role="status" className="max-w-2xl rounded-2xl bg-white p-8 text-center text-sm text-stone-500">جارٍ تحميل العروض المنشورة...</div>
        : loadError ? <div role="alert" className="max-w-2xl rounded-2xl border border-amber-300 bg-amber-50 p-8 text-center"><p className="font-bold text-amber-900">تعذر تحميل العروض حالياً.</p><p className="mt-2 text-sm text-amber-800">لم نعرض بيانات تجريبية بدلاً من الإعلانات الحقيقية.</p></div>
        : listings.length === 0 ? <div className="max-w-2xl rounded-2xl border border-dashed border-[#AFC2B4] bg-white/70 p-8 text-center"><p className="font-bold text-[#30483D]">لا توجد عروض منشورة مطابقة لهذا الاختيار حالياً.</p></div>
        : <>
          <div className="grid gap-4">{listings.map((listing) => <Link key={listing.listing_number} href={`/properties/urban-land/${listing.listing_number}`} className="block max-w-2xl rounded-2xl border border-[#B8C7BC] bg-[#D4DCD6] p-5 text-[#203D31] shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
          <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-semibold text-[#52675B]">{listing.category_name}</p><h3 className="mt-1 text-lg font-bold">{listing.title}</h3></div><span className="rounded-full border border-[#9BB5A2] bg-[#E9F1EA] px-3 py-1 text-xs font-bold text-[#285C49]">منشور</span></div>
          <p className="mt-3 text-xs font-bold tracking-wide text-[#52675B]">{listing.listing_number}</p>
          {listing.locality && <p className="mt-3 text-sm"><span className="font-bold">المنطقة:</span> {listing.locality}</p>}
          {(() => {
            const location = resolvePublicListingLocation(listing.wilaya_code, listing.commune_code, locations);
            return (
              <div className="mt-3 flex flex-wrap items-center gap-2 text-sm" aria-label="موقع العقار">
                <span className="inline-flex items-center gap-2 rounded-full border border-[#AFC2B4] bg-[#E9F1EA] px-3 py-1.5 font-semibold text-[#285C49]">
                  <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#3F7957]" />
                  <span>{location.wilayaName}</span>
                </span>
                {location.communeName && <span className="text-[#52675B]">– {location.communeName}</span>}
              </div>
            );
          })()}
          {(typeof listing.public_features.area_m2 === "number" || typeof listing.public_features.card_price_amount_centimes === "number") && (
            <div className="mt-4 flex flex-wrap gap-3 border-t border-[#B8C7BC] pt-3 text-sm">
              {typeof listing.public_features.area_m2 === "number" && <span><span className="font-bold">المساحة:</span> {listing.public_features.area_m2} م²</span>}
              {typeof listing.public_features.card_price_amount_centimes === "number" && <span><span className="font-bold">السعر:</span> {formatAlgerianCentimes(listing.public_features.card_price_amount_centimes)}</span>}
            </div>
          )}
          {listing.description && <p className="mt-3 line-clamp-3 text-sm leading-7 text-[#40564A]">{listing.description}</p>}
          <p className="mt-4 border-t border-[#B8C7BC] pt-3 text-sm font-bold text-[#285C49]">اضغط لعرض التفاصيل ←</p>
        </Link>)}</div>
          {hasMore && (
            <div className="mt-6 max-w-2xl text-center">
              <button
                type="button"
                onClick={loadMoreListings}
                disabled={loadingMore}
                className="rounded-xl border border-[#9BB5A2] bg-white px-6 py-3 text-sm font-bold text-[#285C49] shadow-sm transition hover:bg-[#E9F1EA] disabled:cursor-wait disabled:opacity-60"
              >
                {loadingMore ? "جارٍ تحميل المزيد..." : "عرض المزيد من العقارات"}
              </button>
              {loadMoreError && (
                <p role="alert" className="mt-3 text-sm text-amber-800">
                  تعذر تحميل بقية العروض. يمكنك المحاولة مجدداً.
                </p>
              )}
            </div>
          )}
        </>}
      </div>

      <footer className="mt-8 bg-[#1f302b] text-white"><div className="mx-auto max-w-7xl px-5 py-7"><p className="font-bold">الرواق الأبيض</p><p className="mt-1 text-xs text-white/60">للترقية العقارية — بوابتك العقارية في الجزائر</p></div></footer>
    </main>
  );
}
