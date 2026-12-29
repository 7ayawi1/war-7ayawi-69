// Pure math engines inspired by Toolagen (Edging/AFK Calculator)
// and Warera Intel (Combat Expense & Potential Damage Estimator).

export interface EdgingInput {
  healthCurrent: number;
  healthMax: number;
  hungerCurrent: number;
  hungerMax: number;
  energyCurrent: number;
  energyMax: number;
  afkHours: number;
  regenPerHourPercent: number; // default ~10% per hour (1 full bar in ~10h)
  hpPerHit: number; // usually 10 HP
  energyPerWork: number; // usually 10 Energy
  foodHealPercent: number; // 10 bread, 15 steak, 20 fish
  pillActiveHoursRemaining: number; // 0 if not pilled
  debuffHoursRemaining: number; // 0 if no debuff
}

export interface EdgingResult {
  hpRegenDuringAfk: number;
  energyRegenDuringAfk: number;
  hungerRegenDuringAfk: number;
  hpOverflow: number;
  energyOverflow: number;
  hungerOverflow: number;
  recommendedPreAfkHits: number;
  recommendedPreAfkWorks: number;
  foodUnitsRecommendedBeforeAfk: number;
  projectedHpOnReturn: number;
  projectedEnergyOnReturn: number;
  projectedHungerOnReturn: number;
  hoursUntilFullHp: number;
  hoursUntilFullEnergy: number;
  pillStatusLabelAr: string;
  pillAlignmentAdviceAr: string;
  hasOverflowRisk: boolean;
}

export function calculateEdgingPlan(input: EdgingInput): EdgingResult {
  const afkHours = Math.max(0.5, Math.min(24, Number(input.afkHours) || 8));
  const regenRate = Math.max(1, Math.min(40, Number(input.regenPerHourPercent) || 10)) / 100;
  const healthMax = Math.max(10, Number(input.healthMax) || 100);
  const energyMax = Math.max(10, Number(input.energyMax) || 100);
  const hungerMax = Math.max(1, Number(input.hungerMax) || 5);
  const hpPerHit = Math.max(1, Number(input.hpPerHit) || 10);
  const energyPerWork = Math.max(1, Number(input.energyPerWork) || 10);
  const foodHealPercent = Math.max(5, Number(input.foodHealPercent) || 15);

  const hpCur = Math.max(0, Math.min(healthMax, Number(input.healthCurrent) || 0));
  const enCur = Math.max(0, Math.min(energyMax, Number(input.energyCurrent) || 0));
  const huCur = Math.max(0, Math.min(hungerMax, Number(input.hungerCurrent) || 0));

  const hpRegenDuringAfk = Math.round(healthMax * regenRate * afkHours);
  const energyRegenDuringAfk = Math.round(energyMax * regenRate * afkHours);
  const hungerRegenDuringAfk = Number((hungerMax * regenRate * afkHours).toFixed(1));

  // If player does nothing before AFK, how much regen is wasted above max?
  const hpOverflow = Math.max(0, Math.round(hpCur + hpRegenDuringAfk - healthMax));
  const energyOverflow = Math.max(0, Math.round(enCur + energyRegenDuringAfk - energyMax));
  const hungerOverflow = Number(Math.max(0, huCur + hungerRegenDuringAfk - hungerMax).toFixed(1));

  const pillRem = Math.max(0, Number(input.pillActiveHoursRemaining) || 0);
  const debuffRem = Math.max(0, Number(input.debuffHoursRemaining) || 0);

  // Safe spending before AFK so bars return close to 95-100% without wasting regen
  const idealPreAfkHp = Math.max(0, healthMax - hpRegenDuringAfk);
  const hpToSpend = Math.max(0, hpCur - idealPreAfkHp);
  const recommendedPreAfkHits = debuffRem > 0 ? 0 : Math.floor(hpToSpend / hpPerHit);

  const idealPreAfkEnergy = Math.max(0, energyMax - energyRegenDuringAfk);
  const energyToSpend = Math.max(0, enCur - idealPreAfkEnergy);
  const recommendedPreAfkWorks = Math.floor(energyToSpend / energyPerWork);

  const healPerFood = (healthMax * foodHealPercent) / 100;
  const maxFoodByHunger = Math.floor(huCur);
  const foodUnitsRecommendedBeforeAfk =
    recommendedPreAfkHits > 0 && hpCur < healthMax * 0.9 && healPerFood > 0
      ? Math.min(maxFoodByHunger, Math.ceil(Math.max(0, hungerOverflow) + 0))
      : Math.floor(hungerOverflow);

  const projectedHpOnReturn = Math.min(
    healthMax,
    Math.max(0, hpCur - recommendedPreAfkHits * hpPerHit) + hpRegenDuringAfk
  );
  const projectedEnergyOnReturn = Math.min(
    energyMax,
    Math.max(0, enCur - recommendedPreAfkWorks * energyPerWork) + energyRegenDuringAfk
  );
  const projectedHungerOnReturn = Number(
    Math.min(
      hungerMax,
      Math.max(0, huCur - foodUnitsRecommendedBeforeAfk) + hungerRegenDuringAfk
    ).toFixed(1)
  );

  const hoursUntilFullHp = Number(
    (Math.max(0, healthMax - hpCur) / Math.max(0.01, healthMax * regenRate)).toFixed(1)
  );
  const hoursUntilFullEnergy = Number(
    (Math.max(0, energyMax - enCur) / Math.max(0.01, energyMax * regenRate)).toFixed(1)
  );

  let pillStatusLabelAr = 'مستعد لتفعيل كبسولة (+60% دمج)';
  let pillAlignmentAdviceAr =
    'يمكنك تجهيز الجوع والطعام بالكامل ثم تناول الكبسولة فقط عند توفر جبهة حاسمة أو عقد مكافأة مرتفع.';

  if (pillRem > 0) {
    pillStatusLabelAr = `مكبسل حالياً (${pillRem.toFixed(1)} ساعة متبقية)`;
    if (afkHours >= pillRem) {
      pillAlignmentAdviceAr =
        'تحذير: ستنتهي الكبسولة أثناء غيابك! اصرف الضربات والغذاء قبل الخروج لاستغلال علاوة +60% بالكامل.';
    } else {
      pillAlignmentAdviceAr = `ستعود ولا يزال لديك ${(pillRem - afkHours).toFixed(1)} ساعة فعالة من الكبسولة، خطط لجولة ضرب ثانية بعد عودتك.`;
    }
  } else if (debuffRem > 0) {
    pillStatusLabelAr = `تأثير سلبي نشط (${debuffRem.toFixed(1)} ساعة متبقية)`;
    if (afkHours >= debuffRem) {
      pillAlignmentAdviceAr =
        'ممتاز: سينتهي التأثير السلبي قبل عودتك، اترك الصحة تتجدد خلال الغياب وابدأ الضرب نظيفاً.';
    } else {
      pillAlignmentAdviceAr = `عند عودتك سيبقى ${(debuffRem - afkHours).toFixed(1)} ساعة من التأثير السلبي — تجنب حرق الذخيرة الثقيلة حتى يزول.`;
    }
  }

  return {
    hpRegenDuringAfk,
    energyRegenDuringAfk,
    hungerRegenDuringAfk,
    hpOverflow,
    energyOverflow,
    hungerOverflow,
    recommendedPreAfkHits,
    recommendedPreAfkWorks,
    foodUnitsRecommendedBeforeAfk: Math.max(0, foodUnitsRecommendedBeforeAfk),
    projectedHpOnReturn,
    projectedEnergyOnReturn,
    projectedHungerOnReturn,
    hoursUntilFullHp,
    hoursUntilFullEnergy,
    pillStatusLabelAr,
    pillAlignmentAdviceAr,
    hasOverflowRisk: hpOverflow > 0 || energyOverflow > 0 || hungerOverflow > 0,
  };
}

export interface CombatCostInput {
  avgDamagePerHit: number;
  hitsCount: number;
  weaponPrice: number;
  weaponDurability: number;
  ammoUnitPrice: number;
  foodUnitPrice: number;
  hitsPerFood: number; // average hits sustained per food unit
  pillUnitPrice: number;
  pillsUsed: number;
  bountyPer1000Damage: number; // estimated market bounty/reward rate per 1k dmg
  muHqBonusPercent: number;
}

export interface CombatCostResult {
  totalDamage: number;
  weaponCostPerHit: number;
  ammoCostPerHit: number;
  foodCostPerHit: number;
  pillCostTotal: number;
  totalCost: number;
  costPerHit: number;
  costPer1kDamage: number;
  costPer1mDamage: number;
  estimatedBountyRevenue: number;
  netProfit: number;
  roiPercent: number;
  breakEvenBountyPer1k: number;
  potentialDamageWithPill: number;
  isProfitable: boolean;
}

export function calculateCombatCost(input: CombatCostInput): CombatCostResult {
  const hits = Math.max(1, Math.round(Number(input.hitsCount) || 1));
  const avgDmg = Math.max(1, Number(input.avgDamagePerHit) || 100);
  const hqMult = 1 + Math.max(0, Number(input.muHqBonusPercent) || 0) / 100;
  const effectiveDmgPerHit = avgDmg * hqMult;

  const totalDamage = Math.round(effectiveDmgPerHit * hits);
  const durability = Math.max(1, Number(input.weaponDurability) || 100);
  const weaponCostPerHit = Math.max(0, Number(input.weaponPrice) || 0) / durability;
  const ammoCostPerHit = Math.max(0, Number(input.ammoUnitPrice) || 0);
  const hitsPerFood = Math.max(0.5, Number(input.hitsPerFood) || 4);
  const foodCostPerHit = Math.max(0, Number(input.foodUnitPrice) || 0) / hitsPerFood;
  const pillCostTotal = Math.max(0, Number(input.pillUnitPrice) || 0) * Math.max(0, Number(input.pillsUsed) || 0);

  const consumablePerHit = weaponCostPerHit + ammoCostPerHit + foodCostPerHit;
  const totalCost = consumablePerHit * hits + pillCostTotal;
  const costPerHit = totalCost / hits;
  const costPer1kDamage = totalDamage > 0 ? (totalCost / totalDamage) * 1000 : 0;
  const costPer1mDamage = costPer1kDamage * 1000;

  const bountyRate = Math.max(0, Number(input.bountyPer1000Damage) || 0);
  const estimatedBountyRevenue = (totalDamage / 1000) * bountyRate;
  const netProfit = estimatedBountyRevenue - totalCost;
  const roiPercent = totalCost > 0 ? (netProfit / totalCost) * 100 : 0;

  // Potential damage if player uses a pill (+60%) assuming no debuff
  const potentialDamageWithPill = Math.round(totalDamage * 1.6);

  return {
    totalDamage,
    weaponCostPerHit: Number(weaponCostPerHit.toFixed(2)),
    ammoCostPerHit: Number(ammoCostPerHit.toFixed(2)),
    foodCostPerHit: Number(foodCostPerHit.toFixed(2)),
    pillCostTotal: Number(pillCostTotal.toFixed(2)),
    totalCost: Number(totalCost.toFixed(2)),
    costPerHit: Number(costPerHit.toFixed(2)),
    costPer1kDamage: Number(costPer1kDamage.toFixed(2)),
    costPer1mDamage: Number(costPer1mDamage.toFixed(0)),
    estimatedBountyRevenue: Number(estimatedBountyRevenue.toFixed(2)),
    netProfit: Number(netProfit.toFixed(2)),
    roiPercent: Number(roiPercent.toFixed(1)),
    breakEvenBountyPer1k: Number(costPer1kDamage.toFixed(2)),
    potentialDamageWithPill,
    isProfitable: netProfit >= 0,
  };
}
