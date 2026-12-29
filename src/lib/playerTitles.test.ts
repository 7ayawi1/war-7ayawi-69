import test from 'node:test';
import assert from 'node:assert/strict';
import type { CitizenSnapshot } from '../types/warera';
import {
  PLAYER_TITLE_CATALOG,
  evaluatePlayerTitles,
} from './playerTitles';

function makeCitizen(overrides: Partial<CitizenSnapshot> = {}): CitizenSnapshot {
  return {
    id: '000000000000000000000001',
    username: 'TestSoldier',
    countryId: '683ddd2c24b5a2e114af15c3',
    countryName: 'العراق',
    countryCode: 'iq',
    level: 10,
    weeklyDamage: 150_000,
    totalDamage: 600_000,
    estimatedDailyDamage: 21_000,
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
    skills: { attack: 2 },
    source: 'live',
    ...overrides,
  };
}

test('catalog contains at least 100 distinct Arabic titles', () => {
  assert.ok(
    PLAYER_TITLE_CATALOG.length >= 100,
    `Expected >= 100 titles, got ${PLAYER_TITLE_CATALOG.length}`
  );
  const ids = new Set(PLAYER_TITLE_CATALOG.map((t) => t.id));
  const labels = new Set(PLAYER_TITLE_CATALOG.map((t) => t.labelAr));
  assert.equal(ids.size, PLAYER_TITLE_CATALOG.length, 'Title IDs must be unique');
  assert.equal(labels.size, PLAYER_TITLE_CATALOG.length, 'Title Arabic labels must be unique');
});

test('rarity tiers assign exact title counts (1/2/3/4)', () => {
  const normal = evaluatePlayerTitles(makeCitizen({ level: 10, weeklyDamage: 100_000, totalDamage: 400_000 }));
  assert.equal(normal.rarity, 'normal');
  assert.equal(normal.titles.length, 1);

  const rare = evaluatePlayerTitles(makeCitizen({ level: 34, weeklyDamage: 6_000_000, totalDamage: 30_000_000 }));
  assert.equal(rare.rarity, 'rare');
  assert.equal(rare.titles.length, 2);

  const legendary = evaluatePlayerTitles(
    makeCitizen({
      level: 44,
      weeklyDamage: 20_000_000,
      totalDamage: 150_000_000,
      skills: { attack: 8, criticalChance: 7, criticalDamages: 7, precision: 8 },
    })
  );
  assert.equal(legendary.rarity, 'legendary');
  assert.equal(legendary.titles.length, 3);

  const anomaly = evaluatePlayerTitles(
    makeCitizen({
      level: 65,
      weeklyDamage: 60_000_000,
      totalDamage: 600_000_000,
      skills: { attack: 10, criticalChance: 10, criticalDamages: 10, precision: 10, armor: 8, health: 8 },
    })
  );
  assert.equal(anomaly.rarity, 'anomaly');
  assert.equal(anomaly.titles.length, 4);
});

test('7ayawi override assigns exact 5 developer titles regardless of casing', () => {
  for (const name of ['7ayawi', '7AYAWI', ' 7ayawi ']) {
    const res = evaluatePlayerTitles(makeCitizen({ username: name, weeklyDamage: 19_010_000, level: 48 }));
    assert.equal(res.isSpecialOverride, true);
    assert.equal(res.overrideKey, '7ayawi');
    assert.equal(res.titles.length, 5);
    assert.deepEqual(
      res.titles.map((t) => t.labelAr),
      ['المطور', 'التاجر', 'المجاهد', 'اللواء', 'عدو اوفرسيل']
    );
  }
});

test('overseer override always includes زنديق', () => {
  const res = evaluatePlayerTitles(makeCitizen({ username: 'Overseer', level: 35, weeklyDamage: 7_000_000 }));
  assert.equal(res.isSpecialOverride, true);
  assert.equal(res.overrideKey, 'overseer');
  assert.ok(res.titles.some((t) => t.labelAr === 'زنديق'));
});

test('khaleesi override always includes أم التنانين (Mother of Dragons)', () => {
  const res = evaluatePlayerTitles(makeCitizen({ username: 'Khaleesi', level: 22, weeklyDamage: 1_500_000 }));
  assert.equal(res.isSpecialOverride, true);
  assert.equal(res.overrideKey, 'khaleesi');
  assert.ok(res.titles.some((t) => t.labelAr.includes('أم التنانين')));
});
