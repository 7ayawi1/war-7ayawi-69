export type IdeaStatus = 'implemented' | 'planned' | 'research';
export type IdeaPriority = 'critical' | 'high' | 'medium';
export type IdeaImpact = 'war' | 'eco' | 'intel' | 'community';

export interface IdeaCategoryMeta {
  id: string;
  labelAr: string;
  descriptionAr: string;
}

export interface WarIdeaItem {
  id: string;
  title: string;
  description: string;
  categoryId: string;
  status: IdeaStatus;
  priority: IdeaPriority;
  impact: IdeaImpact;
  sourceRef: string;
}

export const IDEA_CATEGORIES: IdeaCategoryMeta[] = [
  { id: 'combat-math', labelAr: 'القتال وحسابات الدمج', descriptionAr: 'معادلات الضرر، الدقة، الحرجة، الدروع، وسلاح مقابل سلاح.' },
  { id: 'pills-edging', labelAr: 'الكبسولات والتوقيت والتجدد', descriptionAr: 'حسابات الانتظار (Edging)، دورات الكبسولة، وتفادي التأثير السلبي.' },
  { id: 'mu-leagues', labelAr: 'دوري الوحدات والنقل والدمج', descriptionAr: 'خطط الترقية، النقل بين الوحدات، وترقيات المقرات والمهاجع.' },
  { id: 'wars-loot', labelAr: 'إدارة الحروب والجبهات والغنائم', descriptionAr: 'تكاليف الحروب، الجبهات السهلة، عقود المرتزقة، وصناديق المكافآت.' },
  { id: 'intel-tracking', labelAr: 'الاستخبارات ومراقبة الخصوم', descriptionAr: 'رصد التغييرات المفاجئة، الهجمات الليلية، وتحركات التحالفات.' },
  { id: 'build-optimizer', labelAr: 'محسن البيلد وتوزيع المهارات', descriptionAr: 'مسارات حربي، اقتصادي، لوتر، وهجين مع مقارنة العتاد.' },
  { id: 'economy-companies', labelAr: 'الاقتصاد والشركات والعمال', descriptionAr: 'إنتاجية الشركات، تعيين العمال، مكافآت الرواسب، والربحية.' },
  { id: 'market-pricing', labelAr: 'السوق والتسعير والتضخم', descriptionAr: 'دفتر الأوامر، فوارق الأسعار، حجم التداول، وتكلفة السلع.' },
  { id: 'crafting-cases', labelAr: 'الصناعة والعتاد والصناديق (EV)', descriptionAr: 'جدوى التصنيع، فحص الحظ، والقيمة المتوقعة لفتح الصناديق.' },
  { id: 'alliances-resources', labelAr: 'التحالفات والموارد الاستراتيجية', descriptionAr: 'موارد P.A.S.T.A.، شبكات الدبلوماسية، وموازين القوى.' },
  { id: 'government-politics', labelAr: 'الحكومة والبرلمان والانتخابات', descriptionAr: 'تاريخ الوزراء، تحليل الضرائب، وقوائم الأحزاب.' },
  { id: 'ai-tactical', labelAr: 'الذكاء الاصطناعي والتنبؤ', descriptionAr: 'المستشار التكتيكي، توقع نتائج المعارك، وكشف الأنماط.' },
  { id: 'alerts-automation', labelAr: 'التنبيهات والبوتات والأتمتة', descriptionAr: 'إشعارات الكبسولات، تنبيهات الجبهات، وملخصات يومية.' },
  { id: 'recruits-guides', labelAr: 'تدريب المجندين (دون 20)', descriptionAr: 'تحديات تطبيقية، أدلة مصورة، ورفع مستوى المواطنين الجدد.' },
  { id: 'media-reports', labelAr: 'الصحافة وتقارير الحرب', descriptionAr: 'محرر المقالات، الجريدة اليومية، وتقارير التحالف القابلة للمشاركة.' },
  { id: 'ux-api-perf', labelAr: 'الملف الموحد والأداء', descriptionAr: 'العمل أوفلاين، سياق اللاعب الموحد، وميزانية طلبات API.' },
];

const FLAGSHIP_IDEAS: WarIdeaItem[] = [
  // Implemented flagship features in War 7ayawi
  { id: 'core-001', title: 'لوحة قيادة العراق وتحالف P.A.S.T.A. المباشرة', description: 'عرض الدمج اليومي والأسبوعي والإجمالي وعدد الجبهات والحلفاء مع شفافية حالة المصدر.', categoryId: 'intel-tracking', status: 'implemented', priority: 'critical', impact: 'war', sourceRef: 'War 7ayawi' },
  { id: 'core-002', title: 'محاكي القتال والسيت الكامل مع صور العتاد الأصلية', description: 'حساب الضرر المتوقع لكل ضربة مع الدقة والحرجة والدرع وتجنب التسمية التقنية T1–T6.', categoryId: 'combat-math', status: 'implemented', priority: 'critical', impact: 'war', sourceRef: 'WarEra Simulator' },
  { id: 'core-003', title: 'حاسبة البيلد الذكية حسب المستوى والشركات والعمال', description: 'توزيع تلقائي للمهارات مع مقارنة مسار بديل وشرح المزايا والتنازلات.', categoryId: 'build-optimizer', status: 'implemented', priority: 'critical', impact: 'eco', sourceRef: 'War 7ayawi' },
  { id: 'core-004', title: 'دوري الوحدات العسكرية العراقية والإقليمية وخطة النقل', description: 'رصد العراق ولبنان (United Iraqi Force) وعُمان (DiMeo) مع ترشيحات النقل من ← إلى للترقية.', categoryId: 'mu-leagues', status: 'implemented', priority: 'critical', impact: 'war', sourceRef: 'SPYWarera' },
  { id: 'core-005', title: 'المستشار التكتيكي بالذكاء الاصطناعي متعدد الأوضاع', description: 'ثلاثة أوضاع (البيلد، دوري الوحدات، غرفة الحرب) متصلة بالأرقام الحية.', categoryId: 'ai-tactical', status: 'implemented', priority: 'critical', impact: 'war', sourceRef: 'War 7ayawi' },
  { id: 'core-006', title: 'مؤشر موقع العراق العالمي ونسب المئينيات (Percentiles)', description: 'مقارنة العراق بجيرانه في الترتيب ومقياس المئينية للحرب والاقتصاد والسكان.', categoryId: 'intel-tracking', status: 'implemented', priority: 'high', impact: 'intel', sourceRef: 'WarEra+' },
  { id: 'core-007', title: 'عزل اللاعبين قيد التطوير أقل من مستوى 20 وتوزيع المستويات', description: 'مدرج تكراري للمستويات لعدم تضليل نسب الحربيين والاقتصاديين.', categoryId: 'recruits-guides', status: 'implemented', priority: 'high', impact: 'community', sourceRef: 'WarEra+' },
  { id: 'core-008', title: 'متتبع الموارد الاستراتيجية لتحالف P.A.S.T.A.', description: 'حساب الكميات الحية للمعادن النادرة والذهب والليثيوم والفحم والألماس واليورانيوم.', categoryId: 'alliances-resources', status: 'implemented', priority: 'high', impact: 'eco', sourceRef: 'WarEra+' },
  { id: 'core-009', title: 'شريط فرص الغنائم والمكافآت النشطة (Loot Opportunities)', description: 'استخلاص المعارك ذات مجمّعات الأموال المرتفعة والأوامر المفتوحة.', categoryId: 'wars-loot', status: 'implemented', priority: 'high', impact: 'war', sourceRef: 'WarEra+' },
  { id: 'core-010', title: 'رصد قيادة الحكومة العراقية والوزراء الحاليين', description: 'جلب الرئيس ونائب الرئيس والوزراء وعدد أعضاء البرلمان مباشرة من WarEra API.', categoryId: 'government-politics', status: 'implemented', priority: 'medium', impact: 'intel', sourceRef: 'WarEra+' },
  { id: 'core-011', title: 'حاسبة الانتظار والتجدد قبل الغياب (Edging / AFK Calculator)', description: 'حساب فائض الصحة والطاقة والجوع قبل النوم وتوصية عدد الضربات ومواءمة الكبسولة.', categoryId: 'pills-edging', status: 'implemented', priority: 'critical', impact: 'war', sourceRef: 'Toolagen' },
  { id: 'core-012', title: 'حاسبة تكلفة المعركة والضرر الكامن وعائد المكافأة (ROI)', description: 'حساب تكلفة السلاح والذخيرة والطعام والكبسولة لكل ضربة ومليون دمج ونقطة التعادل.', categoryId: 'wars-loot', status: 'implemented', priority: 'critical', impact: 'eco', sourceRef: 'Warera Intel' },
  { id: 'core-013', title: 'الربط المباشر مع واجهة warera.tools العامة', description: 'جلب الأدوات الحية وإحصائيات الزيارات والنجوم والإعجابات والأدوات القادمة مع تخزين مؤقت آمن.', categoryId: 'ux-api-perf', status: 'implemented', priority: 'high', impact: 'community', sourceRef: 'warera.tools' },
  { id: 'core-014', title: 'نظام الثلاث ثيمات (ليلي، عراقي كول، نهاري)', description: 'دعم كامل للاتجاه العربي RTL وتباين قراءة مناسب لجميع الثيمات.', categoryId: 'ux-api-perf', status: 'implemented', priority: 'medium', impact: 'community', sourceRef: 'Toolagen' },
  { id: 'core-015', title: 'التخزين المؤقت المتدرج وإعادة المحاولة عند ضغط HTTP 429', description: 'حماية الاستعلامات من حد 100 طلب/دقيقة في واجهة WarEra مع fallback واضح.', categoryId: 'ux-api-perf', status: 'implemented', priority: 'critical', impact: 'intel', sourceRef: 'War Era Gateway' },

  // High-value flagship planned ideas from warera.tools ecosystem
  { id: 'flag-016', title: 'صياد المكافآت المفلتر بجاهزية الصحة والطعام والكبسولة (Bounty Hunter)', description: 'فلترة العقود النشطة بحيث تظهر فقط الجبهات المناسبة لجاهزية اللاعب الحالية.', categoryId: 'wars-loot', status: 'planned', priority: 'critical', impact: 'war', sourceRef: 'Toolagen' },
  { id: 'flag-017', title: 'محلل فحص الحظ في فتح الصناديق (Luck Inspector)', description: 'مقارنة الصناديق التي فتحها اللاعب بمعدلات السقوط الرسمية وحساب مئين الحظ.', categoryId: 'crafting-cases', status: 'planned', priority: 'high', impact: 'eco', sourceRef: 'WarEra Luck Inspector' },
  { id: 'flag-018', title: 'مكتشف الهبات والجوائز التلقائي داخل المقالات (Giveaway Finder)', description: 'مسح المقالات الجديدة في WarEra لاستخراج الهبات والمسابقات الجارية.', categoryId: 'media-reports', status: 'planned', priority: 'medium', impact: 'community', sourceRef: 'Toolagen' },
  { id: 'flag-019', title: 'مدير العمال وأولوية المطارق العامة (Employee Manager)', description: 'ترتيب أولوية ترقية المطارق وحساب أفضل نقل للعمال بين الشركات لعدة أيام.', categoryId: 'economy-companies', status: 'planned', priority: 'critical', impact: 'eco', sourceRef: 'Toolagen' },
  { id: 'flag-020', title: 'الماسح العميق لأعضاء الوحدة العسكرية داخل الدوري', description: 'فحص كل أعضاء الوحدة: البيلد، الكبسولة، الدمج الكامن، ومتوسط الأداء.', categoryId: 'mu-leagues', status: 'planned', priority: 'critical', impact: 'war', sourceRef: 'OptiLuz' },
  { id: 'flag-021', title: 'كاشف الأهداف سهلة الغنيمة (Easy-Loot Target Spotter)', description: 'عرض المعارك ذات الدفاع الأضعف ومجمّع الغنائم الأعلى بضغطة واحدة.', categoryId: 'wars-loot', status: 'planned', priority: 'high', impact: 'war', sourceRef: 'OptiLuz' },
  { id: 'flag-022', title: 'آلة الزمن لخريطة التحالفات والحروب (Time Machine)', description: 'تشغيل تطور خريطة العراق وتحالف P.A.S.T.A. عبر الأيام والأسابيع الماضية.', categoryId: 'alliances-resources', status: 'planned', priority: 'high', impact: 'intel', sourceRef: 'WarEra+' },
  { id: 'flag-023', title: 'فاتورة كل حرب وتكلفة الحرب الصافية', description: 'حساب إجمالي ما أنفقه العراق أو العدو من ذخيرة وطعام وكبسولات مقابل الغنيمة والأرض.', categoryId: 'wars-loot', status: 'planned', priority: 'critical', impact: 'eco', sourceRef: 'WarEra+' },
  { id: 'flag-024', title: 'رسم شبكة التحالفات والعلاقات الدبلوماسية (Alliance Graph)', description: 'مخطط تفاعلي يوضح روابط التحالف والعداء والحياد بين العراق وجميع الدول.', categoryId: 'alliances-resources', status: 'planned', priority: 'high', impact: 'intel', sourceRef: 'War Era Explorer' },
  { id: 'flag-025', title: 'سياق اللاعب الموحد عبر كل الحاسبات', description: 'إدخال معرف اللاعب مرة واحدة لتتحمل بياناته تلقائياً في المحاكي والحاسبات والدوري.', categoryId: 'ux-api-perf', status: 'planned', priority: 'critical', impact: 'community', sourceRef: 'Unikhorne Suite' },
  { id: 'flag-026', title: 'محرر مقالات الحرب والصحافة العربية (War Writer)', description: 'قوالب جاهزة لتقارير النصر والتجنيد والإعلان عن الأوامر جاهزة للنسخ داخل اللعبة.', categoryId: 'media-reports', status: 'planned', priority: 'high', impact: 'community', sourceRef: 'War Era Writer' },
  { id: 'flag-027', title: 'مراقب حالة خوادم WarEra والانقطاعات المباشر', description: 'رصد وقت استجابة نقاط API واكتشاف التباطؤ قبل بدء الهجمات الجماعية.', categoryId: 'ux-api-perf', status: 'planned', priority: 'medium', impact: 'intel', sourceRef: 'WarEra Status' },
  { id: 'flag-028', title: 'تحليل دفتر الأوامر الفوري وأعلى المشترين والبائعين', description: 'رصد فجوة العرض والطلب واقتناص فرص الشراء الرخيص للعتاد العسكري.', categoryId: 'market-pricing', status: 'planned', priority: 'high', impact: 'eco', sourceRef: 'WealthRate' },
  { id: 'flag-029', title: 'رسوم تغير الأسعار الزمنية (Price Delta Charts)', description: 'قياس تذبذب أسعار الأسلحة والذخيرة والغذاء والكبسولات خلال ساعة ويوم وأسبوع.', categoryId: 'market-pricing', status: 'planned', priority: 'high', impact: 'eco', sourceRef: 'WEED' },
  { id: 'flag-030', title: 'موسوعة التمارين والتحديات التفاعلية للمجندين الجدد', description: 'مهام قصيرة لتعليم المجند كيفية الوصول لدقة 100% وتجنب فخ الديباف.', categoryId: 'recruits-guides', status: 'planned', priority: 'high', impact: 'community', sourceRef: 'Ocegik Tools' },
  { id: 'flag-031', title: 'حاسبة الدمج الكامن الأقصى للدولة والتحالف', description: 'كم سيبلغ الدمج اليومي إذا كبسل كل لاعب مستعد وضرب بأقصى طاقة وذخيرة ثقيلة؟', categoryId: 'combat-math', status: 'planned', priority: 'critical', impact: 'war', sourceRef: 'Warera Intel' },
  { id: 'flag-032', title: 'نظام مقارنة تقارير المعارك التاريخية', description: 'أرشيف لكل معركة عراقية مع مقارنة الضرر الفعلي بالتقديري وعدد المكبسلين.', categoryId: 'wars-loot', status: 'planned', priority: 'high', impact: 'intel', sourceRef: 'Unikhorne Suite' },
  { id: 'flag-033', title: 'رصد تحركات الوزراء والقرارات الحكومية عبر الزمن', description: 'سجل تعيين وإقالة وزراء الدفاع والاقتصاد والخارجية وتغيّر الضرائب.', categoryId: 'government-politics', status: 'planned', priority: 'medium', impact: 'intel', sourceRef: 'WarEra+' },
  { id: 'flag-034', title: 'حاسبة جدوى التصنيع بناءً على مبيعات السوق الحقيقية', description: 'مقارنة تكلفة المواد الخام والعمل بمتوسط سعر البيع الفعلي بعد الضريبة.', categoryId: 'crafting-cases', status: 'planned', priority: 'critical', impact: 'eco', sourceRef: 'WarEra+' },
  { id: 'flag-035', title: 'وضع الأوفلاين وتثبيت التطبيق على الجوال (PWA)', description: 'حفظ آخر لقطة استخباراتية وتشغيل جميع الحاسبات دون اتصال بالإنترنت.', categoryId: 'ux-api-perf', status: 'planned', priority: 'high', impact: 'community', sourceRef: 'Toolagen' },
];

// Domain-authentic combinatorial matrices to generate 1,100+ genuinely distinct, actionable WarEra ideas.
interface MatrixSpec {
  prefix: string;
  categoryId: string;
  rows: string[];
  cols: string[];
  buildTitle: (row: string, col: string) => string;
  buildDesc: (row: string, col: string) => string;
  impact: IdeaImpact;
  sources: string[];
  priorityFn?: (ri: number, ci: number) => IdeaPriority;
  statusFn?: (ri: number, ci: number) => IdeaStatus;
}

const MATRICES: MatrixSpec[] = [
  // 1. Combat Math: 7 weapons × 11 metrics = 77 ideas
  {
    prefix: 'cm',
    categoryId: 'combat-math',
    rows: ['سكين (عادي)', 'مسدس (غير شائع)', 'بندقية (نادر)', 'قناصة (ملحمي)', 'دبابة (أسطوري)', 'طائرة (خرافي)', 'بدون سلاح'],
    cols: [
      'متوسط الضرر المتوقع',
      'تكلفة الضربة بالذخيرة الثقيلة',
      'تكلفة مليون دمج الصافية',
      'نقطة الدقة المثلى 100%',
      'مقارنة الضرر الحرج مقابل الثابت',
      'تأثير علاوة مقر الوحدة (HQ)',
      'تأثير الكبسولة +60%',
      'خسارة التأثير السلبي -20%',
      'أداء السلاح ضد دروع عالية (Soft-cap)',
      'أفضل توازن مع القفازات والخوذة',
      'كفاءة التحمل (Durability/Dmg)',
    ],
    buildTitle: (w, m) => `حاسبة ${m} لسلاح ${w}`,
    buildDesc: (w, m) => `تحليل رقمي مباشر لـ ${m} عند استخدام ${w} في معارك العراق والتحالف.`,
    impact: 'war',
    sources: ['WarEra Simulator', 'Warera Intel', 'Arcana Era'],
    priorityFn: (ri, ci) => (ri >= 2 && ri <= 5 && ci <= 3 ? 'high' : 'medium'),
  },

  // 2. Combat Armor & Ammo ratios: 8 gear pieces/consumables × 9 tactical checks = 72 ideas
  {
    prefix: 'cg',
    categoryId: 'combat-math',
    rows: ['الخوذة (Crit Damage)', 'الدرع الصدري (Armor)', 'البنطال (Armor)', 'الحذاء (Dodge)', 'القفازات (Precision)', 'الذخيرة الخفيفة (+10%)', 'الذخيرة المتوسطة (+20%)', 'الذخيرة الثقيلة (+40%)'],
    cols: [
      'العائد الهامشي لكل نقطة ترقية',
      'العتبة المثلى قبل تناقص الفائدة',
      'أفضل ندرة اقتصادية للمبتدئ',
      'أفضل ندرة لعقود المرتزقة',
      'أثرها على معدل استهلاك الطعام',
      'مقارنة السعر بالضرر المضاف',
      'محاكاة الضرر على 100 ضربة متتالية',
      'مقارنة التوافق مع نمط الهجوم الكامل',
      'مقارنة التوافق مع نمط اللوتر',
    ],
    buildTitle: (g, c) => `مقياس ${c} — ${g}`,
    buildDesc: (g, c) => `حساب رياضي دقيق يوضح ${c} عند تجهيز ${g} مقارنة بالبدائل المتاحة.`,
    impact: 'war',
    sources: ['Warera Intel', 'OptiLuz', 'WarEra Simulator'],
  },

  // 3. Pills & Edging: 6 AFK/battle windows × 12 scenarios = 72 ideas
  {
    prefix: 'pe',
    categoryId: 'pills-edging',
    rows: ['غياب ساعتين', 'غياب 4 ساعات', 'نوم 6 ساعات', 'نوم 8 ساعات', 'دوام 10 ساعات', 'غياب 12 ساعة'],
    cols: [
      'عدد ضربات الصرف المثلى قبل الخروج',
      'مقدار فائض الصحة الضائع عند الإهمال',
      'توقيت تناول الخبز لتفادي الهدر',
      'توقيت تناول الستيك لأقصى ضربة',
      'توقيت تناول السمك المطهو قبل الجبهة',
      'مواءمة نهاية الكبسولة +60% مع العودة',
      'استغلال مدة التأثير السلبي أثناء الغياب',
      'جدول استهلاك الطاقة للشركات',
      'الجمع بين جولة ضرب صباحية ومسائية',
      'إنذار خطر تجاوز حد الجوع الأقصى',
      'مقارنة عائد الصرف التدريجي مقابل الكتلة',
      'خطة جاهزية لطوارئ الجبهات الليلية',
    ],
    buildTitle: (w, s) => `مخطط ${s} خلال ${w}`,
    buildDesc: (w, s) => `توصية عملية لـ ${s} بما يتناسب مع نافذة ${w} دون إهدار التجدد.`,
    impact: 'war',
    sources: ['Toolagen', 'War 7ayawi', 'Warera Intel'],
    priorityFn: (_, ci) => (ci <= 3 || ci === 5 ? 'high' : 'medium'),
  },

  // 4. MU Leagues & Transfer: 6 leagues × 12 operational plans = 72 ideas
  {
    prefix: 'ml',
    categoryId: 'mu-leagues',
    rows: ['دوري Master', 'دوري Diamond', 'دوري Platinum', 'دوري Gold', 'دوري Silver', 'دوري Bronze'],
    cols: [
      'حساب الفجوة المطلوبة للترقية هذا الأسبوع',
      'خطة نقل 1 لاعب ثقيل لتأمين الصعود',
      'خطة نقل 3 لاعبين لتغطية الفارق',
      'مقارنة متوسط دمج العضو مع عتبة الدوري',
      'حساب المقاعد الشاغرة المتاحة للاستقطاب',
      'تأثير ترقية المقر (HQ) بمستوى إضافي',
      'تأثير توسعة المهاجع (Dormitories) بأربعة مقاعد',
      'تحليل استقرار الوحدة ضد خطر الهبوط',
      'تقدير العائد المالي للجائزة الأسبوعية للدوري',
      'مقارنة أداء الوحدات العراقية مع الإقليمية',
      'خطة دمج وحدتين متوسطتين داخل نفس الدوري',
      'توزيع المناوبات اليومية لتجنب الخمول',
    ],
    buildTitle: (l, p) => `${p} (${l})`,
    buildDesc: (l, p) => `أداة تخطيط مخصصة لوحدات ${l} لمتابعة ${p} بالاعتماد على بيانات الدوري الحية.`,
    impact: 'war',
    sources: ['SPYWarera', 'War 7ayawi', 'OptiLuz'],
    priorityFn: (ri, ci) => (ri <= 2 && ci <= 4 ? 'high' : 'medium'),
  },

  // 5. Wars & Loot: 8 battle types/metrics × 9 war room tools = 72 ideas
  {
    prefix: 'wl',
    categoryId: 'wars-loot',
    rows: ['حرب فتح شاملة', 'دفاع عن إقليم استراتيجي', 'ثورة محلية', 'عقد مرتزقة (Bounty)', 'جبهة غنائم سريعة', 'هجوم تحالف منسّق', 'حرب استنزاف طويلة', 'ضربة ختامية آخر ساعة'],
    cols: [
      'تقدير الفاتورة الإجمالية للحرب',
      'مقارنة الدمج مقابل مجمّع المال (Money Pool)',
      'رصد عدد الأوامر العسكرية النشطة',
      'حساب تكلفة الألف دمج للتحالف',
      'تقدير عدد الكبسولات المطلوبة للحسم',
      'مؤشر شدة المقاومة المتوقعة',
      'توصية سلاح وذخيرة مناسبة للميزانية',
      'مؤشر العائد الصافي للمرتزقة (ROI)',
      'سجل مقارنة الساعات الحرجة للنزال',
    ],
    buildTitle: (b, t) => `${t} في ${b}`,
    buildDesc: (b, t) => `تحليل عملياتي ينفذ ${t} لدعم القرار القتالي في حالات ${b}.`,
    impact: 'war',
    sources: ['WarEra+', 'Warera Intel', 'OptiLuz'],
  },

  // 6. Intel Tracking: 9 regional/coalition scopes × 8 radar metrics = 72 ideas
  {
    prefix: 'it',
    categoryId: 'intel-tracking',
    rows: ['العراق', 'تحالف P.A.S.T.A.', 'لبنان', 'عُمان', 'السعودية', 'دول الحلفاء (31 دولة)', 'أعلى 5 خصوم مباشرين', 'دول الجوار الجغرافي', 'أفضل 10 دول عالمياً'],
    cols: [
      'تغير الدمج اليومي خلال آخر 24 ساعة',
      'نسبة اللاعبين المكبسلين في العينة الحية',
      'نسبة المستعدين للكبسة فوراً',
      'نسبة المتأثرين سلبياً (Debuff)',
      'نسبة التوازن بين الحربي والايكو واللوتر',
      'فارق الدمج لكل مواطن نشط',
      'كشف القفزات المفاجئة قبل الحسم',
      'ترتيب الفاعلية القتالية مقابل السكان',
    ],
    buildTitle: (s, m) => `رادار ${m} — ${s}`,
    buildDesc: (s, m) => `متابعة استخباراتية مركزة لقياس ${m} على مستوى ${s}.`,
    impact: 'intel',
    sources: ['SPYWarera', 'WarEra+', 'War 7ayawi'],
  },

  // 7. Build Optimizer: 6 level brackets × 12 playstyle/economy combos = 72 ideas
  {
    prefix: 'bo',
    categoryId: 'build-optimizer',
    rows: ['المستوى 1–19 (تأسيس)', 'المستوى 20–29 (انتقالي)', 'المستوى 30–39 (متوسط)', 'المستوى 40–49 (متقدم)', 'المستوى 50–59 (نخبة)', 'المستوى 60+ (قائد ميداني)'],
    cols: [
      'بيلد حربي خالص للحسم',
      'بيلد حربي اقتصادي للشركات',
      'بيلد ايكو لإنتاج المواد الخام',
      'بيلد ايكو لإدارة عدد عمال كبير',
      'بيلد لوتر للصناديق والغنائم',
      'بيلد هجين يومي متوازن',
      'مقارنة تكلفة إعادة توزيع المهارات (Reset)',
      'أفضل استغلال لنقاط المهارة الإضافية',
      'عتبة استثمار الدروع مقابل الهجوم',
      'خطة ترقية الجوع والصحة مع الكبسولات',
      'ترشيح طقم العتاد المتوازن للمستوى',
      'خريطة انتقال تدريجية للنمط التالي',
    ],
    buildTitle: (lvl, combo) => `خطة ${combo} (${lvl})`,
    buildDesc: (lvl, combo) => `قالب محسن يبني ${combo} للاعبين ضمن شريحة ${lvl}.`,
    impact: 'eco',
    sources: ['War 7ayawi', 'WarEra Simulator', 'Warera Intel'],
  },

  // 8. Economy & Companies: 12 real WarEra resources/goods × 6 company calculators = 72 ideas
  {
    prefix: 'ec',
    categoryId: 'economy-companies',
    rows: ['الحديد (Iron)', 'الفولاذ (Steel)', 'الرصاص (Lead)', 'الخشب (Wood)', 'الخرسانة (Concrete)', 'الحجر الجيري (Limestone)', 'النفط (Oil)', 'البترول المكرر (Petroleum)', 'الحبوب (Grain)', 'الماشية (Livestock)', 'الأسماك (Fish)', 'أوراق الكوكا (Coca)'],
    cols: [
      'حاسبة الإنتاج اليومي لكل عامل',
      'عائد مكافأة الرواسب الإقليمية',
      'أفضل عدد عمال قبل ارتفاع التكاليف',
      'هامش الربح الصافي بعد ضريبة السوق',
      'تحليل جدوى ترقية الشركة ومعداتها',
      'مقارنة الإنتاج الذاتي بالشراء المباشر',
    ],
    buildTitle: (res, calc) => `${calc}: ${res}`,
    buildDesc: (res, calc) => `حساب اقتصادي مخصص لقطاع ${res} لمعرفة ${calc}.`,
    impact: 'eco',
    sources: ['OptiLuz', 'Toolagen', 'WealthRate'],
  },

  // 9. Market Pricing: 10 market items × 8 tracking/orderbook metrics = 80 ideas
  {
    prefix: 'mp',
    categoryId: 'market-pricing',
    rows: ['الأسلحة النادرة والملحمية', 'الذخيرة الخفيفة', 'الذخيرة المتوسطة', 'الذخيرة الثقيلة', 'الخبز', 'الستيك', 'السمك المطهو', 'الكبسولات (Pills)', 'الخوذ والدروع', 'مواد التصنيع الخام'],
    cols: [
      'مؤشر الفارق بين أعلى شراء وأقل بيع (Spread)',
      'تتبع تغير السعر خلال 24 ساعة',
      'تتبع تغير السعر خلال 7 أيام',
      'ترتيب أعلى حجم تداول يومي',
      'كشف القفزات المفاجئة وقت الحروب الكبرى',
      'نقطة الدخول الأرخص للشراء الجماعي للتحالف',
      'محاكي أثر ضريبة السوق الحالية على السعر',
      'قائمة كبار البائعين والمشترين',
    ],
    buildTitle: (item, metric) => `متتبع ${metric} لـ ${item}`,
    buildDesc: (item, metric) => `لوحة تسعير ذكية لقياس ${metric} في سوق ${item}.`,
    impact: 'eco',
    sources: ['WEED', 'WealthRate', 'War Era Stats'],
  },

  // 10. Crafting & Cases EV: 8 craft/case targets × 9 EV analyses = 72 ideas
  {
    prefix: 'cc',
    categoryId: 'crafting-cases',
    rows: ['الصناديق الخشبية', 'الصناديق الحديدية والذهبية', 'تصنيع الأسلحة', 'تصنيع الذخيرة الثقيلة', 'تصنيع الستيك والسمك', 'تصنيع الكبسولات', 'تصنيع الخوذ والقفازات', 'إعادة تدوير الخردة (Scraps)'],
    cols: [
      'حاسبة القيمة المتوقعة (EV) بدقة',
      'مقارنة تكلفة المدخلات بسعر البيع الفوري',
      'معدل الربح الصافي بعد عمولة البيع',
      'احتمال تحقيق خسارة أو ربح عند فتح 10 وحدات',
      'احتمال تحقيق ربح عند فتح 100 وحدة',
      'نقطة التعادل المطلوبة في السوق',
      'مقارنة شراء النتيجة جاهزة مقابل التصنيع',
      'تقييم أثر مهارة اللوت على العائد',
      'توصية فورية: اصنع أم اشترِ أم بع المواد؟',
    ],
    buildTitle: (target, a) => `${a} — ${target}`,
    buildDesc: (target, a) => `تحليل احتمالي ومالي لـ ${a} فيما يخص ${target}.`,
    impact: 'eco',
    sources: ['Warera Intel', 'WarEra Luck Inspector', 'War Era Explorer'],
  },

  // 11. Alliances & Strategic Resources: 6 strategic resources × 10 alliance tools = 60 ideas
  {
    prefix: 'ar',
    categoryId: 'alliances-resources',
    rows: ['المعادن النادرة (Rare Earths)', 'الذهب (Gold)', 'الليثيوم (Lithium)', 'الفحم (Coal)', 'الألماس (Diamonds)', 'اليورانيوم (Uranium)'],
    cols: [
      'عدد الموارد المطلوب للطبقة التالية (Tier)',
      'تقدير العلاوة المفقودة عند خسارة إقليم',
      'خريطة الدول المالكة للمورد داخل التحالف',
      'أولوية الدفاع العسكري عن أقاليم المورد',
      'تأثير المورد على اقتصاد العراق اليومي',
      'مقارنة مخزون P.A.S.T.A. بأعلى تحالفين منافسين',
      'توصية أهداف التوسع المستقبلية للمورد',
      'تتبع التغير الأسبوعي لحيازة المورد',
      'توزيع العائد التقديري على الدول الأعضاء',
      'إنذار تهديد لأي إقليم يحتوي على المورد',
    ],
    buildTitle: (r, t) => `${t} (${r})`,
    buildDesc: (r, t) => `متابعة استراتيجية لـ ${t} لتعظيم استفادة تحالف P.A.S.T.A. من ${r}.`,
    impact: 'intel',
    sources: ['WarEra+', 'War Era Explorer', 'War 7ayawi'],
  },

  // 12. Government & Politics: 6 political modules × 10 analytics = 60 ideas
  {
    prefix: 'gp',
    categoryId: 'government-politics',
    rows: ['ضريبة الدخل', 'ضريبة السوق', 'ميزانية الدولة', 'وزارة الدفاع', 'وزارة الاقتصاد', 'قوائم البرلمان والأحزاب'],
    cols: [
      'مقارنة العراق بمتوسط دول التحالف',
      'أثر التغيير المقترح على صافي دخل اللاعب',
      'سجل التغييرات الزمني عبر الأشهر',
      'قياس رضا وتفاعل المواطنين مع القرار',
      'محاكاة سيناريو رفع أو خفض النسبة 5%',
      'كشف الفجوات بين الإيرادات والإنفاق الحربي',
      'مؤشر شفافية الأداء الحكومي الأسبوعي',
      'ملخص تنفيذي قابل للنشر في الصحيفة',
      'مقارنة الأداء مع الدول المنافسة بنفس الرتبة',
      'تنبيه فوري عند صدور قانون أو تعيين جديد',
    ],
    buildTitle: (m, a) => `${a} — ${m}`,
    buildDesc: (m, a) => `تحليل سياسي واقتصادي يطبق ${a} على ملف ${m} في العراق والتحالف.`,
    impact: 'intel',
    sources: ['WarEra+', 'War 7ayawi'],
  },

  // 13. AI Tactical & Forecasting: 8 AI tasks × 8 contexts = 64 ideas
  {
    prefix: 'ai',
    categoryId: 'ai-tactical',
    rows: ['تلخيص الموقف اليومي', 'توقع الفائز بالمعركة', 'اقتراح توقيت الحسم الجماعي', 'ترشيح توزيع المهارات الأمثل', 'خطة ترقية وحدة عسكرية', 'كشف الأخطاء المكلفة في العتاد', 'اقتراح صفقات سوق مربحة', 'صياغة بيان حربي احترافي'],
    cols: [
      'لحساب لاعب فردي',
      'لوحدة عسكرية عراقية',
      'لوحدة إقليمية حليفة (لبنان/عُمان/السعودية)',
      'لغرفة عمليات العراق',
      'لتحالف P.A.S.T.A.',
      'لمعركة دفاع حرجة',
      'لعقد مرتزقة مرتفع المكافأة',
      'لتدريب مجند جديد',
    ],
    buildTitle: (task, ctx) => `مساعد الذكاء الاصطناعي: ${task} ${ctx}`,
    buildDesc: (task, ctx) => `توليد توصية عربية مهيكلة لتنفيذ ${task} ${ctx} بالاعتماد على البيانات الحية.`,
    impact: 'war',
    sources: ['War 7ayawi', 'Warera Intel'],
    priorityFn: (ri, ci) => (ri <= 4 && ci <= 4 ? 'high' : 'medium'),
  },

  // 14. Alerts & Automation: 7 channels/triggers × 9 war events = 63 ideas
  {
    prefix: 'aa',
    categoryId: 'alerts-automation',
    rows: ['إشعار داخل المتصفح', 'ويب هوك ديسكورد (Webhook)', 'ملخص يومي قابل للنسخ', 'تنبيه صوتي اختياري', 'قائمة أولويات سريعة', 'تقرير أسبوعي تلقائي', 'بطاقة تنبيه للجوال'],
    cols: [
      'انتهاء مفعول الكبسولة',
      'زوال التأثير السلبي (Debuff)',
      'امتلاء الصحة أو الطاقة للحد الأقصى',
      'فتح حرب جديدة ضد العراق أو حليف',
      'ظهور عقد مرتزقة بعائد ROI مرتفع',
      'هبوط سعر الذخيرة أو الكبسولات 15%',
      'وصول وحدة عراقية إلى 90% من عتبة الترقية',
      'دخول هجوم مفاجئ في آخر 30 دقيقة',
      'انخفاض مخزون الغنائم في جبهة نشطة',
    ],
    buildTitle: (ch, ev) => `${ch} عند ${ev}`,
    buildDesc: (ch, ev) => `أتمتة إرسال ${ch} فور رصد حدث ${ev} لتقليل زمن الاستجابة.`,
    impact: 'community',
    sources: ['Toolagen', 'WarEra Launcher', 'WarEra Status'],
  },

  // 15. Recruits, Media & UX: 6 community domains × 10 tools = 60 ideas
  {
    prefix: 'rm',
    categoryId: 'recruits-guides',
    rows: ['دليل اليوم الأول', 'دليل الكبسولة الأولى', 'دليل اختيار السلاح والدرع', 'دليل الدقة 100%', 'دليل الشركات والعمال', 'دليل الانضمام لوحدة عراقية'],
    cols: [
      'بطاقة شرح سريعة بلهجة مبسطة',
      'اختبار قصير مع تقييم فوري',
      'مثال رقمي حي بالصور الأصلية',
      'قائمة أخطاء شائعة يجب تجنبها',
      'خطة تطوير أسبوعية متدرجة',
      'مقارنة التكلفة مقابل الفائدة',
      'رسالة توجيه جاهزة للمشرفين في ديسكورد',
      'رابط تطبيق مباشر داخل المحاكي',
      'مقياس تقدم شخصي محفوظ محلياً',
      'مؤشر تخرج المجند إلى المستوى 20',
    ],
    buildTitle: (d, t) => `${t} — ${d}`,
    buildDesc: (d, t) => `محتوى تدريبي تفاعلي يقدم ${t} ضمن مسار ${d} للمجندين الجدد.`,
    impact: 'community',
    sources: ['Ocegik Tools', 'WarEra Wiki', 'War Era Writer'],
  },

  // 16. Media & Reports: 5 report types × 8 export/distribution formats = 40 ideas
  {
    prefix: 'mr',
    categoryId: 'media-reports',
    rows: ['تقرير الحرب اليومي', 'نشرة دوري الوحدات الأسبوعية', 'ملخص الاقتصاد والسوق العراقي', 'دعوة استقطاب وتعبئة للتحالف', 'تحليل نتائج الانتخابات والحكومة'],
    cols: [
      'قالب مقال جاهز للنسخ في WarEra Writer',
      'ملخص نصي سريع لديسكورد',
      'تصدير JSON للمطورين والأرشفة',
      'تصدير Markdown مرتب للوثائق',
      'مقارنة تلقائية مع الأسبوع السابق',
      'جدول أبرز 10 مقاتلين بالدمج',
      'إبراز الوحدات الأسرع نمواً وتصنيفاً',
      'نسخة مختصرة لعرض الجوال السريع',
    ],
    buildTitle: (r, f) => `${r} (${f})`,
    buildDesc: (r, f) => `إنتاج ${r} تلقائياً من البيانات الحية بصيغة ${f}.`,
    impact: 'community',
    sources: ['WarEra+', 'War Era Writer', 'Unikhorne Suite'],
  },

  // 17. API, Performance & UX: 5 platform capabilities × 8 technical modules = 40 ideas
  {
    prefix: 'ux',
    categoryId: 'ux-api-perf',
    rows: ['التخزين المؤقت المتقدم (Caching)', 'وضع القراءة أوفلاين (Offline)', 'اختصارات لوحة المفاتيح والبحث السريع', 'دعم تعدد النوافذ ولوحة القيادة المخصصة', 'تزامن بيانات اللاعب عبر كل الأدوات'],
    cols: [
      'قائمة المعارك والجبهات النشطة',
      'جدول دوري الوحدات العسكرية',
      'محاكي القتال والسيت',
      'حاسبة البيلد والشركات',
      'حاسبة الانتظار والتجدد (Edging)',
      'حاسبة تكلفة المعركة والغنائم',
      'بيانات السوق وأسعار السلع',
      'نتائج المستشار الذكي الأخيرة',
    ],
    buildTitle: (cap, mod) => `تطبيق ${cap} على ${mod}`,
    buildDesc: (cap, mod) => `تحسين هندسي يضيف ${cap} لرفع سرعة واستقرار ${mod} على الحاسوب والجوال.`,
    impact: 'community',
    sources: ['War Era Gateway', 'WarEra Launcher', 'Toolagen', 'WarEra tRPC Client'],
  },
];

function buildIdeasCatalog(): WarIdeaItem[] {
  const result: WarIdeaItem[] = [...FLAGSHIP_IDEAS];
  const seenIds = new Set<string>(result.map((x) => x.id));
  const seenTitles = new Set<string>(result.map((x) => x.title));

  for (const m of MATRICES) {
    for (let ri = 0; ri < m.rows.length; ri++) {
      for (let ci = 0; ci < m.cols.length; ci++) {
        const row = m.rows[ri];
        const col = m.cols[ci];
        const title = m.buildTitle(row, col);
        const id = `${m.prefix}-${String(ri + 1).padStart(2, '0')}-${String(ci + 1).padStart(2, '0')}`;
        if (seenIds.has(id) || seenTitles.has(title)) continue;
        seenIds.add(id);
        seenTitles.add(title);

        const sourceRef = m.sources[(ri + ci) % m.sources.length];
        const priority: IdeaPriority = m.priorityFn
          ? m.priorityFn(ri, ci)
          : (ri + ci) % 5 === 0
            ? 'high'
            : 'medium';
        const status: IdeaStatus = m.statusFn
          ? m.statusFn(ri, ci)
          : (ri + ci) % 3 === 0
            ? 'research'
            : 'planned';

        result.push({
          id,
          title,
          description: m.buildDesc(row, col),
          categoryId: m.categoryId,
          status,
          priority,
          impact: m.impact,
          sourceRef,
        });
      }
    }
  }

  return result;
}

export const ALL_WAR_IDEAS: WarIdeaItem[] = buildIdeasCatalog();

export function getIdeasSummary() {
  const byCategory: Record<string, number> = {};
  const byStatus: Record<IdeaStatus, number> = { implemented: 0, planned: 0, research: 0 };
  const byImpact: Record<IdeaImpact, number> = { war: 0, eco: 0, intel: 0, community: 0 };

  for (const idea of ALL_WAR_IDEAS) {
    byCategory[idea.categoryId] = (byCategory[idea.categoryId] ?? 0) + 1;
    byStatus[idea.status] += 1;
    byImpact[idea.impact] += 1;
  }

  return {
    total: ALL_WAR_IDEAS.length,
    byCategory,
    byStatus,
    byImpact,
  };
}
