import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzePillReadiness,
  calculateBuildMetrics,
  classifyCitizenPlaystyle,
  getAvailableSkillPointsForLevel,
  getSkillStatValue,
  getSkillTotalCost,
  getTotalSpentSkillPoints,
  optimizeBuild,
} from './wareraMath';

test('triangular skill point costs match WarEra gameConfig', () => {
  assert.equal(getSkillTotalCost(0), 0);
  assert.equal(getSkillTotalCost(1), 1);
  assert.equal(getSkillTotalCost(5), 15);
  assert.equal(getSkillTotalCost(10), 55);
  assert.equal(getAvailableSkillPointsForLevel(25), 100);
  assert.equal(getAvailableSkillPointsForLevel(54, 12), 228);
});

test('skill stat values match gameConfig curves', () => {
  assert.equal(getSkillStatValue('attack', 0), 100);
  assert.equal(getSkillStatValue('attack', 8), 300);
  assert.equal(getSkillStatValue('attack', 10), 350);
  assert.equal(getSkillStatValue('companies', 0), 2);
  assert.equal(getSkillStatValue('companies', 5), 7);
  assert.equal(getSkillStatValue('lootChance', 10), 25);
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

test('optimizeBuild stays within skill point budget and adapts to playstyle and companies', () => {
  const warResult = optimizeBuild({
    level: 30,
    companiesOwned: 2,
    workersCount: 1,
    playstyle: 'war',
    pillUsage: 'standard',
    depositBonusPercent: 30,
  });

  assert.ok(warResult.recommended.spentPoints <= warResult.recommended.totalPoints);
  assert.equal(
    getTotalSpentSkillPoints(warResult.recommended.skills),
    warResult.recommended.spentPoints
  );
  assert.ok(warResult.recommended.skills.attack >= 5);
  assert.ok(warResult.recommended.reasons.length >= 2);
  assert.ok(warResult.recommended.metrics.dailyDamageMax >= warResult.recommended.metrics.dailyDamageMin);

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
