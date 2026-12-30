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
  weeklyResetKey: string;
}

/**
 * Returns the weekly Monday reset key (YYYY-MM-DD for the current Monday at 00:00 UTC).
 * Titles and weekly momentum reset every Monday at 00:00 UTC.
 */
export function getWeeklyMondayResetKey(date: Date = new Date()): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = d.getUTCDay();
  const diff = d.getUTCDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.setDate(diff));
  return monday.toISOString().slice(0, 10);
}

/**
 * Comprehensive catalog of 350 distinct Arabic WarEra titles distributed across skills,
 * combat stats, wealth brackets, survival, pill discipline, looting, and regional alliances.
 */
export const PLAYER_TITLE_CATALOG: PlayerTitleEntry[] = [
  // === Combat & Total Damage (35) ===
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
  { id: 'dmg_iron_shield', labelAr: 'درع الفولاذ الحدودي', category: 'damage', descriptionAr: 'حائط صد في الجبهات الخلفية' },
  { id: 'dmg_flame_spear', labelAr: 'حربة اللهب المتقدة', category: 'damage', descriptionAr: 'هجمات استباقية لا تهدأ' },
  { id: 'dmg_night_stalker', labelAr: 'مطارح الليل', category: 'damage', descriptionAr: 'ينشط في ساعات الحسم الليلية' },
  { id: 'dmg_avenger', labelAr: 'منتقم الجبهة', category: 'damage', descriptionAr: 'يرد الضربات بأضعاف مضاعفة' },
  { id: 'dmg_boulder', labelAr: 'صخرة الجبال', category: 'damage', descriptionAr: 'ثبات هائل أمام الهجمات المعاكسة' },
  { id: 'dmg_hawk_eye', labelAr: 'عين الصقر القناص', category: 'damage', descriptionAr: 'إصابات قاتلة لا تخطئ الهدف' },
  { id: 'dmg_inferno', labelAr: 'جهنم الميدان', category: 'damage', descriptionAr: 'حريق دمج مستمر في كل جولة' },
  { id: 'dmg_colossal_fist', labelAr: 'القبضة الهائلة', category: 'damage', descriptionAr: 'طاقة ضرب مدمرة للخصوم' },
  { id: 'dmg_apex_striker', labelAr: 'الضارب الأقصى', category: 'damage', descriptionAr: 'قمة الهجوم في التحالف' },
  { id: 'dmg_gladiator', labelAr: 'مصارع الحلبة', category: 'damage', descriptionAr: 'جاهز دوماً للمواجهات الفردية' },
  { id: 'dmg_centurion', labelAr: 'قائد المائة', category: 'damage', descriptionAr: 'يقود فريقه في الضربات الجماعية' },
  { id: 'dmg_legionnaire', labelAr: 'جندي الفيلق', category: 'damage', descriptionAr: 'انضباط قتالي بلا توقف' },
  { id: 'dmg_vanguard_pro', labelAr: 'رأس الحربة المحترف', category: 'damage', descriptionAr: 'يخترق صفوف العدو الأولى' },
  { id: 'dmg_reaper', labelAr: 'حاصد الأرواح', category: 'damage', descriptionAr: 'إصابات قاضية تحسم المعارك' },
  { id: 'dmg_valiant', labelAr: 'الشجاع الباسل', category: 'damage', descriptionAr: 'لا يخشى المواجهات الكبرى' },
  { id: 'dmg_immortal', labelAr: 'المحارب الخالد', category: 'damage', descriptionAr: 'إرث قتالي يتناقله الأجيال' },
  { id: 'dmg_supreme_blade', labelAr: 'النصل المطلق', category: 'damage', descriptionAr: 'أقصى تصنيف دمج في الميدان' },

  // === Weekly Momentum (35) ===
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
  { id: 'wk_monday_star', labelAr: 'نجم الاثنين المتجدد', category: 'weekly', descriptionAr: 'جاهز لانطلاقة الأسبوع الجديد' },
  { id: 'wk_weekly_tiger', labelAr: 'نمر الأسبوع', category: 'weekly', descriptionAr: 'وتيرة ضرب مرتفعة ومستمرة' },
  { id: 'wk_rapid_fire', labelAr: 'إطلاق سريع', category: 'weekly', descriptionAr: 'سرعة استجابة فائقة للأوامر' },
  { id: 'wk_blitz_lord', labelAr: 'سيد الصواعق الأسبوعية', category: 'weekly', descriptionAr: 'يقود سباق الدمج الأسبوعي' },
  { id: 'wk_momentum_king', labelAr: 'ملك الزخم', category: 'weekly', descriptionAr: 'طاقة هجومية تصاعدية' },
  { id: 'wk_steady_pulse', labelAr: 'النبض المنتظم', category: 'weekly', descriptionAr: 'إنتاج متزن يوم بعد يوم' },
  { id: 'wk_peak_generator', labelAr: 'مولد القمة', category: 'weekly', descriptionAr: 'يرفع معدل وحدته بانتظام' },
  { id: 'wk_active_pulse', labelAr: 'نبض نشط دائم', category: 'weekly', descriptionAr: 'متواجد في كل ساحة اشتعال' },
  { id: 'wk_night_shift', labelAr: 'مناوب الليل الأسبوعي', category: 'weekly', descriptionAr: 'يؤمن الجبهات حتى الصباح' },
  { id: 'wk_dawn_striker', labelAr: 'ضارب الفجر', category: 'weekly', descriptionAr: 'يبدأ نشاطه مع شروق كل يوم' },
  { id: 'wk_relentless', labelAr: 'العنيد بلا توقف', category: 'weekly', descriptionAr: 'يستمر بالضغط رغم الظروف' },
  { id: 'wk_turbo_week', labelAr: 'التوربو الأسبوعي', category: 'weekly', descriptionAr: 'سرعة فائقة في الإنجاز' },
  { id: 'wk_impact_factor', labelAr: 'عامل التأثير', category: 'weekly', descriptionAr: 'حضوره يضمن التفوق' },
  { id: 'wk_shield_break', labelAr: 'خارق الدروع الأسبوعي', category: 'weekly', descriptionAr: 'يحطم دفاعات الخصوم' },
  { id: 'wk_iron_schedule', labelAr: 'جدول حديدي', category: 'weekly', descriptionAr: 'التزام كامل بمهام الأسبوع' },
  { id: 'wk_vanguard_week', labelAr: 'طليعة الأسبوع', category: 'weekly', descriptionAr: 'في صدارة القائمة دائماً' },
  { id: 'wk_finisher', labelAr: 'الحاسب الأسبوعي', category: 'weekly', descriptionAr: 'يضع اللمسة الأخيرة في المعارك' },
  { id: 'wk_war_engine', labelAr: 'محرك الحرب', category: 'weekly', descriptionAr: 'يعتمد عليه التحالف بأكمله' },
  { id: 'wk_beacon', labelAr: 'منار الجبهة', category: 'weekly', descriptionAr: 'يضيء طريق زملائه للنجاح' },
  { id: 'wk_titan_week', labelAr: 'جبّار الأسبوع', category: 'weekly', descriptionAr: 'أرقام قياسية مسجلة باسمه' },
  { id: 'wk_ultimate_momentum', labelAr: 'الزخم المطلق', category: 'weekly', descriptionAr: 'قمة الفاعلية الأسبوعية' },

  // === Level Brackets & Ranks (35) ===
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
  { id: 'lvl_veteran_25', labelAr: 'محضرم رتبة 25', category: 'level', descriptionAr: 'عبر عتبة النضج القتالي' },
  { id: 'lvl_veteran_30', labelAr: 'خبير رتبة 30', category: 'level', descriptionAr: 'يتقن أسرار ترقية المستويات' },
  { id: 'lvl_veteran_35', labelAr: 'صقر رتبة 35', category: 'level', descriptionAr: 'خبرة عميقة في إدارة الموارد' },
  { id: 'lvl_veteran_40', labelAr: 'قائد رتبة 40', category: 'level', descriptionAr: 'مرجعية موثوقة للكتيبة' },
  { id: 'lvl_veteran_45', labelAr: 'عميد رتبة 45', category: 'level', descriptionAr: 'خطوة واحدة عن قمة الجنرالات' },
  { id: 'lvl_veteran_50', labelAr: 'بطل رتبة 50', category: 'level', descriptionAr: 'نخبة الذهب والخضوع' },
  { id: 'lvl_veteran_55', labelAr: 'شيخ المشايخ رتبة 55', category: 'level', descriptionAr: 'تاريخ طويل في الساحة' },
  { id: 'lvl_veteran_60', labelAr: 'أسطورة رتبة 60', category: 'level', descriptionAr: 'أقصى مستويات التفوق' },
  { id: 'lvl_fast_track', labelAr: 'مسار سريع للترقية', category: 'level', descriptionAr: 'صعود مستويات بوتيرة قياسية' },
  { id: 'lvl_tactical_mind', labelAr: 'عقل تكتيكي فذ', category: 'level', descriptionAr: 'خبرة متراكمة في الميدان' },
  { id: 'lvl_senior_officer', labelAr: 'ضابط أركان رفيع', category: 'level', descriptionAr: 'يخطط ويوجه ببراعة' },
  { id: 'lvl_command_chief', labelAr: 'رئيس رقباء القيادة', category: 'level', descriptionAr: 'عماد الانضباط العسكري' },
  { id: 'lvl_elite_cadet', labelAr: 'طالب نخبة متقدم', category: 'level', descriptionAr: 'مستقبل واعد في الصف الأول' },
  { id: 'lvl_seasoned_pro', labelAr: 'محترف متمرس', category: 'level', descriptionAr: 'يعرف كل خبايا اللعبة' },
  { id: 'lvl_mastermind', labelAr: 'العقل المدبر', category: 'level', descriptionAr: 'رؤية شاملة للحروب والتطور' },
  { id: 'lvl_academy_star', labelAr: 'نجم الأكاديمية', category: 'level', descriptionAr: 'تميز مبكر في المستويات' },
  { id: 'lvl_iron_rank', labelAr: 'رتبة حديدية راسخة', category: 'level', descriptionAr: 'ثبات لا يتزعزع مع الوقت' },
  { id: 'lvl_gold_rank', labelAr: 'رتبة ذهبية براقة', category: 'level', descriptionAr: 'تألق في سلم الترتيب' },
  { id: 'lvl_platinum_rank', labelAr: 'رتبة بلاتينية نادرة', category: 'level', descriptionAr: 'مصنف بين الكبار' },
  { id: 'lvl_diamond_rank', labelAr: 'رتبة ماسية فائقة', category: 'level', descriptionAr: 'قمة الرفعة والمقام' },
  { id: 'lvl_honor_guard', labelAr: 'حرس الشرف', category: 'level', descriptionAr: 'عنوان الالتزام والقدوة' },
  { id: 'lvl_pillar_rank', labelAr: 'عماد الرتب العسكرية', category: 'level', descriptionAr: 'ركيزة أساسية في بناء الدولة' },
  { id: 'lvl_supreme_level', labelAr: 'المستوى الأسمى', category: 'level', descriptionAr: 'أعلى درجات الإنجاز البشري' },

  // === Combat Skills Specialization (35) ===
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
  { id: 'sk_deadly_aim', labelAr: 'تصويب فتاك', category: 'combat', descriptionAr: 'إتقان مهارات التصويب المتقدمة' },
  { id: 'sk_armor_master', labelAr: 'خبير التدريع', category: 'combat', descriptionAr: 'صلابة دفاعية لا تُقهر' },
  { id: 'sk_evasion_expert', labelAr: 'خبير المراوغة', category: 'combat', descriptionAr: 'تفادي ذكي للهجمات المعاكسة' },
  { id: 'sk_attack_fury', labelAr: 'غضب الهجوم', category: 'combat', descriptionAr: 'قوة هجومية ضاربة' },
  { id: 'sk_crit_master', labelAr: 'معلم الضربات الحرجة', category: 'combat', descriptionAr: 'تحطيم دروع الخصم بضربات قاتلة' },
  { id: 'sk_tactical_sniper', labelAr: 'القناص التكتيكي', category: 'combat', descriptionAr: 'دقة متناهية في الميدان' },
  { id: 'sk_unyielding_wall', labelAr: 'الحائط العازل', category: 'combat', descriptionAr: 'منع اختراق الخطوط الدفاعية' },
  { id: 'sk_swift_strike', labelAr: 'الضربة الخاطفة', category: 'combat', descriptionAr: 'سرعة تنفيذ عالية جداً' },
  { id: 'sk_master_blade', labelAr: 'سيد النصال', category: 'combat', descriptionAr: 'إتقان تام لفنون القتال الفردي' },
  { id: 'sk_apex_combatant', labelAr: 'المقاتل الأقصى', category: 'combat', descriptionAr: 'تكامل مهارات القتال بنسبة كاملة' },
  { id: 'sk_iron_fist_pro', labelAr: 'صاحب القبضة الفولاذية', category: 'combat', descriptionAr: 'تأثير مدمر في كل لكمة' },
  { id: 'sk_shadow_warrior', labelAr: 'محارب الظلال', category: 'combat', descriptionAr: 'يضرب ويهرب دون خسائر' },
  { id: 'sk_berserk_fury', labelAr: 'هياج المعركة', category: 'combat', descriptionAr: 'اندفاعة نارية كاسحة' },
  { id: 'sk_tactical_genius', labelAr: 'العبقري التكتيكي', category: 'combat', descriptionAr: 'توزيع مهارات مثالي' },
  { id: 'sk_combat_virtuoso', labelAr: 'عازف السلاح', category: 'combat', descriptionAr: 'براعة فريدة في ساحة الشرف' },
  { id: 'sk_shield_wall', labelAr: 'حائط الأقواس', category: 'combat', descriptionAr: 'حماية متكاملة للكتيبة' },
  { id: 'sk_war_savant', labelAr: 'جهبذ الحروب', category: 'combat', descriptionAr: 'فهم عميق لكل تفاصيل القتال' },
  { id: 'sk_iron_discipline', labelAr: 'الانضباط الحديدي', category: 'combat', descriptionAr: 'دقة وثبات في أقصى الظروف' },
  { id: 'sk_ultimate_warrior', labelAr: 'المحارب المطلق', category: 'combat', descriptionAr: 'القمة المطلقة لمهارات القتال' },

  // === Survival & Bars (35) ===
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
  { id: 'sv_iron_stamina', labelAr: 'طاقة حديدية متجددة', category: 'survival', descriptionAr: 'استعادة سريعة لطاقة العمل' },
  { id: 'sv_health_guru', labelAr: 'خبير الصحة البدنية', category: 'survival', descriptionAr: 'مخزون صحة يتجاوز المعايير' },
  { id: 'sv_hunger_master', labelAr: 'حاكم الموارد الغذائية', category: 'survival', descriptionAr: 'إدارة مثالية لمؤشر الجوع' },
  { id: 'sv_endurance_king', labelAr: 'ملك التحمل', category: 'survival', descriptionAr: 'بقاء طويل في أشد المعارك قسوة' },
  { id: 'sv_resilient', labelAr: 'المرن القوي', category: 'survival', descriptionAr: 'يتأقلم فوراً مع ظروف المعركة' },
  { id: 'sv_stamina_pro', labelAr: 'محترف الطاقة', category: 'survival', descriptionAr: 'لا يشتكي من نفاد النفَس' },
  { id: 'sv_trench_master', labelAr: 'سيد الخنادق', category: 'survival', descriptionAr: 'معيشة ميدانية متقنة' },
  { id: 'sv_iron_constitution', labelAr: 'بنية جسدية فولاذية', category: 'survival', descriptionAr: 'صحة ممتازة تحت القصف' },
  { id: 'sv_vitality_pro', labelAr: 'حاصد الحيوية', category: 'survival', descriptionAr: 'طاقة نابضة بالنشاط' },
  { id: 'sv_storm_survivor', labelAr: 'ناجي العواصف', category: 'survival', descriptionAr: 'يجتاز أصعب الأزمات سالماً' },
  { id: 'sv_fortified_body', labelAr: 'جسد محصن', category: 'survival', descriptionAr: 'حماية ذاتية عالية الكفاءة' },
  { id: 'sv_tireless', labelAr: 'الذي لا يكل', category: 'survival', descriptionAr: 'جهد متواصل بلا تراجع' },
  { id: 'sv_energy_spring', labelAr: 'ينبوع الطاقة', category: 'survival', descriptionAr: 'إمداد طاقة لا ينضب' },
  { id: 'sv_food_savant', labelAr: 'عالم التغذية الميدانية', category: 'survival', descriptionAr: 'استهلاك ذكي ومدروس للطعام' },
  { id: 'sv_battle_survivor', labelAr: 'ناجي المعارك الكبرى', category: 'survival', descriptionAr: 'خرج من أشرس الحروب منتصراً' },
  { id: 'sv_iron_heart', labelAr: 'قلب من حديد', category: 'survival', descriptionAr: 'شجاعة وصمود لا يتزعزعان' },
  { id: 'sv_unfading', labelAr: 'الذي لا يخبو', category: 'survival', descriptionAr: 'طاقة مستقرة على مدار الساعة' },
  { id: 'sv_survivalist_pro', labelAr: 'أخصائي بقاء محترف', category: 'survival', descriptionAr: 'يعرف كيف يحافظ على حياته' },
  { id: 'sv_shield_wall_surv', labelAr: 'جدار البقاء المنيع', category: 'survival', descriptionAr: 'صد هجمات استنزاف طويلة' },
  { id: 'sv_apex_survival', labelAr: 'قمة البقاء', category: 'survival', descriptionAr: 'أعلى معدلات الحيوية والصحة' },
  { id: 'sv_eternal_pulse', labelAr: 'النبض الخالد', category: 'survival', descriptionAr: 'استمرارية حيوية متكاملة' },
  { id: 'sv_ultimate_survivor', labelAr: 'الناجي الأبدي', category: 'survival', descriptionAr: 'عنوان الصمود والتحمل' },
  { id: 'sv_immortal_constitution', labelAr: 'البنية الخالدة', category: 'survival', descriptionAr: 'حيوية مطلقة لا تضعف' },

  // === Economy & Companies (35) ===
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
  { id: 'ec_industrialist', labelAr: 'الصناعي الكبير', category: 'economy', descriptionAr: 'إمبراطورية مصانع متكاملة' },
  { id: 'ec_market_king', labelAr: 'ملك أسواق المال', category: 'economy', descriptionAr: 'يتحكم بحركة البيع والشراء' },
  { id: 'ec_master_builder', labelAr: 'معلم البناء الاقتصادي', category: 'economy', descriptionAr: 'تطوير مستمر للمنشآت' },
  { id: 'ec_wealth_architect', labelAr: 'مهندس الثروات', category: 'economy', descriptionAr: 'يصنع الأموال بحنكة بالغة' },
  { id: 'ec_trade_minister', labelAr: 'وزير التجارة غير المتوج', category: 'economy', descriptionAr: 'إدارة تجارية ذكية' },
  { id: 'ec_factory_boss', labelAr: 'مدير المصانع العام', category: 'economy', descriptionAr: 'سيطرة واسعة على خطوط الإنتاج' },
  { id: 'ec_golden_ledger', labelAr: 'سجل الحسابات الذهبي', category: 'economy', descriptionAr: 'أرباح صافية مستمرة' },
  { id: 'ec_capitalist_pro', labelAr: 'رأسمالي محترف', category: 'economy', descriptionAr: 'استثمار واعٍ ومربح' },
  { id: 'ec_resource_lord', labelAr: 'سيد الموارد الخام', category: 'economy', descriptionAr: 'احتکار ذكي للمواد الأساسية' },
  { id: 'ec_cargo_master', labelAr: 'سيد الشحن والإمداد', category: 'economy', descriptionAr: 'نقل سلس للموارد بين الدول' },
  { id: 'ec_mint_guard', labelAr: 'حارس دار السك', category: 'economy', descriptionAr: 'يحافظ على استقرار السيولة' },
  { id: 'ec_enterprise_boss', labelAr: 'رئيس المؤسسات الكبرى', category: 'economy', descriptionAr: 'إدارة شركات متعددة بكفاءة' },
  { id: 'ec_profit_guru', labelAr: 'خبير الأرباح السريعة', category: 'economy', descriptionAr: 'اقتناص فرص السوق بدقة' },
  { id: 'ec_treasury_guard', labelAr: 'حارس الخزينة الوطنية', category: 'economy', descriptionAr: 'سند مالي لا يكل' },
  { id: 'ec_stable_economy', labelAr: 'صانع الاقتصاد المستقر', category: 'economy', descriptionAr: 'توازن تضخمي ممتاز' },
  { id: 'ec_market_savant', labelAr: 'جهبذ الاسواق', category: 'economy', descriptionAr: 'قراءة مستقبلية لحركة الأسعار' },
  { id: 'ec_apex_merchant', labelAr: 'كبير التجار', category: 'economy', descriptionAr: 'قمة الهرم التجاري' },
  { id: 'ec_iron_coin', labelAr: 'العملة الحديدية الصلبة', category: 'economy', descriptionAr: 'ملاءة مالية عالية الوثوق' },
  { id: 'ec_wealth_generator', labelAr: 'مولد الثروات الذكي', category: 'economy', descriptionAr: 'تدفقات مالية لا تتوقف' },
  { id: 'ec_ultimate_tycoon', labelAr: 'القطب الأطول قامة', category: 'economy', descriptionAr: 'أضخم امبراطورية تجارية' },
  { id: 'ec_supreme_banker', labelAr: 'المصرفي الأعظم', category: 'economy', descriptionAr: 'قمة النظام المالي للتحالف' },

  // === Loot & Bounty Hunting (35) ===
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
  { id: 'lt_bounty_hunter_pro', labelAr: 'صائد باونتي محترف', category: 'loot', descriptionAr: 'اقتناص عقود الإقصاء بربح عالٍ' },
  { id: 'lt_case_master', labelAr: 'سيد الصناديق والجوائز', category: 'loot', descriptionAr: 'فتح صناديق بنسب حظ مرتفعة' },
  { id: 'lt_loot_guru', labelAr: 'خبير الغنائم واللوت', category: 'loot', descriptionAr: 'استخراج أقصى قيمة من المعارك' },
  { id: 'lt_lucky_strike', labelAr: 'الضربة المحظوظة', category: 'loot', descriptionAr: 'حظ وافر في الغنائم النادرة' },
  { id: 'lt_spoils_lord', labelAr: 'سيد الغنائم الحربية', category: 'loot', descriptionAr: 'استحواذ كامل على لوت المعركة' },
  { id: 'lt_bounty_king', labelAr: 'ملك الباونتي والعقود', category: 'loot', descriptionAr: 'أرباح طائلة من عقود الإطاحة' },
  { id: 'lt_vault_master', labelAr: 'خبير اقتحام الخزائن', category: 'loot', descriptionAr: 'تفكيك حصون الأعداء وسلب الغنائم' },
  { id: 'lt_corsair_pro', labelAr: 'القرصان المحترف', category: 'loot', descriptionAr: 'صيد ثمين في كل جولة' },
  { id: 'lt_fortune_favored', labelAr: 'المفضل لدى الحظ', category: 'loot', descriptionAr: 'توفيق مستمر في الصناديق' },
  { id: 'lt_scarce_hunter', labelAr: 'صائد النوادر', category: 'loot', descriptionAr: 'يقتنص العناصر المفقودة ببراعة' },
  { id: 'lt_contract_killer', labelAr: 'منفذ العقود', category: 'loot', descriptionAr: 'إنجاز عقود الباونتي بدقة وسرعة' },
  { id: 'lt_gold_dig_pro', labelAr: 'منقب الذهب المحترف', category: 'loot', descriptionAr: 'استخراج الأرباح من كل معركة' },
  { id: 'lt_loot_savant', labelAr: 'جهبذ الغنائم', category: 'loot', descriptionAr: 'فهم عميق لاحتمالات السقوط' },
  { id: 'lt_jackpot_winner', labelAr: 'فائز الجائزة الكبرى', category: 'loot', descriptionAr: 'ضربات حظ مدوية في الصناديق' },
  { id: 'lt_bounty_sultan', labelAr: 'سلطان الباونتي', category: 'loot', descriptionAr: 'أعلى عوائد عقود في التحالف' },
  { id: 'lt_chest_opener', labelAr: 'فاتح الصناديق السريع', category: 'loot', descriptionAr: 'تدوير ذكي لصناديق المعارك' },
  { id: 'lt_reward_hunter', labelAr: 'صائد المكافآت الدائم', category: 'loot', descriptionAr: 'لا يترك عقداً بلا مكسب' },
  { id: 'lt_tactical_loot', labelAr: 'لوتر تكتيكي محنك', category: 'loot', descriptionAr: 'اختيار المعارك ذات العائد الأعلى' },
  { id: 'lt_apex_looter', labelAr: 'قمة اللوترين', category: 'loot', descriptionAr: 'أعلى نسب غنائم مسجلة' },
  { id: 'lt_golden_chest', labelAr: 'صاحب الصندوق الذهبي', category: 'loot', descriptionAr: 'حظ ممتاز في الصناديق المتقدمة' },
  { id: 'lt_vault_raider', labelAr: 'مغير الخزائن', category: 'loot', descriptionAr: 'استنزاف موارد الخصوم بنجاح' },
  { id: 'lt_fortune_seeker', labelAr: 'باحث عن الحظ الثمين', category: 'loot', descriptionAr: 'يسعى دوماً للأرباح الاستثنائية' },
  { id: 'lt_bounty_lord', labelAr: 'سيد العقود المالي', category: 'loot', descriptionAr: 'تحقيق أهداف الباونتي كاملة' },
  { id: 'lt_ultimate_hunter', labelAr: 'الصائد المطلق', category: 'loot', descriptionAr: 'قمة مهارات الصيد والغنائم' },
  { id: 'lt_supreme_looter', labelAr: 'اللوتر الأعظم', category: 'loot', descriptionAr: 'السيطرة التامة على عوائد اللوت' },

  // === Pill Discipline, Buffs & Regional Pride (40) ===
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
  { id: 'co_iraq_vanguard', labelAr: 'طليعة العراق الكبرى', category: 'coalition', descriptionAr: 'دفاع مستميت عن أراضي الوطن' },
  { id: 'co_lebanon_shield', labelAr: 'حارس جبهة لبنان', category: 'coalition', descriptionAr: 'ثبات لا يتزلزل في بلاد الأرز' },
  { id: 'co_oman_vanguard', labelAr: 'صقر جبهة عمان', category: 'coalition', descriptionAr: 'عزم راسخ وإسناد دائم' },
  { id: 'co_uae_falcon', labelAr: 'صقر الإمارات', category: 'coalition', descriptionAr: 'شراكة استراتيجية كبرى' },
  { id: 'co_pasta_vanguard', labelAr: 'طليعة تحالف P.A.S.T.A.', category: 'coalition', descriptionAr: 'جبهة دولية موحدة وقوية' },
  { id: 'co_basrah_knight', labelAr: 'فارس البصرة الفيحاء', category: 'coalition', descriptionAr: 'عطاء بلا حدود في الجنوب' },
  { id: 'co_mosul_lion', labelAr: 'ضرغام حدباء نينوى', category: 'coalition', descriptionAr: 'شموخ وثبات في الشمال' },
  { id: 'co_baghdad_falcon', labelAr: 'صقر العاصمة العباسية', category: 'coalition', descriptionAr: 'قلب النابض للعمليات' },
  { id: 'co_erbil_guard', labelAr: 'حارس قلعة اربيل الشامخة', category: 'coalition', descriptionAr: 'إرث تاريخي من الصمود' },
  { id: 'co_najaf_shield', labelAr: 'درع الفرات الأوسط', category: 'coalition', descriptionAr: 'إسناد استراتيجي متكامل' },
  { id: 'co_coalition_hero', labelAr: 'بطل التحالف العربي', category: 'coalition', descriptionAr: 'روابط أخوة قتالية متينة' },
  { id: 'co_strategic_ally', labelAr: 'الحليف الاستراتيجي الموثوق', category: 'coalition', descriptionAr: 'ركيزة أمان في المعارك' },
  { id: 'co_pilled_commander', labelAr: 'قائد الكبسولة الموحدة', category: 'coalition', descriptionAr: 'منسق ضربات ساعة الصفر' },
  { id: 'co_trench_brother', labelAr: 'أخو خندق وسلاح', category: 'coalition', descriptionAr: 'تضحية مشتركة في أوقات الشدة' },
  { id: 'co_frontline_ambassador', labelAr: 'سفير الخطوط الأمامية', category: 'coalition', descriptionAr: 'يمثل روح المقاومة والشموخ' },
  { id: 'co_united_front', labelAr: 'صاحب الجبهة الموحدة', category: 'coalition', descriptionAr: 'يعزز صفوف التضامن' },
  { id: 'co_honor_badge', labelAr: 'وسام الشرف الإقليمي', category: 'coalition', descriptionAr: 'تقدير رفيع للمسيرة' },
  { id: 'co_axis_pillar', labelAr: 'عماد دول المحور والبروكسي', category: 'coalition', descriptionAr: 'حماية وتأمين استقرار الحلف' },
  { id: 'co_supreme_ambassador', labelAr: 'السفير الأعظم للتحالف', category: 'coalition', descriptionAr: 'رمز التعاون والانتصارات المشتركة' },
  { id: 'co_legendary_comrade', labelAr: 'الرفيق الأسطوري', category: 'coalition', descriptionAr: 'تاريخ حافل بالتضامن والبطولات' },

  // === Wealth & Low-Damage Special Roles (20) ===
  { id: 'wl_billionaire', labelAr: 'ملياردير الحرب', category: 'wealth', descriptionAr: 'ثروة تتجاوز 50,000 عملة في التصنيف' },
  { id: 'wl_whale', labelAr: 'حوت الخزينة', category: 'wealth', descriptionAr: 'ثروة كبرى بين 20,000 و50,000 عملة' },
  { id: 'wl_prince', labelAr: 'أمير التجارة', category: 'wealth', descriptionAr: 'ثروة راسخة فوق 7,500 عملة' },
  { id: 'wl_rising_cap', labelAr: 'رأس المال الصاعد', category: 'wealth', descriptionAr: 'رصيد تجاري نامٍ فوق 2,500 عملة' },
  { id: 'wl_thrifty', labelAr: 'محافظ على الخزينة', category: 'wealth', descriptionAr: 'ثروة تشغيلية متواضعة ومستقرة' },
  { id: 'low_dmg_24', labelAr: 'خامل الساحة (Lv.24+ · أقل من 10M)', category: 'damage', descriptionAr: 'مستوى 24 فأعلى ودمج كلي أقل من 10 مليون' },
  { id: 'low_dmg_watcher', labelAr: 'شاهد على الجبهة', category: 'damage', descriptionAr: 'مستوى 24+ بدمج كلي أقل من 10M وأسبوعي أقل من مليون' },
  { id: 'combo_rich_quiet', labelAr: 'ثري الساحة الصامت', category: 'wealth', descriptionAr: 'يمتلك ثروة ممتازة مع دمج كلي أقل من 10M' },
  { id: 'wl_gold_baron', labelAr: 'بارون الذهب والعملات', category: 'wealth', descriptionAr: 'سيطرة مالية مطلقة على التصنيف' },
  { id: 'wl_treasury_lord', labelAr: 'سيد الخزائن الكبرى', category: 'wealth', descriptionAr: 'أرصدة ضخمة تدعم التحالف' },
  { id: 'wl_silver_merchant', labelAr: 'تاجر الفضة والسيولة', category: 'wealth', descriptionAr: 'سيولة نقدية ممتازة دوماً' },
  { id: 'wl_silent_investor', labelAr: 'المستثمر الصامت', category: 'wealth', descriptionAr: 'يبني ثروته بهدوء وثبات' },
  { id: 'wl_market_whale', labelAr: 'حوت السوق المالي', category: 'wealth', descriptionAr: 'يتحكم بسيولة الصفقات الكبرى' },
  { id: 'wl_apex_wealth', labelAr: 'قمة الثروة النقدية', category: 'wealth', descriptionAr: 'أعلى رصيد عملات مسجل' },
  { id: 'wl_iron_safe', labelAr: 'صاحب الخزنة الحديدية', category: 'wealth', descriptionAr: 'أمن مالي متكامل' },
  { id: 'wl_reserve_boss', labelAr: 'مدير الاحتياطي المالي', category: 'wealth', descriptionAr: 'مخزون عملات ضخم للطوارئ' },
  { id: 'wl_gold_hand_wealth', labelAr: 'صاحب الأيدي الذهبية المالية', category: 'wealth', descriptionAr: 'أرباح متصاعدة بلا توقف' },
  { id: 'wl_vault_king', labelAr: 'ملك الخزائن الوطنية', category: 'wealth', descriptionAr: 'ثروة تضاهي ميزانيات الدول' },
  { id: 'wl_ultimate_tycoon_wealth', labelAr: 'القطب المالي المطلق', category: 'wealth', descriptionAr: 'أقصى درجات الثراء التجاري' },
  { id: 'wl_supreme_treasurer', labelAr: 'خازن المال الأعظم', category: 'wealth', descriptionAr: 'مرجعية الثروة في التحالف' },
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

  // Low-Damage rule: Level >= 24 AND total career damage < 10M (strictly based on Total, not weekly)
  // Veteran high-damage players (e.g. Lv.47 with 98.32M total) MUST NEVER receive this!
  if (lv >= 24 && t < 10_000_000) {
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
  return Boolean(
    rule.targetUsername?.trim() ||
      typeof rule.minLevel === 'number' ||
      typeof rule.maxWeeklyDamage === 'number' ||
      typeof rule.minWealth === 'number'
  );
}

/**
 * Evaluates a citizen's rarity tier, assigned Arabic titles from the 350 catalog,
 * and enforces weekly Monday reset tracking.
 */
export function evaluatePlayerTitles(
  citizen: CitizenSnapshot,
  customRules: CustomRoleRule[] = []
): EvaluatedPlayerTitles {
  const key = (citizen.username || '').trim().toLowerCase();
  const weeklyResetKey = getWeeklyMondayResetKey();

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
      weeklyResetKey,
    };
  }

  const rarityInfo = determineRarityTier(citizen);
  const ranked = scoreCandidateTitles(citizen);
  const totalCareerDamage = citizen.totalDamage || 0;
  const isLowDmgCandidate =
    (citizen.level || 0) >= 24 &&
    totalCareerDamage < 10_000_000;
  const mandatoryLowDmg = isLowDmgCandidate ? ranked.find((t) => t.id === 'low_dmg_24') : undefined;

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
      weeklyResetKey,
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
      weeklyResetKey,
    };
  }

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
    weeklyResetKey,
  };
}
