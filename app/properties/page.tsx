"use client";

import Link from "next/link";

const groups = [
  {
    number: "01",
    title: "الأراضي المعروضة للبيع",
    description: "اختر طبيعة الأرض التي تبحث عنها.",
    icon: "▱",
    categories: [
      { title: "أراضٍ في منطقة حضرية", icon: "⌂" },
      { title: "أراضٍ في منطقة فلاحية", icon: "♧" },
      { title: "أراضٍ في منطقة صناعية", icon: "▥" },
      { title: "أراضٍ في منطقة سياحية", icon: "⌖" },
    ],
  },
  {
    number: "02",
    title: "المباني المعروضة للبيع",
    description: "وحدات ومبانٍ جاهزة للبيع بمختلف استعمالاتها.",
    icon: "▦",
    categories: [
      { title: "شقق داخل العمارات", icon: "▤" },
      { title: "منازل مستقلة", icon: "⌂" },
      { title: "محلات تجارية", icon: "▣" },
      { title: "مكاتب خدماتية", icon: "▥" },
    ],
  },
  {
    number: "03",
    title: "المشاريع المعروضة للبيع",
    description: "فرص ومشاريع وأصول موجهة للاستثمار.",
    icon: "⌑",
    categories: [
      { title: "المشاريع الاستثمارية", icon: "◈" },
      { title: "المشاريع الفلاحية", icon: "♧" },
      { title: "المصانع والورشات", icon: "▦" },
      { title: "الأصول التجارية", icon: "▣" },
    ],
  },
  {
    number: "04",
    title: "العقارات المعروضة للكراء",
    description: "فضاءات سكنية وتجارية متاحة للكراء.",
    icon: "⌂",
    categories: [
      { title: "محلات تجارية", icon: "▣" },
      { title: "شقق داخل العمارات", icon: "▤" },
      { title: "منازل مستقلة", icon: "⌂" },
      { title: "قاعات الأفراح", icon: "◇" },
    ],
  },
  {
    number: "05",
    title: "العقارات قيد الإنجاز والحجز",
    description: "مشاريع عقارية في طور الإنجاز أو الحجز وفق الصيغ التعاقدية المعتمدة.",
    icon: "▧",
    categories: [
      { title: "عقد حفظ الحق", icon: "▤" },
      { title: "عقد البيع على التصاميم", icon: "⌑" },
    ],
  },
];

export default function PropertiesPage() {
  return (
    <main className="min-h-screen bg-[#f8f7f3]">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4">
          <Link href="/" className="flex items-center gap-3" aria-label="الرواق الأبيض - الرئيسية">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand text-2xl font-bold text-white">ر</span>
            <span>
              <span className="block text-lg font-bold text-ink">الرواق الأبيض</span>
              <span className="block text-xs text-stone-500">للترقية العقارية</span>
            </span>
          </Link>
          <Link href="/" className="rounded-lg px-4 py-2 text-sm font-semibold text-brand transition hover:bg-brand-soft">
            العودة إلى الرئيسية
          </Link>
        </div>
      </header>

      <section className="bg-brand-dark text-white">
        <div className="mx-auto max-w-7xl px-5 py-14 md:py-20">
          <p className="mb-4 text-sm font-semibold text-emerald-200">تصفح العقارات</p>
          <h1 className="text-3xl font-bold leading-tight md:text-5xl">العروض العقارية</h1>
          <p className="mt-5 max-w-2xl text-base leading-8 text-white/75 md:text-lg">
            اكتشف الأراضي والمباني والمشاريع والعقارات المعروضة للكراء، إضافة إلى العقارات قيد الإنجاز والحجز.
          </p>
          <div className="mt-8 flex flex-wrap gap-2">
            {groups.map((group) => (
              <a
                key={group.number}
                href={`#group-${group.number}`}
                className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm text-white transition hover:bg-white/20"
              >
                {group.title}
              </a>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-5 py-8">
        <nav aria-label="مسار التصفح" className="mb-8 text-sm text-stone-500">
          <Link href="/" className="transition hover:text-brand">الرئيسية</Link>
          <span className="mx-2">/</span>
          <span className="font-semibold text-brand">العروض العقارية</span>
        </nav>

        <div className="space-y-12 pb-12">
          {groups.map((group) => (
            <section key={group.number} id={`group-${group.number}`} className="scroll-mt-24">
              <div className="mb-5 flex items-start gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-2xl text-brand">
                  {group.icon}
                </span>
                <div>
                  <div className="mb-1 text-xs font-bold tracking-wider text-brand">المجموعة {group.number}</div>
                  <h2 className="text-xl font-bold text-ink md:text-2xl">{group.title}</h2>
                  <p className="mt-2 text-sm leading-7 text-stone-500">{group.description}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 md:grid-cols-4 md:gap-4">
                {group.categories.map((category) => (
                  <div
                    key={category.title}
                    className="group flex min-h-36 flex-col items-start justify-between rounded-2xl border border-stone-200 bg-white p-4 transition hover:-translate-y-1 hover:border-brand/40 hover:shadow-md md:min-h-40 md:p-5"
                  >
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-2xl text-brand transition group-hover:bg-brand group-hover:text-white">
                      {category.icon}
                    </span>
                    <h3 className="mt-5 text-sm font-bold leading-6 text-ink md:text-base">{category.title}</h3>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>

      <footer className="bg-[#1f302b] text-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-bold">الرواق الأبيض</p>
            <p className="mt-1 text-sm text-white/60">للترقية العقارية — بوابتك العقارية في الجزائر</p>
          </div>
          <p className="text-xs text-white/50">© {new Date().getFullYear()} الرواق الأبيض. جميع الحقوق محفوظة.</p>
        </div>
      </footer>
    </main>
  );
}
