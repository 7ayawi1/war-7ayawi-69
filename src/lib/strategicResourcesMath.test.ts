import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateResourceBurnAndRunway,
  calculateBarterExchange,
  evaluateMilitaryRequisition,
} from './strategicResourcesMath.ts';

test('calculateResourceBurnAndRunway computes burn, runway, and marks critical near depletion alert', () => {
  // Case 1: Healthy stock
  const safeRes = calculateResourceBurnAndRunway({
    currentStock: 10_000,
    allianceWithdrawalDaily: 250,
    warOrdersDaily: 100,
    govLawsDaily: 150, // total burn = 500/day -> 20 days
  });
  assert.equal(safeRes.totalDailyBurn, 500);
  assert.equal(safeRes.runwayDays, 20);
  assert.equal(safeRes.riskLevel, 'safe');
  assert.equal(safeRes.isDepletingSoon, false);

  // Case 2: Near depletion (< 3 days)
  const criticalRes = calculateResourceBurnAndRunway({
    currentStock: 900,
    allianceWithdrawalDaily: 300,
    warOrdersDaily: 150,
    govLawsDaily: 50, // total burn = 500/day -> 1.8 days
  });
  assert.equal(criticalRes.totalDailyBurn, 500);
  assert.equal(criticalRes.runwayDays, 1.8);
  assert.equal(criticalRes.riskLevel, 'critical');
  assert.equal(criticalRes.isDepletingSoon, true);
  assert.equal(criticalRes.alertLabelAr, 'على وشك الانتهاء!');
  assert.ok(criticalRes.glowClass.includes('shadow-'));
});

test('calculateBarterExchange computes fair exchange rate and saved market taxes', () => {
  const barter = calculateBarterExchange({
    fromResource: 'oil', // 1.8 Gold
    toResource: 'paper', // 2.4 Gold -> 1.8 / 2.4 = 0.75
    amount: 1000,
    marketTaxPercent: 5,
  });
  assert.equal(barter.fromAmount, 1000);
  assert.equal(barter.toAmount, 750);
  assert.equal(barter.exchangeRate, 0.75);
  assert.equal(barter.marketTaxSavedGold, 90); // 1000 * 1.8 * 0.05 = 90
});

test('evaluateMilitaryRequisition evaluates soldier performance and recommends grant', () => {
  // Active heavy warrior
  const heavy = evaluateMilitaryRequisition({
    level: 50,
    weeklyDamage: 25_000_000,
    daysSinceLastActive: 0,
    requestedGoldValue: 1200,
  });
  assert.equal(heavy.decision, 'approved');
  assert.ok(heavy.eligibilityScore >= 80);
  assert.equal(heavy.recommendedGoldGrant, 1200);

  // Inactive low damage
  const low = evaluateMilitaryRequisition({
    level: 15,
    weeklyDamage: 200_000,
    daysSinceLastActive: 10,
    requestedGoldValue: 800,
  });
  assert.equal(low.decision, 'rejected');
  assert.equal(low.recommendedGoldGrant, 0);
});
