import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateCombatCost, calculateEdgingPlan } from './warCalculators.ts';

test('calculateEdgingPlan detects overflow and computes pre-AFK hits accurately', () => {
  const result = calculateEdgingPlan({
    healthCurrent: 90,
    healthMax: 100,
    hungerCurrent: 4,
    hungerMax: 5,
    energyCurrent: 80,
    energyMax: 100,
    afkHours: 8,
    regenPerHourPercent: 10,
    hpPerHit: 10,
    energyPerWork: 10,
    foodHealPercent: 15,
    pillActiveHoursRemaining: 3,
    debuffHoursRemaining: 0,
  });

  assert.equal(result.hpRegenDuringAfk, 80);
  assert.equal(result.hpOverflow, 70);
  assert.equal(result.recommendedPreAfkHits, 7);
  assert.equal(result.hasOverflowRisk, true);
  assert.ok(result.pillAlignmentAdviceAr.includes('تحذير'));
});

test('calculateEdgingPlan advises safe recovery during debuff ending before return', () => {
  const result = calculateEdgingPlan({
    healthCurrent: 20,
    healthMax: 100,
    hungerCurrent: 1,
    hungerMax: 5,
    energyCurrent: 30,
    energyMax: 100,
    afkHours: 10,
    regenPerHourPercent: 10,
    hpPerHit: 10,
    energyPerWork: 10,
    foodHealPercent: 20,
    pillActiveHoursRemaining: 0,
    debuffHoursRemaining: 6,
  });

  assert.equal(result.recommendedPreAfkHits, 0);
  assert.ok(result.pillAlignmentAdviceAr.includes('ممتاز'));
});

test('calculateCombatCost computes cost per hit, 1M damage, break-even and ROI', () => {
  const res = calculateCombatCost({
    avgDamagePerHit: 1000,
    hitsCount: 50,
    weaponPrice: 100,
    weaponDurability: 100,
    ammoUnitPrice: 2,
    foodUnitPrice: 8,
    hitsPerFood: 4,
    pillUnitPrice: 50,
    pillsUsed: 1,
    bountyPer1000Damage: 10,
    muHqBonusPercent: 20,
  });

  assert.equal(res.totalDamage, 60000);
  assert.equal(res.weaponCostPerHit, 1);
  assert.equal(res.ammoCostPerHit, 2);
  assert.equal(res.foodCostPerHit, 2);
  assert.equal(res.totalCost, 300);
  assert.equal(res.costPerHit, 6);
  assert.equal(res.costPer1kDamage, 5);
  assert.equal(res.estimatedBountyRevenue, 600);
  assert.equal(res.netProfit, 300);
  assert.equal(res.roiPercent, 100);
  assert.equal(res.isProfitable, true);
  assert.equal(res.potentialDamageWithPill, 96000);
});
