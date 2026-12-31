import Link from "next/link";

export const metadata = {
  title: "الإبلاغ عن خلل | الرواق الأبيض",
  description: "أبلغ عن مشكلة تقنية أو قدم ملاحظة تساعدنا على تحسين تجربة استخدام الرواق الأبيض.",
};

const issueGroups = [
  { number: "01", title: "أعطال الواجهة والتصفح", items: ["بطء التحميل أو تعليق الصفحات", "مشاكل العرض على الهاتف أو الحاسوب", "روابط معطلة أو صفحات فارغة", "مشاكل اللغة والاتجاه والأرقام والتواريخ"] },
  { number: "02", title: "أعطال استمارات الطلب والنشر", items: ["فشل إرسال الاستمارة", "فقدان البيانات بعد ظهور خطأ", "مشاكل رفع الصور أو المرفقات", "عدم وضوح الحقول الإجبارية والاختيارية"] },
  { number: "03", title: "أعطال المراجعة والبحث والإعلانات", items: ["تأخر ظهور الطلب أو اختلاف حالته", "نتائج بحث أو تصفية غير دقيقة", "تكرار إعلان أو اختفاؤه", "صعوبة تعديل بيانات طلب سابق"] },
  { number: "04", title: "ملاحظات واقتراحات أخرى", items: ["غياب تأكيد استلام الطلب أو رقم المتابعة", "ملاحظات حول شروط النشر والتواصل", "ملاحظات مستقبلية حول الرسوم أو الإيصالات", "اقتراح لتطوير المنصة"] },
];

export default function ReportIssuePage() {
  return (
    <main dir="rtl" className="min-h-screen bg-[#F0F4F1] px-4 py-8 text-[#24392F] sm:px-6 md:py-12">
      <div className="mx-auto max-w-5xl">
        <nav aria-label="مسار التنقل" className="mb-6 flex flex-wrap items-center gap-2 rounded-xl border border-[#CEDBD2] bg-white px-4 py-3 text-xs font-bold text-[#63766A] shadow-sm">
          <Link href="/" className="hover:text-[#17634C]">الرواق الأبيض</Link><span>←</span><span className="text-[#245B43]">الإبلاغ عن خلل</span>
        </nav>
        <header className="rounded-[28px] border-2 border-[#315F4B] bg-gradient-to-l from-[#153D30] via-[#1E5843] to-[#285F50] px-6 py-9 text-white shadow-[0_18px_42px_rgba(20,62,46,.18)] md:px-10 md:py-12">
          <p className="text-xs font-black tracking-[.16em] text-[#E3C995]">نحو تجربة استخدام أفضل</p>
          <h1 className="mt-3 text-3xl font-black md:text-4xl">الإبلاغ عن خلل أو تقديم ملاحظة</h1>
          <p className="mt-4 max-w-3xl text-sm leading-8 text-[#E6F0E9] md:text-base">نسعى إلى تحسين تجربة استخدام الرواق الأبيض باستمرار. إذا واجهت مشكلة أثناء التصفح أو تقديم طلب نشر، أو لاحظت خللاً في المعلومات أو الخدمات، يمكنك إبلاغنا لمساعدتنا على تحديده ومعالجته.</p>
        </header>
        <section className="mt-8">
          <div className="mb-5"><h2 className="text-2xl font-black text-[#214632]">ما نوع الملاحظة التي تريد الإبلاغ عنها؟</h2><p className="mt-2 text-sm leading-7 text-[#68766D]">اختر التصنيف الأقرب إلى المشكلة؛ ستساعد هذه المعلومات على توجيه البلاغ إلى مساره الصحيح.</p></div>
          <div className="grid gap-4 md:grid-cols-2">
            {issueGroups.map((group) => (
              <article key={group.number} className="rounded-[22px] border-2 border-[#CEDBD2] bg-white p-6 shadow-[0_8px_22px_rgba(27,63,48,.07)]">
                <span className="text-xs font-black tracking-widest text-[#A27B42]">{group.number}</span><h3 className="mt-2 text-lg font-black text-[#214632]">{group.title}</h3>
                <ul className="mt-4 space-y-2 text-sm leading-7 text-[#5F7065]">{group.items.map((item) => <li key={item} className="flex gap-2"><span className="font-black text-[#9A7441]">•</span><span>{item}</span></li>)}</ul>
              </article>
            ))}
          </div>
        </section>
        <section className="mt-9 rounded-[26px] border-2 border-[#CEDBD2] bg-white p-6 shadow-[0_10px_28px_rgba(27,63,48,.07)] md:p-8">
          <h2 className="text-2xl font-black text-[#214632]">تفاصيل البلاغ</h2>
          <p className="mt-2 text-sm leading-7 text-[#68766D]">هذه معاينة شكلية للاستمار ة؛ سيُفعّل الإرسال بعد ربطها بنظام استقبال البلاغات في الإدارة المركزية.</p>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <label className="grid gap-2 text-sm font-bold text-[#345342]">تصنيف البلاغ<select disabled className="min-h-12 rounded-xl border border-[#C9D8CE] bg-[#F7F9F7] px-3 text-[#75847A]"><option>اختر نوع المشكلة</option>{issueGroups.map(g=><option key={g.number}>{g.title}</option>)}</select></label>
            <label className="grid gap-2 text-sm font-bold text-[#345342]">درجة التأثير (اختياري)<select disabled className="min-h-12 rounded-xl border border-[#C9D8CE] bg-[#F7F9F7] px-3 text-[#75847A]"><option>يمكنك ترك هذا الحقل فارغاً</option><option>حرج — يمنع استخدام صفحة أو وظيفة</option><option>متوسط — يعيق بعض الوظائف</option><option>بسيط — مشكلة شكلية أو ملاحظة</option></select></label>
            <label className="grid gap-2 text-sm font-bold text-[#345342] sm:col-span-2">وصف المشكلة أو الملاحظة<textarea disabled rows={5} placeholder="اشرح ما حدث، والخطوات التي أدت إلى ظهور المشكلة..." className="rounded-xl border border-[#C9D8CE] bg-[#F7F9F7] p-4 text-sm leading-7 text-[#344B3D] placeholder:text-[#9AA69E]" /></label>
            <label className="grid gap-2 text-sm font-bold text-[#345342]">رابط الصفحة المتأثرة (اختياري)<input disabled type="url" placeholder="سيُملأ تلقائياً عند الإمكان" className="min-h-12 rounded-xl border border-[#C9D8CE] bg-[#F7F9F7] px-3 text-sm placeholder:text-[#9AA69E]" /></label>
            <label className="grid gap-2 text-sm font-bold text-[#345342]">وسيلة تواصل (اختياري)<input disabled type="text" placeholder="بريد إلكتروني أو رقم هاتف" className="min-h-12 rounded-xl border border-[#C9D8CE] bg-[#F7F9F7] px-3 text-sm placeholder:text-[#9AA69E]" /></label>
            <label className="grid gap-2 text-sm font-bold text-[#345342] sm:col-span-2">لقطة شاشة توضح المشكلة (اختياري)<input disabled type="file" accept="image/png,image/jpeg,image/webp" className="rounded-xl border border-[#C9D8CE] bg-[#F7F9F7] p-3 text-sm text-[#718075]" /></label>
          </div>
          <div className="mt-6 rounded-xl border border-[#E5D9B9] bg-[#FBF7ED] p-4 text-xs leading-7 text-[#705D35]">لا ترفق كلمات مرور أو وثائق هوية أو ملكية أو بيانات مالية. قد تساعدنا معلومات الجهاز والمتصفح ورابط الصفحة ولقطة الشاشة على إعادة إنتاج المشكلة، وسيقتصر جمع المعلومات التقنية على ما يلزم لمعالجة البلاغ.</div>
          <button type="button" disabled className="mt-6 min-h-12 cursor-not-allowed rounded-xl bg-[#789184] px-7 text-sm font-black text-white opacity-80">سيُفعّل إرسال البلاغ بعد ربط نظام الاستقبال</button>
        </section>
        <aside className="mt-7 rounded-2xl border border-[#D5DFD8] bg-[#E6EEE8] p-5 text-sm leading-7 text-[#52685A]"><strong className="text-[#245B43]">ملاحظة حول المراجعة:</strong> تخضع طلبات النشر لمراجعة يدوية قبل اعتمادها. صفحة الإبلاغ مخصصة للأعطال والملاحظات، ولا تُعد بديلاً عن مسار متابعة طلبات النشر.</aside>
      </div>
    </main>
  );
}
