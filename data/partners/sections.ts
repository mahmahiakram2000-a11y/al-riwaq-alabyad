export type PartnerSpecialty = { slug: string; ar: string; fr: string; group?: "related" };
export type PartnerSection = { slug: string; number: string; title: string; french: string; description: string; specialtyHeading: string; specialties: PartnerSpecialty[] };

const make = (items: [string,string,("related")?][]): PartnerSpecialty[] => items.map(([ar,fr,group],i)=>({slug:String(i+1).padStart(2,"0")+"-"+i,ar,fr,...(group?{group}:{})}));

export const partnerSections: PartnerSection[] = [
{number:"01",slug:"legal-real-estate",title:"قسم التسيير الإداري والمالي",specialtyHeading:"التخصصات الإدارية والمالية",french:"Département de gestion administrative et financière",description:"يضم هذا القسم التخصصات المسؤولة عن قيادة وتنظيم المشاريع العقارية ومؤسسات البناء من الناحية الإدارية والمالية والقانونية، بدءاً من تسيير الشركات والورشات والمحاسبة، وصولاً إلى الضرائب والتمويل والتأمين والإجراءات العقارية.",specialties:make([
["تسيير مؤسسة أو شركة للبناء","Gestion d'entreprise ou société de construction"],
["تسيير موقع البناء","Gestion de chantier"],
["المحاسبة المالية","Comptabilité financière"],
["الضرائب والرسوم والنفقات العقارية","Fiscalité, taxes et charges immobilières"],
["التمويل والقروض والتأمين","Financement, crédits et assurance"],
["القانون العقاري والإجراءات","Droit foncier et procédures"]
])},
{number:"02",slug:"field-supervision-safety",title:"قسم المتابعة الميدانية والسلامة المهنية",specialtyHeading:"التخصصات الميدانية",french:"Département du suivi terrain et sécurité professionnelle",description:"يُعنى هذا القسم بالتخصصات التي تضمن حسن سير الأشغال داخل مواقع البناء، من خلال الإشراف الميداني ومتابعة التنفيذ على أرض الواقع، ومراقبة الجودة، وتنظيم اللوجستيك والتموين، إلى جانب الإسعافات الأولية والطب المهني والسلامة المهنية والحراسة الأمنية.",specialties:make([
["الإشراف الميداني","Supervision et suivi de terrain"],
["الجودة والمراقبة","Qualité, contrôle et suivi"],
["اللوجستيك والتموين","Logistique et approvisionnement"],
["الإسعافات الأولية والطب المهني في مواقع البناء","Premiers secours et médecine du travail sur chantier"],
["السلامة المهنية","Prévention et sécurité HSE (Hygiène, Sécurité, Environnement)"],
["الحراسة الأمنية","Sécurité et gardiennage"]
])},
{number:"03",slug:"contractors",title:"قسم المقاولات والمؤسسات المنفذة",specialtyHeading:"التخصصات المقاولاتية",french:"Département des entrepreneurs et entreprises exécutantes",description:"يجمع هذا القسم مختلف فئات المقاولات والمؤسسات المؤهلة لإنجاز المشاريع على أرض الواقع، سواء تعلّق الأمر بالأشغال العمومية الكبرى، أو الأشغال الخاصة، أو الأشغال المتخصصة والثانوية (CET)، ويشمل هذا الأخير المؤسسات التي تنفذ حصصاً تقنية أو تخصصية من المشروع، وليس المقاولات الصغيرة فقط.",specialties:make([
["مقاولات الأشغال العمومية","Travaux publics"],
["مقاولات الأشغال الخاصة","Travaux spéciaux"],
["مقاولات الأشغال المتخصصة أو الثانوية (CET)","Travaux spécialisés ou secondaires (CET — Corps d'État Techniques)"]
])},
{number:"04",slug:"engineers-studies",title:"قسم الهندسة ومكاتب الدراسات",specialtyHeading:"التخصصات الهندسية",french:"Département d'ingénierie et bureaux d'études",description:"يشمل هذا القسم التخصصات الهندسية والفنية المسؤولة عن تصميم المشاريع ودراستها والتخطيط لها، من الهندسة المعمارية والمدنية والجيوتقنية والطوبوغرافية، إلى هندسة التخطيط والكهروميكانيك ومكاتب الدراسات والتصميم الداخلي.",specialties:make([
["الهندسة المعمارية","Architecture"],
["الهندسة المدنية","Génie civil"],
["الهندسة الجيوتقنية","Géotechnique"],
["الهندسة الطوبوغرافية","Topographie"],
["الهندسة التخطيطية","Ingénierie de planification"],
["الهندسة الكهروميكانيكية","Électromécanique"],
["مكتب دراسات","Bureau d'études techniques (BET)"],
["التصميم الداخلي","Architecture d'intérieur"],
["تخصص هندسي آخر","Autre spécialité d'ingénierie"]
])},
{number:"05",slug:"construction-works",title:"قسم البناء والتنفيذ المعماري",specialtyHeading:"التخصصات التنفيذية",french:"Département de construction et exécution architecturale",description:"يختص هذا القسم بالأعمال الميدانية المباشرة لتشييد المباني وتنفيذها، بدءاً من البناء المعماري والقوالب الخرسانية وحديد التسليح والعزل، وصولاً إلى الأسقف المستعارة والطلاء والتلحيم وأعمال التكسير والهدم والثقب.",specialties:make([
["أعمال متعددة المهام","Travaux polyvalents"],
["أعمال البناء المعماري","Maçonnerie"],
["أعمال القوالب الخرسانية","Coffrage"],
["أعمال حديد التسليح","Ferraillage"],
["أعمال تطبيق العزل","Étanchéité et isolation"],
["أعمال الأسقف المستعارة","Faux plafonds / Placoplâtre"],
["أعمال الطلاء المعماري","Peinture en bâtiment"],
["أعمال التلحيم المعماري","Soudure métallique"],
["أعمال التكسير والهدم والثقب","Démolition et forage-carottage"]
])},
{number:"06",slug:"installations-equipment",title:"قسم التركيبات والتجهيزات",specialtyHeading:"تخصصات التجهيزات",french:"Département des installations et équipements",description:"يضم هذا القسم أعمال تركيب وتجهيز العناصر المعمارية والتكميلية داخل المباني وخارجها، بما يشمل الأبواب والنوافذ، والواجهات الخارجية، والأسقف القرميدية، وأبواب الكراجات، وتجهيز المطابخ والمخازن.",specialties:make([
["تركيب الأبواب والنوافذ","Pose de portes et fenêtres (Menuiserie)"],
["تركيب الواجهات الخارجية","Pose de façades"],
["تركيب الأسقف القرميدية","Pose de toitures en tuiles"],
["تركيب أبواب الكراجات","Installation de portes de garage"],
["تركيب المطابخ والمخازن","Agencement de cuisines et espaces de rangement"]
])},
{number:"07",slug:"technical-systems",title:"قسم الأنظمة التقنية والتجهيزات الهندسية",specialtyHeading:"تخصصات الأنظمة التقنية",french:"Département des systèmes techniques et équipements du bâtiment",description:"يُغطي هذا القسم الأنظمة التقنية الحيوية التي تضمن كفاءة المنشآت وراحتها وأمانها، مثل السباكة والتدفئة المركزية، والتكييف والتبريد، والتهوية، والإضاءة والكهرباء المعمارية، والتيار الضعيف، وأنظمة إطفاء الحرائق.",specialties:make([
["أنظمة السباكة والتدفئة المركزية","Plomberie et chauffage central"],
["أنظمة التكييف والتبريد المركزي","Climatisation et refroidissement centralisé (CVC)"],
["أنظمة التهوية ومعالجة الهواء","Ventilation et traitement de l'air"],
["أنظمة الإضاءة والكهرباء المعمارية","Éclairage et électricité du bâtiment"],
["أنظمة التيار الضعيف","Courants faibles (réseaux, sécurité, télécoms)"],
["أنظمة إطفاء الحرائق","Systèmes de lutte contre l'incendie (SSI / Désenfumage)"],
["أنظمة أو تخصصات تقنية أخرى","Autres systèmes techniques"]
])},
{number:"08",slug:"heavy-equipment",title:"قسم الآليات الثقيلة",specialtyHeading:"الآليات الثقيلة",french:"Département des engins lourds",description:"يجمع هذا القسم مختلف الآليات والمعدات الثقيلة المستخدمة في الحفر والتسوية والرفع والنقل والخرسانة والأساسات والطرقات، إضافة إلى الخدمات المرتبطة بها من تشغيل وصيانة وتوريد ملحقات وقطع غيار وفحص تقني.",specialties:make([
["الحفارة الهيدروليكية","Pelle hydraulique"],
["الجرافة الهيدروليكية","Bulldozer hydraulique"],
["غرافة التحميل","Chargeuse sur pneus"],
["غرافة الذراع الخلفي","Chargeuse-pelleteuse"],
["آلية تسوية التربة","Niveleuse"],
["المدحلة / آلية دك التربة","Compacteur / Rouleau compacteur"],
["آلية دك الخوازيق","Engin de fonçage de pieux / Mouton de battage"],
["آلية حفر الخنادق أو الحفر الموجه","Trancheuse / Foreuse directionnelle"],
["الرافعة البرجية","Grue à tour"],
["الرافعة الخطافية التلسكوبية","Grue mobile télescopique"],
["الرافعة السلية التلسكوبية","Nacelle élévatrice télescopique"],
["الرافعة السلية المفصلية","Nacelle élévatrice articulée"],
["الرافعة الشوكية التلسكوبية","Chariot télescopique"],
["الرافعة الشوكية الأرضية","Chariot élévateur frontal (Clark)"],
["الشاحنة القلابة","Camion-benne"],
["شاحنة خلط الخرسانة","Camion malaxeur à béton (Toupie)"],
["شاحنة ضخ الخرسانة","Camion pompe à béton"],
["محطة خلط الخرسانة","Centrale à béton"],
["شاحنة تحميل الآليات الثقيلة ونقلها","Porte-engin / Porte-char"],
["شاحنة الصهريج (مياه)","Camion-citerne (eau)"],
["شاحنة الصهريج (وقود)","Camion-citerne (carburant)"],
["آلية الحفر للآبار والأساسات العميقة","Foreuse de fondations / Sondeuse"],
["آلية قشط وفرش الإسفلت","Finisseur d'enrobé / Raboteuse"],
["مطرقة هيدروليكية مركّبة على الحفارة","BRH (Brise-Roche Hydraulique)"],
["تشغيل الآليات الثقيلة","Conduite et exploitation d'engins lourds","related"],
["صيانة وإصلاح الآليات الثقيلة","Maintenance et réparation d'engins","related"],
["توريد ملحقات الآليات وقطع الغيار","Fourniture d'accessoires et pièces détachées","related"],
["الهيدروليك والكهرباء الصناعية للآليات","Hydraulique et électromécanique d'engins","related"],
["السلامة والتفتيش التقني للآليات","Contrôle technique et inspection VGP","related"]
])}
];
export const totalPartnerSpecialties = partnerSections.reduce((n,s)=>n+s.specialties.length,0);
