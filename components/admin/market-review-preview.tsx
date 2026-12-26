"use client";

import { useMemo, useState } from "react";

type ReviewStatus = "pending" | "approved" | "revision" | "rejected";
type RequestItem = { id: string; title: string; category: string; applicant: string; location: string; date: string; status: ReviewStatus; image: string };

const initialRequests: RequestItem[] = [
  { id: "REQ-MK-0261", title: "حديد تسليح بأقطار مختلفة", category: "مواد البناء الأساسية", applicant: "مورد تجريبي", location: "الدار البيضاء، الجزائر", date: "26 ديسمبر 2026", status: "pending", image: "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=500&q=80" },
  { id: "REQ-MK-0260", title: "خلاطة إسمنت صغيرة للكراء", category: "الأدوات والعتاد", applicant: "ورشة تجريبية", location: "باب الزوار، الجزائر", date: "25 ديسمبر 2026", status: "revision", image: "https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=500&q=80" },
  { id: "REQ-MK-0259", title: "بلاط سيراميك للأرضيات", category: "مواد التشطيب والديكور", applicant: "محل تجريبي", location: "وهران", date: "24 ديسمبر 2026", status: "approved", image: "https://images.unsplash.com/photo-1517581177682-a085bb7ffb15?auto=format&fit=crop&w=500&q=80" },
];

const statusLabels: Record<ReviewStatus, string> = { pending: "بانتظار المراجعة", approved: "مقبول تجريبياً", revision: "يتطلب تعديلاً", rejected: "مرفوض تجريبياً" };

export function MarketReviewPreview() {
  const [requests, setRequests] = useState(initialRequests);
  const [filter, setFilter] = useState<"all" | ReviewStatus>("all");
  const visible = useMemo(() => requests.filter((request) => filter === "all" || request.status === filter), [requests, filter]);
  const changeStatus = (id: string, status: ReviewStatus) => setRequests((current) => current.map((request) => request.id === id ? { ...request, status } : request));
  const counts = { pending: requests.filter((item) => item.status === "pending").length, approved: requests.filter((item) => item.status === "approved").length, revision: requests.filter((item) => item.status === "revision").length, rejected: requests.filter((item) => item.status === "rejected").length };

  return (
    <div className="space-y-7">
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[["بانتظار المراجعة", counts.pending, "border-[#D8C79D] bg-[#FBF7ED]"], ["مقبول", counts.approved, "border-[#AFCDB8] bg-[#EDF6EF]"], ["يتطلب تعديلاً", counts.revision, "border-[#B8C8D9] bg-[#EFF4FA]"], ["مرفوض", counts.rejected, "border-[#DFC1B9] bg-[#FBF0ED]"]].map(([label, value, style]) => <div key={String(label)} className={`rounded-2xl border-2 p-5 shadow-sm ${style}`}><p className="text-xs font-extrabold text-[#586B5E]">{label}</p><p className="mt-2 text-3xl font-black tabular-nums text-[#244735]">{value}</p></div>)}
      </section>
      <section className="rounded-2xl border-2 border-[#C8D8CD] bg-white p-5 shadow-sm md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-black text-[#214632]">طلبات النشر</h2><p className="mt-1 text-xs text-[#718176]">نماذج افتراضية لتوضيح مسار مراجعة الطلبات</p></div><label className="flex items-center gap-2 text-xs font-bold text-[#53695B]">الحالة<select value={filter} onChange={(event) => setFilter(event.target.value as typeof filter)} className="min-h-10 rounded-lg border border-[#C5D4C9] bg-[#F8FAF8] px-3"><option value="all">كل الطلبات</option><option value="pending">بانتظار المراجعة</option><option value="revision">يتطلب تعديلاً</option><option value="approved">مقبول</option><option value="rejected">مرفوض</option></select></label></div>
        <div className="mt-5 space-y-4">
          {visible.map((request) => <article key={request.id} className="grid gap-4 rounded-xl border border-[#D7E2DA] bg-[#FBFCFB] p-4 md:grid-cols-[148px_1fr] md:p-5">
            <img src={request.image} alt="" className="aspect-[4/3] w-full rounded-lg object-cover md:h-full" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-[11px] font-black text-[#8A7652]">{request.id}</p><h3 className="mt-1 text-base font-black leading-7 text-[#244735]">{request.title}</h3></div><span className="rounded-full border border-[#C9D8CD] bg-white px-3 py-1 text-[11px] font-extrabold text-[#466451]">{statusLabels[request.status]}</span></div>
              <div className="mt-3 grid gap-2 text-xs font-bold text-[#66776C] sm:grid-cols-2"><p>القسم: {request.category}</p><p>مقدم الطلب: {request.applicant}</p><p>الموقع: {request.location}</p><p>تاريخ الطلب: {request.date}</p></div>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-[#E5ECE7] pt-4">
                <button type="button" onClick={() => changeStatus(request.id, "approved")} className="rounded-lg border border-[#AFCDB8] bg-[#EDF6EF] px-3 py-2 text-xs font-extrabold text-[#2F6846]">قبول تجريبي</button>
                <button type="button" onClick={() => changeStatus(request.id, "revision")} className="rounded-lg border border-[#B8C8D9] bg-[#EFF4FA] px-3 py-2 text-xs font-extrabold text-[#3D5D7C]">طلب تعديل تجريبي</button>
                <button type="button" onClick={() => changeStatus(request.id, "rejected")} className="rounded-lg border border-[#DFC1B9] bg-[#FBF0ED] px-3 py-2 text-xs font-extrabold text-[#8C4C3C]">رفض تجريبي</button>
                <button type="button" onClick={() => changeStatus(request.id, "pending")} className="rounded-lg border border-[#C8D8CD] bg-white px-3 py-2 text-xs font-extrabold text-[#52675A]">إعادة إلى الانتظار</button>
              </div>
            </div>
          </article>)}
          {!visible.length ? <p className="rounded-xl border border-dashed border-[#C8D8CD] p-8 text-center text-sm text-[#718176]">لا توجد طلبات بهذه الحالة في البيانات التجريبية.</p> : null}
        </div>
      </section>
      <p className="rounded-xl border border-[#DCCBA5] bg-[#FBF7ED] p-4 text-xs font-bold leading-7 text-[#725D36]">هذه واجهة تصميم تجريبية ببيانات وهمية. تغييرات الحالة تعمل داخل المتصفح فقط ولا تحفظ أي قرار ولا تقبل أو ترفض طلباً حقيقياً. لا توجد مصادقة أو صلاحيات إدارية مفعّلة هنا.</p>
    </div>
  );
}
