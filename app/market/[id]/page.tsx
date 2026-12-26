import Link from "next/link";
import { notFound } from "next/navigation";
import { marketItems } from "@/data/mock/market-items";
import { CONDITION_LABELS, MARKET_CATEGORIES, SELLER_LABELS, TRANSACTION_LABELS } from "@/types/market";
import { getMarketType, getMarketItem } from "@/data/market/taxonomy";

export function generateStaticParams() {
  return marketItems.map((item) => ({ id: item.id }));
}

export default async function MarketItemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const item = marketItems.find((entry) => entry.id === id);
  if (!item) notFound();
  const category = MARKET_CATEGORIES.find((entry) => entry.id === item.category);
  const taxonomyType = getMarketType(item.category, item.taxonomyTypeId);
  const taxonomyItem = getMarketItem(item.category, item.taxonomyTypeId, item.taxonomyItemId);

  return (
    <main dir="rtl" className="min-h-screen bg-[#F0F5F1] px-4 py-8 text-[#20392D] sm:px-6 md:py-12">
      <div className="mx-auto max-w-6xl">
        <nav aria-label="مسار التنقل" className="mb-6 flex flex-wrap items-center gap-2 rounded-xl border border-[#C8D7CC] bg-white px-4 py-3 text-xs font-bold text-[#52675A] shadow-sm">
          <Link href="/" className="hover:text-[#17634C]">الرواق الأبيض</Link><span>←</span><Link href="/market" className="hover:text-[#17634C]">سوق البناء</Link><span>←</span><span>{item.id}</span>
        </nav>
        <div className="grid gap-7 lg:grid-cols-[1.15fr_.85fr]">
          <section className="overflow-hidden rounded-2xl border-2 border-[#C8D8CD] bg-white shadow-lg">
            <img src={item.images[0]} alt={item.title} className="aspect-[16/10] w-full object-cover" />
            {item.images.length > 1 ? <div className="grid grid-cols-2 gap-2 border-t border-[#E3EBE5] p-3">{item.images.slice(1).map((src) => <img key={src} src={src} alt={item.title} className="h-36 w-full rounded-lg object-cover" />)}</div> : null}
            <div className="p-6 md:p-8">
              <p className="text-xs font-black text-[#9A743C]">{category?.title}</p>
              {taxonomyType || taxonomyItem ? <p className="mt-2 text-xs font-bold text-[#6B7C70]">{taxonomyType?.title}{taxonomyItem ? ` · ${taxonomyItem.title}` : ""}</p> : null}
              <h1 className="mt-2 text-2xl font-black leading-10 text-[#204632] md:text-3xl">{item.title}</h1>
              <p className="mt-4 text-sm leading-8 text-[#5E7164]">{item.description}</p>
              <h2 className="mt-7 border-b border-[#E3EBE5] pb-3 text-lg font-black text-[#254B37]">المواصفات والتفاصيل</h2>
              <dl className="mt-2 grid gap-0 sm:grid-cols-2">{item.specifications.map((spec) => <div key={spec.label} className="border-b border-[#E7EEE9] px-2 py-4"><dt className="text-xs font-bold text-[#748278]">{spec.label}</dt><dd className="mt-1 text-sm font-extrabold text-[#304B39]">{spec.value}</dd></div>)}</dl>
            </div>
          </section>
          <aside className="space-y-5">
            <section className="rounded-2xl border-2 border-[#C8D8CD] bg-white p-6 shadow-lg">
              <div className="flex flex-wrap gap-2"><span className="rounded-full bg-[#EAF2EC] px-3 py-1 text-xs font-black text-[#315F45]">{CONDITION_LABELS[item.condition]}</span><span className="rounded-full bg-[#E7F0F0] px-3 py-1 text-xs font-black text-[#285D5A]">{TRANSACTION_LABELS[item.transactionType]}</span></div>
              <p className="mt-5 text-xs font-bold text-[#738176]">{item.transactionType === "rent" ? "سعر الكراء" : "السعر"}</p>
              <p className="mt-1 text-3xl font-black tabular-nums text-[#17634C]">{new Intl.NumberFormat("ar-DZ").format(item.price)} دج</p>
              <p className="mt-1 text-sm font-bold text-[#6A796E]">{item.priceUnit}{item.negotiable ? " · قابل للتفاوض" : ""}</p>
              <div className="mt-6 space-y-3 border-t border-[#E5ECE7] pt-5 text-sm">
                <p><strong>البائع:</strong> {SELLER_LABELS[item.sellerType]}</p>
                <p><strong>الكمية:</strong> {item.quantity ?? "حسب المتوفر"} {item.quantityUnit ?? ""}</p>
                {item.minimumOrder ? <p><strong>الحد الأدنى للطلب:</strong> {item.minimumOrder}</p> : null}
                <p><strong>الموقع:</strong> {item.location.commune}، {item.location.wilayaName}</p>
                <p><strong>التوصيل:</strong> {item.delivery.available ? item.delivery.scope ?? "متاح حسب الاتفاق" : "غير متاح"}</p>
                {item.delivery.cost ? <p><strong>تكلفة التوصيل المعلنة:</strong> {new Intl.NumberFormat("ar-DZ").format(item.delivery.cost)} دج</p> : null}
              </div>
              <div className="mt-6 rounded-xl border border-[#E8DAB9] bg-[#FBF7ED] p-4 text-xs leading-6 text-[#725D36]">هذه بطاقة تجريبية لعرض شكل تفاصيل المنتج. بيانات العرض والبائع والأسعار افتراضية، ولا توجد وسيلة تواصل أو معاملة فعلية في هذه المرحلة.</div>
              <Link href="/market" className="mt-5 inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-[#BFCFC4] px-4 text-sm font-extrabold text-[#315C45] hover:bg-[#F2F7F3]">العودة إلى سوق البناء</Link>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}
