"use client";

import { SiteBreadcrumb } from "@/components/site-breadcrumb";

import { useEffect, useRef, useState } from "react";
import { fetchPublicListings, type PublicListing } from "../../../lib/api/public-listings-client";
import locations from "../../../data/algeria-locations.json";
import { resolvePublicListingLocation } from "../../../lib/public-listing-location-core";
import {
  PublicListingCard,
  PublicListingsFeedback,
  PublicListingsFilters,
  PublicListingsLoadMore,
  urbanLandCardAttributes,
} from "../../../components/properties/public-listings-ui";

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
  const [totalCount, setTotalCount] = useState(0);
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
    setTotalCount(0);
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
    <main className="page-surface page-surface--properties min-h-screen text-[#F4F8F5] selection:bg-[#9BC8AE] selection:text-[#102D22]">
      <section className="bg-brand-dark text-white">
        <div className="mx-auto max-w-7xl px-5 py-12 md:py-16">
          <p className="mb-3 text-sm font-semibold text-emerald-200">الأراضي المعروضة للبيع</p>
          <h1 className="text-3xl font-bold leading-tight md:text-5xl">أراضٍ في منطقة حضرية</h1>
          <p className="mt-4 max-w-3xl text-sm leading-8 text-white/75 md:text-base">
            استكشف الأراضي الواقعة داخل النسيج العمراني، واطّلع على مواقعها ومساحاتها وأسعارها والمعلومات المعلنة عنها.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-5 py-8 text-[#F4F8F5]">
        <SiteBreadcrumb ariaLabel="مسار التصفح" separator="←" className="site-page-breadcrumb mb-7" items={[{ label: "الرواق الأبيض", href: "/" }, { label: "العروض العقارية", href: "/properties" }, { label: "أراضٍ في منطقة حضرية" }]} />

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
          <div><h2 className="text-xl font-bold md:text-2xl">العروض المتاحة</h2><p className="mt-1 text-sm text-[#D2E0D7]">العروض العقارية المنشورة والمعتمدة في قاعدة البيانات.</p><p className="mt-2 text-sm font-bold text-[#C7E6D3]" aria-live="polite">عدد العروض المطابقة: {loading ? "…" : loadError ? "—" : totalCount}</p></div>
          <span className="rounded-full border border-[#648776] bg-[#173D2E] px-3 py-1.5 text-xs font-semibold text-[#E4F0E8]">عروض منشورة</span>
        </div>

        <PublicListingsFeedback state={loading ? "loading" : loadError ? "error" : listings.length === 0 ? "empty" : "ready"}>
          <div className="grid gap-4">
            {listings.map((listing) => {
              const location = resolvePublicListingLocation(listing.wilaya_code, listing.commune_code, locations);
              return (
                <PublicListingCard
                  key={listing.listing_number}
                  listing={listing}
                  href={`/properties/urban-land/${listing.listing_number}`}
                  wilayaName={location.wilayaName}
                  communeName={location.communeName}
                  attributes={urbanLandCardAttributes(listing)}
                />
              );
            })}
          </div>
          {hasMore ? (
            <PublicListingsLoadMore
              onClick={loadMoreListings}
              loading={loadingMore}
              error={loadMoreError}
            />
          ) : null}
        </PublicListingsFeedback>
      </div>

      </main>
  );
}
