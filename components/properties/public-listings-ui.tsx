"use client";

import Link from "next/link";
import * as React from "react";
import type { ReactNode } from "react";
import type { PublicListing } from "../../lib/api/public-listings-client";
import { formatAlgerianCentimes } from "../../lib/format-algerian-centimes";

export interface PublicListingFilterOption {
  value: string;
  label: string;
}

export interface PublicListingFilterConfig {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  options: PublicListingFilterOption[];
  disabled?: boolean;
  helperText?: string;
  onChange: (value: string) => void;
}

export function PublicListingsFilters({
  title = "تصفية العروض",
  description,
  filters,
}: {
  title?: string;
  description?: string;
  filters: PublicListingFilterConfig[];
}) {
  return (
    <section className="mb-8 rounded-2xl border border-[#C7D2C9] bg-white p-5 shadow-sm md:p-6" aria-label={title}>
      <div className="mb-4">
        <h2 className="font-bold">{title}</h2>
        {description ? <p className="mt-1 text-xs text-stone-500">{description}</p> : null}
      </div>
      <div className={`grid gap-4 sm:grid-cols-2 ${filters.length > 2 ? "lg:grid-cols-3" : ""}`}>
        {filters.map((filter) => (
          <label className="block" key={filter.id}>
            <span className="mb-2 block text-sm font-semibold text-[#30483D]">{filter.label}</span>
            <select
              value={filter.value}
              onChange={(event) => filter.onChange(event.target.value)}
              disabled={filter.disabled}
              className="min-h-12 w-full rounded-xl border border-[#C7D2C9] bg-[#F8FAF8] px-3 text-sm text-[#30483D] outline-none transition focus:border-[#527B63] focus:ring-2 focus:ring-[#527B63]/20 disabled:cursor-not-allowed disabled:border-[#D8DFD9] disabled:bg-[#F1F4F1] disabled:text-stone-400"
            >
              <option value="">{filter.placeholder}</option>
              {filter.options.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
            {filter.helperText ? <span className="mt-2 block text-xs text-stone-500">{filter.helperText}</span> : null}
          </label>
        ))}
      </div>
    </section>
  );
}

export function PublicListingCard({
  listing,
  href,
  wilayaName,
  communeName,
  attributes = [],
}: {
  listing: PublicListing;
  href: string;
  wilayaName?: string | null;
  communeName?: string | null;
  attributes?: { label: string; value: ReactNode }[];
}) {
  const groupTheme =
    listing.group_name.includes("الأراضي")
      ? { border: "border-[#326B50]", accent: "bg-[#326B50]", soft: "bg-[#E8F0EA]", text: "text-[#28563F]", divider: "border-[#C5D5C9]" }
      : listing.group_name.includes("المباني")
        ? { border: "border-[#B96C47]", accent: "bg-[#B96C47]", soft: "bg-[#F6ECE7]", text: "text-[#8D4E32]", divider: "border-[#E5CFC4]" }
        : listing.group_name.includes("المشاريع")
          ? { border: "border-[#426A91]", accent: "bg-[#426A91]", soft: "bg-[#EAF0F6]", text: "text-[#365979]", divider: "border-[#CCD8E4]" }
          : listing.group_name.includes("الكراء")
            ? { border: "border-[#A98536]", accent: "bg-[#A98536]", soft: "bg-[#F5F0E4]", text: "text-[#806427]", divider: "border-[#E4D9BB]" }
            : { border: "border-[#765878]", accent: "bg-[#765878]", soft: "bg-[#F1ECF2]", text: "text-[#654B67]", divider: "border-[#D9CBDC]" };

  return (
    <Link
      href={href}
      className={`group block w-full rounded-2xl border-r-4 ${groupTheme.border} border-y border-l border-y-stone-200 border-l-stone-200 bg-white p-5 text-[#203D31] shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 md:p-6`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${groupTheme.soft} ${groupTheme.text}`}>{listing.category_name}</p>
          <h3 className="mt-2 text-lg font-bold leading-8 text-[#203D31]">{listing.title}</h3>
        </div>
        <span className={`inline-flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${groupTheme.soft} ${groupTheme.text}`}>
          <span aria-hidden="true" className={`h-2 w-2 rounded-full ${groupTheme.accent}`} />
          متاح
        </span>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold tracking-wide text-stone-500">{listing.listing_number}</p>
        {wilayaName ? <p className="text-sm font-semibold text-[#52675B]">{wilayaName}{communeName ? ` – ${communeName}` : ""}</p> : null}
      </div>
      {listing.locality ? <p className="mt-2 text-sm text-stone-600"><span className="font-bold">المنطقة:</span> {listing.locality}</p> : null}
      {attributes.length > 0 ? (
        <div className={`mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t ${groupTheme.divider} pt-4 text-sm text-[#40564A]`}>
          {attributes.map((attribute) => (
            <span key={attribute.label}><span className="font-bold text-[#203D31]">{attribute.label}:</span> {attribute.value}</span>
          ))}
        </div>
      ) : null}
      {listing.description ? <p className="mt-3 line-clamp-2 text-sm leading-7 text-stone-600">{listing.description}</p> : null}
      <p className={`mt-4 border-t ${groupTheme.divider} pt-3 text-sm font-bold ${groupTheme.text}`}>اضغط لعرض التفاصيل والصور ←</p>
    </Link>
  );
}

export function PublicListingsFeedback({
  state,
  children,
}: {
  state: "loading" | "error" | "empty" | "ready";
  children?: ReactNode;
}) {
  if (state === "loading") {
    return <div role="status" className="max-w-2xl rounded-2xl bg-white p-8 text-center text-sm text-stone-500">جارٍ تحميل العروض المنشورة...</div>;
  }
  if (state === "error") {
    return (
      <div role="alert" className="max-w-2xl rounded-2xl border border-amber-300 bg-amber-50 p-8 text-center">
        <p className="font-bold text-amber-900">تعذر تحميل العروض حالياً.</p>
        <p className="mt-2 text-sm text-amber-800">لم نعرض بيانات تجريبية بدلاً من الإعلانات الحقيقية.</p>
      </div>
    );
  }
  if (state === "empty") {
    return <div className="max-w-2xl rounded-2xl border border-dashed border-[#AFC2B4] bg-white/70 p-8 text-center"><p className="font-bold text-[#30483D]">لا توجد عروض منشورة مطابقة لهذا الاختيار حالياً.</p></div>;
  }
  return <>{children}</>;
}

export function PublicListingsLoadMore({
  onClick,
  loading,
  error,
  label = "عرض المزيد من العقارات",
}: {
  onClick: () => void;
  loading: boolean;
  error: boolean;
  label?: string;
}) {
  return (
    <div className="mt-6 max-w-2xl text-center">
      <button
        type="button"
        onClick={onClick}
        disabled={loading}
        className="rounded-xl border border-[#9BB5A2] bg-white px-6 py-3 text-sm font-bold text-[#285C49] shadow-sm transition hover:bg-[#E9F1EA] disabled:cursor-wait disabled:opacity-60"
      >
        {loading ? "جارٍ تحميل المزيد..." : label}
      </button>
      {error ? <p role="alert" className="mt-3 text-sm text-amber-800">تعذر تحميل بقية العروض. يمكنك المحاولة مجدداً.</p> : null}
    </div>
  );
}

export function urbanLandCardAttributes(listing: PublicListing): { label: string; value: ReactNode }[] {
  const attributes: { label: string; value: ReactNode }[] = [];
  const area = listing.public_features.area_m2;
  if (typeof area === "number" && Number.isFinite(area) && area > 0) {
    attributes.push({ label: "المساحة", value: `${area} م²` });
  }
  const price = listing.public_features.card_price_amount_centimes;
  if (typeof price === "number" && Number.isSafeInteger(price) && price > 0) {
    attributes.push({ label: "السعر", value: formatAlgerianCentimes(price) });
  }
  return attributes;
}

/** Card summary for agricultural land; no urban frontage field is assumed. */
export function agriculturalLandCardAttributes(listing: PublicListing): { label: string; value: ReactNode }[] {
  const attributes: { label: string; value: ReactNode }[] = [];
  const area = listing.public_features.area_m2;
  if (typeof area === "number" && Number.isFinite(area) && area > 0) {
    attributes.push({ label: "المساحة", value: `${area} م²` });
  }
  const price = listing.public_features.card_price_amount_centimes;
  if (typeof price === "number" && Number.isSafeInteger(price) && price > 0) {
    attributes.push({ label: "السعر", value: formatAlgerianCentimes(price) });
  }
  return attributes;
}

export function apartmentCardAttributes(listing: PublicListing): { label: string; value: ReactNode }[] {
  const attributes: { label: string; value: ReactNode }[] = [];
  const features = listing.public_features as unknown as Record<string, unknown>;
  const area = features.area_m2;
  const rooms = features.room_count;
  const floor = features.floor_number;
  const price = features.card_price_amount_centimes;
  if (typeof area === "number" && Number.isFinite(area) && area > 0) {
    attributes.push({ label: "المساحة", value: `${area} م²` });
  }
  if (typeof rooms === "number" && Number.isSafeInteger(rooms) && rooms > 0) {
    attributes.push({ label: "الغرف", value: String(rooms) });
  }
  if (typeof floor === "number" && Number.isSafeInteger(floor) && floor >= 0) {
    attributes.push({ label: "الطابق", value: floor === 0 ? "أرضي" : String(floor) });
  }
  if (typeof price === "number" && Number.isSafeInteger(price) && price > 0) {
    attributes.push({ label: "السعر", value: formatAlgerianCentimes(price) });
  }
  return attributes;
}
