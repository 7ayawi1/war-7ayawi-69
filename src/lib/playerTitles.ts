import type { CitizenSnapshot, CustomRoleRule } from '../types/warera';

export type TitleRarityTier = 'normal' | 'rare' | 'legendary' | 'anomaly' | 'developer';

export interface PlayerTitleEntry {
  id: string;
  labelAr: string;
  category:
    | 'damage'
    | 'weekly'
    | 'wealth'
    | 'level'
    | 'combat'
    | 'survival'
    | 'economy'
    | 'loot'
    | 'pill'
    | 'coalition'
    | 'special';
  descriptionAr: string;
  colorHex?: string;
}

export interface EvaluatedPlayerTitles {
  rarity: TitleRarityTier;
  rarityLabelAr: string;
  rarityCountTarget: number;
  titles: PlayerTitleEntry[];
  isSpecialOverride: boolean;
  overrideKey?: '7ayawi' | 'overseer' | 'khaleesi';
  accentColorHex: string;
  badgeClass: string;
  cardBorderHex: string;
}

/**
 * 116 distinct Arabic WarEra titles categorized by combat, economy, survival,
 * pill discipline, looting, level brackets, weekly momentum, and regional pride.
 */
export const PLAYER_TITLE_CATALOG: PlayerTitleEntry[] = [
  // === Combat & Total Damage Legacy (18) ===
  { id: 'dmg_rookie', labelAr: 'مجند الجبهة', category: 'damage', descriptionAr: 'بداية المسيرة القتالية في الساحة' },
  { id: 'dmg_vanguard', labelAr: 'طليعة الاشتباك', category: 'damage', descriptionAr: 'تجاوز عتبة الدمج التأسيسي' },
  { id: 'dmg_breaker', labelAr: 'كاسر الخطوط', category: 'damage', descriptionAr: 'إسهام تراكمي ملموس في الجبهات' },
  { id: 'dmg_hammer', labelAr: 'مطرقة الميدان', category: 'damage', descriptionAr: 'دمج كلي يعادل ملايين الضربات' },
  { id: 'dmg_thunder', labelAr: 'رعد المعارك', category: 'damage', descriptionAr: 'سجل قتالي ثقيل يرهب الخصوم' },
  { id: 'dmg_colossus', labelAr: 'عملاق الجبهات', category: 'damage', descriptionAr: 'دمج تراكمي فوق 50 مليون' },
  { id: 'dmg_warlord', labelAr: 'سيد الحرب', category: 'damage', descriptionAr: 'قوة هجومية تصنع فارق الدول' },
  { id: 'dmg_destroyer', labelAr: 'مدمر الحصون', category: 'damage', descriptionAr: 'تخطى حاجز 100 مليون دمج' },
  { id: 'dmg_phantom_cannon', labelAr: 'مدفع الشبح', category: 'damage', descriptionAr: 'ضربات دقيقة ومتتالية عالية العيار' },
  { id: 'dmg_siege_master', labelAr: 'خبير الحصار', category: 'damage', descriptionAr: 'ثبات طويل في معارك الاستنزاف' },
  { id: 'dmg_iron_fist', labelAr: 'القبضة الحديدية', category: 'damage', descriptionAr: 'تراكم دمج يعكس انضباطاً قتالياً' },
  { id: 'dmg_spearhead', labelAr: 'رأس الحربة', category: 'damage', descriptionAr: 'أحد أبرز المهاجمين في وحدته' },
  { id: 'dmg_titan', labelAr: 'جبّار الساحة', category: 'damage', descriptionAr: 'قوة نارية مصنفة بين النخبة' },
  { id: 'dmg_annihilator', labelAr: 'ساحق الصفوف', category: 'damage', descriptionAr: 'دمج كلي فوق 250 مليون' },
  { id: 'dmg_stormbringer', labelAr: 'جالب العاصفة', category: 'damage', descriptionAr: 'يقلب موازين الجولات الحرجة' },
  { id: 'dmg_mythic_blade', labelAr: 'نصل الأسطورة', category: 'damage', descriptionAr: 'سجل تاريخي فوق 500 مليون دمج' },
  { id: 'dmg_doomsday', labelAr: 'صانع يوم الحسم', category: 'damage', descriptionAr: 'عتبة نادرة تتجاوز المليار دمج' },
  { id: 'dmg_scar_veteran', labelAr: 'مخضرم الخنادق', category: 'damage', descriptionAr: 'حضور مستمر في الجبهات الحامية' },

  // === Weekly Momentum (14) ===
  { id: 'wk_active', labelAr: 'نشط الأسبوع', category: 'weekly', descriptionAr: 'مشاركة فعلية خلال الأسبوع الحالي' },
  { id: 'wk_striker', labelAr: 'ضارب الجولة', category: 'weekly', descriptionAr: 'دمج أسبوعي فوق مليون' },
  { id: 'wk_blitz', labelAr: 'خاطف الصدارة', category: 'weekly', descriptionAr: 'زخم أسبوعي متصاعد فوق 5 مليون' },
  { id: 'wk_firestorm', labelAr: 'عاصفة الأسبوع', category: 'weekly', descriptionAr: 'دمج أسبوعي يتخطى 10 مليون' },
  { id: 'wk_unstoppable', labelAr: 'لا يُقهر أسبوعياً', category: 'weekly', descriptionAr: 'إنتاج ناري فوق 20 مليون أسبوعياً' },
  { id: 'wk_ace', labelAr: 'نجم الدوري', category: 'weekly', descriptionAr: 'رافعة حقيقية لترتيب وحدته' },
  { id: 'wk_frontrunner', labelAr: 'متصدر الطليعة', category: 'weekly', descriptionAr: 'أداء أسبوعي ينافس الكبار' },
  { id: 'wk_marathon', labelAr: 'مقاتل الماراثون', category: 'weekly', descriptionAr: 'استدامة يومية عالية في الضرب' },
  { id: 'wk_clutch', labelAr: 'حاسم الدقائق الأخيرة', category: 'weekly', descriptionAr: 'يتألق في الجولات المتقاربة' },
  { id: 'wk_surge', labelAr: 'موجة التصعيد', category: 'weekly', descriptionAr: 'انفجار رقمي فوق 35 مليون أسبوعياً' },
  { id: 'wk_dominator', labelAr: 'مهيمن الأسبوع', category: 'weekly', descriptionAr: 'عتبة نادرة فوق 50 مليون أسبوعياً' },
  { id: 'wk_spark', labelAr: 'شرارة الهجوم', category: 'weekly', descriptionAr: 'يفتتح الاشتباكات بحماس مستمر' },
  { id: 'wk_consistent', labelAr: 'السهم الثابت', category: 'weekly', descriptionAr: 'لا يغيب عن وتيرة الأسبوع' },
  { id: 'wk_apex_week', labelAr: 'ذروة الأداء', category: 'weekly', descriptionAr: 'معدل يومي فوق 10 مليون دمج' },

  // === Level Brackets (12) ===
  { id: 'lvl_cadette', labelAr: 'طالب الكلية العسكرية', category: 'level', descriptionAr: 'مستوى تأسيسي قيد الصعود' },
  { id: 'lvl_scout', labelAr: 'كشاف الصعود', category: 'level', descriptionAr: 'بلغ مستوى 10 وما فوق' },
  { id: 'lvl_soldier', labelAr: 'جندي نظامي', category: 'level', descriptionAr: 'مستوى 20 يفتح آفاق التخصص' },
  { id: 'lvl_sergeant', labelAr: 'عريف ميداني', category: 'level', descriptionAr: 'تجاوز مستوى 25 بنجاح' },
  { id: 'lvl_captain', labelAr: 'نقيب متمرس', category: 'level', descriptionAr: 'مستوى 30 فما فوق' },
  { id: 'lvl_major', labelAr: 'رائد تكتيكي', category: 'level', descriptionAr: 'نضج في البناء عند مستوى 35+' },
  { id: 'lvl_colonel', labelAr: 'عقيد الجبهة', category: 'level', descriptionAr: 'خبرة واسعة عند مستوى 40+' },
  { id: 'lvl_general', labelAr: 'فريق مخضرم', category: 'level', descriptionAr: 'مستوى متقدم فوق 50' },
  { id: 'lvl_marshal', labelAr: 'مشير الأساطير', category: 'level', descriptionAr: 'قمة الخبرة فوق مستوى 60' },
  { id: 'lvl_rising', labelAr: 'المشروع الصاعد', category: 'level', descriptionAr: 'ينمو بسرعة تحت مستوى 20' },
  { id: 'lvl_prodigy', labelAr: 'نابغة الترقية', category: 'level', descriptionAr: 'دمج قوي نسبةً لمستواه' },
  { id: 'lvl_elder', labelAr: 'حارس الإرث', category: 'level', descriptionAr: 'أحد قدامى المحاربين في الساحة' },

  // === Combat Skills Specialization (16) ===
  { id: 'sk_sharpshooter', labelAr: 'القناص المحترف', category: 'combat', descriptionAr: 'دقة تصويب عالية تقلل الضربات الضائعة' },
  { id: 'sk_laser_eye', labelAr: 'عين الصقر', category: 'combat', descriptionAr: 'مهارة دقة استثنائية' },
  { id: 'sk_crit_king', labelAr: 'ملك الحرجة', category: 'combat', descriptionAr: 'نسبة ضربة حرجة مرتفعة جداً' },
  { id: 'sk_crit_brutal', labelAr: 'ضربة القاضية', category: 'combat', descriptionAr: 'ضرر حرج مضاعف يفتك بالعدو' },
  { id: 'sk_heavy_hitter', labelAr: 'ثقيل العيار', category: 'combat', descriptionAr: 'تركيز هجومي خالص على Attack' },
  { id: 'sk_iron_wall', labelAr: 'الجدار الفولاذي', category: 'combat', descriptionAr: 'درع سميك يمتص خسائر الصحة' },
  { id: 'sk_fortress', labelAr: 'القلعة المنيعة', category: 'combat', descriptionAr: 'تفوق دفاعي نادر في Armor' },
  { id: 'sk_shadow_step', labelAr: 'خطوة الظل', category: 'combat', descriptionAr: 'مراوغة رشيقة تتفادى الضربات' },
  { id: 'sk_ghost_dodge', labelAr: 'الشبح المتفلت', category: 'combat', descriptionAr: 'مستوى Dodge مرتفع جداً' },
  { id: 'sk_glass_cannon', labelAr: 'المدفع الزجاجي', category: 'combat', descriptionAr: 'هجوم كاسح مقابل دفاع منخفض' },
  { id: 'sk_balanced_blade', labelAr: 'النصل المتوازن', category: 'combat', descriptionAr: 'توازن ذكي بين الهجوم والصمود' },
  { id: 'sk_blitz_striker', labelAr: 'مقاتل الصاعقة', category: 'combat', descriptionAr: 'مزيج قاتل من Crit وAttack' },
  { id: 'sk_duelist', labelAr: 'المبارز النبيل', category: 'combat', descriptionAr: 'مواجهة فردية دقيقة وممتازة' },
  { id: 'sk_precision_guru', labelAr: 'مهندس الدقة 100%', category: 'combat', descriptionAr: 'إتقان كامل لتصفير الأخطاء' },
  { id: 'sk_berserker', labelAr: 'الهائج التكتيكي', category: 'combat', descriptionAr: 'أولوية قصوى للضرب المتواصل' },
  { id: 'sk_commander_edge', labelAr: 'بصيرة القائد', category: 'combat', descriptionAr: 'بناء ناضج يراعي كل النسب' },

  // === Survival & Bars (12) ===
  { id: 'sv_titan_hp', labelAr: 'جبل الصمود', category: 'survival', descriptionAr: 'مخزون صحة مرتفع يتحمل جولات طويلة' },
  { id: 'sv_iron_lungs', labelAr: 'رئة الفولاذ', category: 'survival', descriptionAr: 'طاقة قتالية ممتازة Energy' },
  { id: 'sv_feast_master', labelAr: 'سيد المائدة', category: 'survival', descriptionAr: 'سعة جوع واسعة تدعم دورات الكبسولة' },
  { id: 'sv_marathon_heart', labelAr: 'قلب الماراثون', category: 'survival', descriptionAr: 'مزيج قوي من الصحة والطاقة' },
  { id: 'sv_survivor', labelAr: 'الناجي الصلب', category: 'survival', descriptionAr: 'لا يتهاوى بسهولة في المعارك' },
  { id: 'sv_ready_bars', labelAr: 'جاهز الاشتباك', category: 'survival', descriptionAr: 'ممتلئ الطاقة وجاهز للحسم' },
  { id: 'sv_ration_pro', labelAr: 'خبير الإمداد', category: 'survival', descriptionAr: 'إدارة ذكية للطعام والصحة' },
  { id: 'sv_endless_stamina', labelAr: 'نَفَس لا ينقطع', category: 'survival', descriptionAr: 'استمرارية نادرة في الجولات' },
  { id: 'sv_shield_bearer', labelAr: 'حامل الدرع', category: 'survival', descriptionAr: 'يمثل خط الصد الأول' },
  { id: 'sv_phoenix', labelAr: 'العنقاء العائد', category: 'survival', descriptionAr: 'يتعافى سريعاً بعد كل معركة' },
  { id: 'sv_trench_doctor', labelAr: 'مُسعف الخندق', category: 'survival', descriptionAr: 'انضباط عالٍ في استهلاك الطعام' },
  { id: 'sv_unbroken', labelAr: 'الصلب الذي لا ينكسر', category: 'survival', descriptionAr: 'توزيع بقاء متقن' },

  // === Economy & Companies (14) ===
  { id: 'ec_merchant', labelAr: 'تاجر الساحة', category: 'economy', descriptionAr: 'يميل لبناء الاقتصاد والشركات' },
  { id: 'ec_tycoon', labelAr: 'قطب الصناعة', category: 'economy', descriptionAr: 'استثمار واسع في الشركات' },
  { id: 'ec_manager', labelAr: 'مدير العمال', category: 'economy', descriptionAr: 'إتقان مهارة الإدارة والعمالة' },
  { id: 'ec_artisan', labelAr: 'الصانع الماهر', category: 'economy', descriptionAr: 'قدرة إنتاجية يومية مرتفعة' },
  { id: 'ec_treasurer', labelAr: 'خازن المال', category: 'economy', descriptionAr: 'يموّل المجهود الحربي بهدوء' },
  { id: 'ec_banker', labelAr: 'مصرفي التحالف', category: 'economy', descriptionAr: 'أولوية قصوى للعائد المستقر' },
  { id: 'ec_supplier', labelAr: 'مموّل الجبهات', category: 'economy', descriptionAr: 'شريان الذخيرة والمعدات' },
  { id: 'ec_economist', labelAr: 'الخبير الاقتصادي', category: 'economy', descriptionAr: 'توازن دقيق بين الإنتاج والإدارة' },
  { id: 'ec_builder', labelAr: 'باني المصانع', category: 'economy', descriptionAr: 'تخصص إنتاجي واضح' },
  { id: 'ec_mogul', labelAr: 'إمبراطور السوق', category: 'economy', descriptionAr: 'قوة شركات متقدمة جداً' },
  { id: 'ec_logistics', labelAr: 'رئيس الإمداد', category: 'economy', descriptionAr: 'يحول المال إلى قوة نارية' },
  { id: 'ec_trader_mind', labelAr: 'عقل المضارب', category: 'economy', descriptionAr: 'يدير الموارد بحسابات دقيقة' },
  { id: 'ec_guild_pillar', labelAr: 'عمود الخزينة', category: 'economy', descriptionAr: 'سند مالي لوحدته ودولته' },
  { id: 'ec_gold_hands', labelAr: 'الأنامل الذهبية', category: 'economy', descriptionAr: 'إنتاج يفوق المعدل العام' },

  // === Loot & Bounty Hunting (10) ===
  { id: 'lt_hunter', labelAr: 'صائد الصناديق', category: 'loot', descriptionAr: 'عينه على الغنائم والفرص' },
  { id: 'lt_raider', labelAr: 'مغير الغنائم', category: 'loot', descriptionAr: 'يدمج بين القتال والصيد' },
  { id: 'lt_treasure_lord', labelAr: 'سيد الكنوز', category: 'loot', descriptionAr: 'استثمار عالٍ في Loot Chance' },
  { id: 'lt_fortune', labelAr: 'حليف الحظ', category: 'loot', descriptionAr: 'نسبة سقوط صناديق متقدمة' },
  { id: 'lt_scavenger', labelAr: 'قناص الغنائم', category: 'loot', descriptionAr: 'يلتقط العقود المربحة بدقة' },
  { id: 'lt_bounty_pro', labelAr: 'صائد المكافآت', category: 'loot', descriptionAr: 'يستهدف المجمعات المالية العالية' },
  { id: 'lt_lucky_blade', labelAr: 'النصل المحظوظ', category: 'loot', descriptionAr: 'توفيق لافت بين الدمج واللوت' },
  { id: 'lt_corsair', labelAr: 'قرصان العقود', category: 'loot', descriptionAr: 'لا يفوت جولة ذات عائد قوي' },
  { id: 'lt_vault_breaker', labelAr: 'فاتح الخزائن', category: 'loot', descriptionAr: 'خبرة في جبهات البونتي' },
  { id: 'lt_jackpot', labelAr: 'الضربة الماسية', category: 'loot', descriptionAr: 'تخصص لوتر نادر المستوى' },

  // === Pill Discipline & Buffs (10) ===
  { id: 'pl_juiced', labelAr: 'المكبسل الجاهز', category: 'pill', descriptionAr: 'ينشط الآن تحت تأثير الكبسولة' },
  { id: 'pl_overdrive', labelAr: 'وضع التوربو', category: 'pill', descriptionAr: 'بف هجوم مرتفع في اللحظة الحاسمة' },
  { id: 'pl_chemist', labelAr: 'خبير الكبسولات', category: 'pill', descriptionAr: 'يحسن توقيت البف وتفادي الديباف' },
  { id: 'pl_disciplined', labelAr: 'منضبط التوقيت', category: 'pill', descriptionAr: 'مستعد لأخذ الكبسولة بأعلى كفاءة' },
  { id: 'pl_warning', labelAr: 'تحت ضغط الديباف', category: 'pill', descriptionAr: 'يحتاج انتظار زوال التأثير السلبي' },
  { id: 'pl_clean_runner', labelAr: 'مقاتل نقي', category: 'pill', descriptionAr: 'يضرب بكفاءة بدون آثار جانبية' },
  { id: 'pl_shockwave', labelAr: 'صدمة البف', category: 'pill', descriptionAr: 'استغلال مثالي لمضاعفة +60%' },
  { id: 'pl_patient', labelAr: 'قناص التوقيت', category: 'pill', descriptionAr: 'ينتظر الفرصة الكاملة للحسم' },
  { id: 'pl_nitro', labelAr: 'وقود النيترو', category: 'pill', descriptionAr: 'جاهز لانفجار الدمج السريع' },
  { id: 'pl_pure_iron', labelAr: 'فولاذ صافي', category: 'pill', descriptionAr: 'توازن صحي بين القوة والانتظار' },

  // === Regional, Coalition & MU Spirit (10) ===
  { id: 'co_lion_tigris', labelAr: 'أسد دجلة والفرات', category: 'coalition', descriptionAr: 'مقاتل عراقي يرفع راية الوطن' },
  { id: 'co_baghdad_guard', labelAr: 'حارس بغداد', category: 'coalition', descriptionAr: 'رمز الثبات في الجبهات العراقية' },
  { id: 'co_pasta_pillar', labelAr: 'ركن تحالف P.A.S.T.A.', category: 'coalition', descriptionAr: 'فخر التضامن الإقليمي والدولي' },
  { id: 'co_cedar_blade', labelAr: 'سيف الأرز', category: 'coalition', descriptionAr: 'قوة شقيقة من جبهة لبنان' },
  { id: 'co_oman_shield', labelAr: 'درع عُمان', category: 'coalition', descriptionAr: 'حليف وفيّ في الصفوف الأمامية' },
  { id: 'co_saudi_eagle', labelAr: 'صقر الجزيرة', category: 'coalition', descriptionAr: 'حضور قوي من جبهة السعودية' },
  { id: 'co_mu_veteran', labelAr: 'روح الوحدة العسكرية', category: 'coalition', descriptionAr: 'منتمٍ فعال لوحدة عسكرية' },
  { id: 'co_alliance_voice', labelAr: 'سفير الميدان', category: 'coalition', descriptionAr: 'يمثل دولته بأحسن صورة' },
  { id: 'co_brotherhood', labelAr: 'حليف الأخوة', category: 'coalition', descriptionAr: 'تعاون مستمر في ساحات التحالف' },
  { id: 'co_free_agent', labelAr: 'الفارس الحر', category: 'coalition', descriptionAr: 'مقاتل مستقل يبحث عن وحدته المثالية' },

  // === Wealth Classification & Low-Damage (Lv.24+ < 10M) Roles ===
  { id: 'wl_billionaire', labelAr: 'ملياردير الحرب', category: 'wealth', descriptionAr: 'ثروة تتجاوز 50,000 عملة في التصنيف' },
  { id: 'wl_whale', labelAr: 'حوت الخزينة', category: 'wealth', descriptionAr: 'ثروة كبرى بين 20,000 و50,000 عملة' },
  { id: 'wl_prince', labelAr: 'أمير التجارة', category: 'wealth', descriptionAr: 'ثروة راسخة فوق 7,500 عملة' },
  { id: 'wl_rising_cap', labelAr: 'رأس المال الصاعد', category: 'wealth', descriptionAr: 'رصيد تجاري نامٍ فوق 2,500 عملة' },
  { id: 'wl_thrifty', labelAr: 'محافظ على الخزينة', category: 'wealth', descriptionAr: 'ثروة تشغيلية متواضعة ومستقرة' },
  { id: 'low_dmg_24', labelAr: 'خامل الساحة (Lv.24+ · أقل من 10M)', category: 'damage', descriptionAr: 'مستوى 24 فأعلى ودمج كلي أقل من 10 مليون' },
  { id: 'low_dmg_watcher', labelAr: 'شاهد على الجبهة', category: 'damage', descriptionAr: 'مستوى 24+ بدمج كلي أقل من 10M وأسبوعي أقل من مليون' },
  { id: 'combo_rich_quiet', labelAr: 'ثري الساحة الصامت', category: 'wealth', descriptionAr: 'يمتلك ثروة ممتازة مع دمج كلي أقل من 10M' },
];

export const SPECIAL_OVERRIDE_TITLES: Record<'7ayawi' | 'overseer' | 'khaleesi', PlayerTitleEntry[]> = {
  '7ayawi': [
    { id: 'ov_7_dev', labelAr: 'المطور', category: 'special', descriptionAr: 'مطور ومؤسس منصة War 7ayawi' },
    { id: 'ov_7_merchant', labelAr: 'التاجر', category: 'special', descriptionAr: 'لقب خاص بحيّاوي في السوق والاقتصاد' },
    { id: 'ov_7_mujahid', labelAr: 'المجاهد', category: 'special', descriptionAr: 'لقب قتالي خاص في جبهات العراق' },
    { id: 'ov_7_liwa', labelAr: 'اللواء', category: 'special', descriptionAr: 'رتبة قيادية عليا خاصة' },
    { id: 'ov_7_enemy', labelAr: 'عدو اوفرسيل', category: 'special', descriptionAr: 'لقب استثنائي دائم لـ 7ayawi' },
  ],
  overseer: [
    { id: 'ov_overseer_zindiq', labelAr: 'زنديق', category: 'special', descriptionAr: 'لقب خاص مسجل على الاسم overseer' },
  ],
  khaleesi: [
    {
      id: 'ov_khaleesi_dragons',
      labelAr: 'أم التنانين (Mother of Dragons)',
      category: 'special',
      descriptionAr: 'لقب أسطوري خاص بـ khaleesi',
    },
  ],
};

function getTitleById(id: string): PlayerTitleEntry {
  const found = PLAYER_TITLE_CATALOG.find((t) => t.id === id);
  return found ?? PLAYER_TITLE_CATALOG[0];
}

export function determineRarityTier(citizen: CitizenSnapshot): {
  rarity: TitleRarityTier;
  count: number;
  labelAr: string;
  accentColorHex: string;
  badgeClass: string;
  cardBorderHex: string;
} {
  const weekly = citizen.weeklyDamage || 0;
  const total = citizen.totalDamage || 0;
  const level = citizen.level || 1;
  const skillsTotal = Object.values(citizen.skills || {}).reduce((acc, v) => acc + (Number(v) || 0), 0);

  const score =
    (weekly >= 40_000_000 ? 4 : weekly >= 18_000_000 ? 3 : weekly >= 5_000_000 ? 2 : weekly >= 1_000_000 ? 1 : 0) +
    (total >= 300_000_000 ? 4 : total >= 120_000_000 ? 3 : total >= 35_000_000 ? 2 : total >= 5_000_000 ? 1 : 0) +
    (level >= 55 ? 3 : level >= 40 ? 2 : level >= 25 ? 1 : 0) +
    (skillsTotal >= 90 ? 2 : skillsTotal >= 55 ? 1 : 0);

  if (score >= 10 || weekly >= 45_000_000 || total >= 400_000_000) {
    return {
      rarity: 'anomaly',
      count: 4,
      labelAr: 'طفرة',
      accentColorHex: '#f43f5e',
      badgeClass: 'border-rose-500/70 bg-rose-500/15 text-rose-700 dark:text-rose-300',
      cardBorderHex: '#f43f5e',
    };
  }
  if (score >= 7 || weekly >= 18_000_000 || total >= 120_000_000) {
    return {
      rarity: 'legendary',
      count: 3,
      labelAr: 'أسطوري',
      accentColorHex: '#f59e0b',
      badgeClass: 'border-amber-500/70 bg-amber-500/15 text-amber-700 dark:text-amber-300',
      cardBorderHex: '#f59e0b',
    };
  }
  if (score >= 4 || weekly >= 5_000_000 || total >= 25_000_000 || level >= 32) {
    return {
      rarity: 'rare',
      count: 2,
      labelAr: 'نادر',
      accentColorHex: '#38bdf8',
      badgeClass: 'border-sky-500/70 bg-sky-500/15 text-sky-700 dark:text-sky-300',
      cardBorderHex: '#38bdf8',
    };
  }
  return {
    rarity: 'normal',
    count: 1,
    labelAr: 'طبيعي',
    accentColorHex: '#10b981',
    badgeClass: 'border-emerald-500/60 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    cardBorderHex: '#10b981',
  };
}

function scoreCandidateTitles(citizen: CitizenSnapshot): PlayerTitleEntry[] {
  const s = citizen.skills || {};
  const candidates: Array<{ id: string; score: number }> = [];
  const push = (id: string, score: number) => candidates.push({ id, score });

  const w = citizen.weeklyDamage || 0;
  const t = citizen.totalDamage || 0;
  const lv = citizen.level || 1;
  const cc = (citizen.countryCode || '').toLowerCase();

  // Weekly Momentum
  if (w >= 50_000_000) push('wk_dominator', 120);
  else if (w >= 35_000_000) push('wk_surge', 112);
  else if (w >= 20_000_000) push('wk_unstoppable', 105);
  else if (w >= 10_000_000) push('wk_firestorm', 95);
  else if (w >= 5_000_000) push('wk_blitz', 82);
  else if (w >= 1_000_000) push('wk_striker', 65);
  else if (w > 0) push('wk_active', 35);

  // Total Damage
  if (t >= 1_000_000_000) push('dmg_doomsday', 125);
  else if (t >= 500_000_000) push('dmg_mythic_blade', 118);
  else if (t >= 250_000_000) push('dmg_annihilator', 110);
  else if (t >= 100_000_000) push('dmg_destroyer', 100);
  else if (t >= 50_000_000) push('dmg_colossus', 88);
  else if (t >= 15_000_000) push('dmg_hammer', 72);
  else if (t >= 3_000_000) push('dmg_breaker', 55);
  else if (t >= 500_000) push('dmg_vanguard', 40);
  else push('dmg_rookie', 25);

  // Level Brackets
  if (lv >= 60) push('lvl_marshal', 96);
  else if (lv >= 50) push('lvl_general', 84);
  else if (lv >= 40) push('lvl_colonel', 74);
  else if (lv >= 35) push('lvl_major', 62);
  else if (lv >= 30) push('lvl_captain', 52);
  else if (lv >= 20) push('lvl_soldier', 42);
  else push('lvl_rising', 48);

  // Skills & Playstyle
  if ((s.criticalChance ?? 0) >= 7 && (s.criticalDamages ?? 0) >= 6) push('sk_crit_king', 90);
  else if ((s.criticalDamages ?? 0) >= 6) push('sk_crit_brutal', 78);
  if ((s.precision ?? 0) >= 8) push('sk_precision_guru', 89);
  else if ((s.precision ?? 0) >= 5) push('sk_sharpshooter', 66);
  if ((s.attack ?? 0) >= 8) push('sk_heavy_hitter', 86);
  if ((s.armor ?? 0) >= 6) push('sk_fortress', 80);
  else if ((s.armor ?? 0) >= 4) push('sk_iron_wall', 60);
  if ((s.dodge ?? 0) >= 6) push('sk_ghost_dodge', 79);
  else if ((s.dodge ?? 0) >= 4) push('sk_shadow_step', 56);

  if (citizen.playstyle === 'eco' || (s.companies ?? 0) >= 6) {
    push((s.companies ?? 0) >= 8 ? 'ec_tycoon' : 'ec_merchant', 92);
    if ((s.management ?? 0) >= 5) push('ec_manager', 75);
    if ((s.production ?? 0) >= 5) push('ec_artisan', 73);
  }
  if (citizen.playstyle === 'looter' || (s.lootChance ?? 0) >= 6) {
    push((s.lootChance ?? 0) >= 8 ? 'lt_treasure_lord' : 'lt_hunter', 91);
    push('lt_bounty_pro', 68);
  }
  if (citizen.playstyle === 'hybrid') push('sk_balanced_blade', 76);

  // Survival
  if ((s.health ?? 0) >= 7) push('sv_titan_hp', 71);
  if ((s.hunger ?? 0) >= 7) push('sv_feast_master', 69);
  if ((s.energy ?? 0) >= 6) push('sv_iron_lungs', 64);

  // Pill Discipline
  if (citizen.isPilled) push('pl_juiced', 77);
  else if (citizen.hasDebuff) push('pl_warning', 58);
  else if (citizen.isPillReady) push('pl_disciplined', 57);

  // Regional / MU pride
  if (cc === 'iq') push('co_lion_tigris', 70);
  else if (cc === 'lb') push('co_cedar_blade', 67);
  else if (cc === 'om') push('co_oman_shield', 67);
  else if (cc === 'sa') push('co_saudi_eagle', 67);
  if (!citizen.muId) push('co_free_agent', 38);
  else push('co_mu_veteran', 44);

  // Wealth Classification
  const wealth = Number(citizen.wealth || 0);
  if (wealth >= 50_000) push('wl_billionaire', 115);
  else if (wealth >= 20_000) push('wl_whale', 102);
  else if (wealth >= 7_500) push('wl_prince', 88);
  else if (wealth >= 2_500) push('wl_rising_cap', 68);
  else if (wealth > 0) push('wl_thrifty', 30);

  // Low-Damage rule: Level >= 24 AND total career damage < 10M AND weekly < 10M
  // Veteran high-damage players (e.g. Lv.47 with 98.32M total) MUST NEVER receive this!
  if (lv >= 24 && t < 10_000_000 && w < 10_000_000) {
    push('low_dmg_24', 108);
    if (w < 1_000_000) push('low_dmg_watcher', 104);
    if (wealth >= 5_000) push('combo_rich_quiet', 99);
  }

  candidates.sort((a, b) => b.score - a.score);

  const uniqueIds = new Set<string>();
  const ordered: PlayerTitleEntry[] = [];
  for (const c of candidates) {
    if (!uniqueIds.has(c.id)) {
      uniqueIds.add(c.id);
      ordered.push(getTitleById(c.id));
    }
  }
  return ordered;
}

function matchesCustomRule(citizen: CitizenSnapshot, rule: CustomRoleRule): boolean {
  if (!rule.active) return false;
  const uname = (citizen.username || '').trim().toLowerCase();
  if (rule.targetUsername && rule.targetUsername.trim()) {
    if (uname !== rule.targetUsername.trim().toLowerCase()) return false;
  }
  if (typeof rule.minLevel === 'number' && (citizen.level || 0) < rule.minLevel) return false;
  if (typeof rule.maxWeeklyDamage === 'number' && (citizen.weeklyDamage || 0) >= rule.maxWeeklyDamage) return false;
  if (typeof rule.minWealth === 'number' && (citizen.wealth || 0) < rule.minWealth) return false;
  // Require at least one condition so empty rules don't blast everyone
  return Boolean(
    rule.targetUsername?.trim() ||
      typeof rule.minLevel === 'number' ||
      typeof rule.maxWeeklyDamage === 'number' ||
      typeof rule.minWealth === 'number'
  );
}

/**
 * Evaluates a citizen's rarity tier and assigned Arabic titles.
 * Mandatory exact overrides:
 * - "7ayawi"   -> 5 titles: المطور, التاجر, المجاهد, اللواء, عدو اوفرسيل
 * - "overseer" -> includes "زنديق"
 * - "khaleesi" -> includes "أم التنانين (Mother of Dragons)"
 * Automatic extra rule:
 * - Level >= 24 && totalDamage < 10,000,000 && weeklyDamage < 10,000,000 -> "خامل الساحة (Lv.24+ · أقل من 10M)"
 */
export function evaluatePlayerTitles(
  citizen: CitizenSnapshot,
  customRules: CustomRoleRule[] = []
): EvaluatedPlayerTitles {
  const key = (citizen.username || '').trim().toLowerCase();
  const customMatches: PlayerTitleEntry[] = customRules
    .filter((r) => matchesCustomRule(citizen, r))
    .map((r) => ({
      id: `custom_${r.id}`,
      labelAr: r.labelAr,
      category: r.category,
      descriptionAr: r.descriptionAr || 'رول مخصص مضاف من الإدارة',
      colorHex: r.colorHex,
    }));

  const dedupeTitles = (list: PlayerTitleEntry[]): PlayerTitleEntry[] => {
    const seen = new Set<string>();
    return list.filter((t) => {
      const k = t.labelAr.trim().toLowerCase();
      if (!k || seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  };

  if (key === '7ayawi') {
    return {
      rarity: 'developer',
      rarityLabelAr: 'مطور المنصة / خاص',
      rarityCountTarget: 5,
      titles: dedupeTitles([...SPECIAL_OVERRIDE_TITLES['7ayawi'], ...customMatches]),
      isSpecialOverride: true,
      overrideKey: '7ayawi',
      accentColorHex: '#fbbf24',
      badgeClass: 'border-amber-400/90 bg-amber-500/20 text-amber-800 dark:text-amber-200',
      cardBorderHex: '#fbbf24',
    };
  }

  const rarityInfo = determineRarityTier(citizen);
  const ranked = scoreCandidateTitles(citizen);
  const totalCareerDamage = citizen.totalDamage || 0;
  const isLowDmgCandidate =
    (citizen.level || 0) >= 24 &&
    totalCareerDamage < 10_000_000 &&
    (citizen.weeklyDamage || 0) < 10_000_000;
  const mandatoryLowDmg = isLowDmgCandidate
    ? ranked.find((t) => t.id === 'low_dmg_24')
    : undefined;

  if (key === 'overseer') {
    const forced = SPECIAL_OVERRIDE_TITLES.overseer[0];
    const extras = ranked.filter((t) => t.id !== forced.id);
    const combined = dedupeTitles([forced, ...customMatches, ...extras]);
    const finalCount = Math.max(rarityInfo.count, customMatches.length + 1);
    return {
      rarity: rarityInfo.rarity,
      rarityLabelAr: rarityInfo.labelAr,
      rarityCountTarget: rarityInfo.count,
      titles: combined.slice(0, finalCount),
      isSpecialOverride: true,
      overrideKey: 'overseer',
      accentColorHex: rarityInfo.accentColorHex,
      badgeClass: rarityInfo.badgeClass,
      cardBorderHex: rarityInfo.cardBorderHex,
    };
  }

  if (key === 'khaleesi') {
    const forced = SPECIAL_OVERRIDE_TITLES.khaleesi[0];
    const extras = ranked.filter((t) => t.id !== forced.id);
    const combined = dedupeTitles([forced, ...customMatches, ...extras]);
    const finalCount = Math.max(rarityInfo.count, customMatches.length + 1);
    return {
      rarity: rarityInfo.rarity,
      rarityLabelAr: rarityInfo.labelAr,
      rarityCountTarget: rarityInfo.count,
      titles: combined.slice(0, finalCount),
      isSpecialOverride: true,
      overrideKey: 'khaleesi',
      accentColorHex: rarityInfo.accentColorHex,
      badgeClass: rarityInfo.badgeClass,
      cardBorderHex: rarityInfo.cardBorderHex,
    };
  }

  // Regular players: strictly enforce rarity count (Normal 1, Rare 2, Legendary 3, Anomaly 4)
  const uniqueCustom = dedupeTitles(customMatches);
  const remainingRanked = ranked.filter(
    (t) => !uniqueCustom.some((c) => c.labelAr.trim().toLowerCase() === t.labelAr.trim().toLowerCase())
  );
  const neededFromRanked = Math.max(0, rarityInfo.count - uniqueCustom.length);
  const selectedRanked = remainingRanked.slice(0, neededFromRanked);

  if (
    mandatoryLowDmg &&
    !selectedRanked.some((t) => t.id === mandatoryLowDmg.id) &&
    !uniqueCustom.some((c) => c.labelAr.trim().toLowerCase() === mandatoryLowDmg.labelAr.trim().toLowerCase())
  ) {
    if (selectedRanked.length > 0) {
      selectedRanked[selectedRanked.length - 1] = mandatoryLowDmg;
    } else {
      selectedRanked.push(mandatoryLowDmg);
    }
  }

  const finalTitles = dedupeTitles([...uniqueCustom, ...selectedRanked]);

  return {
    rarity: rarityInfo.rarity,
    rarityLabelAr: rarityInfo.labelAr,
    rarityCountTarget: rarityInfo.count,
    titles: finalTitles,
    isSpecialOverride: customMatches.length > 0,
    accentColorHex: rarityInfo.accentColorHex,
    badgeClass: rarityInfo.badgeClass,
    cardBorderHex: rarityInfo.cardBorderHex,
  };
}
