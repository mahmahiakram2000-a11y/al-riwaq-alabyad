import Link from "next/link";
import { notFound } from "next/navigation";

function DetailRow({ label, value }: { label: string; value: string }) {
  return <div className="flex flex-col gap-1 border-b border-[#E4EAE5] py-3 sm:flex-row sm:items-center sm:justify-between"><span className="text-sm text-stone-500">{label}</span><span className="text-sm font-semibold text-[#30483D]">{value}</span></div>;
}

function PhotoPlaceholder({ number, label }: { number: number; label: string }) {
  return <div className="flex aspect-[4/3] items-center justify-center rounded-2xl border border-dashed border-[#AFC2B4] bg-[#E8EEE9] text-center"><div><div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#527B63]"><svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="m21 15-5-5L5 20"/></svg></div><p className="mt-2 text-xs font-semibold text-[#52675B]">{label} {number}</p></div></div>;
}

export default async function RentalApartmentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (id !== "AR-00001") notFound();

  return (
    <main className="min-h-screen bg-[#E3E9E3] text-[#203D31] selection:bg-[#285C49] selection:text-white">
      <header className="border-b border-stone-200 bg-white"><div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4">
        <Link href="/" className="flex items-center gap-3" aria-label="الرواق الأبيض - الرئيسية"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand text-2xl font-bold text-white">ر</span><span><span className="block text-lg font-bold text-ink">الرواق الأبيض</span><span className="block text-xs text-stone-500">للترقية العقارية</span></span></Link>
        <Link href="/properties/rental-apartments" className="rounded-lg px-4 py-2 text-sm font-semibold text-brand transition hover:bg-brand-soft">العودة إلى العروض</Link>
      </div></header>

      <div className="mx-auto max-w-5xl px-5 py-8">
        <nav aria-label="مسار التصفح" className="mb-6 text-sm text-stone-500"><Link href="/" className="hover:text-brand">الرئيسية</Link><span className="mx-2">/</span><Link href="/properties" className="hover:text-brand">العروض العقارية</Link><span className="mx-2">/</span><Link href="/properties/rental-apartments" className="hover:text-brand">شقق داخل العمارات للكراء</Link><span className="mx-2">/</span><span className="font-semibold text-brand">تفاصيل الشقة</span></nav>

        <section className="rounded-3xl border border-[#C7D2C9] bg-white p-5 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3"><span className="rounded-full border border-[#D9C99C] bg-[#F8F2DF] px-3 py-1.5 text-xs font-bold text-[#80672A]">معاينة تجريبية – غير منشور</span><span className="text-sm font-bold tracking-wide text-[#52675B]">AR-00001</span></div>
          <h1 className="mt-4 text-2xl font-bold leading-tight md:text-3xl">شقة سكنية للكراء</h1>
          <p className="mt-2 flex items-center gap-2 text-sm text-stone-500"><span className="text-[#527B63]">●</span> باتنة – بلدية باتنة – المنطقة</p>

          <div className="mt-8 grid gap-4 rounded-2xl bg-[#E8EEE9] p-4 sm:grid-cols-2 lg:grid-cols-3">
            <div><p className="text-xs font-semibold text-[#52675B]">المساحة</p><p className="mt-1 text-2xl font-extrabold">100 م²</p></div>
            <div><p className="text-xs font-semibold text-[#52675B]">عدد الغرف</p><p className="mt-1 text-lg font-extrabold">F3</p></div>
            <div><p className="text-xs font-semibold text-[#52675B]">الإيجار الشهري</p><p className="mt-1 text-lg font-extrabold">45 ألف دينار</p></div>
          </div>

          <section className="mt-8"><h2 className="border-r-4 border-[#527B63] pr-3 text-lg font-bold">1. المعلومات الأساسية</h2><div className="mt-2"><DetailRow label="الولاية" value="باتنة"/><DetailRow label="البلدية" value="باتنة"/><DetailRow label="المنطقة" value="المنطقة"/><DetailRow label="مساحة الشقة" value="100 م²"/><DetailRow label="عدد الغرف" value="F3"/><DetailRow label="الطابق" value="الثاني"/><DetailRow label="عدد طوابق العمارة" value="خمسة طوابق"/><DetailRow label="وصف الشقة" value="شقة سكنية تضم ثلاث غرف ومرافقها الأساسية."/></div></section>

          <section className="mt-8"><h2 className="border-r-4 border-[#527B63] pr-3 text-lg font-bold">2. التجهيزات والمرافق</h2><div className="mt-2"><DetailRow label="التدفئة المركزية" value="متوفرة"/><DetailRow label="المصعد" value="متوفر"/><DetailRow label="موقف السيارات" value="غير متوفر"/><DetailRow label="المطبخ" value="مجهز"/><DetailRow label="الحمام والمرافق الصحية" value="متوفرة"/></div></section>

          <section className="mt-8"><h2 className="border-r-4 border-[#527B63] pr-3 text-lg font-bold">3. شروط الإيجار</h2><div className="mt-2"><DetailRow label="الإيجار الشهري" value="45 ألف دينار"/><DetailRow label="التسبيق" value="6 أشهر"/><DetailRow label="شروط إضافية" value="لا توجد شروط إضافية مذكورة"/></div></section>

          <section className="mt-8"><h2 className="border-r-4 border-[#527B63] pr-3 text-lg font-bold">4. صور الشقة</h2><div className="mt-4 grid gap-3 sm:grid-cols-3"><PhotoPlaceholder number={1} label="صورة الصالون"/><PhotoPlaceholder number={2} label="صورة الغرف"/><PhotoPlaceholder number={3} label="صورة المطبخ والحمام"/></div><p className="mt-2 text-xs text-stone-500">ستظهر هنا الصور التي يرفقها صاحب العرض.</p></section>

          <section className="mt-8 rounded-2xl border border-[#C7D2C9] bg-[#F7F9F7] p-4"><h2 className="font-bold">5. التواصل مع صاحب العرض</h2><DetailRow label="رقم الهاتف" value="يُضاف عند نشر العرض"/><DetailRow label="رقم العرض" value="AR-00001"/><p className="mt-2 text-xs leading-6 text-stone-500">لن يظهر رقم الهاتف أو زر التواصل عبر واتساب إلا عند نشر إعلان حقيقي وإضافة رقم صاحب العرض.</p></section>
        </section>
        <p className="mt-5 text-center text-xs leading-6 text-stone-500">هذه الصفحة نموذج تصميم فقط، ولا تمثل عرضاً حقيقياً.</p>
      </div>
      <footer className="bg-[#1f302b] text-white"><div className="mx-auto max-w-7xl px-5 py-7"><p className="font-bold">الرواق الأبيض</p><p className="mt-1 text-xs text-white/60">للترقية العقارية — بوابتك العقارية في الجزائر</p></div></footer>
    </main>
  );
}
