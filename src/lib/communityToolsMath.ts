// Pure calculation engines powering War 7ayawi's 16 built-in Iraq & P.A.S.T.A. community tool sections.

export interface WeaponDuelInput {
  baseAttack: number;
  weaponPowerA: number;
  weaponPowerB: number;
  ammoBonusPercent: number;
  precisionPercent: number;
  critChancePercent: number;
  critDamagePercent: number;
  enemyArmorPercent: number;
  hqBonusPercent: number;
  isPilled: boolean;
  hasDebuff: boolean;
}

export interface WeaponDuelResult {
  effectiveArmorMitigationPct: number;
  avgHitA: number;
  avgHitB: number;
  total100HitsA: number;
  total100HitsB: number;
  winnerLabelAr: string;
  advantagePercent: number;
}

function softCapArmor(armorPct: number): number {
  const clamped = Math.max(0, Math.min(120, armorPct));
  if (clamped <= 50) return clamped;
  return 50 + (clamped - 50) * 0.45;
}

export function calculateWeaponDuel(input: WeaponDuelInput): WeaponDuelResult {
  const prec = Math.max(10, Math.min(100, input.precisionPercent)) / 100;
  const critC = Math.max(0, Math.min(100, input.critChancePercent)) / 100;
  const critD = Math.max(0, input.critDamagePercent) / 100;
  const ammoMult = 1 + Math.max(0, input.ammoBonusPercent) / 100;
  const hqMult = 1 + Math.max(0, input.hqBonusPercent) / 100;
  const pillMult = input.isPilled ? 1.6 : input.hasDebuff ? 0.8 : 1;
  const effArmor = softCapArmor(input.enemyArmorPercent);
  const armorFactor = Math.max(0.2, 1 - effArmor / 100);
  const critExpected = 1 + critC * critD;

  const avgHitA = Math.round(
    Math.max(1, input.baseAttack + input.weaponPowerA) * prec * critExpected * ammoMult * hqMult * pillMult * armorFactor
  );
  const avgHitB = Math.round(
    Math.max(1, input.baseAttack + input.weaponPowerB) * prec * critExpected * ammoMult * hqMult * pillMult * armorFactor
  );

  const total100HitsA = avgHitA * 100;
  const total100HitsB = avgHitB * 100;
  const advantagePercent =
    avgHitB > 0 ? Number((((avgHitA - avgHitB) / avgHitB) * 100).toFixed(1)) : 0;

  let winnerLabelAr = 'متعادل تقريباً';
  if (avgHitA > avgHitB) winnerLabelAr = 'السلاح الأول (أ) أقوى';
  else if (avgHitB > avgHitA) winnerLabelAr = 'السلاح الثاني (ب) أقوى';

  return {
    effectiveArmorMitigationPct: Number(effArmor.toFixed(1)),
    avgHitA,
    avgHitB,
    total100HitsA,
    total100HitsB,
    winnerLabelAr,
    advantagePercent,
  };
}

// Section 2: 24h Pill Cycle Comparison
export interface PillCycleResult {
  pilledHours: number;
  debuffHours: number;
  cleanHours: number;
  effectiveMultiplier24h: number;
  netGainVsNoPillPercent: number;
  verdictAr: string;
}

export function calculate24hPillCycle(hitsDuringPill: number, hitsDuringDebuff: number, hitsDuringClean: number): PillCycleResult {
  const p = Math.max(0, hitsDuringPill);
  const d = Math.max(0, hitsDuringDebuff);
  const c = Math.max(0, hitsDuringClean);
  const totalHits = Math.max(1, p + d + c);
  const damageWithPill = p * 1.6 + d * 0.8 + c * 1.0;
  const netGainVsNoPillPercent = Number((((damageWithPill - totalHits) / totalHits) * 100).toFixed(1));

  let verdictAr = 'مربح تكتيكياً — الكبسولة ترفع إجمالي ضررك اليومي بوضوح.';
  if (netGainVsNoPillPercent <= 0) {
    verdictAr = 'غير مجدٍ — أنت تضرب كثيراً أثناء التأثير السلبي! احصر الضرب داخل الـ 8 ساعات.';
  } else if (netGainVsNoPillPercent < 15) {
    verdictAr = 'هامش ضعيف — قلل ضربات فترة الديباف لتضاعف الاستفادة.';
  }

  return {
    pilledHours: 8,
    debuffHours: 15.5,
    cleanHours: 0.5,
    effectiveMultiplier24h: Number((damageWithPill / totalHits).toFixed(2)),
    netGainVsNoPillPercent,
    verdictAr,
  };
}

// Section 3: MU HQ & Dormitory Upgrade ROI
export interface MuUpgradeInput {
  memberCount: number;
  avgWeeklyDamagePerMember: number;
  currentHqLevel: number;
  targetHqLevel: number;
  currentDormLevel: number;
  targetDormLevel: number;
  targetTierThreshold: number;
  currentUnitWeeklyDamage: number;
}

export interface MuUpgradeResult {
  currentMaxMembers: number;
  targetMaxMembers: number;
  extraSlots: number;
  hqGainPercent: number;
  projectedWeeklyDamageFromHq: number;
  projectedWeeklyDamageWithFullDorm: number;
  gapBefore: number;
  gapAfter: number;
  playersNeededToPromote: number;
  willReachTargetTier: boolean;
}

export function calculateMuUpgradePlan(input: MuUpgradeInput): MuUpgradeResult {
  const members = Math.max(1, Math.round(input.memberCount));
  const avgDmg = Math.max(1, Math.round(input.avgWeeklyDamagePerMember));
  const curHq = Math.max(0, Math.round(input.currentHqLevel));
  const tgtHq = Math.max(curHq, Math.round(input.targetHqLevel));
  const curDorm = Math.max(1, Math.round(input.currentDormLevel));
  const tgtDorm = Math.max(curDorm, Math.round(input.targetDormLevel));

  const currentMaxMembers = 5 + curDorm * 4;
  const targetMaxMembers = 5 + tgtDorm * 4;
  const extraSlots = Math.max(0, targetMaxMembers - currentMaxMembers);

  const curMult = 1 + curHq * 0.05;
  const tgtMult = 1 + tgtHq * 0.05;
  const hqGainPercent = Number((((tgtMult - curMult) / curMult) * 100).toFixed(1));

  const projectedWeeklyDamageFromHq = Math.round(input.currentUnitWeeklyDamage * (tgtMult / curMult));
  const addedMemberDmg = Math.round(extraSlots * avgDmg * (tgtMult / curMult));
  const projectedWeeklyDamageWithFullDorm = projectedWeeklyDamageFromHq + addedMemberDmg;

  const gapBefore = Math.max(0, Math.round(input.targetTierThreshold - input.currentUnitWeeklyDamage));
  const gapAfter = Math.max(0, Math.round(input.targetTierThreshold - projectedWeeklyDamageWithFullDorm));
  const perMemberAtTgt = Math.max(1, Math.round(avgDmg * (tgtMult / curMult)));
  const playersNeededToPromote = gapBefore === 0 ? 0 : Math.ceil(gapBefore / perMemberAtTgt);

  return {
    currentMaxMembers,
    targetMaxMembers,
    extraSlots,
    hqGainPercent,
    projectedWeeklyDamageFromHq,
    projectedWeeklyDamageWithFullDorm,
    gapBefore,
    gapAfter,
    playersNeededToPromote,
    willReachTargetTier: projectedWeeklyDamageWithFullDorm >= input.targetTierThreshold,
  };
}

// Section 4: Coalition War Bill Splitter
export interface WarBillInput {
  targetDamage: number;
  costPer1mDamage: number;
  participatingNations: number;
  iraqSharePercent: number;
  expectedLootPool: number;
}

export interface WarBillResult {
  grossWarCost: number;
  netWarCost: number;
  iraqCostShare: number;
  alliesCostShare: number;
  costPerNationEqual: number;
  costCoveredByLootPct: number;
}

export function calculateCoalitionWarBill(input: WarBillInput): WarBillResult {
  const dmgM = Math.max(0, input.targetDamage) / 1_000_000;
  const grossWarCost = Math.round(dmgM * Math.max(0, input.costPer1mDamage));
  const netWarCost = Math.max(0, grossWarCost - Math.max(0, input.expectedLootPool));
  const nations = Math.max(1, Math.round(input.participatingNations));
  const iraqPct = Math.max(0, Math.min(100, input.iraqSharePercent)) / 100;
  const iraqCostShare = Math.round(netWarCost * iraqPct);
  const alliesCostShare = Math.max(0, netWarCost - iraqCostShare);
  const costPerNationEqual = Math.round(netWarCost / nations);
  const costCoveredByLootPct =
    grossWarCost > 0 ? Math.min(100, Number(((Math.max(0, input.expectedLootPool) / grossWarCost) * 100).toFixed(1))) : 0;

  return {
    grossWarCost,
    netWarCost,
    iraqCostShare,
    alliesCostShare,
    costPerNationEqual,
    costCoveredByLootPct,
  };
}

// Section 5: Coalition Potential Max Damage & Surge Calculator
export interface PotentialDamageInput {
  activePlayers: number;
  avgDailyDamage: number;
  readyToPillCount: number;
  pilledCount: number;
  debuffedCount: number;
  mobilizationRatePct: number;
}

export interface PotentialDamageResult {
  baselineDailyDamage: number;
  potentialMaxDailyDamage: number;
  mobilizedSurgeDamage: number;
  upliftPercent: number;
  estimatedActiveFighters: number;
}

export function calculatePotentialDamage(input: PotentialDamageInput): PotentialDamageResult {
  const active = Math.max(1, Math.round(input.activePlayers));
  const avg = Math.max(1, input.avgDailyDamage);
  const baselineDailyDamage = Math.round(active * avg);
  const sampleTotal = Math.max(1, input.readyToPillCount + input.pilledCount + input.debuffedCount);
  const readyShare = input.readyToPillCount / sampleTotal;
  const pilledShare = input.pilledCount / sampleTotal;
  const debuffedShare = input.debuffedCount / sampleTotal;
  const mobRate = Math.max(0, Math.min(100, input.mobilizationRatePct)) / 100;

  const mobilizedReady = Math.round(active * readyShare * mobRate);
  const alreadyPilled = Math.round(active * pilledShare);
  const debuffed = Math.round(active * debuffedShare);
  const cleanRest = Math.max(0, active - mobilizedReady - alreadyPilled - debuffed);

  const mobilizedSurgeDamage = Math.round(
    (mobilizedReady * 1.6 + alreadyPilled * 1.6 + debuffed * 0.8 + cleanRest * 1.0) * avg
  );
  const potentialMaxDailyDamage = Math.round(active * avg * 1.6);
  const upliftPercent =
    baselineDailyDamage > 0
      ? Number((((mobilizedSurgeDamage - baselineDailyDamage) / baselineDailyDamage) * 100).toFixed(1))
      : 0;

  return {
    baselineDailyDamage,
    potentialMaxDailyDamage,
    mobilizedSurgeDamage,
    upliftPercent,
    estimatedActiveFighters: mobilizedReady + alreadyPilled,
  };
}

// Section 6: Skill Reset (Respec) Payback
export function calculateRespecPayback(resetCost: number, currentDailyProfit: number, projectedDailyProfit: number) {
  const dailyGain = projectedDailyProfit - currentDailyProfit;
  if (dailyGain <= 0) {
    return { dailyGain, paybackDays: null as number | null, worthIt: false };
  }
  const paybackDays = Number((Math.max(0, resetCost) / dailyGain).toFixed(1));
  return { dailyGain, paybackDays, worthIt: paybackDays <= 21 };
}

// Section 7: Company Profit & Universal Hammer Priority
export interface CompanyInput {
  companiesOwned: number;
  workersPerCompany: number;
  baseOutputPerWorker: number;
  depositBonusPct: number;
  unitSellPrice: number;
  wagePerWorker: number;
  marketTaxPct: number;
  hammerUpgradeLevel: number;
}

export function calculateCompanyEconomics(input: CompanyInput) {
  const totalWorkers = Math.max(1, input.companiesOwned * input.workersPerCompany);
  const hammerMult = 1 + Math.max(0, input.hammerUpgradeLevel) * 0.05;
  const depositMult = 1 + Math.max(0, input.depositBonusPct) / 100;
  const dailyUnits = Number((totalWorkers * input.baseOutputPerWorker * depositMult * hammerMult).toFixed(1));
  const grossRevenue = dailyUnits * Math.max(0, input.unitSellPrice);
  const netRevenueAfterTax = grossRevenue * (1 - Math.max(0, Math.min(50, input.marketTaxPct)) / 100);
  const totalWages = totalWorkers * Math.max(0, input.wagePerWorker);
  const netDailyProfit = netRevenueAfterTax - totalWages;
  const profitPerWorker = netDailyProfit / totalWorkers;
  const hammerNextLevelDailyGain =
    (netRevenueAfterTax * 0.05) / Math.max(1, hammerMult);

  return {
    totalWorkers,
    dailyUnits,
    grossRevenue: Number(grossRevenue.toFixed(1)),
    netRevenueAfterTax: Number(netRevenueAfterTax.toFixed(1)),
    totalWages: Number(totalWages.toFixed(1)),
    netDailyProfit: Number(netDailyProfit.toFixed(1)),
    profitPerWorker: Number(profitPerWorker.toFixed(1)),
    hammerNextLevelDailyGain: Number(hammerNextLevelDailyGain.toFixed(1)),
  };
}

// Section 8: Market Spread & Bulk War Buy Calculator
export function calculateMarketSpread(highestBuy: number, lowestSell: number, marketTaxPct: number, bulkQty: number) {
  const spread = Math.max(0, lowestSell - highestBuy);
  const spreadPct = lowestSell > 0 ? Number(((spread / lowestSell) * 100).toFixed(2)) : 0;
  const netSellAfterTax = lowestSell * (1 - Math.max(0, Math.min(50, marketTaxPct)) / 100);
  const flipProfitPerUnit = Number((netSellAfterTax - highestBuy).toFixed(2));
  const bulkTotalCost = Number((lowestSell * Math.max(1, bulkQty) * (1 + Math.max(0, marketTaxPct) / 100)).toFixed(2));
  const bulkSaveVsInstant = Number((spread * Math.max(1, bulkQty)).toFixed(2));

  return {
    spread: Number(spread.toFixed(2)),
    spreadPct,
    flipProfitPerUnit,
    isFlipProfitable: flipProfitPerUnit > 0,
    bulkTotalCost,
    bulkSaveVsInstant,
  };
}

// Section 9: Case EV & Luck Percentile + Craft vs Buy
export function calculateCaseLuckAndEv(
  casesOpened: number,
  rareDropsObtained: number,
  officialRareChancePct: number,
  rareAvgValue: number,
  commonAvgValue: number,
  casePrice: number
) {
  const n = Math.max(1, Math.round(casesOpened));
  const p = Math.max(0.001, Math.min(0.999, officialRareChancePct / 100));
  const expectedRare = n * p;
  const stdDev = Math.sqrt(n * p * (1 - p));
  const zScore = stdDev > 0 ? (rareDropsObtained - expectedRare) / stdDev : 0;
  // Normal CDF approximation for luck percentile
  const erf = (x: number) => {
    const sign = x < 0 ? -1 : 1;
    const ax = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * ax);
    const y = 1 - (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t) * Math.exp(-ax * ax);
    return sign * y;
  };
  const luckPercentile = Math.round(Math.max(1, Math.min(99, 50 * (1 + erf(zScore / Math.SQRT2)))));
  const expectedValuePerCase = p * rareAvgValue + (1 - p) * commonAvgValue;
  const netEvPerCase = expectedValuePerCase - casePrice;

  const totalCost = n * casePrice;
  const expectedGrossReturn = n * expectedValuePerCase;
  const expectedNetProfit = expectedGrossReturn - totalCost;
  const rangeMargin = Math.max(Math.abs(expectedNetProfit) * 0.1, totalCost * 0.1);
  const rangeMin10Pct = expectedNetProfit - rangeMargin;
  const rangeMax10Pct = expectedNetProfit + rangeMargin;

  // Probability of ending in profit across N cases (Normal approximation of Binomial drops)
  const rareSpread = rareAvgValue - commonAvgValue;
  let winProbabilityPct = expectedNetProfit >= 0 ? 55 : 25;
  let breakEvenRareDrops = n;
  if (rareSpread > 0) {
    const exactBreakEven = (totalCost - n * commonAvgValue) / rareSpread;
    breakEvenRareDrops = Math.max(0, Math.ceil(exactBreakEven));
    if (stdDev > 0) {
      const zBreak = (exactBreakEven - 0.5 - expectedRare) / stdDev;
      const probLoss = 0.5 * (1 + erf(zBreak / Math.SQRT2));
      winProbabilityPct = Number(Math.max(0.5, Math.min(99.5, (1 - probLoss) * 100)).toFixed(1));
    } else {
      winProbabilityPct = expectedRare >= exactBreakEven ? 99 : 1;
    }
  }
  const lossProbabilityPct = Number(Math.max(0, 100 - winProbabilityPct).toFixed(1));

  return {
    expectedRare: Number(expectedRare.toFixed(2)),
    zScore: Number(zScore.toFixed(2)),
    luckPercentile,
    expectedValuePerCase: Number(expectedValuePerCase.toFixed(2)),
    netEvPerCase: Number(netEvPerCase.toFixed(2)),
    isPositiveEv: netEvPerCase >= 0,
    totalCost: Number(totalCost.toFixed(2)),
    expectedGrossReturn: Number(expectedGrossReturn.toFixed(2)),
    expectedNetProfit: Number(expectedNetProfit.toFixed(2)),
    rangeMin10Pct: Number(rangeMin10Pct.toFixed(2)),
    rangeMax10Pct: Number(rangeMax10Pct.toFixed(2)),
    breakEvenRareDrops,
    winProbabilityPct,
    lossProbabilityPct,
  };
}

export function calculateCraftVsBuy(
  rawMaterialCost: number,
  laborEnergyCost: number,
  marketItemPrice: number,
  marketTaxPct: number
) {
  const totalCraftCost = rawMaterialCost + laborEnergyCost;
  const sellProceeds = marketItemPrice * (1 - Math.max(0, Math.min(50, marketTaxPct)) / 100);
  const craftProfit = sellProceeds - totalCraftCost;
  const buySavings = totalCraftCost - marketItemPrice;

  let recommendationAr = 'اصنع — تكلفة التصنيع أقل من السوق وتحقق ربحاً صافياً.';
  if (craftProfit < 0 && totalCraftCost > marketItemPrice) {
    recommendationAr = 'اشترِ جاهزاً وبع المواد الخام — التصنيع حالياً خاسر مقارنة بالسوق.';
  } else if (craftProfit < 0) {
    recommendationAr = 'استخدمه شخصياً فقط — التصنيع أرخص من الشراء لكن بيعه بالسوق غير مربح بسبب الضريبة.';
  }

  return {
    totalCraftCost: Number(totalCraftCost.toFixed(2)),
    sellProceeds: Number(sellProceeds.toFixed(2)),
    craftProfit: Number(craftProfit.toFixed(2)),
    buySavings: Number(buySavings.toFixed(2)),
    recommendationAr,
  };
}

// Section 11: Government Tax & War Budget Runway
export function calculateTaxImpact(
  citizenWeeklyIncome: number,
  currentIncomeTaxPct: number,
  proposedIncomeTaxPct: number,
  activeCitizens: number
) {
  const curNet = citizenWeeklyIncome * (1 - currentIncomeTaxPct / 100);
  const propNet = citizenWeeklyIncome * (1 - proposedIncomeTaxPct / 100);
  const citizenDelta = propNet - curNet;
  const treasuryDeltaWeekly =
    activeCitizens * citizenWeeklyIncome * ((proposedIncomeTaxPct - currentIncomeTaxPct) / 100);

  return {
    currentNetWeekly: Number(curNet.toFixed(1)),
    proposedNetWeekly: Number(propNet.toFixed(1)),
    citizenDelta: Number(citizenDelta.toFixed(1)),
    treasuryDeltaWeekly: Math.round(treasuryDeltaWeekly),
  };
}

export function calculateBudgetRunway(treasuryAmount: number, dailyWarSpend: number, dailyTaxIncome: number) {
  const netDailyBurn = dailyWarSpend - dailyTaxIncome;
  if (netDailyBurn <= 0) {
    return { netDailyBurn: Math.round(netDailyBurn), runwayDays: null as number | null, sustainable: true };
  }
  const runwayDays = Number((Math.max(0, treasuryAmount) / netDailyBurn).toFixed(1));
  return { netDailyBurn: Math.round(netDailyBurn), runwayDays, sustainable: false };
}

// Section 12: Battle Outcome & Flip-Time Forecaster
export function forecastBattleOutcome(
  ourDamage: number,
  enemyDamage: number,
  ourDpm: number, // damage per minute
  enemyDpm: number,
  hoursRemaining: number
) {
  const minsRemaining = Math.max(0, hoursRemaining * 60);
  const projectedOurFinal = Math.round(ourDamage + Math.max(0, ourDpm) * minsRemaining);
  const projectedEnemyFinal = Math.round(enemyDamage + Math.max(0, enemyDpm) * minsRemaining);
  const lead = ourDamage - enemyDamage;
  const netRatePerMin = ourDpm - enemyDpm;

  let minutesToFlip: number | null = null;
  if (lead < 0 && netRatePerMin > 0) {
    minutesToFlip = Math.ceil(Math.abs(lead) / netRatePerMin);
  } else if (lead > 0 && netRatePerMin < 0) {
    minutesToFlip = Math.ceil(lead / Math.abs(netRatePerMin));
  }

  const ourWinChance = projectedOurFinal >= projectedEnemyFinal;
  const requiredExtraDpmToWin =
    projectedOurFinal < projectedEnemyFinal && minsRemaining > 0
      ? Math.ceil((projectedEnemyFinal - projectedOurFinal) / minsRemaining)
      : 0;

  return {
    projectedOurFinal,
    projectedEnemyFinal,
    ourWinChance,
    minutesToFlip,
    requiredExtraDpmToWin,
  };
}

// Section 14: Recruits Lv.20 Graduation Roadmap
export function calculateRecruitRoadmap(currentLevel: number, dailyHits: number, dailyWorks: number) {
  const lvl = Math.max(1, Math.min(20, Math.round(currentLevel)));
  if (lvl >= 20) {
    return { levelsRemaining: 0, xpNeeded: 0, dailyXpGain: Math.max(1, dailyHits * 20 + dailyWorks * 35), daysToLv20: 0 };
  }
  let xpNeeded = 0;
  for (let l = lvl; l < 20; l++) {
    xpNeeded += Math.round(120 + l * 45);
  }
  const dailyXpGain = Math.max(10, Math.round(dailyHits * 20 + dailyWorks * 35));
  const daysToLv20 = Math.ceil(xpNeeded / dailyXpGain);
  return { levelsRemaining: 20 - lvl, xpNeeded, dailyXpGain, daysToLv20 };
}

// Section 16: WarEra API Rate-Limit Budget Planner
export function calculateApiRateBudget(
  usersMonitored: number,
  musMonitored: number,
  refreshIntervalSec: number,
  limitPerMinute = 100
) {
  const intervalMin = Math.max(10, refreshIntervalSec) / 60;
  const callsPerCycle = 2 + usersMonitored * 2 + musMonitored;
  const reqPerMinute = Number((callsPerCycle / intervalMin).toFixed(1));
  const utilizationPct = Math.round((reqPerMinute / Math.max(1, limitPerMinute)) * 100);
  const safeMinIntervalSec = Math.ceil((callsPerCycle / Math.max(1, limitPerMinute * 0.8)) * 60);

  return {
    callsPerCycle,
    reqPerMinute,
    utilizationPct,
    isSafe: reqPerMinute <= limitPerMinute * 0.85,
    safeMinIntervalSec,
  };
}
