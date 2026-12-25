import Link from "next/link";
import { notFound } from "next/navigation";
import { partnerSections, specialtySlug } from "../../partners-data";

export function generateStaticParams() {
  return partnerSections.flatMap((section) =>
    section.specialties.map((specialty) => ({
      section: section.slug,
      specialty: specialtySlug(specialty.fr),
    })),
  );
}

export const dynamicParams = false;

const sampleProfile = {
  name: "فلان بن فلان",
  location: "ولاية فلانية، بلدية فلانية",
  workScope:
    "يقتصر نشاطه على بلدية الإقامة، أو يمتد إلى بلديات الولاية وولايات أخرى بحسب طبيعة المهمة وتوفر ظروف التنقل والإقامة عند الحاجة.",
  certificateInstitution: "المؤسسة الفلانية",
  experience: "00 سنة من الخبرة",
};

const equipmentExamples = {
  machine: [
    ["نوع العرض", "للإيجار"],
    ["حالة الآلية", "في حالة تشغيل جيدة"],
    ["العلامة والطراز", "العلامة الفلانية — الطراز الفلاني"],
    ["سنة الصنع", "2020"],
    ["مقر الآلية", "ولاية فلانية، بلدية فلانية"],
    ["حالة المشغّل", "متاحة مع مشغّل أو بدونه حسب الاتفاق"],
    ["سعر الإيجار اليومي", "00 دج لليوم"],
    ["تكلفة النقل", "تحدد حسب المسافة وموقع الورشة"],
  ],
  operator: [
    ["اسم المشغّل", "فلان بن فلان"],
    ["مقر النشاط", "ولاية فلانية، بلدية فلانية"],
    ["الآليات التي يشغّلها", "الحفارات والجرافات وغرافات التحميل"],
    ["الخبرة المهنية", "00 سنة من الخبرة"],
    ["نطاق التنقل", "داخل بلدية الإقامة وبلديات الولاية، وخارجها حسب الاتفاق"],
    ["توفر الإقامة والتنقل", "حسب موقع المشروع ومدة المهمة"],
    ["طبيعة الخدمة", "تشغيل الآليات في مواقع البناء والأشغال العمومية"],
  ],
  maintenance: [
    ["اسم مقدم الخدمة أو المؤسسة", "فلان بن فلان / المؤسسة الفلانية"],
    ["مقر النشاط", "ولاية فلانية، بلدية فلانية"],
    ["أنواع الآليات", "الحفارات والجرافات والشاحنات والرافعات"],
    ["مجالات الصيانة", "ميكانيكية، هيدروليكية، كهربائية"],
    ["طبيعة التدخل", "صيانة دورية وتشخيص الأعطال والإصلاح"],
    ["مكان تقديم الخدمة", "في الورشة أو في موقع الآلية حسب الإمكانية"],
    ["قطع الغيار", "توفير القطع أو تركيب القطع التي يوفرها الزبون"],
    ["نطاق التنقل", "داخل الولاية وخارجها حسب الاتفاق"],
  ],
  supplier: [
    ["اسم المورد أو المؤسسة", "المؤسسة الفلانية"],
    ["مقر النشاط", "ولاية فلانية، بلدية فلانية"],
    ["المنتجات المتوفرة", "آليات، قطع غيار، ملحقات وتجهيزات"],
    ["أنواع الآليات وقطع الغيار", "تحدد حسب التخصص والمخزون المتاح"],
    ["العلامات التجارية", "العلامات التي يتعامل معها المورد"],
    ["حالة المنتجات", "جديدة أو مستعملة حسب المنتج"],
    ["خدمات إضافية", "الطلب والتوصيل وتوفير القطع حسب التوفر"],
    ["نطاق التوريد", "داخل الولاية أو إلى ولايات أخرى حسب الاتفاق"],
  ],
};

function EquipmentFields({ kind }: { kind: keyof typeof equipmentExamples }) {
  return (
    <dl className="grid gap-0 sm:grid-cols-2">
      {equipmentExamples[kind].map(([label, value], index) => (
        <div
          key={label}
          className={`border-b border-[#E2EAE4] px-6 py-5 sm:px-8 ${index % 2 === 0 ? "sm:border-l" : ""} ${index === equipmentExamples[kind].length - 1 ? "sm:col-span-2" : ""}`}
        >
          <dt className="text-sm font-extrabold text-[#52796B]">{label}</dt>
          <dd className="mt-2 text-sm font-bold leading-8 text-[#263F33]">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default async function SpecialtyPage({
  params,
}: {
  params: Promise<{ section: string; specialty: string }>;
}) {
  const { section: sectionSlug, specialty: specialtyPath } = await params;
  const section = partnerSections.find((item) => item.slug === sectionSlug);
  if (!section) notFound();

  const specialty = section.specialties.find(
    (item) => specialtySlug(item.fr) === specialtyPath,
  );
  if (!specialty) notFound();

  const isEquipment = section.slug === "equipment";
  const equipmentKind: keyof typeof equipmentExamples | null = !isEquipment
    ? null
    : specialty.fr === "Conducteurs d’Engins"
      ? "operator"
      : specialty.fr === "Techniciens de Maintenance des Engins"
        ? "maintenance"
        : specialty.fr === "Fournisseurs d’Engins & d’Équipements"
          ? "supplier"
          : "machine";

  const cardTitle = equipmentKind === "machine"
    ? "بطاقة آلية ومعدة"
    : equipmentKind === "operator"
      ? "بطاقة مشغّل آليات"
      : equipmentKind === "maintenance"
        ? "بطاقة خدمة صيانة"
        : equipmentKind === "supplier"
          ? "بطاقة مورد وتجهيزات"
          : "بطاقة مهنية";

  return (
    <main className="min-h-screen bg-[#E7EEE9] px-5 py-10 text-[#1D3029] md:py-14">
      <div className="mx-auto max-w-5xl">
        <nav aria-label="مسار التنقل" className="mb-6 flex flex-wrap items-center gap-2 rounded-xl border border-[#AFC4B6] bg-white px-4 py-3 text-sm font-bold text-[#344D40] shadow-sm">
          <Link href="/" className="hover:text-[#173B30]">الرواق الأبيض</Link>
          <span>←</span>
          <Link href="/partners" className="hover:text-[#173B30]">الشركاء والمهنيون</Link>
          <span>←</span>
          <Link href={"/partners/" + section.slug} className="hover:text-[#173B30]">{section.title}</Link>
        </nav>

        <header className="mb-8 rounded-[28px] border-2 border-[#789887] bg-white p-7 text-center shadow-[0_16px_36px_rgba(16,49,38,.14)] md:p-10">
          <p className="text-sm font-extrabold text-[#9A7136]">{isEquipment ? "الآليات والخدمات المرتبطة بها" : "التخصص المهني"}</p>
          <h1 className="mt-3 text-2xl font-black leading-10 text-[#173B30] md:text-4xl">{specialty.ar}</h1>
          <p className="mt-2 text-base font-extrabold leading-8 text-[#8B7042] md:text-lg" dir="ltr">{specialty.fr}</p>
          <p className="mt-5 text-sm font-bold leading-8 text-[#52645A]">{isEquipment ? "العروض والخدمات المتاحة في هذا التخصص" : "بطاقات المهنيين المسجلين في هذا التخصص"}</p>
        </header>

        <section aria-label="بطاقة نموذجية" className="mx-auto max-w-3xl">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-xl font-black text-[#173B30]">{cardTitle}</h2>
            <span className="rounded-full border border-[#B99A5D] bg-[#F3EEDF] px-4 py-2 text-xs font-black text-[#775D2E]">نموذج توضيحي</span>
          </div>

          <article className="overflow-hidden rounded-[26px] border-[3px] border-[#52796B] bg-white shadow-[0_18px_42px_rgba(16,49,38,.18)]">
            {equipmentKind ? (
              <>
                <div className="border-b border-[#D5E1D8] bg-gradient-to-l from-[#E6F0E9] to-[#F8F6EE] px-6 py-5 md:px-8">
                  <h3 className="text-xl font-black text-[#173B30]">
                    {equipmentKind === "machine" ? specialty.ar : equipmentKind === "operator" ? "مشغّل آليات — فلان بن فلان" : equipmentKind === "maintenance" ? "خدمات صيانة — المؤسسة الفلانية" : "توريد آليات وقطع غيار — المؤسسة الفلانية"}
                  </h3>
                  <p className="mt-2 text-sm font-bold text-[#52645A]">
                    {equipmentKind === "machine" ? "عرض نموذجي للبيع أو الإيجار" : "بيانات افتراضية توضيحية للخدمة"}
                  </p>
                </div>
                <EquipmentFields kind={equipmentKind} />
              </>
            ) : (
              <>
                <div className="border-b border-[#D5E1D8] bg-gradient-to-l from-[#E6F0E9] to-[#F8F6EE] px-6 py-5 md:px-8">
                  <h3 className="text-xl font-black text-[#173B30]">{sampleProfile.name}</h3>
                  <p className="mt-2 text-sm font-bold text-[#52645A]">{sampleProfile.location}</p>
                </div>
                <dl className="grid gap-0 sm:grid-cols-2">
                  <div className="border-b border-[#E2EAE4] px-6 py-5 sm:border-l sm:px-8">
                    <dt className="text-sm font-extrabold text-[#52796B]">نطاق العمل والتنقل</dt>
                    <dd className="mt-2 text-sm font-bold leading-8 text-[#263F33]">{sampleProfile.workScope}</dd>
                  </div>
                  <div className="border-b border-[#E2EAE4] px-6 py-5 sm:px-8">
                    <dt className="text-sm font-extrabold text-[#52796B]">المؤسسة المانحة للشهادة</dt>
                    <dd className="mt-2 text-sm font-bold leading-8 text-[#263F33]">{sampleProfile.certificateInstitution}</dd>
                  </div>
                  <div className="border-b border-[#E2EAE4] px-6 py-5 sm:border-l sm:px-8">
                    <dt className="text-sm font-extrabold text-[#52796B]">سنوات الخبرة</dt>
                    <dd className="mt-2 text-sm font-bold leading-8 text-[#263F33]">{sampleProfile.experience}</dd>
                  </div>
                  <div className="px-6 py-5 sm:col-span-2 sm:px-8">
                    <dt className="text-sm font-extrabold text-[#52796B]">الخبرة الميدانية</dt>
                    <dd className="mt-2 text-sm font-bold leading-8 text-[#263F33]">{specialty.description}</dd>
                  </div>
                </dl>
              </>
            )}
          </article>
          <p className="mt-3 text-center text-xs leading-7 text-[#66776D]">هذه بيانات افتراضية لعرض شكل البطاقة فقط، وليست بيانات إعلان أو مقدم خدمة حقيقي.</p>
        </section>

        <div className="mt-10 flex flex-wrap justify-center gap-3 text-center">
          <Link href={"/partners/" + section.slug} className="inline-flex rounded-xl border-2 border-[#52796B] bg-white px-6 py-3 font-extrabold text-[#1B4438] shadow-[0_8px_18px_rgba(16,49,38,.12)] hover:bg-[#F1F6F2]">العودة إلى تخصصات القسم</Link>
          <Link href="/partners" className="inline-flex rounded-xl border-2 border-[#52796B] bg-[#1B4438] px-6 py-3 font-extrabold text-white shadow-[0_8px_18px_rgba(16,49,38,.16)] hover:bg-[#245747]">الأقسام الرئيسية</Link>
        </div>
      </div>
    </main>
  );
}
