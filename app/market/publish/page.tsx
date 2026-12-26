import Link from "next/link";
import { MarketPublishForm } from "@/components/market/market-publish-form";

export const metadata = { title: "نشر إعلان في سوق البناء | الرواق الأبيض" };

export default function MarketPublishPage() {
  return (
    <main dir="rtl" className="min-h-screen bg-[#F0F5F1] px-4 py-8 text-[#20392D] sm:px-6 md:py-12">
      <div className="mx-auto max-w-4xl">
        <nav aria-label="مسار التنقل" className="mb-6 flex flex-wrap items-center gap-2 rounded-xl border border-[#C8D7CC] bg-white px-4 py-3 text-xs font-bold text-[#52675A] shadow-sm"><Link href="/" className="hover:text-[#17634C]">الرواق الأبيض</Link><span>←</span><Link href="/market" className="hover:text-[#17634C]">سوق البناء</Link><span>←</span><span>نشر إعلان</span></nav>
        <header className="mb-7 rounded-2xl border-2 border-[#315F4B] bg-gradient-to-l from-[#153D30] to-[#285F50] p-7 text-white shadow-lg md:p-9">
          <p className="text-xs font-black text-[#E3C995]">واجهة تقديم إعلان تجريبية</p><h1 className="mt-2 text-2xl font-black md:text-3xl">أضف إعلاناً إلى سوق البناء</h1><p className="mt-3 text-sm leading-8 text-[#E6F0E9]">أدخل معلومات المنتج وحدد حالته ونوع المعاملة وموقعه، ثم أرفق الصور لمعاينتها قبل أي إرسال مستقبلي.</p>
        </header>
        <MarketPublishForm />
        <p className="mt-7 text-center text-xs leading-6 text-[#75847A]">الاستمارة الحالية للمعاينة فقط. لا يوجد إرسال أو حفظ أو رفع فعلي للصور في هذه المرحلة.</p>
      </div>
    </main>
  );
}
