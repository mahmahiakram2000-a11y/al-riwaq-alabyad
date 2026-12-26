import Link from "next/link";
import { PartnerRegistrationForm } from "@/components/partners/partner-registration-form";

export const metadata = { title: "تسجيل شريك أو مهني | الرواق الأبيض" };

export default function PartnerRegistrationPage() {
  return (
    <main dir="rtl" className="min-h-screen bg-[#F0F5F1] px-4 py-9 text-[#20392D] sm:px-6 md:py-14">
      <div className="mx-auto max-w-5xl">
        <nav aria-label="مسار التنقل" className="mb-6 flex flex-wrap items-center gap-2 rounded-xl border border-[#C8D7CC] bg-white px-4 py-3 text-xs font-bold text-[#52675A] shadow-sm">
          <Link href="/" className="hover:text-[#17634C]">الرواق الأبيض</Link><span>←</span><Link href="/publish" className="hover:text-[#17634C]">بوابة النشر</Link><span>←</span><span>تسجيل مهني</span>
        </nav>
        <header className="mb-7 rounded-[26px] border-2 border-[#315F4B] bg-gradient-to-l from-[#153D30] via-[#205441] to-[#2D6B58] p-7 text-white shadow-[0_16px_36px_rgba(23,62,46,.16)] md:p-9">
          <p className="text-xs font-black text-[#E3C995]">الشركاء والمهنيون</p>
          <h1 className="mt-2 text-2xl font-black leading-relaxed md:text-3xl">استمارة تسجيل مهني أو مؤسسة</h1>
          <p className="mt-3 max-w-3xl text-sm leading-8 text-[#E7F0E9]">اختر طبيعة نشاطك وتخصصك، ثم أضف معلومات التعريف المهني ونطاق العمل والصور المناسبة. يمكنك معاينة الملف قبل إرساله في المرحلة الوظيفية.</p>
        </header>
        <PartnerRegistrationForm />
      </div>
    </main>
  );
}
