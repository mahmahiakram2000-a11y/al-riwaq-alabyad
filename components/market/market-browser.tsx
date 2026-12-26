"use client";

import { useMemo, useState } from "react";
import algeriaLocations from "@/data/algeria-locations.json";
import { marketItems } from "@/data/mock/market-items";
import { CONDITION_LABELS, MARKET_CATEGORIES } from "@/types/market";
import type { MarketCategory, ProductCondition } from "@/types/market";
import { getMarketTypes } from "@/data/market/taxonomy";
import { MarketCard } from "@/components/market/market-card";

export function MarketBrowser({ initialCategory = "" }: { initialCategory?: string }) {
  const [keyword, setKeyword] = useState("");
  const [category, setCategory] = useState(initialCategory);\n  const [taxonomyType, setTaxonomyType] = useState("");\n  const [taxonomyItem, setTaxonomyItem] = useState("");
  const [condition, setCondition] = useState("");
  const [transaction, setTransaction] = useState("");
  const [wilaya, setWilaya] = useState("");
  const [commune, setCommune] = useState("");
  const [priceUnit, setPriceUnit] = useState("");
  const [minimumPrice, setMinimumPrice] = useState("");
  const [maximumPrice, setMaximumPrice] = useState("");
  const [sort, setSort] = useState("newest");

  const selectedWilaya = algeriaLocations.find((item) => item.code === wilaya);\n  const taxonomyTypes = category ? getMarketTypes(category as MarketCategory) : [];\n  const taxonomyItems = taxonomyTypes.find((item) => item.id === taxonomyType)?.items ?? [];
  const results = useMemo(() => {
    const normalizedKeyword = keyword.trim().toLocaleLowerCase("ar");
    const filtered = marketItems.filter((item) => {
      const matchesKeyword = !normalizedKeyword || [item.title, item.brand ?? "", item.description, ...item.specifications.map((spec) => spec.value)]
        .join(" ").toLocaleLowerCase("ar").includes(normalizedKeyword);
      return matchesKeyword
        && (!category || item.category === category)\n        && (!taxonomyType || item.taxonomyTypeId === taxonomyType)\n        && (!taxonomyItem || item.taxonomyItemId === taxonomyItem)
        && (!condition || item.condition === condition)
        && (!transaction || item.transactionType === transaction)
        && (!wilaya || item.location.wilayaCode === wilaya)
        && (!commune || item.location.commune === commune)
        && (!priceUnit || item.priceUnit === priceUnit)
        && (!minimumPrice || (priceUnit && item.price >= Number(minimumPrice)))
        && (!maximumPrice || (priceUnit && item.price <= Number(maximumPrice)));
    });
    return filtered.sort((a, b) => {
      if (priceUnit && sort === "price-low") return a.price - b.price;
      if (priceUnit && sort === "price-high") return b.price - a.price;
      return b.publishedAt.localeCompare(a.publishedAt);
    });
  }, [keyword, category, taxonomyType, taxonomyItem, condition, transaction, wilaya, commune, priceUnit, minimumPrice, maximumPrice, sort]);

  const resetFilters = () => {
    setKeyword(""); setCategory(""); setTaxonomyType(""); setTaxonomyItem(""); setCondition(""); setTransaction("");
    setWilaya(""); setCommune(""); setPriceUnit(""); setMinimumPrice(""); setMaximumPrice(""); setSort("newest");
  };

  return (
    <div className="space-y-7">
      <section className="rounded-2xl border-2 border-[#C7D8CD] bg-white p-5 shadow-[0_10px_28px_rgba(27,63,48,.08)] md:p-6" aria-label="البحث وتصفية المنتجات">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <label className="block md:col-span-2"><span className="mb-2 block text-sm font-extrabold text-[#30483D]">ابحث عن منتج أو علامة تجارية</span><input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="مثال: إسمنت، مضخة، حديد..." className="min-h-12 w-full rounded-xl border border-[#BFCFC4] bg-[#F8FAF8] px-4 text-sm outline-none focus:border-[#347454] focus:ring-2 focus:ring-[#347454]/15" /></label>
          <label className="block"><span className="mb-2 block text-sm font-extrabold text-[#30483D]">القسم</span><select value={category} onChange={(event) => { const nextCategory = event.target.value; setCategory(nextCategory); setTaxonomyType(""); setTaxonomyItem(""); if (nextCategory && nextCategory !== "tools") setTransaction(""); }} className="min-h-12 w-full rounded-xl border border-[#BFCFC4] bg-[#F8FAF8] px-3 text-sm"><option value="">كل الأقسام</option>{MARKET_CATEGORIES.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>{taxonomyTypes.length ? <><label className="block"><span className="mb-2 block text-sm font-extrabold text-[#30483D]">النوع</span><select value={taxonomyType} onChange={(event) => { setTaxonomyType(event.target.value); setTaxonomyItem(""); }} className="min-h-12 w-full rounded-xl border border-[#BFCFC4] bg-[#F8FAF8] px-3 text-sm"><option value="">كل الأنواع</option>{taxonomyTypes.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label><label className="block"><span className="mb-2 block text-sm font-extrabold text-[#30483D]">الصنف</span><select value={taxonomyItem} onChange={(event) => setTaxonomyItem(event.target.value)} disabled={!taxonomyType} className="min-h-12 w-full rounded-xl border border-[#BFCFC4] bg-[#F8FAF8] px-3 text-sm disabled:bg-[#EEF2EF]"><option value="">كل الأصناف</option>{taxonomyItems.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label></> : null}
          <label className="block"><span className="mb-2 block text-sm font-extrabold text-[#30483D]">نوع المعاملة</span><select value={transaction} onChange={(event) => setTransaction(event.target.value)} className="min-h-12 w-full rounded-xl border border-[#BFCFC4] bg-[#F8FAF8] px-3 text-sm"><option value="">بيع وكراء</option><option value="sale">للبيع</option><option value="rent" disabled={Boolean(category) && category !== "tools"}>للكراء</option></select></label>
          <label className="block"><span className="mb-2 block text-sm font-extrabold text-[#30483D]">حالة المنتج</span><select value={condition} onChange={(event) => setCondition(event.target.value)} className="min-h-12 w-full rounded-xl border border-[#BFCFC4] bg-[#F8FAF8] px-3 text-sm"><option value="">كل الحالات</option>{(Object.entries(CONDITION_LABELS) as [ProductCondition,string][]).map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <label className="block"><span className="mb-2 block text-sm font-extrabold text-[#30483D]">الولاية</span><select value={wilaya} onChange={(event) => { setWilaya(event.target.value); setCommune(""); }} className="min-h-12 w-full rounded-xl border border-[#BFCFC4] bg-[#F8FAF8] px-3 text-sm"><option value="">كل الولايات</option>{algeriaLocations.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}</select></label>
          <label className="block"><span className="mb-2 block text-sm font-extrabold text-[#30483D]">البلدية</span><select value={commune} onChange={(event) => setCommune(event.target.value)} disabled={!selectedWilaya} className="min-h-12 w-full rounded-xl border border-[#BFCFC4] bg-[#F8FAF8] px-3 text-sm disabled:cursor-not-allowed disabled:bg-[#EEF2EF]"><option value="">{selectedWilaya ? "كل بلديات الولاية" : "اختر الولاية أولاً"}</option>{selectedWilaya?.communes.map((item) => <option key={item.code} value={item.name}>{item.name}</option>)}</select></label>
          <div className="space-y-3">
            <label className="block"><span className="mb-2 block text-sm font-extrabold text-[#30483D]">وحدة السعر للمقارنة</span><select value={priceUnit} onChange={(event) => { setPriceUnit(event.target.value); setMinimumPrice(""); setMaximumPrice(""); }} className="min-h-12 w-full rounded-xl border border-[#BFCFC4] bg-[#F8FAF8] px-3 text-sm"><option value="">كل الوحدات</option>{Array.from(new Set(marketItems.map((item) => item.priceUnit))).map((unit) => <option key={unit}>{unit}</option>)}</select></label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block"><span className="mb-2 block text-sm font-extrabold text-[#30483D]">أقل سعر (دج)</span><input type="number" min="0" disabled={!priceUnit} value={minimumPrice} onChange={(event) => setMinimumPrice(event.target.value)} className="min-h-12 w-full rounded-xl border border-[#BFCFC4] bg-[#F8FAF8] px-3 text-sm disabled:bg-[#EEF2EF]" /></label>
              <label className="block"><span className="mb-2 block text-sm font-extrabold text-[#30483D]">أعلى سعر (دج)</span><input type="number" min="0" disabled={!priceUnit} value={maximumPrice} onChange={(event) => setMaximumPrice(event.target.value)} className="min-h-12 w-full rounded-xl border border-[#BFCFC4] bg-[#F8FAF8] px-3 text-sm disabled:bg-[#EEF2EF]" /></label>
            </div>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E4ECE6] pt-4">
          <p className="text-sm font-black text-[#24523C]">النتائج المطابقة: <span className="tabular-nums">{results.length}</span></p>
          <div className="flex flex-wrap items-center gap-2"><label className="flex items-center gap-2 text-xs font-bold text-[#53695B]">الترتيب<select value={sort} onChange={(event) => setSort(event.target.value)} className="min-h-10 rounded-lg border border-[#C5D4C9] bg-[#F8FAF8] px-2 text-xs"><option value="newest">الأحدث</option><option value="price-low" disabled={!priceUnit}>الأقل سعراً</option><option value="price-high" disabled={!priceUnit}>الأعلى سعراً</option></select></label><button type="button" onClick={resetFilters} className="min-h-10 rounded-lg border border-[#B9CBBE] px-4 text-xs font-extrabold text-[#315C45] transition hover:bg-[#EEF5F0]">إعادة ضبط الفلاتر</button></div>
        </div>
      </section>
      {results.length ? <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{results.map((item) => <MarketCard key={item.id} item={item} />)}</section> : <div className="rounded-2xl border-2 border-dashed border-[#BFCFC4] bg-white px-6 py-14 text-center"><h2 className="text-lg font-black text-[#244B37]">لا توجد منتجات مطابقة</h2><p className="mt-2 text-sm leading-7 text-[#65786D]">جرّب تغيير خيارات البحث أو إعادة ضبط الفلاتر لعرض جميع المنتجات التجريبية.</p><button type="button" onClick={resetFilters} className="mt-5 rounded-xl bg-[#1E5B43] px-5 py-3 text-sm font-extrabold text-white hover:bg-[#174633]">عرض جميع المنتجات</button></div>}
      <p className="text-center text-xs leading-6 text-[#75847A]">المنتجات الظاهرة بيانات تجريبية لأغراض معاينة الواجهة، وليست عروضاً حقيقية أو متاحة للبيع.</p>
    </div>
  );
}
