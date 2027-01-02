import type { MarketItem } from "@/types/market";

const constructionImage = "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1000&q=85";
const toolsImage = "https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=1000&q=85";
const materialsImage = "https://images.unsplash.com/photo-1517581177682-a085bb7ffb15?auto=format&fit=crop&w=1000&q=85";
const equipmentImage = "https://images.unsplash.com/photo-1581092921461-eab62e97a780?auto=format&fit=crop&w=1000&q=85";

export const marketItems: MarketItem[] = [
  {
    id: "MK-10001", title: "إسمنت مقاوم 42.5", category: "basic-materials", taxonomyTypeId: "binders-foundations", taxonomyItemId: "cement-sulfate-resistant", condition: "new", transactionType: "sale",
    price: 950, priceUnit: "للكيس 50 كغ", quantity: 800, quantityUnit: "كيس", minimumOrder: 20, brand: "GICA",
    location: { wilayaCode: "05", wilayaName: "باتنة", commune: "باتنة", locality: "المنطقة الصناعية" }, sellerType: "wholesaler", sellerLabel: "تاجر جملة",
    delivery: { available: true, cost: null, scope: "باتنة والولايات المجاورة حسب الكمية" }, negotiable: true,
    description: "إسمنت موجه لأشغال البناء والخرسانة، متوفر بكميات تجارية مع إمكانية التنسيق بشأن النقل والتسليم.",
    specifications: [{ label: "الصنف", value: "CEM II 42.5" }, { label: "التعبئة", value: "كيس 50 كغ" }, { label: "الكمية المتاحة", value: "800 كيس" }],
    images: [materialsImage, constructionImage], isFeatured: true, publishedAt: "2026-12-22",
  },
  {
    id: "MK-10002", title: "حديد تسليح بأقطار مختلفة", category: "basic-materials", taxonomyTypeId: "reinforcement-steel", taxonomyItemId: "rebar-ribbed", condition: "new", transactionType: "sale",
    price: 14800, priceUnit: "للقنطار", quantity: 120, quantityUnit: "قنطار", minimumOrder: 5, brand: "منتج محلي",
    location: { wilayaCode: "16", wilayaName: "الجزائر", commune: "الدار البيضاء" }, sellerType: "retailer", sellerLabel: "موزع مواد بناء",
    delivery: { available: true, cost: null, scope: "الجزائر وضواحيها" }, negotiable: true,
    description: "حديد تسليح متوفر بأقطار متعددة، يرجى تحديد القطر والكمية المطلوبة عند التواصل.",
    specifications: [{ label: "الأقطار", value: "8، 10، 12، 14، 16 مم" }, { label: "الوحدة", value: "القنطار" }],
    images: [constructionImage], publishedAt: "2026-12-20",
  },
  {
    id: "MK-10003", title: "بلاط سيراميك للأرضيات", category: "finishing", taxonomyTypeId: "interior-floor-wall", taxonomyItemId: "floor-ceramic-tiles", condition: "new", transactionType: "sale",
    price: 1850, priceUnit: "للمتر المربع", quantity: 240, quantityUnit: "م²", minimumOrder: 10, brand: "سيراميك محلي",
    location: { wilayaCode: "31", wilayaName: "وهران", commune: "وهران" }, sellerType: "retailer", sellerLabel: "محل تجاري",
    delivery: { available: true, cost: 1200, scope: "وهران والبلديات القريبة" }, negotiable: false,
    description: "بلاط سيراميك مناسب للأرضيات الداخلية، يباع بالمتر المربع مع توفر عدة كميات.",
    specifications: [{ label: "المقاس", value: "60 × 60 سم" }, { label: "الاستعمال", value: "داخلي" }, { label: "الكمية", value: "240 م²" }],
    images: [materialsImage], isUrgent: true, publishedAt: "2026-12-24",
  },
  {
    id: "MK-10004", title: "مضخة مياه متعددة الاستعمالات", category: "technical-equipment", taxonomyTypeId: "plumbing-water-networks", taxonomyItemId: "water-pumps", condition: "new", transactionType: "sale",
    price: 28500, priceUnit: "للوحدة", quantity: 12, quantityUnit: "قطعة", minimumOrder: 1, brand: "Pedrollo",
    location: { wilayaCode: "25", wilayaName: "قسنطينة", commune: "قسنطينة" }, sellerType: "importer", sellerLabel: "مستورد",
    delivery: { available: true, cost: null, scope: "إلى مختلف الولايات بالاتفاق" }, negotiable: true,
    description: "مضخة مياه للاستعمالات المنزلية والمهنية. تتوفر معلومات القدرة والتدفق عند الطلب.",
    specifications: [{ label: "القدرة", value: "1.5 حصان" }, { label: "الاستعمال", value: "ضخ المياه" }, { label: "الضمان", value: "حسب شروط المورد" }],
    images: [equipmentImage], publishedAt: "2026-12-18",
  },
  {
    id: "MK-10005", title: "خلاطة إسمنت صغيرة", category: "tools", taxonomyTypeId: "small-site-equipment", taxonomyItemId: "small-concrete-mixers", condition: "used", transactionType: "rent",
    price: 2500, priceUnit: "لليوم", quantity: 2, quantityUnit: "آلة", brand: "معدات ورشات",
    location: { wilayaCode: "16", wilayaName: "الجزائر", commune: "باب الزوار" }, sellerType: "workshop", sellerLabel: "ورشة معدات",
    delivery: { available: true, cost: 1500, scope: "حسب المسافة وموقع الورشة" }, negotiable: true,
    description: "خلاطة إسمنت صغيرة للورشات، متاحة للكراء اليومي. يمكن الاتفاق على النقل والتأمين قبل الاستلام.",
    specifications: [{ label: "السعة", value: "160 لتر" }, { label: "الحالة", value: "مستعملة وفي حالة تشغيل" }, { label: "التأمين", value: "يحدد بالاتفاق" }],
    images: [toolsImage], publishedAt: "2026-12-23",
  },
  {
    id: "MK-10006", title: "سقالة معدنية للواجهات", category: "tools", taxonomyTypeId: "scaffolding-supports", taxonomyItemId: "scaffolding-facade", condition: "used", transactionType: "rent",
    price: 180, priceUnit: "لليوم لكل إطار", quantity: 90, quantityUnit: "إطار", brand: "معدات ورشات",
    location: { wilayaCode: "19", wilayaName: "سطيف", commune: "سطيف" }, sellerType: "individual", sellerLabel: "فرد",
    delivery: { available: true, cost: null, scope: "النقل حسب الكمية والمسافة" }, negotiable: true,
    description: "سقالات معدنية للكراء حسب الكمية والمدة، مع تحديد تكلفة النقل والتأمين قبل الاتفاق.",
    specifications: [{ label: "النوع", value: "إطارات معدنية" }, { label: "الكمية", value: "90 إطاراً" }, { label: "التأمين", value: "يحدد عند الاتفاق" }],
    images: [constructionImage], publishedAt: "2026-12-17",
  },
  {
    id: "MK-10007", title: "فلاتر زيت وهواء لآليات الأشغال", category: "heavy-spare-parts", taxonomyTypeId: "filters-belts-bearings", taxonomyItemId: "oil-filters", condition: "new", transactionType: "sale",
    price: 3200, priceUnit: "للقطعة", quantity: 35, quantityUnit: "قطعة", minimumOrder: 1, brand: "علامات متعددة",
    location: { wilayaCode: "12", wilayaName: "تبسة", commune: "تبسة" }, sellerType: "retailer", sellerLabel: "محل قطع غيار",
    delivery: { available: true, cost: null, scope: "تبسة والولايات المجاورة" }, negotiable: false,
    description: "مجموعة فلاتر لعدد من آليات الأشغال الثقيلة. يجب مطابقة المرجع مع العلامة والطراز قبل الشراء.",
    specifications: [{ label: "الأنواع", value: "فلاتر زيت وهواء" }, { label: "التوافق", value: "حسب المرجع والطراز" }],
    images: [equipmentImage], publishedAt: "2026-12-21",
  },
  {
    id: "MK-10008", title: "أبواب ألمنيوم جاهزة", category: "carpentry", taxonomyTypeId: "doors-interior-exterior", taxonomyItemId: "door-aluminium", condition: "surplus", transactionType: "sale",
    price: 14500, priceUnit: "للوحدة", quantity: 8, quantityUnit: "باب", minimumOrder: 1,
    location: { wilayaCode: "23", wilayaName: "عنابة", commune: "عنابة" }, sellerType: "individual", sellerLabel: "فائض ورشة",
    delivery: { available: false }, negotiable: true,
    description: "كمية متبقية من ورشة، معروضة للبيع بالحالة والمقاسات المتاحة. يرجى التأكد من الأبعاد قبل الاتفاق.",
    specifications: [{ label: "المادة", value: "ألمنيوم" }, { label: "الكمية", value: "8 أبواب" }],
    images: [materialsImage], publishedAt: "2026-12-19",
  },
];
