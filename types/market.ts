export type MarketCategory =
  | "basic-materials"
  | "finishing"
  | "technical-equipment"
  | "tools"
  | "heavy-spare-parts";

export type ProductCondition = "new" | "used" | "surplus";
export type TransactionType = "sale" | "rent";
export type SellerType = "wholesaler" | "retailer" | "factory" | "importer" | "individual" | "workshop";

export interface MarketItem {
  id: string;
  title: string;
  category: MarketCategory;
  condition: ProductCondition;
  transactionType: TransactionType;
  price: number;
  priceUnit: string;
  quantity?: number;
  quantityUnit?: string;
  minimumOrder?: number;
  brand?: string;
  model?: string;
  location: { wilayaCode: string; wilayaName: string; commune: string; locality?: string };
  sellerType: SellerType;
  sellerLabel: string;
  delivery: { available: boolean; cost?: number | null; scope?: string };
  negotiable: boolean;
  description: string;
  specifications: { label: string; value: string }[];
  images: string[];
  isFeatured?: boolean;
  isUrgent?: boolean;
  publishedAt: string;
}

export const MARKET_CATEGORIES: {
  id: MarketCategory;
  number: string;
  title: string;
  french: string;
  description: string;
}[] = [
  { id: "basic-materials", number: "01", title: "مواد البناء الأساسية", french: "Gros Œuvre", description: "الإسمنت ومواد الربط، حديد التسليح، الآجر، الخرسانة، الرمل والحصى والمواد الهيكلية." },
  { id: "finishing", number: "02", title: "مواد التشطيب والديكور", french: "Second Œuvre & Finition", description: "السيراميك والرخام والطلاء والجبس والعزل والأبواب والنوافذ ومواد الواجهات." },
  { id: "technical-equipment", number: "03", title: "التجهيزات الصحية والكهربائية والتقنية", french: "Équipements Techniques", description: "الأنابيب والمضخات والأدوات الصحية والكابلات والإنارة والتدفئة والتكييف والطاقة الشمسية." },
  { id: "tools", number: "04", title: "الأدوات والعتاد ومعدات الوقاية", french: "Outillage & Équipements de Protection", description: "الأدوات اليدوية والكهربائية والسقالات ومعدات الورشات والوقاية. البيع والكراء متاحان لهذا القسم." },
  { id: "heavy-spare-parts", number: "05", title: "قطع غيار الآليات الثقيلة وملحقاتها", french: "Pièces de Rechange & Accessoires", description: "الفلاتر والبطاريات والإطارات والقطع الميكانيكية والكهربائية والهيدروليكية وملحقات التشغيل." },
];

export const CONDITION_LABELS: Record<ProductCondition, string> = {
  new: "جديد",
  used: "مستعمل",
  surplus: "فائض ورشة",
};

export const TRANSACTION_LABELS: Record<TransactionType, string> = {
  sale: "للبيع",
  rent: "للكراء",
};

export const SELLER_LABELS: Record<SellerType, string> = {
  wholesaler: "تاجر جملة",
  retailer: "محل تجاري",
  factory: "مصنع",
  importer: "مستورد",
  individual: "فرد",
  workshop: "ورشة أو مقاولة",
};
