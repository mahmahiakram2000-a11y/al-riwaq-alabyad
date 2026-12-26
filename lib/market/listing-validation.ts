import type { MarketCategory, TransactionType } from "@/types/market";

export interface MarketDraftValidationInput {
  category: MarketCategory;
  transaction: TransactionType;
  price: string;
  quantity: string;
  minimumOrder: string;
  delivery: boolean;
  deliveryCost: string;
  rentable?: boolean;
  rentable?: boolean;
}

export function validateMarketDraft(input: MarketDraftValidationInput): string | null {
  if (input.transaction === "rent" && (input.category !== "tools" || input.rentable !== true)) {
    return "الكراء متاح فقط لأنواع الأدوات والعتاد المؤهلة للكراء.";
  }

  const price = Number(input.price);
  const quantity = input.quantity === "" ? null : Number(input.quantity);
  const minimumOrder = input.minimumOrder === "" ? null : Number(input.minimumOrder);
  const deliveryCost = input.deliveryCost === "" ? null : Number(input.deliveryCost);

  if (input.price.trim() === "" || !Number.isFinite(price) || price <= 0) {
    return "يرجى إدخال سعر صحيح أكبر من الصفر.";
  }
  if (quantity !== null && (!Number.isFinite(quantity) || quantity <= 0)) {
    return "الكمية المتاحة يجب أن تكون رقماً أكبر من الصفر، أو اترك الحقل فارغاً.";
  }
  if (minimumOrder !== null && (!Number.isFinite(minimumOrder) || minimumOrder <= 0)) {
    return "الحد الأدنى للطلب يجب أن يكون رقماً أكبر من الصفر.";
  }
  if (minimumOrder !== null && quantity !== null && minimumOrder > quantity) {
    return "الحد الأدنى للطلب لا يمكن أن يتجاوز الكمية المتاحة.";
  }
  if (input.delivery && deliveryCost !== null && (!Number.isFinite(deliveryCost) || deliveryCost < 0)) {
    return "تكلفة النقل يجب أن تكون صفراً أو أكثر.";
  }

  return null;
}
