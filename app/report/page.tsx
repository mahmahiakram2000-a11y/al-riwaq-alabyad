import type { Metadata } from "next";
import { ReportForm } from "@/components/report/report-form";

export const metadata: Metadata = {
  title: "الإبلاغ عن خلل | الرواق الأبيض",
  description: "صفحة الإبلاغ عن الأعطال والملاحظات التقنية في منصة الرواق الأبيض.",
};

export default function ReportPage() {
  return (
    <main className="min-h-screen bg-[#EEF3F0] px-5 py-12 text-[#1D3029]">
      <div className="mx-auto max-w-3xl">
        <div className="rounded-[28px] border-2 border-[#A9C2B3] bg-white p-6 shadow-[0_18px_42px_rgba(24,60,43,.12)] md:p-10">
          <p className="text-sm font-black text-[#A07836]">ملاحظاتك تساعدنا على التحسين</p>
          <h1 className="mt-3 text-3xl font-black text-[#153B2E] md:text-4xl">الإبلاغ عن خلل</h1>
          <p className="mt-4 text-sm leading-8 text-[#52665B]">
            استخدم هذه الصفحة لوصف مشكلة واجهتك أثناء التصفح، مثل صعوبة الاستخدام أو غياب عنصر أو تعطل زر.
          </p>
          <ReportForm />
        </div>
      </div>
    </main>
  );
}
