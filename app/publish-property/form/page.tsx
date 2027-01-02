import Link from "next/link";
import { PropertyPublishForm } from "@/components/properties/property-publish-form";

export const metadata = { title: "استمارة نشر عقار | الرواق الأبيض" };

export default function PropertyPublishFormPage() {
  return (
    <main dir="rtl" className="min-h-screen bg-[#F0F5F1] px-4 py-9 text-[#20392D] sm:px-6 md:py-14">
      <div className="mx-auto max-w-5xl">
        <nav aria-label="مسار التنقل" className="mb-6 flex items-center gap-2 rounded-xl border border-[#C8D7CC] bg-white px-4 py-3 text-xs font-bold text-[#52675A] shadow-sm">
          <Link href="/" className="hover:text-[#17634C]">الرواق الأبيض</Link><span>←</span><Link href="/publish" className="hover:text-[#17634C]">بوابة النشر</Link><span>←</span><span>نشر عقار</span>
        </nav>
        <header className="mb-7 rounded-[26px] border-2 border-[#315F4B] bg-gradient-to-l from-[#153D30] via-[#205441] to-[#2D6B58] p-7 text-white shadow-[0_16px_36px_rgba(23,62,46,.16)] md:p-9">
          <p className="text-xs font-black text-[#E3C995]">العروض العقارية</p>
          <h1 className="mt-2 text-2xl font-black leading-relaxed md:text-3xl">استمارة تقديم طلب نشر عقار</h1>
          <p className="mt-3 max-w-3xl text-sm leading-8 text-[#E7F0E9]">أدخل المعلومات الأساسية واختر الصور التي تريد عرضها. يمكنك معاينة الإعلان وتعديل البيانات والصور قبل الانتقال إلى مرحلة الإرسال الفعلي.</p>
        </header>
        <PropertyPublishForm />
      </div>
    </main>
  );
}
