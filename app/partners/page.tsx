"use client";

const partnerSections = [
  {
    number: "01",
    title: "التصاميم الهندسية والتخطيط العمراني",
    french: "Conception, Ingénierie & Urbanisme",
    description: "يضم هذا القسم المكاتب والمهندسين المختصين بإعداد التصاميم والدراسات الهندسية والعمرانية، ورفع المساحات وإعداد المخططات ومتابعة الجوانب التقنية للمشاريع. ويتيح لأصحاب المشاريع والأفراد الوصول إلى الكفاءات التي تساعدهم على دراسة احتياجاتهم، وتحويل أفكارهم إلى تصورات ومخططات قابلة للتنفيذ، وفق طبيعة المشروع ومتطلباته الفنية والتنظيمية.",
    specialties: [
      ["الهندسة المدنية والهياكل الإنشائية", "Génie Civil & Structures"],
      ["الهندسة المعمارية والتهيئة العمرانية", "Architecture & Aménagement Urbain"],
      ["الهندسة الطوبوغرافية ومسح الأراضي", "Ingénierie Topographique & Levés Fonciers"],
      ["الهندسة الكهربائية والأنظمة الميكانيكية", "Génie Électrique & Systèmes Mécaniques"],
      ["الهندسة التخطيطية وإدارة المشاريع", "Ingénierie de Planification & Gestion de Projets"],
      ["مكاتب الدراسات التقنية والهندسية", "Bureaux d’Études Techniques"],
      ["هندسة الأنظمة الصوتية", "Ingénierie des Systèmes de Sonorisation"],
      ["تخصصات هندسية أخرى", "Autres Spécialités en Ingénierie"],
    ],
  },
  {
    number: "02",
    title: "أشغال البناء والتخصصات التنفيذية",
    french: "Travaux de Construction & Spécialités d’Exécution",
    description: "يجمع هذا القسم المؤسسات والمهنيين المتخصصين في تنفيذ مختلف أشغال البناء والهياكل والتشطيبات، ابتداءً من أعمال البناء والخرسانة وحديد التسليح، وصولاً إلى العزل والواجهات والنجارة والطلاء. ويساعد أصحاب المشاريع على الوصول إلى فرق التنفيذ والحرفيين المتخصصين لإنجاز الأعمال المحددة ضمن مشاريع البناء والتجديد والتهيئة.",
    specialties: [
      ["البناء المعماري والتشطيبات الأساسية", "Maçonnerie"],
      ["القوالب والشدات الخرسانية", "Coffrage"],
      ["حديد التسليح", "Ferraillage"],
      ["الأسقف القرميدية", "Couverture en Tuiles"],
      ["العزل الحراري والصوتي والمائي", "Isolation Thermique, Acoustique & Étanchéité"],
      ["الأسقف المستعارة والجبس بورد", "Faux Plafonds & Plaques de Plâtre"],
      ["الطلاء والتشطيبات النهائية", "Peinture & Finitions"],
      ["تركيب الواجهات الخارجية", "Pose de Façades"],
      ["التلحيم والأشغال المعدنية", "Soudure & Travaux Métalliques"],
      ["تركيب الأبواب والنوافذ", "Pose de Portes & Fenêtres"],
      ["تركيب أبواب المرائب", "Installation de Portes de Garage"],
      ["النجارة المعمارية", "Menuiserie Architecturale"],
    ],
  },
  {
    number: "03",
    title: "التقنيون والحرفيون",
    french: "Techniciens & Artisans",
    description: "يجمع هذا القسم التقنيين والحرفيين والمؤسسات المتخصصة في تركيب وتشغيل وصيانة الأنظمة والتجهيزات التقنية للمباني والمنشآت، بما يشمل شبكات المياه والطاقة والكهرباء والتدفئة والتبريد والتهوية وأنظمة السلامة والاتصالات والتجهيزات الميكانيكية. ويهدف إلى تسهيل الوصول إلى مقدمي الخدمات التقنية وربط أصحاب المشاريع والأفراد بالمختصين القادرين على تنفيذ التركيبات وأعمال الصيانة والإصلاح وفق احتياجات كل مشروع.",
    specialties: [
      ["أنظمة السباكة والتدفئة المركزية", "Plomberie & Chauffage Central"],
      ["أنظمة التكييف والتبريد المركزي", "Climatisation & Froid Centralisé"],
      ["أنظمة التهوية ومعالجة الهواء", "Ventilation & Traitement d’Air"],
      ["أنظمة إطفاء الحرائق", "Systèmes d’Extinction Incendie"],
      ["الأنظمة الكهربائية للمباني", "Installations Électriques du Bâtiment"],
      ["أنظمة المصاعد والسلالم الكهربائية", "Ascenseurs & Escaliers Mécaniques"],
      ["أنظمة التيار الضعيف والاتصالات", "Courants Faibles & Télécommunications"],
      ["أنظمة كاميرات المراقبة والأمن الإلكتروني", "Vidéosurveillance & Sécurité Électronique"],
      ["أنظمة الطاقة والطاقة الشمسية", "Énergie & Systèmes Solaires"],
      ["شبكات البنية التحتية والمرافق الحضرية", "Réseaux Divers & VRD"],
      ["أنظمة الضخ ومعالجة المياه", "Pompage & Traitement des Eaux"],
      ["تجهيزات المسابح والنوافير", "Équipements de Piscines & Fontaines"],
      ["تركيب الهوائيات وأطباق الاستقبال الفضائي", "Installation d’Antennes & Paraboles"],
    ],
  },
  {
    number: "04",
    title: "مشغلو الآليات والمعدات الثقيلة",
    french: "Conducteurs d’Engins & Opérateurs d’Équipements Lourds",
    description: "يضم هذا القسم مشغلي الآليات والمعدات الثقيلة ومهنيي تشغيل محطات إنتاج الخرسانة، إضافة إلى عمال صيانة وإصلاح الآليات المستخدمة في مشاريع البناء والأشغال العمومية. ويسهّل الوصول إلى المشغلين والعمال المتخصصين لتنفيذ أعمال الحفر والتسوية والتحميل والرفع والنقل وضخ الخرسانة وتشغيل معدات الإنتاج وصيانتها.",
    specialties: [
      ["مشغل الحفارة", "Conducteur de Pelle Hydraulique"],
      ["مشغل الجرافة", "Conducteur de Bulldozer"],
      ["مشغل غرافة التحميل", "Conducteur de Chargeuse sur Pneus"],
      ["مشغل غرافة الذراع الخلفي", "Conducteur de Chargeuse-Pelleteuse"],
      ["مشغل الرافعة الخطافية التلسكوبية", "Conducteur de Grue Mobile"],
      ["مشغل الرافعة الشوكية التلسكوبية", "Conducteur de Chariot Télescopique"],
      ["مشغل الرافعة السلية التلسكوبية", "Conducteur de Nacelle Télescopique"],
      ["مشغل الرافعة الشوكية", "Cariste"],
      ["مشغل الرافعة البرجية", "Grutier à Tour"],
      ["مشغل شاحنة خلط الخرسانة", "Conducteur de Camion Malaxeur à Béton"],
      ["مشغل شاحنة ضخ الخرسانة", "Conducteur de Camion Pompe à Béton"],
      ["مشغل شاحنة القلابة", "Conducteur de Camion-Benne"],
      ["مشغل محطة خلط الخرسانة", "Opérateur de Centrale à Béton"],
      ["عمال صيانة الآليات الثقيلة", "Mécaniciens & Techniciens de Maintenance des Engins Lourds"],
    ],
  },
  {
    number: "05",
    title: "تخصصات متنوعة ومهن مساندة",
    french: "Métiers Divers & Services de Support aux Chantiers",
    description: "يجمع هذا القسم العمال والمهنيين الذين يقدمون الخدمات والمهام المساندة للمشاريع ومواقع العمل، في الجوانب الإدارية والتنظيمية واللوجستية والرقابية والصحية والأمنية والخدماتية. ويشمل العمال متعددي المهام ومسيري المؤسسات ومراقبي الجودة وأطقم الإسعاف والسلامة المهنية وأعوان الحراسة والنقل والتموين والإطعام وتسيير قواعد الحياة، بما يساعد على ضمان حسن سير المشاريع وتوفير ظروف عمل مناسبة.",
    specialties: [
      ["العمال العامون ومتعددو المهام", "Manœuvres & Ouvriers Polyvalents"],
      ["مسيرو المؤسسات", "Gérants d’Entreprises"],
      ["مراقبو الجودة", "Contrôleurs Qualité"],
      ["المسعفون وأطباء مواقع العمل", "Secouristes & Médecins de Chantier"],
      ["مسؤولو وأعوان السلامة المهنية", "Responsables HSE & Agents de Prévention"],
      ["أعوان الحراسة والأمن", "Agents de Sécurité"],
      ["الطباخون ومساعدو الطهاة", "Cuisiniers & Aides-Cuisiniers"],
      ["القائمون على تسيير قواعد الحياة", "Personnel de Gestion des Bases-Vie"],
      ["أعوان النظافة والتنظيف", "Agents de Nettoyage"],
      ["سائقو المركبات ووسائل نقل العمال", "Chauffeurs de Véhicules & Transport du Personnel"],
      ["أعوان المخازن وتسيير العتاد", "Magasiniers & Gestionnaires de Matériel"],
      ["أعوان التموين والمشتريات", "Agents d’Approvisionnement & Achats"],
      ["الأعوان الإداريون لمواقع العمل", "Assistants Administratifs de Chantier"],
      ["مراقبو حركة المرور وتنظيم دخول وخروج الآليات", "Agents de Circulation & Signaleurs de Chantier"],
      ["أعوان تسيير النفايات ونظافة الموقع", "Agents de Gestion des Déchets de Chantier"],
    ],
  },
  {
    number: "06",
    title: "المقاولون وتوفير موارد المشاريع",
    french: "Entrepreneurs & Fournisseurs de Moyens pour Projets",
    description: "يجمع هذا القسم المقاولين وأصحاب المؤسسات المتخصصة في تنفيذ مشاريع البناء والأشغال العمومية والخدمات المرتبطة بها، إضافة إلى المؤسسات التي توفر اليد العاملة والفرق المهنية والآليات والمعدات والموارد اللوجستية اللازمة للمشاريع. ويهدف إلى ربط أصحاب المشاريع والمستثمرين بمقاولي الإنجاز ومقدمي خدمات التوريد والتأجير، بما يسهّل إسناد الأشغال وتعبئة الإمكانات البشرية والمادية وفق طبيعة كل مشروع واحتياجاته.",
    specialties: [
      ["المقاولات العامة للبناء", "Entreprises Générales de Construction"],
      ["مقاولات الأشغال العمومية والتهيئة الخارجية", "Entreprises de Travaux Publics & Aménagements Extérieurs"],
      ["مقاولات إنجاز الهياكل والأشغال الكبرى", "Entreprises de Gros Œuvre"],
      ["مقاولات التشطيبات وتسليم المشاريع", "Entreprises de Second Œuvre & Finitions"],
      ["مقاولات إنجاز المشاريع الصناعية والتجارية", "Entreprises de Réalisation de Projets Industriels & Commerciaux"],
      ["مقاولات التهيئة العقارية والمشاريع السكنية", "Entreprises d’Aménagement Immobilier & Projets Résidentiels"],
      ["توفير فرق العمل واليد العاملة للمشاريع", "Fourniture d’Équipes & de Main-d’Œuvre"],
      ["توفير المقاولين الفرعيين وإسناد الأشغال", "Sous-traitance & Attribution de Travaux"],
      ["كراء الآليات والمعدات الثقيلة مع المشغلين", "Location d’Engins & Équipements Lourds avec Opérateurs"],
      ["كراء الآليات والمعدات دون مشغلين", "Location d’Engins & Équipements sans Opérateurs"],
      ["توفير معدات ووسائل الورشات", "Fourniture d’Équipements & Moyens de Chantier"],
      ["الخدمات اللوجستية والتموين الخاص بالمشاريع", "Logistique & Approvisionnement des Projets"],
    ],
  },
];

const totalSpecialties = partnerSections.reduce((total, section) => total + section.specialties.length, 0);\n
const partnerIconKeys: string[][] = [["StructuralFrameGrid","ArchitecturalBlueprintArch","TheodoliteCrosshair","CircuitGearHybrid","GanttTimelineBoard","EngineeringDossierSeal","AcousticWaveArray","PolymathCalipers"],["TrowelBrickCourse","FormworkPanelClamp","RebarStirrupCage","TerracottaTileOverlap","MultiLayerBarrierShield","SuspendedCeilingGrid","RollerStrokeSwatches","CladdingPanelAnchor","ArcTorchSparks","GlazedFrameCasement","SectionalGarageRoller","DovetailChiselJoint"],["RadiatorPipeLoop","ChillerSnowflakeDuct","AirflowFilterLouvers","SprinklerNozzleJet","DistributionBreakerPanel","ElevatorShaftArrows","FiberPatchNode","DomeCameraArc","SolarPanelInverter","ManholeConduitGrid","CentrifugalPumpFilter","FountainJetBasin","SatelliteDishFeed"],["ExcavatorBoomBucket","DozerBladeTrack","WheelLoaderScoop","BackhoeDualArm","MobileCraneJib","TelehandlerReachFork","CherryPickerBasket","CounterbalancePalletFork","TowerCraneLattice","MixerDrumTruck","BoomPumpPipeline","DumpBedTipper","BatchingSiloTower","TorqueWrenchGear"],["UtilityToolkitBadge","ExecutiveBriefPodium","InspectionMagnifierCheck","FirstAidCrossKit","SafetyShieldHelmet","PerimeterBadgeLock","ChefClocheUtensils","CampDormRoster","BroomSparkleSweep","ShuttleVanRoute","WarehouseRackBarcode","ProcurementCartLedger","SiteClipboardStamp","SignalWandCone","RecycleBinSort"],["TurnkeyCampusBlueprint","HighwayCurbViaduct","ConcreteCoreColumns","HandoverRibbonKey","IndustrialHubBay","MasterplanParcelGrid","CrewRosterCluster","SubcontractSplitNodes","FleetOperatorBadge","FleetLeaseTimer","SiteEquipmentCrate","SupplyChainHubRoute"]];

function PartnerIcon({ name, sectionIndex, itemIndex }: { name: string; sectionIndex: number; itemIndex: number }) {
  const seed = [...name].reduce((value, char) => (value * 31 + char.charCodeAt(0)) % 997, 17);
  const cx = 12, cy = 12;
  const radius = 4.2 + (seed % 4) * 0.55;
  const points = Array.from({ length: 5 + (seed % 3) }, (_, i) => {
    const angle = (Math.PI * 2 * i) / (5 + (seed % 3)) - Math.PI / 2;
    const r = radius + ((seed >> (i % 8)) & 1) * 1.5;
    return `${(cx + Math.cos(angle) * r).toFixed(2)},${(cy + Math.sin(angle) * r).toFixed(2)}`;
  }).join(" ");
  const detail = seed % 4;
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
      {sectionIndex === 0 && <><path d="M3 20V7l9-4 9 4v13M3 11h18M8 8v12m8-12v12" /><path d={`M6 20h12M9 5l3-2 3 2`} /></>}
      {sectionIndex === 1 && <><path d="M3 20h18M4 20V9l8-5 8 5v11M4 13h16M8 9v4m8-4v4M8 16h8" /><path d="M6 6l2 2m8-2 2 2" /></>}
      {sectionIndex === 2 && <><path d="M3 5h18v14H3zM7 5v14m10-14v14M3 10h18" /><path d="M7 8h3m4 8h3M10 12h4" /></>}
      {sectionIndex === 3 && <><path d="M4 18h16M6 18V9h12v9M8 9l2-5h4l2 5M9 13h6" /><path d="M3 21h18" /></>}
      {sectionIndex === 4 && <><path d="M4 4h16v16H4zM8 4v16m8-16v16M4 9h16M4 15h16" /><path d="M7 7h2m6 10h2" /></>}
      {sectionIndex === 5 && <><path d="M3 19h18M5 19V9l7-5 7 5v10M2 9h20M8 12h8" /><path d="M8 16h8" /></>}
      <polygon points={points} />
      {detail === 0 && <><circle cx="12" cy="12" r="1.5" /><path d="M12 2v3m0 14v3M2 12h3m14 0h3" /></>}
      {detail === 1 && <><path d="M8 12h8M12 8v8" /><circle cx="12" cy="12" r="3.5" /></>}
      {detail === 2 && <><path d="M8 8l8 8m0-8-8 8" /><circle cx="12" cy="12" r="5" /></>}
      {detail === 3 && <><path d="M7 9h10v6H7zM9 6v3m6-3v3m-6 6v3m6-3v3" /></>}
    </svg>
  );
}


export default function PartnersPage() {
  return (
    <main className="partners-page min-h-screen bg-[#E9EEE9] px-5 py-10 text-[#1D3029] md:py-14">
      <div className="mx-auto max-w-7xl">
        <section className="partners-intro mb-10 rounded-[28px] border border-[#C4D1C7] bg-white p-7 shadow-[0_14px_34px_rgba(24,44,35,.10)] md:p-10">
          <p className="text-sm font-extrabold text-[#9A7136]">دليل الشركاء والمهنيين</p>
          <h1 className="mt-3 text-3xl font-black text-[#173B30] md:text-5xl">الشركاء والمهنيون</h1>
          <p className="mt-5 max-w-4xl text-base leading-9 text-[#52645A] md:text-lg">دليل مهني يجمع الكفاءات والمؤسسات العاملة في مجالات الهندسة والبناء والتجهيزات والخدمات المساندة، ويساعد الأفراد وأصحاب المشاريع على الوصول إلى التخصص المناسب لاحتياجاتهم.</p>
          <div className="mt-6 flex flex-wrap gap-3 text-sm font-bold text-[#285C49]">
            <span className="rounded-full border border-[#C7D8CC] bg-[#F1F6F2] px-4 py-2">6 أقسام رئيسية</span>
            <span className="rounded-full border border-[#C7D8CC] bg-[#F1F6F2] px-4 py-2">{totalSpecialties} تخصصاً وخدمة</span>
          </div>
        </section>

        <div className="space-y-8">
          {partnerSections.map((section, sectionIndex) => (
            <section key={section.number} id={`partner-section-${section.number}`} className="partner-section overflow-hidden rounded-[28px] border-2 border-[#52796B] bg-gradient-to-br from-[#1B4438] via-[#204B3F] to-[#16372F] p-5 shadow-[0_18px_42px_rgba(16,49,38,.22)] md:p-8">
              <div className="mb-7 flex flex-col gap-4 border-b border-[#D6BD83]/35 pb-6 sm:flex-row sm:items-start">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#D6BD83]/65 bg-[#D6BD83]/10 text-sm font-black text-[#F0D99F]">{section.number}</span>
                <div className="min-w-0">
                  <h2 className="text-xl font-black leading-9 text-white md:text-2xl">{section.title}</h2>
                  <p className="mt-1 text-sm font-bold leading-7 text-[#E7D5A9] md:text-base" dir="ltr">{section.french}</p>
                  <p className="mt-4 max-w-5xl text-sm leading-8 text-[#E1ECE5] md:text-base md:leading-9">{section.description}</p>
                </div>
              </div>
              <h3 className="mb-4 text-sm font-extrabold text-[#F0D99F]">التخصصات</h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {section.specialties.map(([arabic, french], index) => (
                  <article key={arabic} className="partner-specialty-card flex min-h-[116px] items-start gap-3 rounded-2xl border border-[#CBD8CE] bg-[#F8FAF7] p-4 shadow-[0_5px_14px_rgba(10,34,25,.12)] transition duration-200 hover:-translate-y-1 hover:border-[#BDA46F] hover:bg-white hover:shadow-[0_12px_24px_rgba(10,34,25,.18)]">
                    <span className="partner-specialty-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#B8CCBE] bg-[#EAF1EB] text-[#205A43] shadow-sm"><PartnerIcon name={partnerIconKeys[sectionIndex][index]} sectionIndex={sectionIndex} itemIndex={index} /></span>
                    <div className="min-w-0">
                      <h4 className="text-sm font-extrabold leading-7 text-[#243D30] md:text-base">{arabic}</h4>
                      <p className="mt-1 text-xs font-medium leading-6 text-[#627267]" dir="ltr">{french}</p>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
