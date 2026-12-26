const reasons = [
  "خطأ برمجي صعّب التصفح",
  "عنصر مفقود يُفترض وجوده",
  "ميزة أو زر لا يعمل كما ينبغي",
  "مشكلة في عرض الصفحة على الهاتف أو الحاسوب",
  "سبب آخر",
];

export function ReportForm() {
  return (
    <form className="mt-8 grid gap-5" aria-describedby="report-status">
      <div className="grid gap-2">
        <label htmlFor="report-reason" className="text-sm font-extrabold text-[#24483A]">نوع البلاغ</label>
        <select id="report-reason" name="reason" required className="min-h-12 rounded-xl border border-[#AFC5B7] bg-[#F8FBF8] px-4 py-3 text-sm text-[#1D3029] outline-none focus:border-[#26735B] focus:ring-2 focus:ring-[#26735B]/20">
          <option value="">اختر سبب البلاغ</option>
          {reasons.map((reason) => <option key={reason} value={reason}>{reason}</option>)}
        </select>
      </div>
      <div className="grid gap-2">
        <label htmlFor="report-page" className="text-sm font-extrabold text-[#24483A]">الصفحة التي ظهر فيها الخلل</label>
        <input id="report-page" name="page" type="text" placeholder="مثال: سوق البناء أو العروض العقارية" className="min-h-12 rounded-xl border border-[#AFC5B7] bg-[#F8FBF8] px-4 py-3 text-sm outline-none focus:border-[#26735B] focus:ring-2 focus:ring-[#26735B]/20" />
      </div>
      <div className="grid gap-2">
        <label htmlFor="report-details" className="text-sm font-extrabold text-[#24483A]">تفاصيل المشكلة</label>
        <textarea id="report-details" name="details" required rows={6} placeholder="اشرح ما حدث، وما الخطوات التي أدت إلى ظهور المشكلة..." className="rounded-xl border border-[#AFC5B7] bg-[#F8FBF8] px-4 py-3 text-sm leading-7 outline-none focus:border-[#26735B] focus:ring-2 focus:ring-[#26735B]/20" />
      </div>
      <p id="report-status" className="rounded-xl border border-[#D8C69D] bg-[#FBF7EC] p-4 text-sm leading-7 text-[#6B5429]">
        نموذج الإبلاغ جاهز من ناحية الواجهة، لكن استقبال البلاغات وحفظها لم يُربط بعد بخدمة خلفية آمنة أو بجدول مخصص في قاعدة البيانات. لذلك لم نضع زر إرسال يوهمك بأن البلاغ قد سُجّل. ستُفعّل عملية الإرسال بعد تجهيز مسار الاستقبال وصلاحيات الإدارة.
      </p>
      <button type="button" disabled className="min-h-12 cursor-not-allowed rounded-xl bg-[#A9B9AF] px-6 py-3 text-sm font-black text-white opacity-80">
        الإرسال غير متاح حالياً
      </button>
    </form>
  );
}
