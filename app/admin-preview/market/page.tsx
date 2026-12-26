import Link from "next/link";
import { MarketReviewPreview } from "@/components/admin/market-review-preview";

export const metadata = { title: "معاينة إدارة سوق البناء | الرواق الأبيض" };

export default function MarketAdminPreviewPage() {
  return (
    <main dir="rtl" className="min-h-screen bg-[#F0F5F1] px-4 py-8 text-[#20392D] sm:px-6 md:py-12">
      <div className="mx-auto max-w-7xl">
        <nav aria-label="مسار التنقل" className="mb-6 flex flex-wrap items-center gap-2 rounded-xl border border-[#C8D7CC] bg-white px-4 py-3 text-xs font-bold text-[#52675A] shadow-sm"><Link href="/" className="hover:text-[#17634C]">الرواق الأبيض</Link><span>←</span><span>معاينة الإدارة</span></nav>
        <header className="mb-7 rounded-2xl border-2 border-[#315F4B] bg-gradient-to-l from-[#153D30] to-[#285F50] p-7 text-white shadow-lg md:p-9">
          <p className="text-xs font-black text-[#E3C995]">تصور واجهة لوحة الإدارة</p><h1 className="mt-2 text-2xl font-black md:text-3xl">إدارة طلبات سوق البناء</h1><p className="mt-3 max-w-3xl text-sm leading-8 text-[#E6F0E9]">معاينة شكلية لمسار استقبال الإعلانات ومراجعتها وإعادتها للتعديل أو قبولها أو رفضها قبل النشر.</p>
        </header>
        <MarketReviewPreview />
      </div>
    </main>
  );
}
