import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculate24hPillCycle,
  calculateApiRateBudget,
  calculateBudgetRunway,
  calculateCaseLuckAndEv,
  calculateCoalitionWarBill,
  calculateCompanyEconomics,
  calculateCraftVsBuy,
  calculateMarketSpread,
  calculateMuUpgradePlan,
  calculatePotentialDamage,
  calculateRecruitRoadmap,
  calculateRespecPayback,
  calculateTaxImpact,
  calculateWeaponDuel,
  forecastBattleOutcome,
} from './communityToolsMath.ts';

test('calculateWeaponDuel compares weapons with armor soft-cap and pill multiplier', () => {
  const r = calculateWeaponDuel({
    baseAttack: 200,
    weaponPowerA: 120,
    weaponPowerB: 80,
    ammoBonusPercent: 40,
    precisionPercent: 100,
    critChancePercent: 25,
    critDamagePercent: 100,
    enemyArmorPercent: 70,
    hqBonusPercent: 20,
    isPilled: true,
    hasDebuff: false,
  });
  assert.ok(r.avgHitA > r.avgHitB);
  assert.ok(r.effectiveArmorMitigationPct < 70);
  assert.ok(r.advantagePercent > 0);
});

test('calculate24hPillCycle detects profitable vs wasteful debuff usage', () => {
  const good = calculate24hPillCycle(60, 0, 10);
  assert.ok(good.netGainVsNoPillPercent > 40);
  const bad = calculate24hPillCycle(5, 40, 0);
  assert.ok(bad.netGainVsNoPillPercent < 0);
});

test('calculateMuUpgradePlan computes dorm capacity, HQ gain and promotion gap', () => {
  const r = calculateMuUpgradePlan({
    memberCount: 15,
    avgWeeklyDamagePerMember: 400_000,
    currentHqLevel: 2,
    targetHqLevel: 4,
    currentDormLevel: 3,
    targetDormLevel: 5,
    targetTierThreshold: 9_000_000,
    currentUnitWeeklyDamage: 6_500_000,
  });
  assert.equal(r.currentMaxMembers, 17);
  assert.equal(r.targetMaxMembers, 25);
  assert.equal(r.extraSlots, 8);
  assert.equal(r.willReachTargetTier, true);
});

test('coalition war bill, potential damage, company eco, market spread, craft EV and luck work accurately', () => {
  const bill = calculateCoalitionWarBill({
    targetDamage: 50_000_000,
    costPer1mDamage: 1000,
    participatingNations: 10,
    iraqSharePercent: 20,
    expectedLootPool: 10_000,
  });
  assert.equal(bill.grossWarCost, 50_000);
  assert.equal(bill.netWarCost, 40_000);
  assert.equal(bill.iraqCostShare, 8_000);

  const pot = calculatePotentialDamage({
    activePlayers: 100,
    avgDailyDamage: 10_000,
    readyToPillCount: 6,
    pilledCount: 2,
    debuffedCount: 2,
    mobilizationRatePct: 100,
  });
  assert.ok(pot.mobilizedSurgeDamage > pot.baselineDailyDamage);

  const respec = calculateRespecPayback(500, 100, 150);
  assert.equal(respec.paybackDays, 10);
  assert.equal(respec.worthIt, true);

  const eco = calculateCompanyEconomics({
    companiesOwned: 2,
    workersPerCompany: 3,
    baseOutputPerWorker: 10,
    depositBonusPct: 20,
    unitSellPrice: 5,
    wagePerWorker: 15,
    marketTaxPct: 5,
    hammerUpgradeLevel: 2,
  });
  assert.equal(eco.totalWorkers, 6);
  assert.ok(eco.netDailyProfit > 0);

  const mkt = calculateMarketSpread(8, 12, 5, 100);
  assert.equal(mkt.spread, 4);
  assert.equal(mkt.isFlipProfitable, true);

  const luck = calculateCaseLuckAndEv(100, 15, 10, 50, 5, 9);
  assert.ok(luck.luckPercentile > 80);
  assert.equal(luck.totalCost, 900);
  assert.ok(luck.winProbabilityPct > 0 && luck.winProbabilityPct < 100);
  assert.equal(Number((luck.winProbabilityPct + luck.lossProbabilityPct).toFixed(1)), 100);
  assert.ok(luck.rangeMax10Pct > luck.rangeMin10Pct);

  const craft = calculateCraftVsBuy(80, 10, 120, 5);
  assert.ok(craft.craftProfit > 0);
});

test('gov tax, budget runway, battle forecast, recruit roadmap and api rate budget compute cleanly', () => {
  const tax = calculateTaxImpact(1000, 10, 15, 500);
  assert.equal(tax.citizenDelta, -50);
  assert.equal(tax.treasuryDeltaWeekly, 25_000);

  const runway = calculateBudgetRunway(50_000, 12_000, 7_000);
  assert.equal(runway.runwayDays, 10);
  assert.equal(runway.sustainable, false);

  const fc = forecastBattleOutcome(1_000_000, 1_500_000, 10_000, 5_000, 3);
  assert.equal(fc.minutesToFlip, 100);
  assert.equal(fc.ourWinChance, true);

  const rec = calculateRecruitRoadmap(10, 20, 10);
  assert.equal(rec.levelsRemaining, 10);
  assert.ok(rec.daysToLv20 > 0);

  const rate = calculateApiRateBudget(20, 10, 180, 100);
  assert.equal(rate.isSafe, true);
});
