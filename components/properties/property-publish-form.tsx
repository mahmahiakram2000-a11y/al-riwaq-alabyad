"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import algeriaLocations from "@/data/algeria-locations.json";

type Section = { slug: string; label: string; group: string; transaction: "sale" | "rent" | "reservation" };
type PreviewImage = { file: File; url: string };

const sections: Section[] = [
  { slug: "urban-land", label: "أرض في منطقة حضرية", group: "الأراضي المعروضة للبيع", transaction: "sale" },
  { slug: "agricultural-land", label: "أرض في منطقة فلاحية", group: "الأراضي المعروضة للبيع", transaction: "sale" },
  { slug: "industrial-land", label: "أرض في منطقة صناعية", group: "الأراضي المعروضة للبيع", transaction: "sale" },
  { slug: "tourist-land", label: "أرض في منطقة سياحية", group: "الأراضي المعروضة للبيع", transaction: "sale" },
  { slug: "apartments-for-sale", label: "شقة", group: "المباني المعروضة للبيع", transaction: "sale" },
  { slug: "independent-houses-for-sale", label: "منزل مستقل", group: "المباني المعروضة للبيع", transaction: "sale" },
  { slug: "commercial-shops-for-sale", label: "محل تجاري", group: "المباني المعروضة للبيع", transaction: "sale" },
  { slug: "service-offices-for-sale", label: "مكتب خدماتي", group: "المباني المعروضة للبيع", transaction: "sale" },
  { slug: "investment-projects", label: "مشروع استثماري", group: "المشاريع المعروضة للبيع", transaction: "sale" },
  { slug: "agricultural-projects", label: "مشروع فلاحي", group: "المشاريع المعروضة للبيع", transaction: "sale" },
  { slug: "medical-equipment", label: "تجهيزات طبية", group: "المشاريع المعروضة للبيع", transaction: "sale" },
  { slug: "commercial-assets", label: "أصل أو نشاط تجاري", group: "المشاريع المعروضة للبيع", transaction: "sale" },
  { slug: "commercial-shops-for-rent", label: "محل تجاري للكراء", group: "العقارات المعروضة للكراء", transaction: "rent" },
  { slug: "apartments-for-rent", label: "شقة للكراء", group: "العقارات المعروضة للكراء", transaction: "rent" },
  { slug: "independent-houses-for-rent", label: "منزل مستقل للكراء", group: "العقارات المعروضة للكراء", transaction: "rent" },
  { slug: "wedding-halls-for-rent", label: "قاعة أفراح للكراء", group: "العقارات المعروضة للكراء", transaction: "rent" },
  { slug: "reservation-contracts", label: "عقد حفظ الحق", group: "العقارات قيد الإنجاز والحجز", transaction: "reservation" },
  { slug: "plan-sales", label: "البيع على التصاميم", group: "العقارات قيد الإنجاز والحجز", transaction: "reservation" },
];

const groups = [...new Set(sections.map((section) => section.group))];
const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
const inputClass = "min-h-12 w-full rounded-xl border border-[#BFCFC4] bg-[#F8FAF8] px-3 text-sm text-[#263D31] outline-none transition focus:border-[#39785A] focus:ring-2 focus:ring-[#39785A]/15";
const labelClass = "mb-2 block text-sm font-extrabold text-[#31483A]";

function Field({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return <label className={`block ${className}`}><span className={labelClass}>{label}</span>{children}</label>;
}

export function PropertyPublishForm() {
  const [group, setGroup] = useState(groups[0]);
  const [sectionSlug, setSectionSlug] = useState(sections[0].slug);
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [priceNegotiable, setPriceNegotiable] = useState(false);
  const [area, setArea] = useState("");
  const [frontage, setFrontage] = useState("");
  const [rooms, setRooms] = useState("");
  const [floor, setFloor] = useState("");
  const [legalStatus, setLegalStatus] = useState("");
  const [wilaya, setWilaya] = useState("");
  const [commune, setCommune] = useState("");
  const [locality, setLocality] = useState("");
  const [description, setDescription] = useState("");
  const [phone, setPhone] = useState("");
  const [publishPhone, setPublishPhone] = useState(false);
  const [images, setImages] = useState<PreviewImage[]>([]);
  const [replaceTarget, setReplaceTarget] = useState<number | null>(null);
  const [preview, setPreview] = useState(false);
  const [notice, setNotice] = useState("");
  const [attempted, setAttempted] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const urls = useRef(new Set<string>());
  const selectedSection = sections.find((item) => item.slug === sectionSlug) ?? sections[0];
  const availableSections = sections.filter((item) => item.group === group);
  const selectedWilaya = algeriaLocations.find((item) => item.code === wilaya);
  const selectedCommune = selectedWilaya?.communes.find((item) => item.code === commune);

  useEffect(() => () => {
    urls.current.forEach((url) => URL.revokeObjectURL(url));
    urls.current.clear();
  }, []);

  const changeGroup = (value: string) => {
    setGroup(value);
    const next = sections.find((item) => item.group === value);
    if (next) setSectionSlug(next.slug);
    setPreview(false);
  };

  const handleFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const incoming = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!incoming.length) return;
    if (replaceTarget !== null) {
      const file = incoming[0];
      const index = replaceTarget;
      setReplaceTarget(null);
      if (!allowedTypes.includes(file.type) || file.size > 8 * 1024 * 1024) {
        setNotice("الصورة غير مقبولة. الصيغ المسموحة JPG وPNG وWEBP، وبحد أقصى 8 ميغابايت للصورة.");
        return;
      }
      const old = images[index];
      if (!old) return;
      URL.revokeObjectURL(old.url);
      urls.current.delete(old.url);
      const url = URL.createObjectURL(file);
      urls.current.add(url);
      setImages((current) => current.map((image, i) => i === index ? { file, url } : image));
      setNotice("");
      return;
    }
    const remaining = 8 - images.length;
    if (remaining <= 0) {
      setNotice("يمكن إرفاق ثماني صور كحد أقصى.");
      return;
    }
    const accepted: PreviewImage[] = [];
    for (const file of incoming) {
      if (accepted.length >= remaining) break;
      if (!allowedTypes.includes(file.type) || file.size > 8 * 1024 * 1024) continue;
      const url = URL.createObjectURL(file);
      urls.current.add(url);
      accepted.push({ file, url });
    }
    setImages((current) => [...current, ...accepted]);
    setNotice(accepted.length < incoming.length ? "تم تجاهل بعض الصور غير المطابقة للصيغ أو الحجم المحدد." : "");
  };

  const removeImage = (index: number) => {
    const target = images[index];
    if (target) {
      URL.revokeObjectURL(target.url);
      urls.current.delete(target.url);
    }
    setImages((current) => current.filter((_, i) => i !== index));
  };

  const submitPreview = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAttempted(true);
    setPreview(false);
    if (!priceNegotiable && !price.trim()) {
      setNotice("أدخل السعر أو اختر «السعر عند الاتفاق».");
      return;
    }
    if (!wilaya || !commune) {
      setNotice("يرجى تحديد الولاية والبلدية.");
      return;
    }
    if (images.length === 0) {
      setNotice("أرفق صورة واحدة على الأقل حتى تتمكن من معاينة الإعلان.");
      return;
    }
    if (phone.replace(/\D/g, "").length < 9) {
      setNotice("يرجى إدخال رقم هاتف صحيح للتواصل.");
      return;
    }
    setPreview(true);
    setNotice("اكتملت المعاينة المحلية. لم يُرسل الطلب ولم تُرفع الصور أو تُحفظ البيانات.");
  };

  const transactionLabel = selectedSection.transaction === "rent" ? "للكراء" : selectedSection.transaction === "reservation" ? "حجز / بيع على التصاميم" : "للبيع";
  const priceLabel = selectedSection.transaction === "rent" ? "السعر (دج)" : "السعر الإجمالي (دج)";

  return (
    <div className="space-y-7">
      <form onSubmit={submitPreview} className="space-y-7">
        <section className="rounded-2xl border-2 border-[#C8D8CD] bg-white p-5 shadow-sm md:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-black text-[#214632]">1. تصنيف العرض</h2>
            <span className="rounded-full border border-[#C6D9CC] bg-[#F0F6F1] px-3 py-1 text-xs font-bold text-[#35654A]">{transactionLabel}</span>
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <Field label="المجموعة العقارية">
              <select className={inputClass} value={group} onChange={(event) => changeGroup(event.target.value)}>{groups.map((item) => <option key={item}>{item}</option>)}</select>
            </Field>
            <Field label="نوع العقار أو العرض">
              <select className={inputClass} value={sectionSlug} onChange={(event) => { setSectionSlug(event.target.value); setPreview(false); }}>{availableSections.map((item) => <option key={item.slug} value={item.slug}>{item.label}</option>)}</select>
            </Field>
            <Field label="عنوان الإعلان" className="md:col-span-2">
              <input required maxLength={100} className={inputClass} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="مثال: شقة F3 في حي هادئ..." />
            </Field>
          </div>
        </section>

        <section className="rounded-2xl border-2 border-[#C8D8CD] bg-white p-5 shadow-sm md:p-7">
          <h2 className="text-lg font-black text-[#214632]">2. مواصفات العرض</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <Field label="المساحة (م²)">
              <input inputMode="decimal" className={inputClass} value={area} onChange={(event) => setArea(event.target.value)} placeholder="مثال: 120" />
            </Field>
            {selectedSection.slug.includes("land") ? <Field label="الواجهة / العرض (متر)"><input inputMode="decimal" className={inputClass} value={frontage} onChange={(event) => setFrontage(event.target.value)} placeholder="مثال: 10" /></Field> : null}
            {["apartments-for-sale", "independent-houses-for-sale", "apartments-for-rent", "independent-houses-for-rent"].includes(sectionSlug) ? <><Field label="عدد الغرف"><input inputMode="numeric" className={inputClass} value={rooms} onChange={(event) => setRooms(event.target.value)} placeholder="مثال: 3" /></Field><Field label="الطابق (إن وجد)"><input className={inputClass} value={floor} onChange={(event) => setFloor(event.target.value)} placeholder="مثال: الطابق الثاني" /></Field></> : null}
            {selectedSection.slug.includes("land") ? <Field label="الوضعية المعلنة للأرض"><select className={inputClass} value={legalStatus} onChange={(event) => setLegalStatus(event.target.value)}><option value="">اختر إن رغبت</option><option>دفتر عقاري</option><option>عقد موثق</option><option>CC6</option><option>CC12</option><option>غير ممسوح</option><option>أخرى / غير محددة</option></select></Field> : null}
            <div className="md:col-span-2">
              <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
                <Field label={priceLabel}>
                  <input inputMode="numeric" disabled={priceNegotiable} className={inputClass} value={price} onChange={(event) => setPrice(event.target.value)} placeholder="أدخل المبلغ بالدينار الجزائري" />
                </Field>
                <label className="flex min-h-12 items-center gap-2 rounded-xl border border-[#D4E0D6] bg-[#F6F9F6] px-4 text-sm font-bold text-[#52675A]"><input type="checkbox" checked={priceNegotiable} onChange={(event) => setPriceNegotiable(event.target.checked)} /> السعر عند الاتفاق</label>
              </div>
              {selectedSection.transaction === "rent" ? <p className="mt-2 text-xs text-[#78867C]">حدّد في الوصف ما إذا كان السعر يومياً أو شهرياً أو حسب مدة الكراء.</p> : null}
            </div>
            <Field label="وصف العرض" className="md:col-span-2">
              <textarea rows={5} maxLength={2500} className={`${inputClass} h-auto py-3 leading-7`} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="أضف التفاصيل المهمة التي تساعد الزائر على فهم العرض..." />
            </Field>
          </div>
        </section>

        <section className="rounded-2xl border-2 border-[#C8D8CD] bg-white p-5 shadow-sm md:p-7">
          <h2 className="text-lg font-black text-[#214632]">3. موقع العقار</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <Field label="الولاية">
              <select required className={inputClass} value={wilaya} onChange={(event) => { setWilaya(event.target.value); setCommune(""); }}><option value="">اختر الولاية</option>{algeriaLocations.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}</select>
            </Field>
            <Field label="البلدية">
              <select required disabled={!selectedWilaya} className={inputClass} value={commune} onChange={(event) => setCommune(event.target.value)}><option value="">اختر البلدية</option>{selectedWilaya?.communes.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}</select>
            </Field>
            <Field label="الحي أو المنطقة أو المكان المعروف" className="md:col-span-2">
              <input maxLength={120} className={inputClass} value={locality} onChange={(event) => setLocality(event.target.value)} placeholder="اسم الحي أو المنطقة، دون الحاجة إلى عنوان المنزل الدقيق" />
            </Field>
          </div>
        </section>

        <section className="rounded-2xl border-2 border-[#C8D8CD] bg-white p-5 shadow-sm md:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-black text-[#214632]">4. صور العقار</h2>
            <span className="text-xs font-bold text-[#718176]">{images.length} / 8 صور</span>
          </div>
          <p className="mt-2 text-sm leading-7 text-[#68796D]">أرفق صوراً واضحة للعقار أو الأرض. الصورة الأولى ستكون صورة الغلاف. الصيغ المسموحة JPG وPNG وWEBP، بحد أقصى 8 ميغابايت للصورة.</p>
          <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" multiple={replaceTarget === null} onChange={handleFiles} className="sr-only" aria-label="اختيار صور العقار" />
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {images.map((image, index) => (
              <article key={image.url} className="overflow-hidden rounded-xl border border-[#C9D8CD] bg-[#F7FAF7]">
                <div className="relative aspect-[4/3] bg-[#E7EEE8]">
                  <img src={image.url} alt={`معاينة صورة العقار ${index + 1}`} className="h-full w-full object-cover" />
                  {index === 0 ? <span className="absolute right-2 top-2 rounded-md bg-[#174B38] px-2 py-1 text-[10px] font-bold text-white">صورة الغلاف</span> : null}
                </div>
                <div className="grid grid-cols-2 gap-1 p-2">
                  <button type="button" onClick={() => { setReplaceTarget(index); fileInput.current?.click(); }} className="rounded-lg border border-[#C9D8CD] bg-white px-2 py-2 text-xs font-bold text-[#315C43]">استبدال</button>
                  <button type="button" onClick={() => removeImage(index)} className="rounded-lg border border-[#E5CACA] bg-white px-2 py-2 text-xs font-bold text-[#9A4141]">حذف</button>
                </div>
              </article>
            ))}
            {images.length < 8 ? <button type="button" onClick={() => { setReplaceTarget(null); fileInput.current?.click(); }} className="flex aspect-[4/3] flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#9CB9A4] bg-[#F3F8F3] p-4 text-center text-sm font-extrabold text-[#35654A] transition hover:bg-[#EAF3EB]"><span className="text-3xl">＋</span><span className="mt-2">إضافة صور</span></button> : null}
          </div>
        </section>

        <section className="rounded-2xl border-2 border-[#C8D8CD] bg-white p-5 shadow-sm md:p-7">
          <h2 className="text-lg font-black text-[#214632]">5. وسيلة التواصل</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <Field label="رقم الهاتف للتواصل">
              <input required inputMode="tel" maxLength={20} className={inputClass} value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="مثال: 0550 00 00 00" />
            </Field>
            <div className="flex items-end">
              <label className="flex min-h-12 items-center gap-3 rounded-xl border border-[#D4E0D6] bg-[#F6F9F6] px-4 py-3 text-sm font-bold leading-6 text-[#52675A]"><input type="checkbox" checked={publishPhone} onChange={(event) => setPublishPhone(event.target.checked)} /> أوافق على إظهار رقم الهاتف في الإعلان العام وتمكين الزوار من التواصل معي.</label>
            </div>
          </div>
          <p className="mt-3 text-xs leading-6 text-[#78867C]">رقم الهاتف مطلوب لمتابعة الطلب. لن يظهر للزوار إلا عند تحديد موافقتك الصريحة أعلاه.</p>
        </section>

        <section className="rounded-2xl border border-[#D8CBAA] bg-[#FBF8EF] p-5 md:p-6">
          <h2 className="text-base font-black text-[#65532F]">تنبيه قبل المتابعة</h2>
          <p className="mt-2 text-sm leading-7 text-[#74684D]">الرواق الأبيض منصة للتعريف بالعروض وربط الأطراف فقط. لا ترفق بطاقة الهوية أو وثائق الملكية أو العقود أو أي مستندات شخصية. عند الاتفاق بين الأطراف، تُستكمل الإجراءات الرسمية لدى موثق معتمد خارج المنصة.</p>
        </section>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Link href="/publish-property" className="text-center text-sm font-bold text-[#35654A] hover:underline">العودة إلى رسوم النشر</Link>
          <button type="submit" className="min-h-12 rounded-xl border border-[#24583F] bg-[#236047] px-8 py-3 text-sm font-extrabold text-white shadow-md transition hover:bg-[#194B38]">معاينة طلب النشر</button>
        </div>
      </form>

      {notice ? <p role="status" className={`rounded-xl border px-4 py-3 text-sm leading-7 ${preview ? "border-[#B9D7C2] bg-[#EDF6EF] text-[#286344]" : "border-[#E3D2A8] bg-[#FBF7EA] text-[#80652F]"}`}>{notice}</p> : null}

      {preview ? (
        <section className="space-y-5 rounded-2xl border-2 border-[#8FB49A] bg-[#F8FBF8] p-5 shadow-lg md:p-7" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-black text-[#214632]">معاينة الإعلان قبل الإرسال</h2><span className="rounded-full border border-[#B9D7C2] bg-[#EDF6EF] px-3 py-1 text-xs font-bold text-[#286344]">معاينة محلية</span></div>
          {images[0] ? <img src={images[0].url} alt="صورة غلاف الإعلان" className="max-h-80 w-full rounded-xl border border-[#D4E0D6] object-cover" /> : null}
          <div><p className="text-xs font-bold text-[#718176]">{selectedSection.group} · {selectedSection.label} · {transactionLabel}</p><h3 className="mt-2 text-2xl font-black text-[#214632]">{title}</h3><p className="mt-2 text-lg font-extrabold text-[#285C49]">{priceNegotiable ? "السعر عند الاتفاق" : `${new Intl.NumberFormat("fr-DZ").format(Number(price))} دج`}</p></div>
          <div className="grid gap-3 rounded-xl border border-[#DCE7DE] bg-white p-4 text-sm sm:grid-cols-2">
            <p>الموقع: {selectedWilaya?.name}، {selectedCommune?.name}{locality ? `، ${locality}` : ""}</p>
            {area ? <p>المساحة: {area} م²</p> : null}{frontage ? <p>الواجهة: {frontage} م</p> : null}{rooms ? <p>عدد الغرف: {rooms}</p> : null}{floor ? <p>الطابق: {floor}</p> : null}{legalStatus ? <p>الوضعية المعلنة: {legalStatus}</p> : null}
            <p>التواصل: {publishPhone ? phone : "رقم الهاتف غير ظاهر للزوار"}</p>
          </div>
          {description ? <p className="whitespace-pre-wrap text-sm leading-8 text-[#596C60]">{description}</p> : null}
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">{images.map((image, index) => <img key={image.url} src={image.url} alt={`صورة ${index + 1}`} className="aspect-square w-full rounded-lg border border-[#D4E0D6] object-cover" />)}</div>
          <p className="rounded-xl border border-[#D8CBAA] bg-[#FBF8EF] p-4 text-xs leading-7 text-[#74684D]">هذه المعاينة لا ترسل الطلب ولا تحفظه. إرسال الطلب ورفع الصور والتحقق من الرسوم ستُفعّل في المرحلة الوظيفية بعد تجهيز مسار آمن لاستقبال الطلبات.</p>
          <button type="button" onClick={() => { setPreview(false); setNotice(""); }} className="rounded-xl border border-[#B8C9BC] bg-white px-5 py-3 text-sm font-bold text-[#315C43] hover:bg-[#F0F6F1]">العودة إلى تعديل البيانات</button>
        </section>
      ) : null}
    </div>
  );
}
