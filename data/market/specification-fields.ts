import type { MarketCategory } from "@/types/market";

export interface MarketSpecificationField {
  id: string;
  label: string;
  placeholder?: string;
  unit?: string;
}

const COMMON_DIMENSIONS: MarketSpecificationField[] = [
  { id: "dimensions", label: "الأبعاد أو المقاس", placeholder: "مثال: 60 × 60" },
  { id: "material", label: "المادة أو التركيبة", placeholder: "حدد المادة الأساسية" },
  { id: "finish", label: "التشطيب أو اللون", placeholder: "اختياري" },
];

const FIELDS_BY_TYPE: Record<string, MarketSpecificationField[]> = {
  "binders-foundations": [
    { id: "binder_type", label: "النوع أو التركيبة", placeholder: "مثال: إسمنت مقاوم للكبريتات" },
    { id: "strength_class", label: "صنف المقاومة", placeholder: "إن وجد" },
    { id: "packaging", label: "التعبئة", placeholder: "مثال: كيس 50 كغ أو سائب" },
    { id: "standard", label: "المعيار أو المطابقة", placeholder: "إن وجد" },
  ],
  "aggregates-fill": [
    { id: "granulometry", label: "التدرج الحبيبي", placeholder: "مثال: 3/8 أو 8/15" },
    { id: "origin", label: "المصدر أو نوع المادة", placeholder: "مقلع، رمل مغسول..." },
    { id: "cleanliness", label: "النظافة ونسبة الشوائب", placeholder: "إن توفرت" },
  ],
  "reinforcement-steel": [
    { id: "diameter", label: "القطر", placeholder: "مثال: 8، 10، 12، 14" },
    { id: "steel_grade", label: "صنف الفولاذ", placeholder: "مثال: B500" },
    { id: "form", label: "الشكل أو التقديم", placeholder: "قضبان، لفائف، شبك..." },
    { id: "length", label: "الطول", placeholder: "بالمتر إن كان مناسباً" },
  ],
  "masonry-wall-materials": [
    { id: "dimensions", label: "الأبعاد", placeholder: "الطول × العرض × الارتفاع" },
    { id: "thickness", label: "السماكة", placeholder: "بالسنتيمتر" },
    { id: "density", label: "الكثافة أو الوزن", placeholder: "إن وجد" },
    { id: "thermal", label: "خصائص العزل", placeholder: "إن وجدت" },
  ],
  "concrete-precast": [
    { id: "element_type", label: "نوع العنصر", placeholder: "عتبة، بلاطة، أنبوب..." },
    { id: "dimensions", label: "الأبعاد", placeholder: "الطول × العرض × الارتفاع" },
    { id: "strength", label: "مقاومة الضغط", placeholder: "إن توفرت" },
    { id: "reinforcement", label: "التسليح", placeholder: "مسلح أو غير مسلح" },
  ],
  "roof-covering": [
    { id: "material", label: "مادة التغطية", placeholder: "قرميد، صفيحة معدنية..." },
    { id: "dimensions", label: "الأبعاد", placeholder: "المقاس أو طول اللوح" },
    { id: "thickness", label: "السماكة", placeholder: "مم" },
    { id: "coverage", label: "مساحة التغطية", placeholder: "م² لكل وحدة" },
  ],
  "interior-floor-wall": [
    { id: "dimensions", label: "الأبعاد", placeholder: "مثال: 60 × 60 سم" },
    { id: "thickness", label: "السماكة", placeholder: "مم" },
    { id: "surface", label: "نوع السطح", placeholder: "لامع، مطفي، خشن..." },
    { id: "packaging", label: "التعبئة", placeholder: "عدد القطع أو المساحة في العلبة" },
    { id: "slip_rating", label: "مقاومة الانزلاق", placeholder: "إن توفرت" },
  ],
  "paints-gypsum-coatings": [
    { id: "product_base", label: "نوع المادة أو القاعدة", placeholder: "مائية، زيتية، جبسية..." },
    { id: "color", label: "اللون أو الدرجة", placeholder: "اسم اللون أو رمزه" },
    { id: "coverage", label: "معدل التغطية", placeholder: "م² لكل لتر أو كغ" },
    { id: "packaging", label: "حجم العبوة", placeholder: "لتر أو كغ" },
    { id: "drying_time", label: "مدة الجفاف", placeholder: "إن توفرت" },
  ],
  "thermal-waterproof-acoustic-insulation": [
    { id: "insulation_material", label: "مادة العزل", placeholder: "صوف صخري، بوليسترين..." },
    { id: "thickness", label: "السماكة", placeholder: "مم" },
    { id: "thermal_value", label: "معامل التوصيل أو المقاومة الحرارية", placeholder: "إن توفر" },
    { id: "format", label: "الشكل أو التقديم", placeholder: "ألواح، لفائف، سائل..." },
    { id: "coverage", label: "مساحة التغطية", placeholder: "م² لكل عبوة أو لفافة" },
  ],
  "facade-cladding-decor": [
    ...COMMON_DIMENSIONS,
    { id: "weather_resistance", label: "مقاومة العوامل الجوية", placeholder: "إن توفرت" },
    { id: "installation", label: "طريقة التثبيت", placeholder: "ميكانيكي، لاصق..." },
  ],
  "plumbing-water-networks": [
    { id: "pipe_diameter", label: "القطر", placeholder: "مم" },
    { id: "pipe_material", label: "المادة", placeholder: "PPR، PVC، PE..." },
    { id: "pressure_rating", label: "ضغط التشغيل", placeholder: "بار" },
    { id: "connection", label: "نوع الوصلة", placeholder: "ملولب، لحام..." },
  ],
  "heating-gas-systems": [
    { id: "heating_power", label: "القدرة الحرارية", placeholder: "kW" },
    { id: "fuel_type", label: "مصدر الطاقة", placeholder: "غاز، كهرباء..." },
    { id: "connection_diameter", label: "قطر التوصيل", placeholder: "مم" },
    { id: "efficiency", label: "المردود أو الكفاءة", placeholder: "%" },
  ],
  "cooling-air-conditioning-ventilation": [
    { id: "cooling_capacity", label: "قدرة التبريد", placeholder: "BTU أو kW" },
    { id: "power_input", label: "الاستهلاك الكهربائي", placeholder: "W" },
    { id: "refrigerant", label: "غاز التبريد", placeholder: "R32، R410A..." },
    { id: "energy_rating", label: "تصنيف الطاقة", placeholder: "إن وجد" },
  ],
  "electrical-installations": [
    { id: "voltage", label: "الجهد الكهربائي", placeholder: "V" },
    { id: "current", label: "شدة التيار", placeholder: "A" },
    { id: "power", label: "القدرة", placeholder: "W أو kW" },
    { id: "protection", label: "درجة الحماية", placeholder: "IP إن وجدت" },
  ],
  "solar-energy-systems": [
    { id: "rated_power", label: "القدرة الاسمية", placeholder: "W أو kW" },
    { id: "voltage", label: "الجهد", placeholder: "V" },
    { id: "capacity", label: "السعة", placeholder: "Ah أو kWh حسب الجهاز" },
    { id: "efficiency", label: "الكفاءة", placeholder: "%" },
    { id: "warranty", label: "الضمان", placeholder: "المدة والشروط" },
  ],
  "doors-interior-exterior": [
    ...COMMON_DIMENSIONS,
    { id: "opening_direction", label: "اتجاه الفتح", placeholder: "يمين أو يسار أو جرار" },
    { id: "lock_type", label: "نوع القفل", placeholder: "إن وجد" },
  ],
  "windows-frames": [
    ...COMMON_DIMENSIONS,
    { id: "frame_material", label: "مادة الإطار", placeholder: "ألمنيوم، PVC، خشب..." },
    { id: "glazing", label: "نوع الزجاج", placeholder: "مفرد، مزدوج..." },
    { id: "opening", label: "نظام الفتح", placeholder: "مفصلي، منزلق..." },
  ],
  "architectural-glass": [
    { id: "glass_type", label: "نوع الزجاج", placeholder: "مقسى، مزدوج، مصفح..." },
    { id: "thickness", label: "السماكة", placeholder: "مم" },
    { id: "dimensions", label: "الأبعاد", placeholder: "حسب الطلب أو مقاس جاهز" },
    { id: "tint", label: "اللون أو المعالجة", placeholder: "شفاف، ملون، عاكس..." },
  ],
  "garage-doors-metal-closures": [
    ...COMMON_DIMENSIONS,
    { id: "operation", label: "طريقة التشغيل", placeholder: "يدوي أو بمحرك" },
    { id: "motor_power", label: "قدرة المحرك", placeholder: "إن وجد" },
  ],
  "architectural-railings-stairs": [
    { id: "material", label: "المادة", placeholder: "حديد، ألمنيوم، inox، زجاج..." },
    { id: "height", label: "الارتفاع", placeholder: "سم" },
    { id: "length", label: "الطول أو الامتداد", placeholder: "متر" },
    { id: "fixing", label: "طريقة التثبيت", placeholder: "أرضي أو جانبي..." },
  ],
  "manual-tools": [
    { id: "tool_material", label: "المادة أو المتانة", placeholder: "نوع المعدن أو المقبض" },
    { id: "size", label: "المقاس", placeholder: "مم أو بوصة" },
    { id: "set_contents", label: "محتويات المجموعة", placeholder: "إن كانت طقماً" },
  ],
  "electric-power-tools": [
    { id: "power", label: "القدرة", placeholder: "W" },
    { id: "voltage", label: "الجهد أو جهد البطارية", placeholder: "V" },
    { id: "speed", label: "سرعة الدوران", placeholder: "دورة/دقيقة" },
    { id: "disc_diameter", label: "قطر القرص أو الأداة", placeholder: "مم" },
    { id: "accessories", label: "الملحقات المرفقة", placeholder: "بطارية، شاحن، حقيبة..." },
  ],
  "measuring-layout-tools": [
    { id: "measurement_range", label: "مدى القياس", placeholder: "متر أو درجة" },
    { id: "accuracy", label: "دقة القياس", placeholder: "± مم أو درجة" },
    { id: "power_source", label: "مصدر الطاقة", placeholder: "بطارية أو شحن" },
    { id: "included_accessories", label: "الملحقات", placeholder: "حامل، عاكس، حقيبة..." },
  ],
  "small-site-equipment": [
    { id: "equipment_power", label: "القدرة", placeholder: "kW أو حصان" },
    { id: "capacity", label: "السعة أو حجم العمل", placeholder: "لتر أو م³/ساعة" },
    { id: "fuel_type", label: "مصدر الطاقة", placeholder: "كهرباء، بنزين، ديزل..." },
    { id: "weight", label: "الوزن", placeholder: "كغ" },
    { id: "transport", label: "متطلبات النقل", placeholder: "يدوي أو مركبة..." },
  ],
  "scaffolding-supports": [
    { id: "working_height", label: "ارتفاع العمل", placeholder: "متر" },
    { id: "platform_dimensions", label: "أبعاد المنصة", placeholder: "الطول × العرض" },
    { id: "load_capacity", label: "حمولة التحمل", placeholder: "كغ" },
    { id: "material", label: "المادة", placeholder: "فولاذ أو ألمنيوم" },
    { id: "available_quantity", label: "الكمية أو عدد الوحدات", placeholder: "عدد الإطارات أو الدعامات" },
  ],
  "personal-protective-equipment": [
    { id: "protection_standard", label: "معيار الحماية", placeholder: "إن وجد" },
    { id: "size", label: "المقاس", placeholder: "حسب نوع المنتج" },
    { id: "protection_class", label: "فئة الحماية", placeholder: "إن وجدت" },
    { id: "expiry_date", label: "تاريخ الصلاحية", placeholder: "عند انطباقه" },
  ],
  "mechanical-spare-parts": [
    { id: "part_reference", label: "المرجع أو رقم القطعة", placeholder: "Reference / OEM" },
    { id: "compatible_brand", label: "العلامة المتوافقة", placeholder: "الشركة المصنعة للآلة" },
    { id: "compatible_models", label: "الطرازات المتوافقة", placeholder: "أسماء أو أرقام الطرازات" },
    { id: "part_position", label: "موضع القطعة أو المحرك", placeholder: "إن لزم" },
  ],
  "hydraulic-pneumatic-parts": [
    { id: "part_reference", label: "المرجع أو رقم القطعة", placeholder: "Reference" },
    { id: "pressure_rating", label: "ضغط التشغيل", placeholder: "bar" },
    { id: "flow_rate", label: "معدل التدفق", placeholder: "L/min" },
    { id: "connection_size", label: "مقاس الوصلات", placeholder: "مم أو بوصة" },
  ],
  "electrical-electronic-spares": [
    { id: "part_reference", label: "المرجع أو رقم القطعة", placeholder: "Reference / OEM" },
    { id: "voltage", label: "الجهد", placeholder: "V" },
    { id: "current", label: "شدة التيار", placeholder: "A" },
    { id: "compatible_models", label: "الطرازات المتوافقة", placeholder: "الشركة والطراز" },
  ],
  "filters-belts-bearings": [
    { id: "part_reference", label: "المرجع أو رقم القطعة", placeholder: "Reference" },
    { id: "dimensions", label: "الأبعاد", placeholder: "القطر والطول أو المقاس" },
    { id: "compatible_models", label: "التوافق", placeholder: "العلامة والطراز" },
    { id: "material_grade", label: "المادة أو الدرجة", placeholder: "إن وجدت" },
  ],
  "machinery-attachments": [
    { id: "attachment_type", label: "نوع الملحق", placeholder: "مثال: جرافة أو مطرقة..." },
    { id: "compatibility", label: "الآلية المتوافقة", placeholder: "العلامة والطراز" },
    { id: "mounting", label: "نظام التثبيت", placeholder: "نوع الوصلة أو المقاس" },
    { id: "working_width", label: "عرض العمل", placeholder: "مم أو متر" },
    { id: "weight", label: "الوزن", placeholder: "كغ" },
  ],
  "cutting-drilling-abrasives": [
    { id: "diameter", label: "القطر", placeholder: "مم" },
    { id: "application", label: "المادة أو مجال الاستخدام", placeholder: "خرسانة، معدن، خشب..." },
    { id: "compatible_tool", label: "الأداة المتوافقة", placeholder: "نوع الجهاز أو مرجعه" },
    { id: "packaging", label: "عدد القطع في العبوة", placeholder: "عدد" },
  ],
  "fasteners-adhesives-sealants": [
    { id: "dimensions", label: "المقاس أو الأبعاد", placeholder: "القطر والطول" },
    { id: "material_grade", label: "المادة أو درجة المقاومة", placeholder: "ستانلس، مجلفن..." },
    { id: "packaging", label: "التعبئة والكمية", placeholder: "عدد أو وزن العبوة" },
    { id: "application", label: "مجال الاستخدام", placeholder: "داخلي، خارجي، صناعي..." },
  ],
};

export function getMarketSpecificationFields(
  category: MarketCategory,
  taxonomyTypeId?: string,
): MarketSpecificationField[] {
  if (!taxonomyTypeId) return [];
  const fields = FIELDS_BY_TYPE[taxonomyTypeId] ?? [];
  return fields.map((field) => ({ ...field }));
}
