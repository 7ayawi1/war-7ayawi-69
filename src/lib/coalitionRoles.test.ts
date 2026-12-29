import assert from 'node:assert/strict';
import test from 'node:test';
import { buildCoalitionRolesPayload } from './coalitionRoles.ts';
import type { CountrySummary } from '../types/warera.ts';

function makeCountry(id: string, code: string, nameAr: string, isIraq: boolean, isInIraqAlliance: boolean, pop: number): CountrySummary {
  return {
    id,
    name: nameAr,
    nameAr,
    code,
    isIraq,
    isInIraqAlliance,
    isIraqAlly: false,
    weeklyDamage: 1_000_000,
    totalDamage: 10_000_000,
    weeklyDamagePerCitizen: 1000,
    estimatedDailyDamage: 150_000,
    activePopulation: pop,
    development: 50,
    wealth: 10000,
    activeWarsCount: 2,
    weeklyRank: 10,
    weeklyTier: 'gold',
    incomeTax: 10,
    marketTax: 5,
  };
}

test('buildCoalitionRolesPayload aggregates Iraq, alliance totals, and each member country accurately', () => {
  const countries: CountrySummary[] = [
    makeCountry('iq', 'iq', 'العراق', true, true, 1155),
    makeCountry('lb', 'lb', 'لبنان', false, true, 400),
    makeCountry('fr', 'fr', 'فرنسا', false, false, 900), // outside alliance
  ];

  const payload = buildCoalitionRolesPayload({
    allianceName: 'P.A.S.T.A.',
    countries,
    citizens: [
      { userId: 'u1', countryId: 'iq', level: 40, playstyle: 'war', isPilled: true, hasDebuff: false, isPillReady: false, updatedAt: '2026-12-28T10:00:00Z' },
      { userId: 'u2', countryId: 'iq', level: 35, playstyle: 'eco', isPilled: false, hasDebuff: false, isPillReady: true, updatedAt: '2026-12-28T10:00:00Z' },
      { userId: 'u3', countryId: 'iq', level: 12, playstyle: 'war', isPilled: false, hasDebuff: false, isPillReady: false, updatedAt: '2026-12-28T10:00:00Z' },
      { userId: 'u4', countryId: 'lb', level: 30, playstyle: 'war', isPilled: false, hasDebuff: true, isPillReady: false, updatedAt: '2026-12-28T10:01:00Z' },
      { userId: 'u5', countryId: 'fr', level: 50, playstyle: 'eco', isPilled: false, hasDebuff: false, isPillReady: false, updatedAt: '2026-12-28T10:01:00Z' },
    ],
    scanCycleCount: 4,
    batchSizePerRequest: 25,
    rateLimitCeilingPerMin: 100,
    nextSweepInSeconds: 18,
    isScanningNow: false,
    lastSweepAt: '2026-12-28T10:01:00Z',
    sourceMode: 'live',
  });

  assert.equal(payload.countries.length, 2); // excludes fr outside alliance
  assert.equal(payload.iraq?.war, 1);
  assert.equal(payload.iraq?.eco, 1);
  assert.equal(payload.iraq?.levelingUnder20, 1);
  assert.equal(payload.allianceTotals.war, 2);
  assert.equal(payload.allianceTotals.eco, 1);
  assert.equal(payload.allianceTotals.scannedCount, 4);
});
