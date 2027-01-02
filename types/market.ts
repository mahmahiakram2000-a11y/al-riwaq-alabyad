export type MarketCategory =
  | "basic-materials"
  | "finishing"
  | "technical-equipment"
  | "carpentry"
  | "tools"
  | "heavy-spare-parts";

export type ProductCondition = "new" | "used" | "surplus";
export type TransactionType = "sale" | "rent";
export type SellerType = "wholesaler" | "retailer" | "factory" | "importer" | "individual" | "workshop";

export interface MarketItem {
  id: string;
  title: string;
  category: MarketCategory;
  taxonomyTypeId?: string;
  taxonomyItemId?: string;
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
  { id: "basic-materials", number: "01", title: "مواد البناء الأساسية والهياكل", french: "Gros Œuvre & Structure", description: "الإسمنت ومواد الربط والركام وحديد التسليح والجدران والخرسانة والعناصر الإنشائية ومواد الأسقف." },
  { id: "finishing", number: "02", title: "مواد التشطيب والديكور", french: "Second Œuvre & Finition", description: "الأرضيات والطلاءات والجبس والعوازل والواجهات والمنتجات الزخرفية." },
  { id: "technical-equipment", number: "03", title: "التجهيزات التقنية", french: "Équipements Techniques", description: "السباكة وشبكات المياه والغاز والتدفئة والتكييف والتهوية والكهرباء والطاقة الشمسية." },
  { id: "carpentry", number: "04", title: "الأبواب والنوافذ والنجارة المعمارية", french: "Menuiserie & Fermetures", description: "الأبواب والنوافذ والألومنيوم وPVC والزجاج والستائر المعدنية والدرابزين." },
  { id: "tools", number: "05", title: "الأدوات والعتاد ومعدات الوقاية", french: "Outillage & Équipements de Chantier", description: "الأدوات اليدوية والكهربائية ومعدات الورشات الصغيرة والسقالات والوقاية. البيع والكراء متاحان للأصناف المؤهلة." },
  { id: "heavy-spare-parts", number: "06", title: "قطع الغيار والملحقات والمواد الاستهلاكية", french: "Pièces de Rechange, Accessoires & Consommables", description: "قطع غيار الآليات ومعدات البناء والملحقات ومواد التثبيت واللصق والاستهلاك." },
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
