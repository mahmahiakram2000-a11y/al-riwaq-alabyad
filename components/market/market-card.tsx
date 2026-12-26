import Link from "next/link";
import type { MarketItem } from "@/types/market";
import { CONDITION_LABELS, TRANSACTION_LABELS } from "@/types/market";

export function MarketCard({ item }: { item: MarketItem }) {
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border-2 border-[#C8D8CD] bg-white shadow-[0_8px_22px_rgba(27,63,48,.08)] transition duration-200 hover:-translate-y-1 hover:border-[#6F9B7D] hover:shadow-[0_18px_34px_rgba(27,63,48,.16)]">
      <Link href={`/market/${item.id}`} className="flex h-full flex-col focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-[#B58A49]" aria-label={`تفاصيل ${item.title}`}>
        <div className="relative aspect-[16/10] overflow-hidden bg-[#E8EFEA]">
          <img src={item.images[0]} alt={item.title} loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]" />
          <div className="absolute right-3 top-3 flex flex-wrap gap-2">
            <span className="rounded-full border border-white/70 bg-white/95 px-3 py-1 text-xs font-extrabold text-[#254B39] shadow-sm">{CONDITION_LABELS[item.condition]}</span>
            <span className="rounded-full border border-white/70 bg-[#174B43]/95 px-3 py-1 text-xs font-extrabold text-white shadow-sm">{TRANSACTION_LABELS[item.transactionType]}</span>
          </div>
          {item.isFeatured ? <span className="absolute left-3 top-3 rounded-full border border-[#E3D1A7] bg-[#F7EEDB] px-3 py-1 text-xs font-black text-[#795D2C] shadow-sm">عرض مميز</span> : null}
        </div>
        <div className="flex flex-1 flex-col p-5">
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-base font-black leading-8 text-[#203C30]">{item.title}</h3>
            {item.isUrgent ? <span className="shrink-0 rounded-lg bg-[#FFF0E9] px-2 py-1 text-[11px] font-black text-[#A34F2B]">مستعجل</span> : null}
          </div>
          {item.brand ? <p className="mt-1 text-xs font-bold text-[#718176]">{item.brand}{item.model ? ` · ${item.model}` : ""}</p> : null}
          <div className="mt-4 rounded-xl border border-[#DCE7DF] bg-[#F4F8F5] px-4 py-3">
            <p className="text-xs font-bold text-[#64766A]">{item.transactionType === "rent" ? "سعر الكراء" : "السعر"}</p>
            <p className="mt-1 text-lg font-black tabular-nums text-[#17634C]">{new Intl.NumberFormat("ar-DZ").format(item.price)} <span className="text-sm">دج</span></p>
            <p className="mt-0.5 text-xs font-bold text-[#64766A]">{item.priceUnit}{item.negotiable ? " · قابل للتفاوض" : ""}</p>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#566A5E]">
            <span>{item.location.commune}، {item.location.wilayaCode === "05" ? "باتنة" : item.location.wilayaCode === "16" ? "الجزائر" : item.location.wilayaCode === "31" ? "وهران" : item.location.wilayaCode === "25" ? "قسنطينة" : item.location.wilayaCode === "19" ? "سطيف" : item.location.wilayaCode === "12" ? "تبسة" : "عنابة"}</span>
            <span>{item.sellerLabel}</span>
          </div>
          <div className="mt-auto flex items-center justify-between border-t border-[#E5ECE7] pt-4 mt-4 text-xs font-extrabold text-[#23664D]">
            <span>{item.delivery.available ? "التوصيل متاح حسب الاتفاق" : "الاستلام من الموقع"}</span>
            <span>التفاصيل ←</span>
          </div>
        </div>
      </Link>
    </article>
  );
}
