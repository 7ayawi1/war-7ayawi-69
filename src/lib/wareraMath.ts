import type {
  BuildInput,
  BuildMetricsRange,
  BuildRecommendation,
  OptimizerResult,
  PillReadinessStats,
  PlaystyleMode,
  RoleBreakdown,
  SkillDefinition,
  SkillKey,
} from '../types/warera';

export const SKILL_DEFINITIONS: Record<SkillKey, SkillDefinition> = {
  attack: {
    key: 'attack',
    labelAr: 'الهجوم (Attack)',
    category: 'combat',
    baseValue: 100,
    stepValue: 25,
    unit: 'دمج',
    maxLevel: 10,
  },
  criticalChance: {
    key: 'criticalChance',
    labelAr: 'نسبة الضربة الحرجة (Crit Chance)',
    category: 'combat',
    baseValue: 10,
    stepValue: 5,
    unit: '%',
    maxLevel: 10,
  },
  criticalDamages: {
    key: 'criticalDamages',
    labelAr: 'ضرر الضربة الحرجة (Crit Damage)',
    category: 'combat',
    baseValue: 100,
    stepValue: 20,
    unit: '%',
    maxLevel: 10,
  },
  precision: {
    key: 'precision',
    labelAr: 'الدقة (Precision)',
    category: 'combat',
    baseValue: 50,
    stepValue: 5,
    unit: '%',
    maxLevel: 10,
  },
  health: {
    key: 'health',
    labelAr: 'الصحة (Health)',
    category: 'survival',
    baseValue: 100,
    stepValue: 10,
    unit: 'HP',
    maxLevel: 10,
  },
  hunger: {
    key: 'hunger',
    labelAr: 'الجوع / سعة الأكل والكبسولات (Hunger)',
    category: 'survival',
    baseValue: 4,
    stepValue: 1,
    unit: 'نقطة',
    maxLevel: 10,
  },
  energy: {
    key: 'energy',
    labelAr: 'الطاقة (Energy)',
    category: 'survival',
    baseValue: 100,
    stepValue: 10,
    unit: 'طاقة',
    maxLevel: 10,
  },
  armor: {
    key: 'armor',
    labelAr: 'الدرع (Armor)',
    category: 'combat',
    baseValue: 0,
    stepValue: 6,
    unit: '%',
    maxLevel: 10,
  },
  dodge: {
    key: 'dodge',
    labelAr: 'المراوغة (Dodge)',
    category: 'combat',
    baseValue: 0,
    stepValue: 4,
    unit: '%',
    maxLevel: 10,
  },
  companies: {
    key: 'companies',
    labelAr: 'عدد الشركات (Companies)',
    category: 'economy',
    baseValue: 2,
    stepValue: 1,
    unit: 'شركة',
    maxLevel: 10,
  },
  production: {
    key: 'production',
    labelAr: 'الإنتاجية (Production)',
    category: 'economy',
    baseValue: 30,
    stepValue: 3,
    unit: 'PP',
    maxLevel: 10,
  },
  management: {
    key: 'management',
    labelAr: 'الإدارة والعمال (Management)',
    category: 'economy',
    baseValue: 1,
    stepValue: 1,
    unit: 'عامل',
    maxLevel: 10,
  },
  lootChance: {
    key: 'lootChance',
    labelAr: 'فرصة الغنائم (Loot Chance)',
    category: 'loot',
    baseValue: 5,
    stepValue: 2,
    unit: '%',
    maxLevel: 10,
  },
};

export const ALL_SKILL_KEYS: SkillKey[] = Object.keys(SKILL_DEFINITIONS) as SkillKey[];

export function createEmptySkillLevels(): Record<SkillKey, number> {
  return {
    energy: 0,
    health: 0,
    hunger: 0,
    attack: 0,
    criticalChance: 0,
    criticalDamages: 0,
    precision: 0,
    armor: 0,
    dodge: 0,
    companies: 0,
    production: 0,
    management: 0,
    lootChance: 0,
  };
}

/**
 * WarEra triangular cost per skill: level L costs L*(L+1)/2 cumulative skill points.
 */
export const MAX_REGULAR_LEVEL_FOR_SP = 50;
export const MAX_REGULAR_SP = 200;
export const MAX_MASTERY_PER_SKILL = 5;

export function getSkillTotalCost(level: number): number {
  const clamped = Math.max(0, Math.min(10, Math.floor(level)));
  return (clamped * (clamped + 1)) / 2;
}

export function getSkillStepCost(currentLevel: number): number {
  if (currentLevel >= 10) return Infinity;
  return Math.max(1, Math.floor(currentLevel) + 1);
}

export function getTotalSpentSkillPoints(skills: Partial<Record<SkillKey, number>>): number {
  return ALL_SKILL_KEYS.reduce((sum, key) => sum + getSkillTotalCost(skills[key] ?? 0), 0);
}

/**
 * WarEra Mastery Points (MP):
 * - Levels 1..50 grant 4 regular Skill Points (SP) per level (max 200 SP).
 * - Above Level 50 (e.g. Lv.51..70), each level grants 1 Mastery Point (MP).
 * - Mastery rank M on a single skill costs 2^(M-1) per step (1, 2, 4, 8, 16 MP),
 *   totaling (2^M - 1) cumulative MP (1, 3, 7, 15, 31).
 */
export function getMasteryStepCost(currentMasteryLevel: number): number {
  const cur = Math.max(0, Math.floor(currentMasteryLevel));
  if (cur >= MAX_MASTERY_PER_SKILL) return Infinity;
  return 2 ** cur;
}

export function getMasteryTotalCost(masteryLevel: number): number {
  const clamped = Math.max(0, Math.min(MAX_MASTERY_PER_SKILL, Math.floor(masteryLevel)));
  return 2 ** clamped - 1;
}

export function getTotalSpentMasteryPoints(masterySkills: Partial<Record<SkillKey, number>>): number {
  return ALL_SKILL_KEYS.reduce((sum, key) => sum + getMasteryTotalCost(masterySkills[key] ?? 0), 0);
}

export function combineSkillAndMasteryLevels(
  skills: Partial<Record<SkillKey, number>>,
  masterySkills: Partial<Record<SkillKey, number>>
): Record<SkillKey, number> {
  const combined = createEmptySkillLevels();
  for (const key of ALL_SKILL_KEYS) {
    combined[key] = Math.max(0, (skills[key] ?? 0) + (masterySkills[key] ?? 0));
  }
  return combined;
}

export function getSkillStatValue(key: SkillKey, effectiveLevel: number): number {
  const def = SKILL_DEFINITIONS[key];
  const maxAllowed = def.maxLevel + MAX_MASTERY_PER_SKILL;
  const clamped = Math.max(0, Math.min(maxAllowed, Math.floor(effectiveLevel)));
  return def.baseValue + clamped * def.stepValue;
}

export function getAvailableSkillPointsForLevel(playerLevel: number, bonusSkillPoints = 0): number {
  const lvl = Math.max(1, Math.floor(playerLevel));
  const bonus = Math.max(0, Math.floor(bonusSkillPoints));
  return Math.min(MAX_REGULAR_LEVEL_FOR_SP, lvl) * 4 + bonus;
}

export function getAvailableMasteryPointsForLevel(playerLevel: number): number {
  const lvl = Math.max(1, Math.floor(playerLevel));
  return Math.max(0, lvl - MAX_REGULAR_LEVEL_FOR_SP);
}

export function classifyCitizenPlaystyle(skills: Partial<Record<SkillKey, number>>): PlaystyleMode {
  const warCost =
    getSkillTotalCost(skills.attack ?? 0) +
    getSkillTotalCost(skills.criticalChance ?? 0) +
    getSkillTotalCost(skills.criticalDamages ?? 0) +
    getSkillTotalCost(skills.precision ?? 0) +
    getSkillTotalCost(skills.armor ?? 0) +
    getSkillTotalCost(skills.dodge ?? 0);

  const ecoCost =
    getSkillTotalCost(skills.companies ?? 0) +
    getSkillTotalCost(skills.production ?? 0) +
    getSkillTotalCost(skills.management ?? 0);

  const lootLevel = skills.lootChance ?? 0;
  const lootCost = getSkillTotalCost(lootLevel);
  const total = warCost + ecoCost + lootCost + getSkillTotalCost(skills.health ?? 0) + getSkillTotalCost(skills.hunger ?? 0);

  if (total === 0) return 'hybrid';
  if (lootLevel >= 5 && lootCost >= total * 0.25) return 'looter';
  if (ecoCost >= warCost * 1.45 && ecoCost >= 6) return 'eco';
  if (warCost >= ecoCost * 1.45 && warCost >= 6) return 'war';
  return 'hybrid';
}

export function analyzePillReadiness(params: {
  buffsPercent?: number;
  debuffsPercent?: number;
  hasActiveExpirationBuff?: boolean;
  hungerCurrent?: number;
  hungerMax?: number;
  energyCurrent?: number;
  energyMax?: number;
}): { isPilled: boolean; hasDebuff: boolean; isPillReady: boolean } {
  const buffs = params.buffsPercent ?? 0;
  const debuffs = params.debuffsPercent ?? 0;
  const isPilled = buffs > 0 || Boolean(params.hasActiveExpirationBuff);
  const hasDebuff = debuffs < 0;

  const hungerMax = Math.max(1, params.hungerMax ?? 4);
  const hungerRatio = (params.hungerCurrent ?? 0) / hungerMax;
  const energyMax = Math.max(1, params.energyMax ?? 100);
  const energyRatio = (params.energyCurrent ?? 0) / energyMax;

  const isPillReady = !isPilled && !hasDebuff && hungerRatio >= 0.4 && energyRatio >= 0.25;
  return { isPilled, hasDebuff, isPillReady };
}

export function calculateBuildMetrics(
  skills: Record<SkillKey, number>,
  input: Pick<BuildInput, 'companiesOwned' | 'workersCount' | 'pillUsage' | 'depositBonusPercent' | 'weaponPower' | 'ammoBonusPercent'>
): BuildMetricsRange {
  const attack = getSkillStatValue('attack', skills.attack) + (input.weaponPower ?? 75);
  const critChance = Math.min(100, getSkillStatValue('criticalChance', skills.criticalChance)) / 100;
  const critMult = 1 + getSkillStatValue('criticalDamages', skills.criticalDamages) / 100;
  const precision = Math.min(100, getSkillStatValue('precision', skills.precision)) / 100;
  const ammoMult = 1 + (input.ammoBonusPercent ?? 10) / 100;
  const pillDamageBoost =
    input.pillUsage === 'heavy' ? 1.35 : input.pillUsage === 'standard' ? 1.2 : 1.0;

  const expectedHitMultiplier = precision * (1 - critChance + critChance * critMult);
  const baseHit = attack * ammoMult * pillDamageBoost;
  const damagePerHitMin = Math.round(baseHit * precision * 0.9);
  const damagePerHitMax = Math.round(baseHit * expectedHitMultiplier * 1.15);

  const maxHealth = getSkillStatValue('health', skills.health);
  const maxHunger = getSkillStatValue('hunger', skills.hunger);
  const maxEnergy = getSkillStatValue('energy', skills.energy);
  const lootChancePercent = getSkillStatValue('lootChance', skills.lootChance);

  // Daily combat cycles depend on natural regen (10% hourly) + hunger food/pill capacity
  const baseDailyHits = Math.round((maxHealth / 10) * 1.4 + maxHunger * 3.2 + (maxEnergy / 100) * 6);
  const pillCyclesPerDay =
    input.pillUsage === 'none'
      ? 0
      : Math.max(1, Math.floor((maxHunger * 1.6) / (input.pillUsage === 'heavy' ? 3 : 2)));

  const dailyDamageMin = Math.round(damagePerHitMin * baseDailyHits * 0.85);
  const dailyDamageMax = Math.round(damagePerHitMax * baseDailyHits * 1.18);

  const maxCompanies = getSkillStatValue('companies', skills.companies);
  const maxManagedWorkers = getSkillStatValue('management', skills.management);
  const effectiveCompanies = Math.min(Math.max(0, input.companiesOwned), maxCompanies);
  const effectiveWorkers = Math.min(Math.max(0, input.workersCount), maxManagedWorkers);

  const prodPerAction = getSkillStatValue('production', skills.production);
  const depositMult = 1 + Math.max(0, input.depositBonusPercent) / 100;
  // Energy regen ~ 2.4x maxEnergy per day -> work actions + worker output
  const selfDailyActions = Math.round((maxEnergy * 2.4) / 10);
  const selfDailyPP = selfDailyActions * prodPerAction * 0.55;
  const companyBasePP = effectiveCompanies * 95 * depositMult;
  const workerPP = effectiveWorkers * 68 * (1 + skills.management * 0.04) * depositMult;

  const totalPP = selfDailyPP + companyBasePP + workerPP;
  const dailyProductionMin = Math.round(totalPP * 0.88);
  const dailyProductionMax = Math.round(totalPP * 1.14);

  // Estimated daily net profit range (currency units vary by market prices)
  const estimatedDailyProfitMin = Math.round(dailyProductionMin * 0.14);
  const estimatedDailyProfitMax = Math.round(dailyProductionMax * 0.24);

  return {
    damagePerHitMin,
    damagePerHitMax,
    dailyDamageMin,
    dailyDamageMax,
    dailyProductionMin,
    dailyProductionMax,
    estimatedDailyProfitMin,
    estimatedDailyProfitMax,
    lootChancePercent,
    maxCompanies,
    maxManagedWorkers,
    maxHunger,
    maxHealth,
    maxEnergy,
    pillCyclesPerDay,
  };
}

function allocateWithWeights(
  totalPoints: number,
  weights: Partial<Record<SkillKey, number>>,
  minimums: Partial<Record<SkillKey, number>> = {}
): Record<SkillKey, number> {
  const skills = createEmptySkillLevels();
  let budget = Math.max(0, totalPoints);

  // First satisfy minimum requirements cleanly (if budget allows)
  const minEntries = Object.entries(minimums) as [SkillKey, number][];
  for (const [key, target] of minEntries) {
    const cappedTarget = Math.max(0, Math.min(10, target));
    while (skills[key] < cappedTarget) {
      const cost = getSkillStepCost(skills[key]);
      if (cost <= budget) {
        skills[key] += 1;
        budget -= cost;
      } else {
        break;
      }
    }
  }

  // Greedy marginal value per skill point
  while (budget > 0) {
    let bestSkill: SkillKey | null = null;
    let bestScore = -1;

    for (const key of ALL_SKILL_KEYS) {
      const level = skills[key];
      const weight = weights[key] ?? 0;
      if (weight <= 0 || level >= 10) continue;
      const cost = getSkillStepCost(level);
      if (cost > budget) continue;

      const score = weight / cost;
      if (score > bestScore) {
        bestScore = score;
        bestSkill = key;
      }
    }

    if (!bestSkill) break;
    budget -= getSkillStepCost(skills[bestSkill]);
    skills[bestSkill] += 1;
  }

  return skills;
}

function allocateMasteryWithWeights(
  totalMasteryPoints: number,
  regularSkills: Record<SkillKey, number>,
  weights: Partial<Record<SkillKey, number>>
): Record<SkillKey, number> {
  const mastery = createEmptySkillLevels();
  let budget = Math.max(0, Math.floor(totalMasteryPoints));

  while (budget > 0) {
    let bestSkill: SkillKey | null = null;
    let bestScore = -1;

    for (const key of ALL_SKILL_KEYS) {
      const mLvl = mastery[key];
      const weight = weights[key] ?? 0;
      if (weight <= 0 || mLvl >= MAX_MASTERY_PER_SKILL) continue;

      const nextEffective = regularSkills[key] + mLvl + 1;
      // Avoid wasting Mastery on percentage skills already capped at 100%
      if (key === 'precision' && getSkillStatValue('precision', regularSkills[key] + mLvl) >= 100) {
        continue;
      }
      if (key === 'criticalChance' && getSkillStatValue('criticalChance', regularSkills[key] + mLvl) >= 100) {
        continue;
      }
      if (nextEffective > SKILL_DEFINITIONS[key].maxLevel + MAX_MASTERY_PER_SKILL) continue;

      const cost = getMasteryStepCost(mLvl);
      if (cost > budget) continue;

      const score = weight / cost;
      if (score > bestScore) {
        bestScore = score;
        bestSkill = key;
      }
    }

    if (!bestSkill) break;
    budget -= getMasteryStepCost(mastery[bestSkill]);
    mastery[bestSkill] += 1;
  }

  return mastery;
}

function buildPresetForMode(
  mode: PlaystyleMode,
  input: BuildInput,
  totalPoints: number,
  totalMasteryPoints: number
): BuildRecommendation {
  const neededCompanyLevel = Math.max(0, Math.min(10, input.companiesOwned - 2));
  const neededMgmtLevel = Math.max(0, Math.min(10, input.workersCount - 1));
  const pillHungerFloor = input.pillUsage === 'heavy' ? 5 : input.pillUsage === 'standard' ? 3 : 1;

  let weights: Partial<Record<SkillKey, number>> = {};
  let minimums: Partial<Record<SkillKey, number>> = {};
  let nameAr = '';
  const reasons: string[] = [];
  const pros: string[] = [];
  const tradeoffs: string[] = [];

  if (mode === 'war') {
    nameAr = 'البناء الحربي القتالي (War Build)';
    minimums = {
      hunger: Math.min(pillHungerFloor, Math.floor(totalPoints / 12)),
    };
    weights = {
      attack: 100,
      criticalChance: 88,
      criticalDamages: 82,
      precision: 78,
      hunger: input.pillUsage === 'none' ? 28 : 66,
      health: 58,
      armor: 44,
      dodge: 36,
      energy: 25,
      lootChance: 15,
    };
    reasons.push(
      'تم إعطاء الأولوية القصوى للهجوم (Attack) والضربة الحرجة والدقة لمضاعفة ضرر الضربة الواحدة في الجبهات.',
      input.pillUsage === 'none'
        ? 'تم إبقاء الجوع بمستوى منخفض لعدم اعتمادك على الكبسولات حالياً، وتوجيه النقاط للضرر المباشر.'
        : `تم رفع مهارة الجوع (Hunger) لدعم استخدام الكبسولات (${input.pillUsage === 'heavy' ? 'مكثف' : 'قياسي'}) والأكل دون انقطاع.`
    );
    pros.push('أعلى معدل ضرر يومي وأسبوعي في المعارك والحروب الحاسمة', 'كفاءة ممتازة مع الذخيرة والكبسولات في الجبهات');
    tradeoffs.push('قدرة محدودة على توسيع الشركات أو إدارة عمال إضافيين', 'يعتمد على تمويل خارجي أو أرباح سابقة لشراء الطعام والعتاد');
  } else if (mode === 'eco') {
    nameAr = 'البناء الاقتصادي الإنتاجي (Eco Build)';
    minimums = {
      companies: Math.min(neededCompanyLevel, 6),
      management: Math.min(neededMgmtLevel, 6),
    };
    weights = {
      companies: 105,
      management: 98,
      production: 94,
      energy: 64,
      hunger: 20,
      attack: 14,
      lootChance: 10,
    };
    reasons.push(
      `تم تخصيص نقاط الشركات (${input.companiesOwned} شركة) والإدارة (${input.workersCount} عامل) لتغطية طاقتك التشغيلية دون هدر.`,
      'تم التركيز على الإنتاجية (Production) والطاقة لرفع نقاط الإنتاج (PP) اليومية وتعظيم هامش الربح مع مكافأة المورد.'
    );
    pros.push('توليد دخل يومي مستقر ومستمر لتمويل العتاد والكبسولات لاحقاً', 'استغلال كامل لسعة الشركات والعمال لديك');
    tradeoffs.push('ضرر قتالي منخفض في الحروب المباشرة مقارنة بالبناء الحربي', 'تأثير أقل في تصنيفات الدمج الأسبوعي');
  } else if (mode === 'looter') {
    nameAr = 'بناء الغنائم والصناديق (Looter Build)';
    minimums = {
      lootChance: Math.min(8, Math.max(3, Math.floor(totalPoints / 10))),
      hunger: Math.min(4, Math.floor(totalPoints / 14)),
    };
    weights = {
      lootChance: 112,
      energy: 78,
      health: 70,
      hunger: 66,
      attack: 62,
      precision: 52,
      criticalChance: 44,
      dodge: 32,
    };
    reasons.push(
      'تم رفع فرصة الغنائم (Loot Chance) إلى أعلى حد ممكن لزيادة سقوط الصناديق (Cases) من كل ضربة.',
      'تم موازنة الطاقة والصحة والجوع لزيادة عدد الضربات اليومية لأن سقوط الغنائم يرتبط بعدد الهجمات.'
    );
    pros.push('أعلى عائد من الصناديق والمكافآت الميدانية أثناء القتال', 'توازن جيد بين البقاء في المعركة وتحقيق ضرر مقبول');
    tradeoffs.push('الضرر لكل ضربة أقل من البناء الحربي الخالص', 'لا يركز على امتلاك شركات أو إدارة عمال كبار');
  } else {
    nameAr = 'البناء الهجين المتوازن (Hybrid War + Eco)';
    minimums = {
      companies: Math.min(neededCompanyLevel, 4),
      management: Math.min(neededMgmtLevel, 4),
      hunger: Math.min(3, Math.floor(totalPoints / 15)),
    };
    weights = {
      attack: 84,
      companies: input.companiesOwned > 2 ? 82 : 52,
      production: 76,
      management: input.workersCount > 1 ? 74 : 45,
      criticalChance: 68,
      precision: 64,
      criticalDamages: 58,
      hunger: 52,
      health: 48,
      energy: 44,
      lootChance: 28,
    };
    reasons.push(
      'تم حفظ حد أدنى كافٍ للشركات والإدارة لتغطية عمالك الحاليين دون تعطيل دخلك اليومي.',
      'توجيه النقاط المتبقية نحو الهجوم والدقة والحرجة لتقديم مساهمة فعالة في جبهات العراق والتحالف.'
    );
    pros.push('يمول نفسه جزئياً عبر الشركات مع الحفاظ على حضور قتالي جيد', 'مرونة عالية بين أيام السلم والحرب');
    tradeoffs.push('لا يصل لأقصى سقف ضرر حربي ولا لأقصى إنتاج اقتصادي منفرد');
  }

  const skills = allocateWithWeights(totalPoints, weights, minimums);
  const masterySkills = allocateMasteryWithWeights(totalMasteryPoints, skills, weights);
  const effectiveSkills = combineSkillAndMasteryLevels(skills, masterySkills);
  const spentPoints = getTotalSpentSkillPoints(skills);
  const spentMasteryPoints = getTotalSpentMasteryPoints(masterySkills);
  const metrics = calculateBuildMetrics(effectiveSkills, input);

  if (totalMasteryPoints > 0) {
    reasons.push(
      `تم توزيع ${spentMasteryPoints} من أصل ${totalMasteryPoints} نقطة ماستر (★ MP) على المهارات الأعلى تأثيراً بنظام التدرج المضاعف (1 ثم 2 ثم 4 ثم 8).`
    );
  }

  return {
    nameAr,
    playstyle: mode,
    skills,
    masterySkills,
    spentPoints,
    totalPoints,
    remainingPoints: Math.max(0, totalPoints - spentPoints),
    spentMasteryPoints,
    totalMasteryPoints,
    remainingMasteryPoints: Math.max(0, totalMasteryPoints - spentMasteryPoints),
    reasons,
    pros,
    tradeoffs,
    metrics,
  };
}

export function optimizeBuild(input: BuildInput): OptimizerResult {
  const totalPoints = getAvailableSkillPointsForLevel(input.level, input.bonusSkillPoints ?? 0);
  const totalMasteryPoints = getAvailableMasteryPointsForLevel(input.level);
  const recommended = buildPresetForMode(input.playstyle, input, totalPoints, totalMasteryPoints);
  const altMode: PlaystyleMode =
    input.playstyle === 'war'
      ? 'hybrid'
      : input.playstyle === 'eco'
        ? 'hybrid'
        : input.playstyle === 'looter'
          ? 'war'
          : 'war';
  const alternative = buildPresetForMode(altMode, input, totalPoints, totalMasteryPoints);

  const cappedBaseLvl = Math.min(MAX_REGULAR_LEVEL_FOR_SP, Math.max(1, Math.floor(input.level)));
  const baseSp = cappedBaseLvl * 4;
  const assumptions = [
    `نقاط المهارات الأساسية (SP) تُمنح بمعدل 4 نقاط لكل مستوى حتى المستوى 50 كحد أقصى (${cappedBaseLvl} × 4 = ${baseSp} نقطة من أصل 200)${input.bonusSkillPoints ? ` + ${input.bonusSkillPoints} نقطة إضافية` : ''}.`,
    `فوق المستوى 50 (حتى المستوى 70): تحصل على نقطة ماستر (★ MP) واحدة عن كل مستوى إضافي (مستواك الحالي يمنحك ${totalMasteryPoints} نقطة ماستر).`,
    'تكلفة ترقية المهارة الأساسية تصاعدية (1، 2، 3 ... حتى 10 بمجموع 55)، بينما ترقية الماستر (★) على نفس المهارة تتضاعف: الخطوة الأولى 1 MP، الثانية 2 MP (مجموع 3)، الثالثة 4 MP (مجموع 7)، الرابعة 8 MP (مجموع 15) وتضيف +1 مستوى فوق المهارة.',
    'تقديرات الدمج والإنتاج تُعرض كنطاقات (الحد الأدنى - الحد الأقصى) لأن الأسعار السوقية ومستوى العتاد تتغير باستمرار.',
  ];

  return { recommended, alternative, assumptions };
}

export function summarizeRoleBreakdown(playstyles: PlaystyleMode[]): RoleBreakdown {
  const out: RoleBreakdown = { war: 0, eco: 0, looter: 0, hybrid: 0, sampleSize: playstyles.length };
  for (const p of playstyles) {
    out[p] += 1;
  }
  return out;
}

export function summarizePillReadiness(
  items: Array<{ isPilled: boolean; hasDebuff: boolean; isPillReady: boolean }>
): PillReadinessStats {
  const out: PillReadinessStats = {
    pilledCount: 0,
    debuffedCount: 0,
    readyToPillCount: 0,
    cooldownOrLowBarCount: 0,
    sampleSize: items.length,
  };
  for (const item of items) {
    if (item.isPilled) out.pilledCount += 1;
    if (item.hasDebuff) out.debuffedCount += 1;
    if (item.isPillReady) out.readyToPillCount += 1;
    else if (!item.isPilled && !item.hasDebuff) out.cooldownOrLowBarCount += 1;
  }
  return out;
}
