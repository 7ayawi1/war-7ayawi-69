import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildEquipmentTierPlans,
  calculateBattleProfitRange,
  calculateBountyContract,
  calculateCustomColorLoadout,
  comparePlayers1v1,
} from './warCalculationsV2.ts';
import { evaluatePlayerTitles } from './playerTitles.ts';
import type { CitizenSnapshot } from '../types/warera.ts';

const baseCitizen = (overrides: Partial<CitizenSnapshot> = {}): CitizenSnapshot => ({
  id: 'c1',
  username: 'Tester',
  countryId: 'iq',
  countryName: 'العراق',
  countryCode: 'iq',
  level: 30,
  weeklyDamage: 4_000_000,
  totalDamage: 20_000_000,
  estimatedDailyDamage: 571_428,
  wealth: 10_000,
  playstyle: 'war',
  isPilled: false,
  hasDebuff: false,
  isPillReady: true,
  buffsPercent: 0,
  debuffsPercent: 0,
  hungerCurrent: 4,
  hungerMax: 4,
  healthCurrent: 100,
  healthMax: 100,
  energyCurrent: 100,
  energyMax: 100,
  skills: { attack: 6, precision: 6, criticalChance: 5 },
  source: 'live',
  ...overrides,
});

describe('warCalculationsV2', () => {
  it('detects profitable and stop-loss bounty contracts accurately (per 1M)', () => {
    const win = calculateBountyContract({
      bountyPer1M: 2500,
      maxLossPer1M: 500,
      contractDamageTarget: 2_000_000,
      costPer1MDamage: 1800,
      expectedLootPer1M: 300,
    });
    assert.equal(win.withinLossLimit, true);
    assert.equal(win.netPer1M, 1000);
    assert.equal(win.totalNet, 2000);

    const stop = calculateBountyContract({
      bountyPer1M: 500,
      maxLossPer1M: 300,
      contractDamageTarget: 1_500_000,
      costPer1MDamage: 2000,
      expectedLootPer1M: 0,
    });
    assert.equal(stop.withinLossLimit, false);
    assert.equal(stop.lossPer1M, 1500);
  });

  it('ranks tiered equipment sets and marks exactly one best-value plan', () => {
    const plans = buildEquipmentTierPlans({ rifle: 25, sniper: 80, tank: 220, ammo: 0.4, heavyAmmo: 1.2 });
    assert.equal(plans.length, 4);
    assert.equal(plans.filter((p) => p.isBestValue).length, 1);
    assert.ok(plans.every((p) => p.totalSetPrice > 0 && p.slots.length === 6));
  });

  it('compares two citizens head-to-head 1v1', () => {
    const a = baseCitizen({ username: '7ayawi', level: 53, weeklyDamage: 19_000_000, isPilled: true });
    const b = baseCitizen({ username: 'Rival', level: 30, weeklyDamage: 2_000_000, isPilled: false });
    const res = comparePlayers1v1(a, b);
    assert.equal(res.winner, 'A');
    assert.equal(res.winProbabilityA + res.winProbabilityB, 100);
  });

  it('assigns low-damage role to Lv.24+ under 10M total career damage and applies custom rules', () => {
    const lowDmg = baseCitizen({ username: 'QuietGuy', level: 28, weeklyDamage: 4_500_000, totalDamage: 8_000_000 });
    const evaluated = evaluatePlayerTitles(lowDmg, [
      {
        id: 'vip_test',
        labelAr: 'داعم المنصة',
        descriptionAr: 'رول مخصص للاختبار',
        category: 'special',
        colorHex: '#06b6d4',
        targetUsername: 'quietguy',
        active: true,
      },
    ]);
    assert.ok(evaluated.titles.some((t) => t.id === 'low_dmg_24'));
    assert.ok(evaluated.titles.some((t) => t.labelAr === 'داعم المنصة'));

    // High damage player (e.g. Lv.47 with 98.32M total damage) MUST NOT receive low_dmg_24
    const veteranWarrior = baseCitizen({ username: 'General-Aladeen', level: 47, weeklyDamage: 5_520_000, totalDamage: 98_320_000 });
    const veteranEval = evaluatePlayerTitles(veteranWarrior);
    assert.ok(!veteranEval.titles.some((t) => t.id === 'low_dmg_24'));
  });

  it('deduplicates identical role labels on the same player', () => {
    const p = baseCitizen({ username: 'General-Aladeen', level: 47, weeklyDamage: 5_520_000 });
    const evaluated = evaluatePlayerTitles(p, [
      { id: 'r1', labelAr: 'لوتي', descriptionAr: '1', category: 'special', colorHex: '#22d3ee', targetUsername: 'general-aladeen', active: true },
      { id: 'r2', labelAr: 'لوتي', descriptionAr: '2', category: 'special', colorHex: '#22d3ee', targetUsername: 'general-aladeen', active: true },
    ]);
    assert.equal(evaluated.titles.filter((t) => t.labelAr === 'لوتي').length, 1);
  });

  it('builds custom per-slot colored loadout with fish and pill toggle', () => {
    const res = calculateCustomColorLoadout(
      {
        weapon: 'legendary',
        helmet: 'epic',
        chest: 'epic',
        pants: 'epic',
        gloves: 'epic',
        boots: 'epic',
        ammo: 'lightAmmo',
        food: 'cookedFish',
        usePill: true,
        hitsPerSession: 50,
      },
      { tank: 250, lightAmmo: 0.2, cookedFish: 3, cocain: 20 }
    );
    assert.equal(res.slots.length, 9);
    assert.ok(res.grandTotalCost > res.totalGearCost);
    assert.ok(res.estimatedDamageBonusPct > 150);
  });

  it('calculates battle profit and loss with ±10% margin', () => {
    const bp = calculateBattleProfitRange({
      hits: 100,
      weaponWearCost: 20,
      ammoUnitPrice: 0.5,
      foodUnits: 10,
      foodUnitPrice: 2,
      usePill: true,
      pillUnitPrice: 20,
      lootCasesValue: 100,
      bountyEarnings: 50,
      companyIncome: 10,
    });
    assert.equal(bp.totalSpent, 110);
    assert.equal(bp.totalRevenue, 160);
    assert.equal(bp.netProfit, 50);
    assert.equal(bp.isProfitable, true);
    assert.ok(bp.netMax10Pct > bp.netProfit && bp.netMin10Pct < bp.netProfit);
  });
});
