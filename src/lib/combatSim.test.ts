import test from 'node:test';
import assert from 'node:assert/strict';
import { applySoftCap, runCombatSimulation } from './combatSim';
import { createEmptySkillLevels } from './wareraMath';

test('applySoftCap scales diminishing returns above threshold', () => {
  assert.equal(applySoftCap(40), 40);
  assert.equal(applySoftCap(50), 50);
  assert.equal(applySoftCap(96, 50, 0.45), 71);
});

test('runCombatSimulation reflects weapon, armor, pill +60%, and precision/crit accurately', () => {
  const skills = {
    ...createEmptySkillLevels(),
    attack: 8,
    criticalChance: 8,
    criticalDamages: 7,
    precision: 7,
    health: 4,
    hunger: 5,
    armor: 4,
    dodge: 4,
    lootChance: 3,
  };

  const withoutPill = runCombatSimulation({
    skills,
    militaryRankPercent: 50,
    weapon: 'rifle',
    helmetTier: 3,
    chestTier: 3,
    pantsTier: 3,
    bootsTier: 3,
    glovesTier: 3,
    ammo: 'ammo',
    food: 'steak',
    usePill: false,
    countryOrderBonus: true,
    muOrderBonus: true,
    patrioticBonus: false,
    foodPrice: 2.4,
    ammoPrice: 0.75,
    pillPrice: 18,
    availableHunger: 9,
  });

  const withPill = runCombatSimulation({
    skills,
    militaryRankPercent: 50,
    weapon: 'rifle',
    helmetTier: 3,
    chestTier: 3,
    pantsTier: 3,
    bootsTier: 3,
    glovesTier: 3,
    ammo: 'ammo',
    food: 'steak',
    usePill: true,
    countryOrderBonus: true,
    muOrderBonus: true,
    patrioticBonus: false,
    foodPrice: 2.4,
    ammoPrice: 0.75,
    pillPrice: 18,
    availableHunger: 9,
  });

  assert.ok(withPill.effectiveAttack > withoutPill.effectiveAttack);
  assert.equal(withPill.attackMultiplierPercent - withoutPill.attackMultiplierPercent, 60);
  assert.equal(withoutPill.precisionPercent, 98);
  assert.ok(withoutPill.critHitDamage > withoutPill.normalHitDamage);
  assert.ok(withoutPill.hpLossPerAttack < 10);
  assert.ok(withoutPill.totalExpectedDamage > 0);
});
