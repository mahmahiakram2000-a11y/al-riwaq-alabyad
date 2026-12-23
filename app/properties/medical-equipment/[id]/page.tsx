import Link from "next/link";
import { notFound } from "next/navigation";

function DetailRow({ label, value }: { label: string; value: string }) {
  return <div className="flex flex-col gap-1 border-b border-[#E4EAE5] py-3 sm:flex-row sm:items-center sm:justify-between"><span className="text-sm text-stone-500">{label}</span><span className="text-sm font-semibold text-[#30483D]">{value}</span></div>;
}

function PhotoPlaceholder({ number }: { number: number }) {
  return <div className="flex aspect-[4/3] items-center justify-center rounded-2xl border border-dashed border-[#AFC2B4] bg-[#E8EEE9] text-center"><div><div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#527B63]"><svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="m21 15-5-5L5 20"/></svg></div><p className="mt-2 text-xs font-semibold text-[#52675B]">صورة الجهاز {number}</p></div></div>;
}

export default async function MedicalEquipmentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (id !== "ME-00001") notFound();

  return (
    <main className="min-h-screen bg-[#E3E9E3] text-[#203D31] selection:bg-[#285C49] selection:text-white">
      <div className="mx-auto max-w-5xl px-5 py-8">
        <nav aria-label="مسار التصفح" className="mb-6 text-sm text-stone-500"><Link href="/" className="hover:text-brand">الرئيسية</Link><span className="mx-2">/</span><Link href="/properties" className="hover:text-brand">العروض العقارية</Link><span className="mx-2">/</span><Link href="/properties/medical-equipment" className="hover:text-brand">التجهيزات الطبية</Link><span className="mx-2">/</span><span className="font-semibold text-brand">تفاصيل الجهاز</span></nav>

        <section className="rounded-3xl border border-[#C7D2C9] bg-white p-5 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3"><span className="rounded-full border border-[#D9C99C] bg-[#F8F2DF] px-3 py-1.5 text-xs font-bold text-[#80672A]">معاينة تجريبية – غير منشور</span><span className="text-sm font-bold tracking-wide text-[#52675B]">ME-00001</span></div>
          <h1 className="mt-4 text-2xl font-bold leading-tight md:text-3xl">كرسي طب الأسنان</h1>
          <p className="mt-2 flex items-center gap-2 text-sm text-stone-500"><span className="text-[#527B63]">●</span> باتنة – بلدية باتنة – المنطقة</p>

          <div className="mt-8 grid gap-4 rounded-2xl bg-[#E8EEE9] p-4 sm:grid-cols-2 lg:grid-cols-3">
            <div><p className="text-xs font-semibold text-[#52675B]">حالة المنتج</p><p className="mt-1 text-lg font-extrabold">مستعمل لمدة سنتين</p></div>
            <div><p className="text-xs font-semibold text-[#52675B]">السعر المطلوب</p><p className="mt-1 text-lg font-extrabold">120 مليون سنتيم</p></div>
            <div><p className="text-xs font-semibold text-[#52675B]">قابلية التفاوض</p><p className="mt-1 text-lg font-extrabold">نعم</p></div>
          </div>

          <section className="mt-8"><h2 className="border-r-4 border-[#527B63] pr-3 text-lg font-bold">معلومات الجهاز</h2><div className="mt-2"><DetailRow label="اسم الجهاز" value="كرسي طب الأسنان"/><DetailRow label="الولاية" value="باتنة"/><DetailRow label="البلدية" value="باتنة"/><DetailRow label="المنطقة" value="يحددها صاحب العرض"/><DetailRow label="حالة المنتج" value="مستعمل لمدة سنتين"/><DetailRow label="السعر" value="120 مليون سنتيم"/><DetailRow label="قابلية التفاوض" value="نعم"/></div></section>

          <section className="mt-8"><h2 className="border-r-4 border-[#527B63] pr-3 text-lg font-bold">صور الجهاز</h2><div className="mt-3 grid gap-3 sm:grid-cols-3"><PhotoPlaceholder number={1}/><PhotoPlaceholder number={2}/><PhotoPlaceholder number={3}/></div><p className="mt-2 text-xs text-stone-500">تُرفق الصور اختيارياً من صاحب العرض.</p></section>

          <section className="mt-8 rounded-2xl border border-[#C7D2C9] bg-[#F7F9F7] p-4"><h2 className="font-bold">التواصل مع صاحب العرض</h2><p className="mt-2 text-sm leading-7 text-stone-500">يكون التواصل مع صاحب العرض عبر واتساب فقط عند نشر إعلان حقيقي وتوفير رقم واتساب مخصص بموافقته.</p></section>
        </section>
        <p className="mt-5 text-center text-xs leading-6 text-stone-500">هذه الصفحة نموذج تصميم فقط، ولا تمثل عرض بيع حقيقياً.</p>
      </div>
      </main>
  );
}
