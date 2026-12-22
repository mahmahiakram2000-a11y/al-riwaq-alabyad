"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import locations from "../../../data/algeria-locations.json";
import { fetchPublicListings, type PublicListing } from "../../../lib/api/public-listings-client";
import { resolvePublicListingLocation } from "../../../lib/public-listing-location-core";
import {
  PublicListingCard,
  PublicListingsFeedback,
  PublicListingsFilters,
  PublicListingsLoadMore,
  agriculturalLandCardAttributes,
} from "../../../components/properties/public-listings-ui";

export default function RuralLandPage() {
  const [selectedWilayaCode, setSelectedWilayaCode] = useState("");
  const [selectedCommuneCode, setSelectedCommuneCode] = useState("");
  const [listings, setListings] = useState<PublicListing[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState(false);
  const requestSequence = useRef(0);
  const selectedWilaya = locations.find((wilaya) => wilaya.code === selectedWilayaCode);
  const availableCommunes = selectedWilaya?.communes ?? [];

  useEffect(() => {
    let active = true;
    const requestId = ++requestSequence.current;
    setLoading(true);
    setLoadError(false);
    setListings([]);
    setTotalCount(0);
    setHasMore(false);
    setLoadingMore(false);
    setLoadMoreError(false);
    fetchPublicListings({
      category: "agricultural-land",
      wilaya: selectedWilayaCode || null,
      commune: selectedCommuneCode && selectedCommuneCode !== "all" ? selectedCommuneCode : null,
      limit: 20,
      offset: 0,
    })
      .then((result) => {
        if (active && requestSequence.current === requestId) {
          setListings(result.data);
          setTotalCount(result.pagination.total);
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
        category: "agricultural-land",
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
          <h1 className="text-3xl font-bold leading-tight md:text-5xl">أراضٍ في منطقة فلاحية</h1>
          <p className="mt-4 max-w-3xl text-sm leading-8 text-white/75 md:text-base">
            استكشف الأراضي ذات الطابع الفلاحي، واطّلع على مواقعها ومساحاتها وأسعارها والمعلومات المعلنة عنها.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-5 py-8">
        <nav aria-label="مسار التصفح" className="mb-7 text-sm text-stone-500">
          <Link href="/" className="hover:text-brand">الرئيسية</Link><span className="mx-2">/</span>
          <Link href="/properties" className="hover:text-brand">العروض العقارية</Link><span className="mx-2">/</span>
          <span className="font-semibold text-brand">أراضٍ في منطقة فلاحية</span>
        </nav>

        <PublicListingsFilters
          description="حدّد الولاية أولاً، ثم البلدية."
          filters={[
            {
              id: "wilaya",
              label: "الولاية",
              placeholder: "إختر الولاية",
              value: selectedWilayaCode,
              options: locations.map((wilaya) => ({ value: wilaya.code, label: wilaya.name })),
              onChange: (value) => {
                setSelectedWilayaCode(value);
                setSelectedCommuneCode("");
              },
            },
            {
              id: "commune",
              label: "البلدية",
              placeholder: "إختر البلدية",
              value: selectedCommuneCode,
              disabled: !selectedWilaya,
              options: [
                ...(selectedWilaya ? [{ value: "all", label: "كل البلديات" }] : []),
                ...availableCommunes.map((commune) => ({ value: commune.code, label: commune.name })),
              ],
              helperText: selectedWilaya
                ? `تظهر ${availableCommunes.length} بلدية تابعة لولاية ${selectedWilaya.name}.`
                : "اختر الولاية أولاً لتظهر قائمة بلدياتها.",
              onChange: setSelectedCommuneCode,
            },
          ]}
        />

        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div><h2 className="text-xl font-bold md:text-2xl">العروض المتاحة</h2><p className="mt-1 text-sm text-stone-600">العروض العقارية المنشورة والمعتمدة في قاعدة البيانات.</p><p className="mt-2 text-sm font-bold text-[#28563F]" aria-live="polite">عدد العروض المطابقة: {loading ? "…" : loadError ? "—" : totalCount}</p></div>
          <span className="rounded-full border border-[#C7D2C9] bg-white px-3 py-1.5 text-xs font-semibold text-[#52675B]">عروض منشورة</span>
        </div>

        <PublicListingsFeedback state={loading ? "loading" : loadError ? "error" : listings.length === 0 ? "empty" : "ready"}>
          <div className="grid gap-4">
            {listings.map((listing) => {
              const location = resolvePublicListingLocation(listing.wilaya_code, listing.commune_code, locations);
              return (
                <PublicListingCard
                  key={listing.listing_number}
                  listing={listing}
                  href={`/properties/rural-land/${listing.listing_number}`}
                  wilayaName={location.wilayaName}
                  communeName={location.communeName}
                  attributes={agriculturalLandCardAttributes(listing)}
                />
              );
            })}
          </div>
          {hasMore ? <PublicListingsLoadMore onClick={loadMoreListings} loading={loadingMore} error={loadMoreError} /> : null}
        </PublicListingsFeedback>
      </div>

      <footer className="mt-8 bg-[#1f302b] text-white"><div className="mx-auto max-w-7xl px-5 py-7"><p className="font-bold">الرواق الأبيض</p><p className="mt-1 text-xs text-white/60">للترقية العقارية — بوابتك العقارية في الجزائر</p></div></footer>
    </main>
  );
}
