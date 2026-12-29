import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCountryMetricPercentiles,
  buildLevelBuckets,
  buildMuTransferRecommendations,
  buildRankingNeighbors,
  buildTopDamageMakers,
  classifyMuTier,
  DEFAULT_MU_TIER_THRESHOLDS,
  extractLootOpportunities,
  getDormMaxMembers,
  getHqBonusPercent,
  summarizeRoleBreakdownWithLeveling,
  summarizeStrategicResources,
} from './muLeagues';
import type { CitizenSnapshot, CountrySummary, MuLeagueEntry } from '../types/warera';

test('classifyMuTier maps weekly damage against live thresholds accurately', () => {
  const master = classifyMuTier(37_142_676, DEFAULT_MU_TIER_THRESHOLDS);
  assert.equal(master.tier, 'master');
  assert.equal(master.nextTier, null);
  assert.equal(master.gapToNextTier, 0);

  const diamond = classifyMuTier(16_596_574, DEFAULT_MU_TIER_THRESHOLDS);
  assert.equal(diamond.tier, 'diamond');
  assert.equal(diamond.nextTier, 'master');
  assert.ok(diamond.gapToNextTier > 6_000_000);
  assert.ok(diamond.progressToNextTierPct > 50 && diamond.progressToNextTierPct < 60);

  const plat = classifyMuTier(8_044_951, DEFAULT_MU_TIER_THRESHOLDS);
  assert.equal(plat.tier, 'platinum');
  assert.equal(plat.nextTier, 'diamond');
  assert.ok(plat.progressToNextTierPct > 80);

  const unranked = classifyMuTier(0, DEFAULT_MU_TIER_THRESHOLDS);
  assert.equal(unranked.tier, 'unranked');
  assert.equal(unranked.nextTier, 'bronze');
});

test('dorm capacity and HQ bonus formulas match observed live MU data', () => {
  assert.equal(getDormMaxMembers(5), 25);
  assert.equal(getDormMaxMembers(4), 21);
  assert.equal(getHqBonusPercent(4), 20);
  assert.equal(getHqBonusPercent(0), 0);
});

test('buildMuTransferRecommendations suggests promoting near-threshold MU with open slots', () => {
  const units: MuLeagueEntry[] = [
    {
      id: 'storm',
      name: 'storm division',
      countryId: 'iq',
      countryCode: 'iq',
      countryName: 'العراق',
      isStateArmy: true,
      memberCount: 18,
      maxMembers: 25,
      openSlots: 7,
      hqLevel: 4,
      dormLevel: 5,
      hqBonusPercent: 20,
      level: 5,
      weeklyDamage: 8_100_000,
      totalDamage: 50_000_000,
      estimatedDailyDamage: 1_157_000,
      avgDamagePerMember: 450_000,
      globalRank: 40,
      tier: 'platinum',
      nextTier: 'diamond',
      gapToNextTier: DEFAULT_MU_TIER_THRESHOLDS.diamond - 8_100_000,
      progressToNextTierPct: 83,
      commandersCount: 4,
      bountyValue: 1000,
      wealth: 200,
      source: 'live',
    },
    {
      id: 'hawk',
      name: 'Band of the Hawk',
      countryId: 'iq',
      countryCode: 'iq',
      countryName: 'العراق',
      isStateArmy: false,
      memberCount: 16,
      maxMembers: 25,
      openSlots: 9,
      hqLevel: 3,
      dormLevel: 5,
      hqBonusPercent: 15,
      level: 4,
      weeklyDamage: 4_800_000,
      totalDamage: 20_000_000,
      estimatedDailyDamage: 685_000,
      avgDamagePerMember: 300_000,
      globalRank: 110,
      tier: 'platinum',
      nextTier: 'diamond',
      gapToNextTier: DEFAULT_MU_TIER_THRESHOLDS.diamond - 4_800_000,
      progressToNextTierPct: 35,
      commandersCount: 2,
      bountyValue: 400,
      wealth: 50,
      source: 'live',
    },
  ];

  const recs = buildMuTransferRecommendations(units, DEFAULT_MU_TIER_THRESHOLDS);
  assert.ok(recs.length >= 1);
  const top = recs[0];
  assert.equal(top.fromMuId, 'hawk');
  assert.equal(top.toMuId, 'storm');
  assert.equal(top.willPromote, true);
  assert.equal(top.priority, 'high');
  assert.ok(top.suggestedPlayers >= 1 && top.suggestedPlayers <= 4);
});

test('WarEra+ analytics separate < Lv.20 leveling players, bucket levels, and compute top damage share', () => {
  const sample: CitizenSnapshot[] = [
    {
      id: '1', username: 'A', countryId: 'iq', countryName: 'العراق', countryCode: 'iq',
      level: 50, weeklyDamage: 600, totalDamage: 1000, estimatedDailyDamage: 85,
      playstyle: 'war', isPilled: false, hasDebuff: false, isPillReady: true,
      buffsPercent: 0, debuffsPercent: 0, hungerCurrent: 5, hungerMax: 8, healthCurrent: 100, healthMax: 150, energyCurrent: 80, energyMax: 100,
      skills: {}, source: 'live',
    },
    {
      id: '2', username: 'B', countryId: 'iq', countryName: 'العراق', countryCode: 'iq',
      level: 32, weeklyDamage: 300, totalDamage: 600, estimatedDailyDamage: 43,
      playstyle: 'eco', isPilled: true, hasDebuff: false, isPillReady: false,
      buffsPercent: 20, debuffsPercent: 0, hungerCurrent: 4, hungerMax: 6, healthCurrent: 100, healthMax: 120, energyCurrent: 80, energyMax: 100,
      skills: {}, source: 'live',
    },
    {
      id: '3', username: 'C', countryId: 'iq', countryName: 'العراق', countryCode: 'iq',
      level: 12, weeklyDamage: 100, totalDamage: 150, estimatedDailyDamage: 14,
      playstyle: 'war', isPilled: false, hasDebuff: false, isPillReady: false,
      buffsPercent: 0, debuffsPercent: 0, hungerCurrent: 1, hungerMax: 4, healthCurrent: 80, healthMax: 100, energyCurrent: 20, energyMax: 100,
      skills: {}, source: 'live',
    },
  ];

  const roles = summarizeRoleBreakdownWithLeveling(sample);
  assert.equal(roles.levelingUnder20, 1);
  assert.equal(roles.war, 1);
  assert.equal(roles.eco, 1);

  const buckets = buildLevelBuckets(sample);
  assert.equal(buckets.under20Count, 1);
  assert.equal(buckets.buckets.find((b) => b.label === '11–20')?.count, 1);
  assert.equal(buckets.buckets.find((b) => b.label === '31–40')?.count, 1);

  const top = buildTopDamageMakers(sample, 2);
  assert.equal(top.makers.length, 2);
  assert.equal(top.sharePercent, 90);
});

test('ranking neighbors, percentiles, strategic resources, and loot opportunities compute cleanly', () => {
  const mk = (id: string, code: string, nameAr: string, dmg: number, isIraq = false): CountrySummary => ({
    id, code, name: nameAr, nameAr, isIraq, isInIraqAlliance: isIraq, isIraqAlly: false,
    weeklyDamage: dmg, totalDamage: dmg * 10, weeklyDamagePerCitizen: dmg / 100, estimatedDailyDamage: dmg / 7,
    activePopulation: 100, development: 500, wealth: 1000, activeWarsCount: 1, weeklyRank: 1, weeklyTier: 'platinum', incomeTax: 15, marketTax: 1,
  });

  const countries = [mk('1', 'us', 'أ', 500), mk('2', 'de', 'ب', 400), mk('iq', 'iq', 'العراق', 300, true), mk('4', 'fr', 'ج', 200), mk('5', 'es', 'د', 100)];
  const neighbors = buildRankingNeighbors(countries, 'iq', 2);
  assert.equal(neighbors.length, 5);
  assert.equal(neighbors[2].isIraq, true);
  assert.equal(neighbors[2].rank, 3);

  const percentiles = buildCountryMetricPercentiles(countries, countries[2]);
  assert.equal(percentiles.find((p) => p.key === 'weeklyDamage')?.rank, 3);

  const strat = summarizeStrategicResources({ rareEarths: 6, gold: 5, lithium: 2, coal: 3, diamonds: 4, uranium: 3 });
  assert.equal(strat.find((s) => s.key === 'rareEarths')?.activeTiers, 2);
  assert.equal(strat.find((s) => s.key === 'uranium')?.nextTierTarget, 4);

  const loot = extractLootOpportunities([
    {
      id: 'b1', type: 'war', attackerCountryId: '1', attackerName: 'أ', attackerCode: 'us', attackerDamage: 0, attackerHits: 100, attackerMoneyPool: 500, attackerOrdersCount: 2,
      defenderCountryId: 'iq', defenderName: 'العراق', defenderCode: 'iq', defenderDamage: 0, defenderHits: 200, defenderMoneyPool: 1200, defenderOrdersCount: 5,
      involvesIraq: true, involvesAlliance: true, involvesAlly: false,
    },
  ]);
  assert.equal(loot[0].moneyPool, 1200);
  assert.equal(loot[0].sideName, 'العراق');
});
