"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import algeriaLocations from "@/data/algeria-locations.json";
import { MARKET_CATEGORIES, SELLER_LABELS } from "@/types/market";
import { getMarketTypes, getMarketType, getMarketItem } from "@/data/market/taxonomy";
import type { MarketCategory, ProductCondition, SellerType, TransactionType } from "@/types/market";
import { validateMarketDraft } from "@/lib/market/listing-validation";
import { getMarketSpecificationFields } from "@/data/market/specification-fields";

type PreviewImage = { file: File; url: string };

export function MarketPublishForm() {
  const [category, setCategory] = useState<MarketCategory>("basic-materials");
  const [taxonomyType, setTaxonomyType] = useState("");
  const [taxonomyItem, setTaxonomyItem] = useState("");
  const [condition, setCondition] = useState<ProductCondition>("new");
  const [transaction, setTransaction] = useState<TransactionType>("sale");
  const [sellerType, setSellerType] = useState<SellerType>("retailer");
  const [wilaya, setWilaya] = useState("");
  const [commune, setCommune] = useState("");
  const [locality, setLocality] = useState("");
  const [title, setTitle] = useState("");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [price, setPrice] = useState("");
  const [priceUnit, setPriceUnit] = useState("للوحدة");
  const [quantity, setQuantity] = useState("");
  const [minimumOrder, setMinimumOrder] = useState("");
  const [description, setDescription] = useState("");
  const [specifications, setSpecifications] = useState<Record<string, string>>({});
  const [delivery, setDelivery] = useState(true);
  const [deliveryCost, setDeliveryCost] = useState("");
  const [deliveryScope, setDeliveryScope] = useState("");
  const [deposit, setDeposit] = useState("");
  const [negotiable, setNegotiable] = useState(true);
  const [images, setImages] = useState<PreviewImage[]>([]);
  const [replaceTarget, setReplaceTarget] = useState<number | null>(null);
  const [preview, setPreview] = useState(false);
  const [notice, setNotice] = useState("");
  const urls = useRef(new Set<string>());
  const fileInput = useRef<HTMLInputElement>(null);
  const selectedWilaya = algeriaLocations.find((item) => item.code === wilaya);
  const taxonomyTypes = getMarketTypes(category);
  const taxonomyItems = taxonomyTypes.find((item) => item.id === taxonomyType)?.items ?? [];
  const selectedType = getMarketType(category, taxonomyType);
  const selectedItem = getMarketItem(category, taxonomyType, taxonomyItem);
  const specificationFields = getMarketSpecificationFields(taxonomyType);
  const canRentSelectedType = category === "tools" && selectedType?.rentable === true;
  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

  useEffect(() => () => { urls.current.forEach((url) => URL.revokeObjectURL(url)); urls.current.clear(); }, []);

  const handleCategory = (value: MarketCategory) => {
    setCategory(value);
    setTaxonomyType("");
    setTaxonomyItem("");
    setSpecifications({});
    if (value !== "tools") { setTransaction("sale"); setPriceUnit("للوحدة"); setDeposit(""); }
  };

  const addFiles = (fileList: FileList | null) => {
    if (!fileList) return;
    const incoming = Array.from(fileList);
    if (replaceTarget !== null) {
      const file = incoming[0];
      const index = replaceTarget;
      setReplaceTarget(null);
      if (!file) return;
      if (!allowedTypes.includes(file.type) || file.size > 5 * 1024 * 1024) {
        setNotice("الصورة غير مقبولة. استخدم JPG أو PNG أو WEBP بحجم لا يتجاوز 5 ميغابايت."); return;
      }
      const old = images[index];
      if (!old) return;
      URL.revokeObjectURL(old.url); urls.current.delete(old.url);
      const url = URL.createObjectURL(file); urls.current.add(url);
      setImages((current) => current.map((image, i) => i === index ? { file, url } : image));
      setNotice(""); return;
    }
    const remaining = 5 - images.length;
    if (remaining <= 0) { setNotice("يمكن إرفاق خمس صور كحد أقصى."); return; }
    const accepted: PreviewImage[] = [];
    for (const file of incoming) {
      if (accepted.length >= remaining) break;
      if (!allowedTypes.includes(file.type) || file.size > 5 * 1024 * 1024) continue;
      const url = URL.createObjectURL(file); urls.current.add(url); accepted.push({ file, url });
    }
    setImages((current) => [...current, ...accepted]);
    setNotice(accepted.length < incoming.length ? "تم تجاهل بعض الملفات: الصيغ المسموحة JPG وPNG وWEBP، وبحد أقصى 5 ميغابايت للصورة وخمس صور للإعلان." : "");
  };

  const removeImage = (index: number) => {
    const target = images[index];
    if (target) { URL.revokeObjectURL(target.url); urls.current.delete(target.url); }
    setImages((current) => current.filter((_, i) => i !== index));
  };

  const moveImage = (index: number, direction: -1 | 1) => {
    const next = index + direction;
    if (next < 0 || next >= images.length) return;
    setImages((current) => {
      const copy = [...current]; [copy[index], copy[next]] = [copy[next], copy[index]]; return copy;
    });
  };

  const submitPreview = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPreview(false);

    if (taxonomyTypes.length > 0 && (!taxonomyType || !taxonomyItem)) {
      setNotice("يرجى تحديد نوع المنتج وصنفه ضمن القسم المختار.");
      return;
    }

    const validationError = validateMarketDraft({
      category,
      transaction,
      price,
      quantity,
      minimumOrder,
      delivery,
      deliveryCost,
      rentable: canRentSelectedType,
    });
    if (validationError) {
      setNotice(validationError);
      return;
    }

    setPreview(true);
    setNotice("هذه معاينة محلية فقط؛ لم يتم إرسال الإعلان أو حفظه أو رفع الصور إلى الخادم.");
  };

  const units = transaction === "rent" ? ["لليوم", "للأسبوع"] : ["للوحدة", "للكيس", "للقنطار", "للطن", "للمتر المربع", "للمتر الطولي", "للمتر المكعب", "للبالتة", "للدفعة"];

  return (
    <form onSubmit={submitPreview} className="space-y-7">
      <section className="rounded-2xl border-2 border-[#C8D8CD] bg-white p-5 shadow-sm md:p-7">
        <h2 className="text-lg font-black text-[#214632]">1. تصنيف الإعلان</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <label className="block"><span className="mb-2 block text-sm font-extrabold">القسم الرئيسي</span><select value={category} onChange={(e) => handleCategory(e.target.value as MarketCategory)} className="min-h-12 w-full rounded-xl border border-[#BFCFC4] bg-[#F8FAF8] px-3 text-sm">{MARKET_CATEGORIES.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>{taxonomyTypes.length ? <><label className="block"><span className="mb-2 block text-sm font-extrabold">نوع المنتج</span><select required value={taxonomyType} onChange={(e) => { const nextType = e.target.value; setTaxonomyType(nextType); setTaxonomyItem(""); setSpecifications({}); if (transaction === "rent" && getMarketType(category, nextType)?.rentable !== true) { setTransaction("sale"); setPriceUnit("للوحدة"); setDeposit(""); } }} className="min-h-12 w-full rounded-xl border border-[#BFCFC4] bg-[#F8FAF8] px-3 text-sm"><option value="">اختر النوع</option>{taxonomyTypes.map((item) => <option key={item.id} value={item.id}>{item.title} — {item.french}</option>)}</select></label><label className="block"><span className="mb-2 block text-sm font-extrabold">صنف المنتج</span><select required disabled={!taxonomyType} value={taxonomyItem} onChange={(e) => { setTaxonomyItem(e.target.value); setSpecifications({}); }} className="min-h-12 w-full rounded-xl border border-[#BFCFC4] bg-[#F8FAF8] px-3 text-sm disabled:bg-[#EEF2EF]"><option value="">اختر الصنف</option>{taxonomyItems.map((item) => <option key={item.id} value={item.id}>{item.title}{item.french ? ` — ${item.french}` : ""}</option>)}</select></label></> : null}
          <label className="block"><span className="mb-2 block text-sm font-extrabold">نوع المعاملة</span><select value={transaction} onChange={(e) => { setTransaction(e.target.value as TransactionType); setPriceUnit(e.target.value === "rent" ? "لليوم" : "للوحدة"); }} disabled={!canRentSelectedType} className="min-h-12 w-full rounded-xl border border-[#BFCFC4] bg-[#F8FAF8] px-3 text-sm disabled:bg-[#EEF2EF]"><option value="sale">للبيع</option>{canRentSelectedType ? <option value="rent">للكراء</option> : null}</select><span className="mt-1 block text-xs text-[#78867C]">{canRentSelectedType ? "يمكن بيع أو كراء هذا النوع من الأدوات." : "الكراء غير متاح لهذا النوع؛ يمكن عرضه للبيع فقط."}</span></label>
          <label className="block"><span className="mb-2 block text-sm font-extrabold">حالة المنتج</span><select value={condition} onChange={(e) => setCondition(e.target.value as ProductCondition)} className="min-h-12 w-full rounded-xl border border-[#BFCFC4] bg-[#F8FAF8] px-3 text-sm"><option value="new">جديد</option><option value="used">مستعمل</option><option value="surplus">فائض ورشة</option></select></label>
          <label className="block"><span className="mb-2 block text-sm font-extrabold">نوع البائع</span><select value={sellerType} onChange={(e) => setSellerType(e.target.value as SellerType)} className="min-h-12 w-full rounded-xl border border-[#BFCFC4] bg-[#F8FAF8] px-3 text-sm">{Object.entries(SELLER_LABELS).map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        </div>
      </section>

      <section className="rounded-2xl border-2 border-[#C8D8CD] bg-white p-5 shadow-sm md:p-7">
        <h2 className="text-lg font-black text-[#214632]">2. معلومات المنتج والسعر</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <label className="block md:col-span-2"><span className="mb-2 block text-sm font-extrabold">اسم المنتج أو العتاد</span><input required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="اكتب اسماً واضحاً للمنتج" className="min-h-12 w-full rounded-xl border border-[#BFCFC4] bg-[#F8FAF8] px-4 text-sm" /></label>
          <label className="block"><span className="mb-2 block text-sm font-extrabold">العلامة التجارية</span><input maxLength={80} value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="اختياري" className="min-h-12 w-full rounded-xl border border-[#BFCFC4] bg-[#F8FAF8] px-4 text-sm" /></label>
          <label className="block"><span className="mb-2 block text-sm font-extrabold">الطراز أو المرجع</span><input maxLength={80} value={model} onChange={(e) => setModel(e.target.value)} placeholder="إن وجد" className="min-h-12 w-full rounded-xl border border-[#BFCFC4] bg-[#F8FAF8] px-4 text-sm" /></label>
          <label className="block"><span className="mb-2 block text-sm font-extrabold">{transaction === "rent" ? "سعر الكراء" : "السعر"} (دج)</span><input type="number" min="0" required value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0" className="min-h-12 w-full rounded-xl border border-[#BFCFC4] bg-[#F8FAF8] px-4 text-sm" /></label>
          <label className="block"><span className="mb-2 block text-sm font-extrabold">وحدة السعر</span><select value={priceUnit} onChange={(e) => setPriceUnit(e.target.value)} className="min-h-12 w-full rounded-xl border border-[#BFCFC4] bg-[#F8FAF8] px-3 text-sm">{units.map((unit) => <option key={unit}>{unit}</option>)}</select></label>
          <label className="block"><span className="mb-2 block text-sm font-extrabold">الكمية المتاحة</span><input type="number" min="0" value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="اختياري" className="min-h-12 w-full rounded-xl border border-[#BFCFC4] bg-[#F8FAF8] px-4 text-sm" /></label>
          <label className="block"><span className="mb-2 block text-sm font-extrabold">الحد الأدنى للطلب</span><input type="number" min="1" value={minimumOrder} onChange={(e) => setMinimumOrder(e.target.value)} placeholder="إن وجد" className="min-h-12 w-full rounded-xl border border-[#BFCFC4] bg-[#F8FAF8] px-4 text-sm" /></label>
          {transaction === "rent" ? <label className="block md:col-span-2"><span className="mb-2 block text-sm font-extrabold">التأمين أو الرهن (إن وجد)</span><input value={deposit} onChange={(e) => setDeposit(e.target.value)} maxLength={120} placeholder="مثال: يحدد عند الاستلام أو حسب الاتفاق" className="min-h-12 w-full rounded-xl border border-[#BFCFC4] bg-[#F8FAF8] px-4 text-sm" /></label> : null}
        </div>
        <label className="mt-4 flex items-center gap-3 text-sm font-bold"><input type="checkbox" checked={negotiable} onChange={(e) => setNegotiable(e.target.checked)} className="h-4 w-4 accent-[#23664D]" />السعر قابل للتفاوض</label>
      </section>

      <section className="rounded-2xl border-2 border-[#C8D8CD] bg-white p-5 shadow-sm md:p-7">
        <h2 className="text-lg font-black text-[#214632]">3. الموقع والتوصيل</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <label className="block"><span className="mb-2 block text-sm font-extrabold">الولاية</span><select required value={wilaya} onChange={(e) => { setWilaya(e.target.value); setCommune(""); }} className="min-h-12 w-full rounded-xl border border-[#BFCFC4] bg-[#F8FAF8] px-3 text-sm"><option value="">اختر الولاية</option>{algeriaLocations.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}</select></label>
          <label className="block"><span className="mb-2 block text-sm font-extrabold">البلدية</span><select required disabled={!selectedWilaya} value={commune} onChange={(e) => setCommune(e.target.value)} className="min-h-12 w-full rounded-xl border border-[#BFCFC4] bg-[#F8FAF8] px-3 text-sm disabled:bg-[#EEF2EF]"><option value="">اختر البلدية</option>{selectedWilaya?.communes.map((item) => <option key={item.code} value={item.name}>{item.name}</option>)}</select></label>
          <label className="block md:col-span-2"><span className="mb-2 block text-sm font-extrabold">المنطقة أو العنوان التقريبي</span><input maxLength={120} value={locality} onChange={(e) => setLocality(e.target.value)} placeholder="اختياري، دون إدخال عنوان شخصي دقيق" className="min-h-12 w-full rounded-xl border border-[#BFCFC4] bg-[#F8FAF8] px-4 text-sm" /></label>
        </div>
        <label className="mt-5 flex items-center gap-3 text-sm font-bold"><input type="checkbox" checked={delivery} onChange={(e) => setDelivery(e.target.checked)} className="h-4 w-4 accent-[#23664D]" />التوصيل أو النقل متاح</label>
        {delivery ? <div className="mt-4 grid gap-4 md:grid-cols-2"><label className="block"><span className="mb-2 block text-sm font-extrabold">تكلفة النقل (دج)</span><input type="number" min="0" value={deliveryCost} onChange={(e) => setDeliveryCost(e.target.value)} placeholder="تحدد حسب المسافة إن لم تكن ثابتة" className="min-h-12 w-full rounded-xl border border-[#BFCFC4] bg-[#F8FAF8] px-4 text-sm" /></label><label className="block"><span className="mb-2 block text-sm font-extrabold">نطاق التوصيل</span><input maxLength={140} value={deliveryScope} onChange={(e) => setDeliveryScope(e.target.value)} placeholder="مثال: داخل الولاية أو ولايات مجاورة" className="min-h-12 w-full rounded-xl border border-[#BFCFC4] bg-[#F8FAF8] px-4 text-sm" /></label></div> : null}
      </section>

      <section className="rounded-2xl border-2 border-[#C8D8CD] bg-white p-5 shadow-sm md:p-7">
        <h2 className="text-lg font-black text-[#214632]">4. وصف المنتج وصوره</h2>
        {specificationFields.length ? <div className="mt-5 rounded-xl border border-[#D4E1D7] bg-[#F7FAF7] p-4"><h3 className="text-sm font-black text-[#315C45]">المواصفات الفنية لهذا النوع</h3><p className="mt-1 text-xs leading-6 text-[#728176]">تختلف الحقول بحسب نوع المنتج. املأ ما يتوفر لديك واترك غير المعروف فارغاً.</p><div className="mt-4 grid gap-3 sm:grid-cols-2">{specificationFields.map((field) => <label key={field.id} className="block"><span className="mb-2 block text-xs font-extrabold text-[#3F5949]">{field.label}</span><input value={specifications[field.id] ?? ""} onChange={(e) => setSpecifications((current) => ({ ...current, [field.id]: e.target.value }))} maxLength={100} placeholder={field.placeholder ?? "اختياري"} className="min-h-11 w-full rounded-lg border border-[#C6D5CA] bg-white px-3 text-sm" /></label>)}</div></div> : null}<label className="mt-5 block"><span className="mb-2 block text-sm font-extrabold">الوصف والمواصفات</span><textarea rows={5} maxLength={2000} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="اذكر المقاسات والقدرة والحالة والتوافق وأي معلومات تساعد الزائر على فهم العرض..." className="w-full rounded-xl border border-[#BFCFC4] bg-[#F8FAF8] p-4 text-sm leading-7" /></label>
        <div className="mt-5">
          <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-sm font-extrabold">صور المنتج (حتى 5 صور)</span><span className="text-xs text-[#77857B]">JPG / PNG / WEBP · 5MB كحد أقصى للصورة</span></div>
          <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" multiple={replaceTarget === null} onChange={(e) => { addFiles(e.target.files); e.currentTarget.value = ""; }} className="hidden" />
          <button type="button" onClick={() => { setReplaceTarget(null); if (fileInput.current) { fileInput.current.multiple = true; fileInput.current.click(); } }} className="mt-3 rounded-lg border border-[#BFCFC4] bg-[#F8FAF8] px-4 py-2 text-xs font-extrabold text-[#315C45]">إضافة صور</button>
          {images.length ? <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">{images.map((image, index) => <div key={image.url} className="overflow-hidden rounded-xl border border-[#C8D8CD] bg-[#F7FAF7]"><img src={image.url} alt={`معاينة الصورة ${index + 1}`} className="aspect-square w-full object-cover" /><div className="flex flex-wrap gap-1 p-2"><button type="button" onClick={() => { setReplaceTarget(index); if (fileInput.current) { fileInput.current.multiple = false; fileInput.current.click(); } }} className="flex-1 rounded-md border border-[#BFCFC4] px-2 py-1 text-[11px] font-bold">استبدال</button><button type="button" onClick={() => removeImage(index)} className="flex-1 rounded-md border border-[#E4C9C1] px-2 py-1 text-[11px] font-bold text-[#96523D]">حذف</button><button type="button" disabled={index === 0} onClick={() => moveImage(index, -1)} className="flex-1 rounded-md border border-[#BFCFC4] px-2 py-1 text-[11px] font-bold disabled:opacity-30">←</button><button type="button" disabled={index === images.length - 1} onClick={() => moveImage(index, 1)} className="flex-1 rounded-md border border-[#BFCFC4] px-2 py-1 text-[11px] font-bold disabled:opacity-30">→</button></div></div>)}</div> : <p className="mt-3 rounded-xl border border-dashed border-[#C7D6CC] bg-[#F8FAF8] p-5 text-center text-xs text-[#7B887F]">لم تُرفق صور بعد.</p>}
        </div>
      </section>

      <section className="rounded-2xl border border-[#DCCBA5] bg-[#FBF7ED] p-5 text-sm leading-7 text-[#6E5B37]"><h2 className="font-black">تنبيه قبل المعاينة</h2><p className="mt-2">الرواق الأبيض منصة للتعريف بالعروض وربط الأطراف فقط. لا ترفق وثائق هوية أو ملكية أو عقوداً. عند الاتفاق، تتم الإجراءات والتعاقد خارج المنصة لدى موثق معتمد عند الاقتضاء.</p></section>
      {notice ? <p role="status" className="rounded-xl border border-[#DCCBA5] bg-[#FBF7ED] p-4 text-sm font-bold leading-7 text-[#725D36]">{notice}</p> : null}
      <div className="flex flex-wrap justify-end gap-3"><button type="button" onClick={() => { setPreview(false); setNotice("تمت إعادة الاستمارة إلى وضع التحرير. لا توجد بيانات محفوظة."); }} className="min-h-12 rounded-xl border border-[#BFCFC4] bg-white px-5 text-sm font-extrabold text-[#315C45]">إعادة التحرير</button><button type="submit" className="min-h-12 rounded-xl bg-[#1E5B43] px-7 text-sm font-black text-white shadow-md hover:bg-[#174633]">معاينة الإعلان</button></div>
      {preview ? <section className="rounded-2xl border-2 border-[#7BA18A] bg-white p-6 shadow-md"><h2 className="text-lg font-black text-[#214632]">معاينة بيانات الإعلان</h2><h3 className="mt-3 text-xl font-black text-[#244735]">{title}</h3><p className="mt-2 text-sm text-[#627469]">{MARKET_CATEGORIES.find((item) => item.id === category)?.title}{selectedType ? ` · ${selectedType.title}` : ""}{selectedItem ? ` · ${selectedItem.title}` : ""} · {condition === "new" ? "جديد" : condition === "used" ? "مستعمل" : "فائض ورشة"} · {transaction === "sale" ? "للبيع" : "للكراء"}</p><p className="mt-2 text-lg font-black text-[#17634C]">{price ? new Intl.NumberFormat("ar-DZ").format(Number(price)) : "—"} دج {priceUnit}</p><p className="mt-2 text-sm text-[#627469]">{[brand, model].filter(Boolean).join(" · ") || "دون علامة أو طراز محدد"}</p><p className="mt-2 text-sm text-[#627469]">الموقع: {selectedWilaya?.name}، {commune}{locality ? `، ${locality}` : ""}</p><div className="mt-4 grid gap-2 rounded-xl bg-[#F5F8F5] p-4 text-sm text-[#52675B] sm:grid-cols-2"><p>نوع البائع: {SELLER_LABELS[sellerType]}</p><p>الكمية المتاحة: {quantity || "غير محددة"}</p><p>الحد الأدنى للطلب: {minimumOrder || "غير محدد"}</p><p>السعر قابل للتفاوض: {negotiable ? "نعم" : "لا"}</p><p>التوصيل أو النقل: {delivery ? "متاح" : "غير متاح"}</p>{delivery ? <><p>تكلفة النقل: {deliveryCost ? `${new Intl.NumberFormat("ar-DZ").format(Number(deliveryCost))} دج` : "تحدد بالاتفاق"}</p><p className="sm:col-span-2">نطاق التوصيل: {deliveryScope || "يحدد بالاتفاق"}</p></> : null}{transaction === "rent" ? <p className="sm:col-span-2">التأمين أو الرهن: {deposit || "يحدد بالاتفاق"}</p> : null}</div>{Object.entries(specifications).some(([, value]) => value.trim()) ? <div className="mt-4 rounded-xl border border-[#E0E9E2] p-4"><h4 className="text-sm font-black text-[#315C45]">المواصفات الفنية</h4><dl className="mt-2 grid gap-2 text-sm sm:grid-cols-2">{specificationFields.filter((field) => specifications[field.id]?.trim()).map((field) => <div key={field.id} className="flex justify-between gap-3 border-b border-[#EDF1ED] pb-2"><dt className="text-[#6A7A70]">{field.label}</dt><dd className="font-bold text-[#344E3D]">{specifications[field.id]}</dd></div>)}</dl></div> : null}{description ? <p className="mt-3 text-sm leading-7 text-[#52675B]">{description}</p> : null}<div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5">{images.map((image, index) => <img key={image.url} src={image.url} alt={`صورة الإعلان ${index + 1}`} className="aspect-square w-full rounded-lg object-cover" />)}</div><p className="mt-4 text-xs leading-6 text-[#8A7652]">هذه تجربة داخل المتصفح فقط؛ لم يُرسل طلب إلى الإدارة ولم تُخزن البيانات.</p></section> : null}
    </form>
  );
}
