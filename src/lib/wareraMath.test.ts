import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzePillReadiness,
  calculateBuildMetrics,
  classifyCitizenPlaystyle,
  combineSkillAndMasteryLevels,
  getAvailableMasteryPointsForLevel,
  getAvailableSkillPointsForLevel,
  getMasteryStepCost,
  getMasteryTotalCost,
  getSkillStatValue,
  getSkillTotalCost,
  getTotalSpentMasteryPoints,
  getTotalSpentSkillPoints,
  optimizeBuild,
} from './wareraMath';

test('triangular skill point costs and 200 SP cap at Lv.50+ match WarEra gameConfig', () => {
  assert.equal(getSkillTotalCost(0), 0);
  assert.equal(getSkillTotalCost(1), 1);
  assert.equal(getSkillTotalCost(5), 15);
  assert.equal(getSkillTotalCost(10), 55);
  assert.equal(getAvailableSkillPointsForLevel(25), 100);
  assert.equal(getAvailableSkillPointsForLevel(50), 200);
  assert.equal(getAvailableSkillPointsForLevel(51), 200);
  assert.equal(getAvailableSkillPointsForLevel(63), 200);
  assert.equal(getAvailableSkillPointsForLevel(54, 12), 212);
});

test('Mastery points (MP) and exponential step costs match sim.warera.app/combat', () => {
  assert.equal(getAvailableMasteryPointsForLevel(50), 0);
  assert.equal(getAvailableMasteryPointsForLevel(51), 1);
  assert.equal(getAvailableMasteryPointsForLevel(63), 13);
  assert.equal(getAvailableMasteryPointsForLevel(70), 20);

  assert.equal(getMasteryStepCost(0), 1);
  assert.equal(getMasteryStepCost(1), 2);
  assert.equal(getMasteryStepCost(2), 4);
  assert.equal(getMasteryStepCost(3), 8);

  assert.equal(getMasteryTotalCost(0), 0);
  assert.equal(getMasteryTotalCost(1), 1);
  assert.equal(getMasteryTotalCost(2), 3);
  assert.equal(getMasteryTotalCost(3), 7);
  assert.equal(getMasteryTotalCost(4), 15);

  // Matches Lv.63 screenshot: +2 Attack (3 MP), +2 Precision (3 MP), +2 Crit (3 MP) = 9 MP used (4 left of 13)
  assert.equal(
    getTotalSpentMasteryPoints({ attack: 2, precision: 2, criticalChance: 2 }),
    9
  );
});

test('skill stat values match gameConfig curves including Mastery bonus levels above 10', () => {
  assert.equal(getSkillStatValue('attack', 0), 100);
  assert.equal(getSkillStatValue('attack', 2), 150);
  assert.equal(getSkillStatValue('attack', 8), 300);
  assert.equal(getSkillStatValue('attack', 10), 350);
  assert.equal(getSkillStatValue('attack', 12), 400);
  assert.equal(getSkillStatValue('precision', 4), 70);
  assert.equal(getSkillStatValue('criticalChance', 2), 20);
  assert.equal(getSkillStatValue('companies', 0), 2);
  assert.equal(getSkillStatValue('companies', 5), 7);
  assert.equal(getSkillStatValue('lootChance', 10), 25);

  const combined = combineSkillAndMasteryLevels({ attack: 10, precision: 2 }, { attack: 2, precision: 2 });
  assert.equal(combined.attack, 12);
  assert.equal(combined.precision, 4);
});

test('classifyCitizenPlaystyle distinguishes war, eco, looter, and hybrid', () => {
  assert.equal(
    classifyCitizenPlaystyle({ attack: 8, criticalChance: 7, criticalDamages: 7, precision: 6 }),
    'war'
  );
  assert.equal(
    classifyCitizenPlaystyle({ companies: 6, management: 6, production: 8 }),
    'eco'
  );
  assert.equal(
    classifyCitizenPlaystyle({ lootChance: 8, health: 4, energy: 4 }),
    'looter'
  );
  assert.equal(
    classifyCitizenPlaystyle({ attack: 4, companies: 3, production: 4, precision: 3 }),
    'hybrid'
  );
});

test('analyzePillReadiness accurately identifies pilled, debuffed, and pill-ready states', () => {
  const pilled = analyzePillReadiness({ buffsPercent: 25, debuffsPercent: 0, hungerCurrent: 2, hungerMax: 9, energyCurrent: 50, energyMax: 100 });
  assert.equal(pilled.isPilled, true);
  assert.equal(pilled.hasDebuff, false);
  assert.equal(pilled.isPillReady, false);

  const debuffed = analyzePillReadiness({ buffsPercent: 0, debuffsPercent: -15, hungerCurrent: 6, hungerMax: 9, energyCurrent: 80, energyMax: 100 });
  assert.equal(debuffed.hasDebuff, true);
  assert.equal(debuffed.isPillReady, false);

  const ready = analyzePillReadiness({ buffsPercent: 0, debuffsPercent: 0, hungerCurrent: 5, hungerMax: 9, energyCurrent: 60, energyMax: 100 });
  assert.equal(ready.isPilled, false);
  assert.equal(ready.hasDebuff, false);
  assert.equal(ready.isPillReady, true);
});

test('optimizeBuild stays within 200 SP cap and distributes Mastery points above Lv.50', () => {
  const warResult = optimizeBuild({
    level: 30,
    companiesOwned: 2,
    workersCount: 1,
    playstyle: 'war',
    pillUsage: 'standard',
    depositBonusPercent: 30,
  });

  assert.ok(warResult.recommended.spentPoints <= warResult.recommended.totalPoints);
  assert.equal(warResult.recommended.totalMasteryPoints, 0);
  assert.equal(warResult.recommended.spentMasteryPoints, 0);
  assert.equal(
    getTotalSpentSkillPoints(warResult.recommended.skills),
    warResult.recommended.spentPoints
  );
  assert.ok(warResult.recommended.skills.attack >= 5);
  assert.ok(warResult.recommended.reasons.length >= 2);
  assert.ok(warResult.recommended.metrics.dailyDamageMax >= warResult.recommended.metrics.dailyDamageMin);

  const lv63War = optimizeBuild({
    level: 63,
    companiesOwned: 2,
    workersCount: 1,
    playstyle: 'war',
    pillUsage: 'standard',
    depositBonusPercent: 30,
  });

  assert.equal(lv63War.recommended.totalPoints, 200);
  assert.ok(lv63War.recommended.spentPoints <= 200);
  assert.equal(lv63War.recommended.totalMasteryPoints, 13);
  assert.ok(lv63War.recommended.spentMasteryPoints > 0 && lv63War.recommended.spentMasteryPoints <= 13);
  assert.equal(
    getTotalSpentMasteryPoints(lv63War.recommended.masterySkills),
    lv63War.recommended.spentMasteryPoints
  );
  assert.ok(lv63War.recommended.masterySkills.attack >= 1);

  const ecoResult = optimizeBuild({
    level: 30,
    companiesOwned: 6,
    workersCount: 6,
    playstyle: 'eco',
    pillUsage: 'none',
    depositBonusPercent: 30,
  });

  assert.ok(ecoResult.recommended.spentPoints <= ecoResult.recommended.totalPoints);
  assert.ok(ecoResult.recommended.skills.companies >= 4);
  assert.ok(ecoResult.recommended.skills.management >= 4);
  assert.ok(
    ecoResult.recommended.metrics.dailyProductionMax > warResult.recommended.metrics.dailyProductionMax
  );
});

test('calculateBuildMetrics returns valid ranges', () => {
  const metrics = calculateBuildMetrics(
    {
      energy: 2,
      health: 4,
      hunger: 5,
      attack: 7,
      criticalChance: 6,
      criticalDamages: 6,
      precision: 6,
      armor: 2,
      dodge: 2,
      companies: 2,
      production: 0,
      management: 0,
      lootChance: 3,
    },
    {
      companiesOwned: 3,
      workersCount: 1,
      pillUsage: 'standard',
      depositBonusPercent: 30,
    }
  );
  assert.ok(metrics.damagePerHitMin > 0 && metrics.damagePerHitMax >= metrics.damagePerHitMin);
  assert.ok(metrics.dailyDamageMin > 0 && metrics.dailyDamageMax >= metrics.dailyDamageMin);
  assert.equal(metrics.maxCompanies, 4);
  assert.equal(metrics.lootChancePercent, 11);
});
