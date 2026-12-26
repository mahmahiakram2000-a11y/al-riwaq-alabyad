import type { MarketCategory } from "@/types/market";

export interface MarketTaxonomyItem {
  id: string;
  title: string;
  french?: string;
  keywords?: string[];
}

export interface MarketTaxonomyType {
  id: string;
  title: string;
  french: string;
  description: string;
  items: MarketTaxonomyItem[];
}

export const BASIC_MATERIAL_TYPES: MarketTaxonomyType[] = [
  {
    id: "binders-foundations",
    title: "مواد الربط والأساسات",
    french: "Liants & Matériaux de Fondation",
    description: "الإسمنت والجير وإضافات الخرسانة ومواد المعالجة.",
    items: [
      { id: "cement-grey", title: "الإسمنت العادي", french: "Ciment Gris", keywords: ["إسمنت رمادي"] },
      { id: "cement-white", title: "الإسمنت الأبيض", french: "Ciment Blanc" },
      { id: "cement-sulfate-resistant", title: "الإسمنت المقاوم للكبريتات", french: "Ciment Résistant aux Sulfates" },
      { id: "cement-rapid-setting", title: "الإسمنت سريع التصلب", french: "Ciment à Prise Rapide" },
      { id: "lime", title: "الجير المستخدم في البناء", french: "Chaux de Construction" },
      { id: "concrete-plasticizers", title: "ملدنات الخرسانة", french: "Plastifiants pour Béton" },
      { id: "concrete-superplasticizers", title: "الملدنات الفائقة", french: "Superplastifiants" },
      { id: "concrete-accelerators", title: "مسرّعات التصلب", french: "Accélérateurs de Prise" },
      { id: "concrete-retarders", title: "مبطئات التصلب", french: "Retardateurs de Prise" },
      { id: "concrete-waterproof-admixtures", title: "إضافات مقاومة نفاذية الماء", french: "Adjuvants Hydrofuges" },
      { id: "concrete-curing", title: "مواد معالجة وحماية الخرسانة", french: "Produits de Cure & Protection du Béton" },
    ],
  },
  {
    id: "aggregates-fill",
    title: "الركام ومواد الردم",
    french: "Granulats & Matériaux de Remblai",
    description: "الرمال والحصى والتربة ومواد الردم وطبقات التأسيس.",
    items: [
      { id: "sand-fine", title: "الرمل الناعم", french: "Sable Fin" },
      { id: "sand-coarse", title: "الرمل الخشن", french: "Sable Grossier" },
      { id: "sand-concrete", title: "رمل الخرسانة", french: "Sable à Béton" },
      { id: "sand-washed", title: "الرمل المغسول", french: "Sable Lavé" },
      { id: "gravel-crushed", title: "الحصى المكسر", french: "Gravier Concassé" },
      { id: "gravel-rounded", title: "الحصى المدحرج", french: "Gravier Roulé" },
      { id: "gravel-screenings", title: "الحصى بمقاسات مختلفة", french: "Gravillons" },
      { id: "gravel-coarse", title: "الحصى الكبير", french: "Gros Gravier" },
      { id: "earth-fill", title: "التراب ومواد الردم", french: "Terre de Remblai" },
      { id: "tout-venant", title: "مواد الردم المختارة وطبقات التأسيس", french: "Tout-Venant" },
      { id: "road-base", title: "مواد طبقات الطرق والأساسات", french: "Matériaux de Fondation Routière" },
      { id: "natural-clay", title: "الطين المخصص للبناء", french: "Argile de Construction" },
    ],
  },
  {
    id: "reinforcement-steel",
    title: "حديد التسليح والهياكل المعدنية",
    french: "Acier pour Armature & Structures Métalliques",
    description: "حديد التسليح والشبكات والمقاطع والصفائح والهياكل المعدنية.",
    items: [
      { id: "rebar-ribbed", title: "حديد التسليح المضلع", french: "Acier HA" },
      { id: "rebar-smooth", title: "حديد التسليح الأملس", french: "Acier Rond Lisse" },
      { id: "rebar-mesh", title: "شبكات حديد التسليح الجاهزة", french: "Treillis Soudés" },
      { id: "steel-rods-wire", title: "قضبان وأسلاك الحديد", french: "Barres & Fils d'Acier" },
      { id: "steel-ipn-ipe", title: "المقاطع الحديدية IPN وIPE", french: "Profilés IPN & IPE" },
      { id: "steel-hea-heb-upn", title: "المقاطع الحديدية HEA وHEB وUPN", french: "Profilés HEA, HEB & UPN" },
      { id: "steel-hollow-sections", title: "المقاطع المعدنية المربعة والمستطيلة", french: "Tubes Carrés & Rectangulaires" },
      { id: "steel-sheets", title: "الصفائح الحديدية", french: "Tôles en Acier" },
      { id: "steel-structures", title: "الهياكل المعدنية الإنشائية الجاهزة", french: "Structures Métalliques" },
    ],
  },
  {
    id: "masonry-wall-materials",
    title: "مواد الجدران والبناء",
    french: "Matériaux de Maçonnerie",
    description: "الآجر والبلوك والطوب واللبن والحجر الطبيعي.",
    items: [
      { id: "brick-hollow", title: "الآجر المفرغ", french: "Brique Creuse" },
      { id: "brick-solid", title: "الآجر المصمت", french: "Brique Pleine" },
      { id: "brick-insulating", title: "الآجر العازل", french: "Brique Isolante" },
      { id: "block-concrete-hollow", title: "الطوب الإسمنتي المجوف", french: "Parpaing Creux" },
      { id: "block-concrete-solid", title: "الطوب الإسمنتي المصمت", french: "Parpaing Plein" },
      { id: "block-lightweight", title: "الطوب الخفيف", french: "Bloc Léger" },
      { id: "block-aerated", title: "البلوك الخلوي الخفيف", french: "Béton Cellulaire" },
      { id: "hourdis", title: "لبنات الهوردي", french: "Hourdis" },
      { id: "glass-brick", title: "الطوب الزجاجي", french: "Brique de Verre" },
      { id: "earth-brick", title: "اللبن الترابي", french: "Briques en Terre Crue" },
      { id: "natural-stone", title: "الحجر الطبيعي للبناء", french: "Pierre Naturelle de Construction" },
    ],
  },
  {
    id: "concrete-precast",
    title: "الخرسانة والعناصر الإنشائية الجاهزة",
    french: "Béton & Éléments Préfabriqués",
    description: "الخرسانة الجاهزة والعوارض والأعصاب والألواح والعناصر الخرسانية.",
    items: [
      { id: "ready-mix-concrete", title: "الخرسانة الجاهزة", french: "Béton Prêt à l'Emploi" },
      { id: "precast-reinforced-concrete", title: "العناصر الخرسانية المسلحة الجاهزة", french: "Éléments Préfabriqués en Béton Armé" },
      { id: "concrete-beams", title: "العوارض الخرسانية", french: "Poutres en Béton" },
      { id: "concrete-joists", title: "الأعصاب الخرسانية للأسقف", french: "Poutrelles" },
      { id: "precast-slabs", title: "الألواح الخرسانية الجاهزة", french: "Dalles Préfabriquées" },
      { id: "precast-columns", title: "العناصر الخرسانية المخصصة للأعمدة", french: "Éléments de Poteaux" },
      { id: "concrete-pipes", title: "الأنابيب الخرسانية", french: "Tuyaux en Béton" },
      { id: "concrete-inspection-chambers", title: "البالوعات وغرف التفتيش الخرسانية", french: "Regards en Béton" },
      { id: "precast-barriers", title: "الحواجز والعناصر الخرسانية الجاهزة", french: "Barrières & Éléments Préfabriqués" },
    ],
  },
  {
    id: "roof-covering",
    title: "مواد الأسقف والتغطية الإنشائية",
    french: "Matériaux de Toiture & Couverture",
    description: "القرميد وألواح التغطية وملحقات تثبيت الأسقف.",
    items: [
      { id: "roof-terracotta-tiles", title: "قرميد الطين", french: "Tuiles en Terre Cuite" },
      { id: "roof-concrete-tiles", title: "قرميد الإسمنت", french: "Tuiles en Béton" },
      { id: "roof-steel-sheets", title: "ألواح التغطية المعدنية", french: "Bac Acier" },
      { id: "roof-corrugated-sheets", title: "ألواح التغطية المموجة", french: "Plaques Ondulées" },
      { id: "roof-translucent-sheets", title: "ألواح تغطية الأسقف الشفافة", french: "Plaques Translucides" },
      { id: "roof-fixings", title: "ملحقات تثبيت الأسقف", french: "Accessoires de Fixation de Toiture" },
    ],
  },
];


export const FINISHING_TYPES: MarketTaxonomyType[] = [
  {
    id: "interior-floor-wall",
    title: "الأرضيات والجدران الداخلية",
    french: "Revêtements de Sols & Murs Intérieurs",
    description: "مواد تغطية الأرضيات والجدران الداخلية والكسوات الداخلية.",
    items: [
      { id: "floor-ceramic-tiles", title: "بلاط السيراميك", french: "Carrelage Céramique" },
      { id: "floor-porcelain-tiles", title: "بلاط البورسلان", french: "Grès Cérame" },
      { id: "floor-marble", title: "الرخام", french: "Marbre" },
      { id: "floor-granite", title: "الغرانيت", french: "Granite" },
      { id: "floor-natural-stone", title: "الحجر الطبيعي للأرضيات", french: "Pierre Naturelle de Sol" },
      { id: "floor-parquet-natural", title: "الباركيه الخشبي الطبيعي", french: "Parquet en Bois Massif" },
      { id: "floor-parquet-laminate", title: "الباركيه المركب", french: "Sol Stratifié" },
      { id: "wall-tiles", title: "بلاط الجدران", french: "Faïence Murale" },
      { id: "wall-panels-interior", title: "ألواح تكسية الجدران الداخلية", french: "Panneaux Muraux Décoratifs" },
      { id: "wallpaper", title: "ورق الجدران", french: "Papier Peint" },
      { id: "floor-skirting", title: "وزرات الأرضيات", french: "Plinthes de Sol" },
    ],
  },
  {
    id: "paints-gypsum-coatings",
    title: "الدهانات والجبس ومواد التلبيس",
    french: "Peintures, Plâtre & Enduits",
    description: "مواد تجهيز الأسطح والطلاء والتلبيس والجبس والأسقف المستعارة.",
    items: [
      { id: "paint-plastic", title: "دهانات بلاستيكية مائية", french: "Peinture Vinylique" },
      { id: "paint-acrylic", title: "دهانات أكريليك", french: "Peinture Acrylique" },
      { id: "paint-oil", title: "دهانات زيتية", french: "Peinture Glycéro" },
      { id: "paint-epoxy", title: "دهانات إيبوكسي", french: "Peinture Époxy" },
      { id: "paint-facade", title: "دهانات وطلاءات الواجهات", french: "Peinture de Façade" },
      { id: "surface-primer", title: "مواد تحضير وتهيئة الأسطح", french: "Primaires & Sous-Couches" },
      { id: "wall-putty", title: "معجون تسوية الجدران", french: "Enduit de Lissage" },
      { id: "building-plaster", title: "جبس البناء والتلبيس", french: "Plâtre de Construction" },
      { id: "decorative-plaster", title: "الجبس الزخرفي", french: "Plâtre Décoratif" },
      { id: "gypsum-boards", title: "ألواح الجبس", french: "Plaques de Plâtre" },
      { id: "ceiling-systems", title: "أنظمة الأسقف المستعارة", french: "Systèmes de Faux Plafonds" },
      { id: "jointing-compounds", title: "مواد ملء الفواصل ومعالجة الألواح", french: "Enduits à Joints" },
    ],
  },
  {
    id: "thermal-waterproof-acoustic-insulation",
    title: "مواد العزل الحراري والمائي والصوتي",
    french: "Isolation Thermique, Étanchéité & Isolation Acoustique",
    description: "مواد حماية المباني من الحرارة والرطوبة وتسرب المياه والضوضاء.",
    items: [
      { id: "insulation-eps", title: "ألواح البوليسترين الممدد", french: "Polystyrène Expansé (EPS)" },
      { id: "insulation-xps", title: "ألواح البوليسترين المبثوق", french: "Polystyrène Extrudé (XPS)" },
      { id: "insulation-rock-wool", title: "الصوف الصخري", french: "Laine de Roche" },
      { id: "insulation-glass-wool", title: "الصوف الزجاجي", french: "Laine de Verre" },
      { id: "waterproof-bitumen-rolls", title: "لفائف العزل البيتومينية", french: "Membranes Bitumineuses" },
      { id: "waterproof-liquid", title: "العزل المائي السائل", french: "Étanchéité Liquide" },
      { id: "waterproof-membranes", title: "أغشية العزل المائي", french: "Membranes d'Étanchéité" },
      { id: "acoustic-insulation-panels", title: "ألواح العزل الصوتي", french: "Panneaux d'Isolation Acoustique" },
      { id: "insulation-accessories", title: "ملحقات تثبيت العوازل وحمايتها", french: "Accessoires pour Isolation" },
    ],
  },
  {
    id: "facade-cladding-decor",
    title: "تكسية الواجهات والديكور الخارجي",
    french: "Revêtements de Façade & Décoration Extérieure",
    description: "مواد إكساء الواجهات الخارجية وطلائها وتزيينها، دون الأبواب والنوافذ.",
    items: [
      { id: "facade-natural-stone", title: "كسوة الواجهات بالحجر الطبيعي", french: "Parement en Pierre Naturelle" },
      { id: "facade-artificial-stone", title: "كسوة الواجهات بالحجر الاصطناعي", french: "Pierre Reconstituée" },
      { id: "facade-decorative-render", title: "طلاء وتلبيس الواجهات الزخرفي", french: "Enduit Décoratif de Façade" },
      { id: "facade-weatherproof-coating", title: "طلاءات الواجهات المقاومة للعوامل الجوية", french: "Revêtement de Façade Imperméable" },
      { id: "facade-composite-panels", title: "ألواح الواجهات المركبة", french: "Panneaux Composites de Façade" },
      { id: "facade-cladding-panels", title: "ألواح تكسية الواجهات", french: "Panneaux de Bardage" },
      { id: "facade-ventilated-systems", title: "أنظمة الواجهات المهواة", french: "Façades Ventilées" },
      { id: "facade-decorative-profiles", title: "القطع والكرانيش الزخرفية للواجهات", french: "Moulures & Corniches de Façade" },
    ],
  },
];


export const TECHNICAL_EQUIPMENT_TYPES: MarketTaxonomyType[] = [
  {
    id: "plumbing-water-networks",
    title: "السباكة وشبكات المياه",
    french: "Plomberie & Réseaux d'Eau",
    description: "الأنابيب وشبكات التوزيع والصرف والخزانات والمضخات والأدوات الصحية.",
    items: [
      { id: "pipe-pvc", title: "أنابيب PVC", french: "Tubes PVC" },
      { id: "pipe-ppr", title: "أنابيب PPR", french: "Tubes PPR" },
      { id: "pipe-multilayer", title: "أنابيب متعددة الطبقات", french: "Tubes Multicouches" },
      { id: "pipe-pex", title: "أنابيب PEX", french: "Tubes PEX" },
      { id: "pipe-fittings", title: "وصلات وملحقات الأنابيب", french: "Raccords de Tuyauterie" },
      { id: "valves-taps", title: "المحابس والصمامات والحنفيات", french: "Vannes, Robinets & Clapets" },
      { id: "water-tanks", title: "خزانات المياه الأرضية والعلوية", french: "Citernes & Réservoirs d'Eau" },
      { id: "water-pumps", title: "مضخات المياه", french: "Pompes à Eau" },
      { id: "sanitary-toilets", title: "المراحيض", french: "WC & Toilettes" },
      { id: "sanitary-sinks", title: "الأحواض والمغاسل", french: "Lavabos & Éviers" },
      { id: "sanitary-showers", title: "الدوش ومستلزماته", french: "Douches & Accessoires" },
      { id: "sanitary-faucets", title: "الخلاطات والحنفيات الصحية", french: "Mitigeurs & Robinetterie Sanitaire" },
      { id: "drainage-systems", title: "مواد وتجهيزات الصرف الصحي", french: "Équipements d'Évacuation" },
    ],
  },
  {
    id: "heating-gas-systems",
    title: "التدفئة المركزية والغاز",
    french: "Chauffage Central & Gaz",
    description: "أجهزة التدفئة والمياه الساخنة ومكونات شبكات الغاز والتدفئة.",
    items: [
      { id: "heating-radiators", title: "المشعاعات الحرارية", french: "Radiateurs" },
      { id: "heating-boilers", title: "الغلايات", french: "Chaudières" },
      { id: "heating-water-heaters", title: "سخانات المياه", french: "Chauffe-Eau" },
      { id: "heating-circulation-pumps", title: "مضخات تدوير التدفئة", french: "Circulateurs de Chauffage" },
      { id: "heating-pipes", title: "أنابيب وملحقات التدفئة", french: "Tubes & Accessoires de Chauffage" },
      { id: "gas-pipes-fittings", title: "أنابيب ووصلات الغاز", french: "Tubes & Raccords de Gaz" },
      { id: "gas-regulators", title: "منظمات ضغط الغاز", french: "Détendeurs de Gaz" },
      { id: "gas-safety-valves", title: "صمامات أمان الغاز", french: "Vannes de Sécurité Gaz" },
      { id: "gas-built-in-hobs", title: "مواقد الغاز المدمجة", french: "Tables de Cuisson à Gaz" },
      { id: "heating-controls", title: "منظمات الحرارة والتحكم", french: "Thermostats & Régulation" },
    ],
  },
  {
    id: "cooling-air-conditioning-ventilation",
    title: "التبريد والتكييف والتهوية",
    french: "Climatisation, Réfrigération & Ventilation",
    description: "أجهزة التكييف والتهوية ومكوناتها وملحقات توزيع الهواء.",
    items: [
      { id: "ac-split", title: "مكيفات سبليت", french: "Climatiseurs Split" },
      { id: "ac-central", title: "أنظمة التكييف المركزي", french: "Climatisation Centrale" },
      { id: "ac-portable", title: "مكيفات متنقلة", french: "Climatiseurs Mobiles" },
      { id: "ventilation-extractors", title: "مراوح الشفط والطرد", french: "Extracteurs & Ventilateurs" },
      { id: "ventilation-ducts", title: "قنوات ومجاري الهواء", french: "Conduits de Ventilation" },
      { id: "ventilation-grilles", title: "شبكات ومخارج الهواء", french: "Grilles & Bouches d'Air" },
      { id: "refrigeration-insulation", title: "عوازل أنابيب التبريد", french: "Isolation des Tuyaux Frigorifiques" },
      { id: "air-filters", title: "فلاتر الهواء", french: "Filtres à Air" },
      { id: "ac-copper-pipes", title: "أنابيب النحاس وملحقات التكييف", french: "Tubes Cuivre & Accessoires Frigorifiques" },
    ],
  },
  {
    id: "electrical-installations",
    title: "التجهيزات والتركيبات الكهربائية",
    french: "Équipements & Installations Électriques",
    description: "الكابلات والأسلاك والحماية والتوزيع والمفاتيح والمقابس والإنارة.",
    items: [
      { id: "electrical-cables", title: "الكابلات والأسلاك الكهربائية", french: "Câbles & Fils Électriques" },
      { id: "electrical-conduits", title: "أنابيب وقنوات تمرير الأسلاك", french: "Gaines & Conduits Électriques" },
      { id: "distribution-panels", title: "لوحات التوزيع الكهربائية", french: "Tableaux Électriques" },
      { id: "circuit-breakers", title: "القواطع وأجهزة الحماية", french: "Disjoncteurs & Protection" },
      { id: "switches-sockets", title: "المفاتيح والمقابس", french: "Interrupteurs & Prises" },
      { id: "electrical-accessories", title: "علب وملحقات التركيب الكهربائي", french: "Boîtes & Accessoires Électriques" },
      { id: "indoor-lighting", title: "تجهيزات الإنارة الداخلية", french: "Éclairage Intérieur" },
      { id: "outdoor-lighting", title: "تجهيزات الإنارة الخارجية", french: "Éclairage Extérieur" },
      { id: "led-lighting", title: "مصابيح وتجهيزات LED", french: "Éclairage LED" },
      { id: "floodlights", title: "الكشافات ومصابيح الورشات", french: "Projecteurs & Éclairage de Chantier" },
      { id: "earthing-materials", title: "مواد التأريض والحماية الكهربائية", french: "Matériel de Mise à la Terre" },
    ],
  },
  {
    id: "solar-energy-systems",
    title: "تجهيزات الطاقة الشمسية",
    french: "Équipements d'Énergie Solaire",
    description: "الألواح الشمسية ومكونات التحويل والتخزين والحماية والتركيب.",
    items: [
      { id: "solar-panels", title: "الألواح الشمسية", french: "Panneaux Solaires" },
      { id: "solar-inverters", title: "محولات الطاقة الشمسية", french: "Onduleurs Solaires" },
      { id: "solar-batteries", title: "بطاريات التخزين", french: "Batteries de Stockage" },
      { id: "solar-controllers", title: "منظمات الشحن", french: "Régulateurs de Charge" },
      { id: "solar-mounting", title: "هياكل تثبيت الألواح", french: "Structures de Montage" },
      { id: "solar-cables-connectors", title: "كابلات وموصلات الطاقة الشمسية", french: "Câbles & Connecteurs Solaires" },
      { id: "solar-protection", title: "أجهزة الحماية والفصل", french: "Protections & Sectionneurs" },
      { id: "solar-water-heaters", title: "سخانات المياه الشمسية", french: "Chauffe-Eau Solaires" },
      { id: "solar-pumping-kits", title: "مجموعات الضخ بالطاقة الشمسية", french: "Kits de Pompage Solaire" },
    ],
  },
];


export const CARPENTRY_TYPES: MarketTaxonomyType[] = [
  {
    id: "doors-interior-exterior",
    title: "الأبواب الداخلية والخارجية",
    french: "Portes Intérieures & Extérieures",
    description: "الأبواب الجاهزة بمختلف خاماتها واستعمالاتها، مع أقفالها ومفصلاتها ومقابضها.",
    items: [
      { id: "door-interior-wood", title: "أبواب داخلية خشبية", french: "Portes Intérieures en Bois" },
      { id: "door-interior-engineered", title: "أبواب داخلية مركبة", french: "Portes Intérieures Composites" },
      { id: "door-exterior-wood", title: "أبواب خارجية خشبية", french: "Portes Extérieures en Bois" },
      { id: "door-aluminium", title: "أبواب الألومنيوم", french: "Portes en Aluminium" },
      { id: "door-pvc", title: "أبواب PVC", french: "Portes en PVC" },
      { id: "door-steel", title: "أبواب حديدية ومعدنية", french: "Portes Métalliques" },
      { id: "door-security", title: "أبواب الأمان والمدرعة", french: "Portes Blindées & de Sécurité" },
      { id: "door-fire-rated", title: "أبواب مقاومة للحريق", french: "Portes Coupe-Feu" },
      { id: "door-locks", title: "أقفال وأنظمة غلق الأبواب", french: "Serrures & Systèmes de Verrouillage" },
      { id: "door-handles-hinges", title: "مقابض ومفصلات وملحقات الأبواب", french: "Poignées, Charnières & Accessoires" },
    ],
  },
  {
    id: "windows-frames",
    title: "النوافذ والإطارات",
    french: "Fenêtres & Châssis",
    description: "النوافذ وإطاراتها بمختلف المواد وأنظمة الفتح، دون خدمات التركيب.",
    items: [
      { id: "window-aluminium", title: "نوافذ الألومنيوم", french: "Fenêtres en Aluminium" },
      { id: "window-pvc", title: "نوافذ PVC", french: "Fenêtres en PVC" },
      { id: "window-wood", title: "نوافذ خشبية", french: "Fenêtres en Bois" },
      { id: "window-sliding", title: "نوافذ منزلقة", french: "Fenêtres Coulissantes" },
      { id: "window-hinged", title: "نوافذ مفصلية", french: "Fenêtres à Battants" },
      { id: "window-tilt-turn", title: "نوافذ قابلة للإمالة والفتح", french: "Fenêtres Oscillo-Battantes" },
      { id: "window-roof-skylights", title: "نوافذ السقف والمناور", french: "Fenêtres de Toit & Skydomes" },
      { id: "window-frames-profiles", title: "إطارات ومقاطع النوافذ", french: "Dormants & Profilés de Fenêtres" },
      { id: "window-hardware", title: "مقابض ومفصلات وملحقات النوافذ", french: "Poignées, Ferrures & Accessoires" },
      { id: "window-mosquito-screens", title: "شبكات الحماية من الحشرات", french: "Moustiquaires" },
    ],
  },
  {
    id: "architectural-glass",
    title: "الزجاج المعماري",
    french: "Vitrage Architectural",
    description: "ألواح الزجاج المخصصة للنوافذ والفتحات والتقسيمات المعمارية.",
    items: [
      { id: "glass-clear", title: "الزجاج الشفاف", french: "Verre Clair" },
      { id: "glass-tinted", title: "الزجاج الملون", french: "Verre Teinté" },
      { id: "glass-tempered", title: "الزجاج المقسى", french: "Verre Trempé" },
      { id: "glass-laminated", title: "الزجاج المصفح الآمن", french: "Verre Feuilleté de Sécurité" },
      { id: "glass-double-glazing", title: "الزجاج المزدوج العازل", french: "Double Vitrage Isolant" },
      { id: "glass-decorative", title: "الزجاج المزخرف والمصنفر", french: "Verre Décoratif & Dépoli" },
      { id: "glass-mirrors", title: "المرايا المعمارية", french: "Miroirs Architecturaux" },
      { id: "glass-partition-panels", title: "ألواح الزجاج للقواطع الداخلية", french: "Vitrages pour Cloisons Intérieures" },
    ],
  },
  {
    id: "garage-doors-metal-closures",
    title: "أبواب المرائب وأنظمة الغلق المعدني",
    french: "Portes de Garage & Fermetures Métalliques",
    description: "أبواب المرائب والستائر المعدنية والبوابات وأنظمة الغلق الجاهزة.",
    items: [
      { id: "garage-sectional-doors", title: "أبواب المرائب المقطعية", french: "Portes de Garage Sectionnelles" },
      { id: "garage-rolling-doors", title: "أبواب المرائب المتدحرجة", french: "Portes de Garage Enroulables" },
      { id: "metal-roller-shutters", title: "الستائر المعدنية المتدحرجة", french: "Rideaux Métalliques" },
      { id: "metal-gates", title: "البوابات المعدنية", french: "Portails Métalliques" },
      { id: "security-grilles", title: "قضبان وشبكات الحماية", french: "Grilles de Protection" },
      { id: "metal-fences-panels", title: "ألواح وأسوار معدنية جاهزة", french: "Panneaux & Clôtures Métalliques" },
      { id: "garage-motors-controls", title: "محركات وأجهزة التحكم في أبواب المرائب", french: "Motorisations & Commandes de Portes de Garage" },
      { id: "metal-closure-accessories", title: "ملحقات أنظمة الغلق المعدني", french: "Accessoires de Fermetures Métalliques" },
    ],
  },
  {
    id: "architectural-railings-stairs",
    title: "الدرابزين والسلالم المعمارية",
    french: "Garde-Corps & Escaliers Architecturaux",
    description: "السلالم والدرابزين والحواجز الجاهزة من الخشب أو المعدن أو الزجاج.",
    items: [
      { id: "stairs-wood", title: "سلالم خشبية جاهزة", french: "Escaliers en Bois" },
      { id: "stairs-metal", title: "سلالم معدنية جاهزة", french: "Escaliers Métalliques" },
      { id: "stairs-spiral", title: "سلالم حلزونية", french: "Escaliers Hélicoïdaux" },
      { id: "railings-wood", title: "درابزين خشبي", french: "Garde-Corps en Bois" },
      { id: "railings-metal", title: "درابزين معدني", french: "Garde-Corps Métalliques" },
      { id: "railings-glass", title: "درابزين زجاجي", french: "Garde-Corps en Verre" },
      { id: "handrails", title: "مساند اليد للسلالم", french: "Mains Courantes" },
      { id: "staircase-accessories", title: "ملحقات السلالم والدرابزين", french: "Accessoires d'Escaliers & Garde-Corps" },
    ],
  },
];


export const TOOLS_TYPES: MarketTaxonomyType[] = [
  {
    id: "manual-tools",
    title: "الأدوات اليدوية",
    french: "Outillage à Main",
    description: "أدوات العمل اليدوية المستعملة في القياس والقص والشد والتثبيت وأعمال الورشات.",
    items: [
      { id: "hand-hammers", title: "المطارق والمناجل اليدوية", french: "Marteaux & Massettes" },
      { id: "hand-screwdrivers", title: "مفكات البراغي", french: "Tournevis" },
      { id: "hand-pliers-cutters", title: "الزراديات وقواطع الأسلاك", french: "Pinces & Coupe-Câbles" },
      { id: "hand-wrenches-sockets", title: "المفاتيح ومجموعات اللقم", french: "Clés & Jeux de Douilles" },
      { id: "hand-saws", title: "المناشير اليدوية", french: "Scies à Main" },
      { id: "hand-cutting-tools", title: "أدوات القطع اليدوية", french: "Outils de Coupe Manuels" },
      { id: "hand-trowels-floats", title: "المسطرين وأدوات تسوية الملاط", french: "Truelles & Taloche" },
      { id: "hand-levels-measures", title: "الموازين وأدوات القياس اليدوية", french: "Niveaux & Instruments de Mesure" },
      { id: "hand-clamps-vices", title: "الملازم ومشابك التثبيت", french: "Étau & Serre-Joints" },
      { id: "hand-tool-kits", title: "حقائب ومجموعات الأدوات اليدوية", french: "Coffrets & Kits d'Outillage" },
    ],
  },
  {
    id: "electric-power-tools",
    title: "الأدوات الكهربائية وأدوات البطارية",
    french: "Outillage Électroportatif",
    description: "أدوات كهربائية محمولة أو تعمل بالبطارية للأعمال الخفيفة والمتوسطة داخل الورشات.",
    items: [
      { id: "power-drills", title: "المثاقب الكهربائية ومثاقب البطارية", french: "Perceuses Électriques & à Batterie" },
      { id: "power-hammer-drills", title: "المطارق الثاقبة والتكسير المحمولة", french: "Perforateurs & Marteaux-Piqueurs Portatifs" },
      { id: "power-angle-grinders", title: "الجلاخات والصواريخ", french: "Meuleuses d'Angle" },
      { id: "power-circular-saws", title: "المناشير الدائرية المحمولة", french: "Scies Circulaires Portatives" },
      { id: "power-jigsaws", title: "المناشير الأركت", french: "Scies Sauteuses" },
      { id: "power-sanders-polishers", title: "أجهزة الصنفرة والتلميع", french: "Ponceuses & Polisseuses" },
      { id: "power-routers", title: "أجهزة التفريز والتشكيل المحمولة", french: "Défonceuses Portatives" },
      { id: "power-heat-guns", title: "مسدسات الهواء الساخن", french: "Décapeurs Thermiques" },
      { id: "power-welders-small", title: "أجهزة اللحام المحمولة الصغيرة", french: "Postes à Souder Portatifs" },
      { id: "power-pressure-washers", title: "أجهزة التنظيف بالضغط", french: "Nettoyeurs Haute Pression" },
    ],
  },
  {
    id: "measuring-layout-tools",
    title: "أجهزة القياس والتحديد",
    french: "Instruments de Mesure & Traçage",
    description: "أجهزة وأدوات قياس الأبعاد والمناسيب والزوايا وتحديد مواقع العمل.",
    items: [
      { id: "laser-distance-meters", title: "أجهزة قياس المسافة بالليزر", french: "Télémètres Laser" },
      { id: "laser-levels", title: "أجهزة الميزان الليزري", french: "Niveaux Laser" },
      { id: "digital-levels", title: "موازين رقمية", french: "Niveaux Numériques" },
      { id: "laser-cross-line", title: "أجهزة الليزر ذات الخطوط المتقاطعة", french: "Lasers à Lignes Croisées" },
      { id: "measuring-tapes-rules", title: "أشرطة ومسطرة القياس", french: "Mètres Rubans & Règles" },
      { id: "squares-protractors", title: "الزوايا والمنقلة وأدوات التحديد", french: "Équerres, Rapporteurs & Traçage" },
      { id: "moisture-detectors", title: "أجهزة قياس الرطوبة", french: "Humidimètres" },
      { id: "electrical-testers", title: "أجهزة الفحص والقياس الكهربائي المحمولة", french: "Testeurs & Multimètres Portatifs" },
    ],
  },
  {
    id: "small-site-equipment",
    title: "معدات الورشات الصغيرة",
    french: "Petit Matériel de Chantier",
    description: "معدات مساعدة قابلة للنقل للأعمال اليومية، دون الآليات الثقيلة أو مركبات الأشغال.",
    items: [
      { id: "small-concrete-mixers", title: "خلاطات الخرسانة الصغيرة", french: "Bétonnières de Petit Volume" },
      { id: "mortar-mixers", title: "خلاطات الملاط والمواد اللاصقة", french: "Mélangeurs à Mortier & Colle" },
      { id: "portable-vibrators", title: "هزازات الخرسانة المحمولة", french: "Aiguilles Vibrantes Portatives" },
      { id: "small-water-pumps", title: "مضخات المياه المحمولة", french: "Pompes à Eau Portatives" },
      { id: "portable-generators", title: "المولدات الكهربائية المحمولة", french: "Groupes Électrogènes Portatifs" },
      { id: "portable-air-compressors", title: "ضواغط الهواء المحمولة", french: "Compresseurs d'Air Portatifs" },
      { id: "tile-cutters", title: "قواطع البلاط والسيراميك", french: "Coupe-Carreaux" },
      { id: "small-material-hoists", title: "رافعات مواد الورشات الصغيرة", french: "Petits Treuils & Monte-Matériaux" },
      { id: "work-lights", title: "مصابيح وإنارة الورشات المحمولة", french: "Éclairage de Chantier Portable" },
      { id: "portable-extractors", title: "أجهزة شفط الغبار المحمولة", french: "Aspirateurs & Extracteurs de Poussière" },
    ],
  },
  {
    id: "scaffolding-supports",
    title: "السقالات والدعامات ومعدات الوصول",
    french: "Échafaudages, Étaiements & Accès",
    description: "هياكل الوصول والعمل المؤقت والدعم القابل للفك وإعادة الاستخدام.",
    items: [
      { id: "scaffolding-facade", title: "سقالات الواجهات", french: "Échafaudages de Façade" },
      { id: "scaffolding-mobile", title: "السقالات المتحركة", french: "Échafaudages Roulants" },
      { id: "scaffolding-trestles", title: "حوامل ومنصات العمل", french: "Tréteaux & Plateformes de Travail" },
      { id: "telescopic-props", title: "الدعامات التلسكوبية", french: "Étaiements Télescopiques" },
      { id: "formwork-accessories", title: "ملحقات تثبيت القوالب والدعامات", french: "Accessoires de Coffrage & Étaiement" },
      { id: "portable-ladders", title: "السلالم المحمولة", french: "Échelles Portatives" },
      { id: "work-platforms", title: "منصات العمل المرتفعة الصغيرة", french: "Plateformes de Travail Individuelles" },
      { id: "scaffolding-wheels-boards", title: "عجلات وألواح وملحقات السقالات", french: "Roues, Planchers & Accessoires d'Échafaudage" },
    ],
  },
  {
    id: "personal-protective-equipment",
    title: "معدات الوقاية والسلامة الفردية",
    french: "Équipements de Protection Individuelle",
    description: "معدات الحماية الشخصية للعاملين في الورشات ومواقع البناء.",
    items: [
      { id: "ppe-hard-hats", title: "خوذات الوقاية", french: "Casques de Protection" },
      { id: "ppe-safety-shoes", title: "أحذية السلامة", french: "Chaussures de Sécurité" },
      { id: "ppe-gloves", title: "قفازات العمل والوقاية", french: "Gants de Travail & Protection" },
      { id: "ppe-eye-face", title: "نظارات وأقنعة حماية الوجه", french: "Lunettes & Écrans Faciaux" },
      { id: "ppe-hearing", title: "واقيات السمع", french: "Protections Auditives" },
      { id: "ppe-respiratory", title: "أقنعة وأجهزة حماية التنفس", french: "Masques & Protection Respiratoire" },
      { id: "ppe-harnesses", title: "أحزمة ومعدات الوقاية من السقوط", french: "Harnais & Antichute" },
      { id: "ppe-high-visibility", title: "ملابس وسترات عاكسة", french: "Vêtements & Gilets Haute Visibilité" },
      { id: "ppe-workwear", title: "ملابس وأفرولات العمل", french: "Vêtements de Travail & Combinaisons" },
      { id: "ppe-first-aid-kits", title: "حقائب الإسعافات الأولية للورشات", french: "Trousses de Premiers Secours" },
    ],
  },
];

export const MARKET_TAXONOMY: Partial<Record<MarketCategory, MarketTaxonomyType[]>> = {
  "basic-materials": BASIC_MATERIAL_TYPES,
  finishing: FINISHING_TYPES,
  "technical-equipment": TECHNICAL_EQUIPMENT_TYPES,
  carpentry: CARPENTRY_TYPES,
  tools: TOOLS_TYPES,
};

export function getMarketTypes(category: MarketCategory) {
  return MARKET_TAXONOMY[category] ?? [];
}

export function getMarketType(category: MarketCategory, typeId?: string) {
  return getMarketTypes(category).find((type) => type.id === typeId);
}

export function getMarketItem(category: MarketCategory, typeId?: string, itemId?: string) {
  return getMarketType(category, typeId)?.items.find((item) => item.id === itemId);
}
