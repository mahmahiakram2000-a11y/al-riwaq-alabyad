import Link from "next/link";
import { notFound } from "next/navigation";

function DetailRow({ label, value }: { label: string; value: string }) {
  return <div className="flex flex-col gap-1 border-b border-[#E4EAE5] py-3 sm:flex-row sm:items-center sm:justify-between"><span className="text-sm text-stone-500">{label}</span><span className="text-sm font-semibold text-[#30483D]">{value}</span></div>;
}

function PhotoPlaceholder({ number }: { number: number }) {
  return <div className="flex aspect-[4/3] items-center justify-center rounded-2xl border border-dashed border-[#AFC2B4] bg-[#E8EEE9] text-center"><div><div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#527B63]"><svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="m21 15-5-5L5 20"/></svg></div><p className="mt-2 text-xs font-semibold text-[#52675B]">مساحة الصورة {number}</p></div></div>;
}

export default async function AgriculturalProjectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (id !== "FP-00001") notFound();

  return (
    <main className="min-h-screen bg-[#E3E9E3] text-[#203D31] selection:bg-[#285C49] selection:text-white">
      <header className="border-b border-stone-200 bg-white"><div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4">
        <Link href="/" className="flex items-center gap-3" aria-label="الرواق الأبيض - الرئيسية"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand text-2xl font-bold text-white">ر</span><span><span className="block text-lg font-bold text-ink">الرواق الأبيض</span><span className="block text-xs text-stone-500">للترقية العقارية</span></span></Link>
        <Link href="/properties/agricultural-projects" className="rounded-lg px-4 py-2 text-sm font-semibold text-brand transition hover:bg-brand-soft">العودة إلى العروض</Link>
      </div></header>

      <div className="mx-auto max-w-5xl px-5 py-8">
        <nav aria-label="مسار التصفح" className="mb-6 text-sm text-stone-500"><Link href="/" className="hover:text-brand">الرئيسية</Link><span className="mx-2">/</span><Link href="/properties" className="hover:text-brand">العروض العقارية</Link><span className="mx-2">/</span><Link href="/properties/agricultural-projects" className="hover:text-brand">المشاريع الفلاحية</Link><span className="mx-2">/</span><span className="font-semibold text-brand">تفاصيل المشروع</span></nav>

        <section className="rounded-3xl border border-[#C7D2C9] bg-white p-5 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3"><span className="rounded-full border border-[#D9C99C] bg-[#F8F2DF] px-3 py-1.5 text-xs font-bold text-[#80672A]">معاينة تجريبية – غير منشور</span><span className="text-sm font-bold tracking-wide text-[#52675B]">FP-00001</span></div>
          <h1 className="mt-4 text-2xl font-bold leading-tight md:text-3xl">مشروع فلاحي للبيع</h1>
          <p className="mt-2 flex items-center gap-2 text-sm text-stone-500"><span className="text-[#527B63]">●</span> باتنة – بلدية باتنة – المنطقة</p>

          <div className="mt-7"><h2 className="mb-3 text-lg font-bold">صور المشروع</h2><div className="grid gap-3 sm:grid-cols-3"><PhotoPlaceholder number={1}/><PhotoPlaceholder number={2}/><PhotoPlaceholder number={3}/></div><p className="mt-2 text-xs text-stone-500">ستظهر هنا صور المستثمرة التي يرفقها صاحب العرض بعد نشر الإعلان.</p></div>

          <div className="mt-8 grid gap-4 rounded-2xl bg-[#E8EEE9] p-4 sm:grid-cols-2 lg:grid-cols-4">
            <div><p className="text-xs font-semibold text-[#52675B]">المساحة الإجمالية</p><p className="mt-1 text-2xl font-extrabold">25 هكتاراً</p></div>
            <div><p className="text-xs font-semibold text-[#52675B]">طبيعة النشاط</p><p className="mt-1 text-lg font-extrabold">يحددها صاحب المشروع</p></div>
            <div><p className="text-xs font-semibold text-[#52675B]">مصدر المياه</p><p className="mt-1 text-lg font-extrabold">يحدده صاحب المشروع</p></div>
            <div><p className="text-xs font-semibold text-[#52675B]">السعر المطلوب</p><p className="mt-1 text-lg font-extrabold">5 ملايير سنتيم</p></div>
          </div>

          <section className="mt-8"><h2 className="border-r-4 border-[#527B63] pr-3 text-lg font-bold">1. المعلومات الأساسية للمستثمرة</h2><div className="mt-2"><DetailRow label="الولاية" value="باتنة"/><DetailRow label="البلدية" value="باتنة"/><DetailRow label="المنطقة" value="المنطقة"/><DetailRow label="المساحة الإجمالية" value="25 هكتاراً"/><DetailRow label="طبيعة النشاط" value="يحددها صاحب المشروع"/></div></section>

          <section className="mt-8"><h2 className="border-r-4 border-[#527B63] pr-3 text-lg font-bold">2. المياه والتجهيزات</h2><div className="mt-2"><DetailRow label="مصدر المياه" value="يحدده صاحب المشروع"/><DetailRow label="التجهيزات" value="متوفرة"/></div><p className="mt-3 rounded-xl bg-[#F4F6F4] p-4 text-sm leading-7 text-stone-500">تُعرض هنا تفاصيل التجهيزات الفلاحية التي يصرّح بها صاحب المشروع، مثل الآلات وأنظمة الري والمخازن والحظائر ومعدات الإنتاج.</p></section>

          <section className="mt-8"><h2 className="border-r-4 border-[#527B63] pr-3 text-lg font-bold">3. الوضعية القانونية والوثائق</h2><div className="mt-2"><DetailRow label="وثائق الملكية" value="يحددها صاحب العرض"/><DetailRow label="وثائق المسح" value="يحددها صاحب العرض"/><DetailRow label="الوثائق والتراخيص الأخرى" value="يحددها صاحب العرض"/></div><p className="mt-3 rounded-xl bg-[#F4F6F4] p-3 text-xs leading-6 text-stone-500">المعلومات المتعلقة بالوثائق هي تصريحات صاحب العرض، ولا تمثل مصادقة من الموقع على صحتها أو صلاحيتها. يُنصح بالتحقق منها لدى الموثق والجهات المختصة.</p></section>

          <section className="mt-8"><h2 className="border-r-4 border-[#527B63] pr-3 text-lg font-bold">4. المعلومات المالية</h2><div className="mt-2"><DetailRow label="السعر الإجمالي" value="5 ملايير سنتيم"/><DetailRow label="قابلية التفاوض" value="يحدد عند نشر العرض"/></div></section>

          <section className="mt-8"><h2 className="border-r-4 border-[#527B63] pr-3 text-lg font-bold">5. وصف إضافي</h2><p className="mt-3 rounded-xl bg-[#F4F6F4] p-4 text-sm leading-7 text-stone-500">يظهر هنا الوصف الإضافي الذي يقدمه صاحب المشروع، إن توفر.</p></section>

          <section className="mt-8 rounded-2xl border border-[#C7D2C9] bg-[#F7F9F7] p-4"><h2 className="font-bold">التواصل مع صاحب العرض</h2><p className="mt-2 text-sm leading-7 text-stone-500">يظهر زر التواصل عبر واتساب هنا عند نشر إعلان حقيقي وإضافة رقم صاحب العرض.</p></section>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#E4EAE5] pt-5"><span className="text-sm font-semibold text-stone-500">تاريخ انتهاء الإعلان</span><span className="text-sm font-bold text-[#30483D]">يُحدد عند النشر</span></div>
        </section>
        <p className="mt-5 text-center text-xs leading-6 text-stone-500">هذه الصفحة نموذج تصميم فقط، ولا تمثل عرضاً عقارياً حقيقياً.</p>
      </div>
      <footer className="bg-[#1f302b] text-white"><div className="mx-auto max-w-7xl px-5 py-7"><p className="font-bold">الرواق الأبيض</p><p className="mt-1 text-xs text-white/60">للترقية العقارية — بوابتك العقارية في الجزائر</p></div></footer>
    </main>
  );
}
