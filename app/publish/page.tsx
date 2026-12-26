import Link from "next/link";

export const metadata = { title: "بوابة نشر الإعلانات | الرواق الأبيض" };

const destinations = [
  {
    number: "01",
    title: "العروض العقارية",
    subtitle: "العقارات والأراضي والمشاريع وقاعات الأفراح",
    description: "اطّلع على رسوم النشر ومدده، ثم انتقل إلى استمارة العقار لإدخال البيانات وإرفاق الصور ومعاينة الإعلان قبل الإرسال.",
    href: "/publish-property",
    action: "التعرف على رسوم نشر العقارات",
    status: "صفحة الرسوم متاحة",
    statusTone: "green",
    details: ["بيانات العقار وموقعه", "صور العقار ومعاينتها", "مراجعة الطلب قبل النشر"],
  },
  {
    number: "02",
    title: "سوق البناء",
    subtitle: "مواد البناء والتجهيزات والأدوات وقطع الغيار",
    description: "قدّم عرضاً لمنتج أو معدّة، وحدد التصنيف والحالة والسعر والموقع. الاستمارة الحالية تجريبية وتتيح معاينة الصور وترتيبها.",
    href: "/market/publish",
    action: "فتح استمارة سوق البناء",
    status: "استمارة معاينة تجريبية",
    statusTone: "blue",
    details: ["اختيار النوع والصنف", "مواصفات فنية بحسب النوع", "معاينة الصور وحذفها واستبدالها"],
  },
  {
    number: "03",
    title: "الشركاء والمهنيون",
    subtitle: "المهندسون والحرفيون والمؤسسات ومشغلو الآليات",
    description: "قدّم ملفك كمهني مستقل أو مؤسسة أو مقاول أو مزوّد آليات ومعدات، وحدد تخصصك ونطاق عملك وأرفق صور الأعمال لمعاينتها قبل الإرسال.",
    href: "/partners/register",
    action: "فتح استمارة تسجيل مهني",
    status: "استمارة معاينة تجريبية",
    statusTone: "blue",
    details: ["البيانات المهنية الأساسية", "مجال النشاط والتنقل", "صور الأعمال والإنجازات"],
  },
  {
    number: "04",
    title: "عروض العمل",
    subtitle: "فرص التوظيف في العقار والبناء والمهن المرتبطة",
    description: "سيُخصص هذا المسار للجهات التي ترغب في عرض فرص العمل. تصميم استمارات الوظائف والترشح والسير الذاتية مؤجل إلى المرحلة الوظيفية.",
    href: "/jobs",
    action: "زيارة صفحة عروض العمل",
    status: "قيد الإعداد",
    statusTone: "neutral",
    details: ["بيانات الجهة وعرض العمل", "شروط ومؤهلات الوظيفة", "استقبال الترشحات في مرحلة لاحقة"],
  },
];

const statusClasses = {
  green: "border-[#B9D7C2] bg-[#EDF6EF] text-[#286344]",
  blue: "border-[#BED1E3] bg-[#EFF5FA] text-[#365E80]",
  amber: "border-[#E3D2A8] bg-[#FBF7EA] text-[#80652F]",
  neutral: "border-[#D5DED8] bg-[#F3F6F3] text-[#64736A]",
};

export default function PublishHubPage() {
  return (
    <main dir="rtl" className="min-h-screen bg-[#F0F5F1] px-4 py-9 text-[#20392D] sm:px-6 md:py-14">
      <div className="mx-auto max-w-6xl">
        <nav aria-label="مسار التنقل" className="mb-6 flex items-center gap-2 rounded-xl border border-[#C8D7CC] bg-white px-4 py-3 text-xs font-bold text-[#52675A] shadow-sm">
          <Link href="/" className="hover:text-[#17634C]">الرواق الأبيض</Link><span>←</span><span>بوابة نشر الإعلانات</span>
        </nav>

        <header className="overflow-hidden rounded-[28px] border-2 border-[#315F4B] bg-gradient-to-l from-[#153D30] via-[#205441] to-[#2D6B58] p-7 text-white shadow-[0_18px_42px_rgba(23,62,46,.18)] md:p-10">
          <p className="text-xs font-black tracking-wide text-[#E3C995]">الرواق الأبيض للترقية العقارية</p>
          <h1 className="mt-3 text-3xl font-black leading-relaxed md:text-4xl">بوابة نشر الإعلانات</h1>
          <p className="mt-4 max-w-3xl text-sm leading-8 text-[#E7F0E9] md:text-base">
            اختر المجال المناسب لإعلانك أو نشاطك. تختلف البيانات المطلوبة وطريقة تقديمها بحسب طبيعة العرض، وتخضع الطلبات لمراجعة إدارة الرواق الأبيض قبل نشرها.
          </p>
          <div className="mt-7 grid gap-3 text-xs font-bold sm:grid-cols-3">
            <div className="rounded-xl border border-white/20 bg-white/10 px-4 py-3">1. اختر مجال النشر</div>
            <div className="rounded-xl border border-white/20 bg-white/10 px-4 py-3">2. جهّز المعلومات والصور</div>
            <div className="rounded-xl border border-white/20 bg-white/10 px-4 py-3">3. مراجعة الإدارة قبل النشر</div>
          </div>
        </header>

        <section className="mt-8 grid gap-5 md:grid-cols-2" aria-label="مجالات النشر">
          {destinations.map((item) => (
            <article key={item.number} className="flex h-full flex-col rounded-2xl border-2 border-[#C8D8CD] bg-white p-5 shadow-[0_8px_24px_rgba(34,67,48,.08)] transition duration-200 hover:-translate-y-1 hover:border-[#8EAF9A] hover:shadow-[0_16px_32px_rgba(34,67,48,.13)] md:p-7">
              <div className="flex items-start justify-between gap-3">
                <span className="flex h-10 min-w-10 items-center justify-center rounded-xl border border-[#D5E2D8] bg-[#F1F6F2] text-sm font-black text-[#285C49]">{item.number}</span>
                <span className={`rounded-full border px-3 py-1.5 text-[11px] font-extrabold ${statusClasses[item.statusTone as keyof typeof statusClasses]}`}>{item.status}</span>
              </div>
              <h2 className="mt-5 text-xl font-black text-[#214632] md:text-2xl">{item.title}</h2>
              <p className="mt-1 text-xs font-bold text-[#718176]">{item.subtitle}</p>
              <p className="mt-4 text-sm leading-8 text-[#596C60]">{item.description}</p>
              <ul className="mt-4 grid gap-2 border-t border-[#E5ECE7] pt-4 text-xs font-semibold text-[#52675A] sm:grid-cols-2">
                {item.details.map((detail) => <li key={detail} className="flex gap-2"><span className="text-[#438064]">✓</span><span>{detail}</span></li>)}
              </ul>
              <div className="mt-auto pt-6">
                <Link href={item.href} className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-[#2C7156] bg-[#236047] px-5 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#194B38] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#236047]">
                  {item.action} <span className="mr-2" aria-hidden="true">←</span>
                </Link>
              </div>
            </article>
          ))}
        </section>

        <section className="mt-8 grid gap-5 lg:grid-cols-[1.2fr_.8fr]">
          <div className="rounded-2xl border-2 border-[#C8D8CD] bg-white p-6 shadow-sm md:p-7">
            <h2 className="text-lg font-black text-[#214632]">ماذا يحدث بعد تقديم الطلب؟</h2>
            <ol className="mt-4 space-y-3 text-sm leading-7 text-[#596C60]">
              <li><strong className="text-[#285C49]">استلام الطلب:</strong> تُراجع الإدارة المعلومات والصور المرسلة.</li>
              <li><strong className="text-[#285C49]">المراجعة:</strong> قد يُقبل الطلب أو يُعاد لصاحبه لاستكمال تعديل مطلوب أو يُرفض مع توضيح السبب.</li>
              <li><strong className="text-[#285C49]">النشر:</strong> لا يظهر الإعلان للزوار إلا بعد موافقة الإدارة واستكمال المتطلبات المعلنة.</li>
            </ol>
          </div>
          <aside className="rounded-2xl border-2 border-[#D8CBAA] bg-[#FBF8EF] p-6 shadow-sm md:p-7">
            <h2 className="text-lg font-black text-[#65532F]">خصوصيتك وحدود دور المنصة</h2>
            <p className="mt-3 text-sm leading-8 text-[#74684D]">
              لا تطلب المنصة وثائق الهوية أو الملكية أو العقود. دور الرواق الأبيض هو التعريف بالعروض وربط الأطراف فقط؛ وعند الاتفاق، تُستكمل الإجراءات والتعاقدات الرسمية لدى موثق معتمد خارج المنصة.
            </p>
            <p className="mt-3 border-t border-[#E8DEC5] pt-3 text-xs leading-7 text-[#74684D]">
              لا يوجد دفع إلكتروني داخل الموقع. إذا طُلب إثبات دفع رسوم النشر، فيُخصص للإدارة للمراجعة ولا يُعرض ضمن الإعلان العام.
            </p>
          </aside>
        </section>

        <p className="mt-7 text-center text-xs leading-7 text-[#718176]">
          بعض المسارات في هذه المرحلة تجريبية أو قيد التصميم. لا يعني فتح صفحة المعاينة إرسال طلب حقيقي أو حفظ بيانات أو نشر إعلان.
        </p>
      </div>
    </main>
  );
}
