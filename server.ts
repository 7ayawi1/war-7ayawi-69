import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import type {
  AllianceSummary,
  BattleFront,
  CitizenSnapshot,
  CountrySummary,
  MuSummary,
  OverviewPayload,
  SkillKey,
} from './src/types/warera.ts';
import {
  analyzePillReadiness,
  classifyCitizenPlaystyle,
  summarizePillReadiness,
  summarizeRoleBreakdown,
} from './src/lib/wareraMath.ts';
import { getCountryNameAr } from './src/lib/countryNamesAr.ts';
import { buildDemoOverviewPayload } from './src/lib/demoData.ts';

const WARERA_BASE = 'https://api2.warera.io/trpc';
const IRAQ_ID = '683ddd2c24b5a2e114af15c3';
const CACHE_TTL_MS = 90_000;

interface CacheEntry<T> {
  expiresAt: number;
  data: T;
}

const memoryCache = new Map<string, CacheEntry<unknown>>();

async function trpcGet<T>(procedure: string, input?: unknown, timeoutMs = 8000): Promise<T> {
  const url =
    input === undefined
      ? `${WARERA_BASE}/${procedure}`
      : `${WARERA_BASE}/${procedure}?input=${encodeURIComponent(JSON.stringify(input))}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      throw new Error(`WarEra API ${procedure} failed with HTTP ${res.status}`);
    }
    const json = (await res.json()) as { result?: { data?: T } };
    if (!json.result || json.result.data === undefined) {
      throw new Error(`WarEra API ${procedure} returned empty payload`);
    }
    return json.result.data;
  } finally {
    clearTimeout(timer);
  }
}

async function mapWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  fn: (item: T) => Promise<R | null>
): Promise<R[]> {
  const results: R[] = [];
  let index = 0;

  async function worker() {
    while (index < items.length) {
      const current = items[index++];
      try {
        const res = await fn(current);
        if (res !== null) results.push(res);
      } catch {
        // Ignore single-item failures during parallel scanning
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => worker()));
  return results;
}

function extractSkillLevels(rawSkills: Record<string, { level?: number }> | undefined): Partial<Record<SkillKey, number>> {
  if (!rawSkills) return {};
  const keys: SkillKey[] = [
    'energy',
    'health',
    'hunger',
    'attack',
    'criticalChance',
    'criticalDamages',
    'precision',
    'armor',
    'dodge',
    'companies',
    'production',
    'management',
    'lootChance',
  ];
  const out: Partial<Record<SkillKey, number>> = {};
  for (const k of keys) {
    if (typeof rawSkills[k]?.level === 'number') {
      out[k] = rawSkills[k].level;
    }
  }
  return out;
}

function hasFutureExpiration(exp: Record<string, Record<string, string>> | undefined): boolean {
  if (!exp) return false;
  const now = Date.now();
  for (const group of Object.values(exp)) {
    if (!group || typeof group !== 'object') continue;
    for (const ts of Object.values(group)) {
      if (typeof ts === 'string' && Date.parse(ts) > now) {
        return true;
      }
    }
  }
  return false;
}

async function scanUserSnapshot(
  userId: string,
  countryMap: Map<string, { name: string; nameAr: string; code: string }>,
  muNameMap: Map<string, string>
): Promise<CitizenSnapshot | null> {
  const [lite, skillData] = await Promise.all([
    trpcGet<any>('user.getUserLite', { userId }, 6000),
    trpcGet<any>('user.getUserSkills', { userId }, 6000).catch(() => null),
  ]);

  if (!lite?._id) return null;

  const skillsObj = skillData?.skills ?? {};
  const skillLevels = extractSkillLevels(skillsObj);
  const playstyle = classifyCitizenPlaystyle(skillLevels);

  const buffsPercent = Number(skillsObj.attack?.buffsPercent ?? 0);
  const debuffsPercent = Number(skillsObj.attack?.debuffsPercent ?? 0);
  const hungerCurrent = Number(skillsObj.hunger?.currentBarValue ?? 0);
  const hungerMax = Number(skillsObj.hunger?.total ?? skillsObj.hunger?.value ?? 4);
  const healthCurrent = Number(skillsObj.health?.currentBarValue ?? 0);
  const healthMax = Number(skillsObj.health?.total ?? skillsObj.health?.value ?? 100);
  const energyCurrent = Number(skillsObj.energy?.currentBarValue ?? 0);
  const energyMax = Number(skillsObj.energy?.total ?? skillsObj.energy?.value ?? 100);

  const readiness = analyzePillReadiness({
    buffsPercent,
    debuffsPercent,
    hasActiveExpirationBuff: hasFutureExpiration(skillData?.skillsExpiration),
    hungerCurrent,
    hungerMax,
    energyCurrent,
    energyMax,
  });

  const cInfo = countryMap.get(lite.country) ?? {
    name: 'Unknown',
    nameAr: 'غير معروفة',
    code: 'xx',
  };

  const weeklyDamage = Number(lite.rankings?.weeklyUserDamages?.value ?? 0);
  const totalDamage = Number(lite.stats?.damagesCount ?? lite.rankings?.userDamages?.value ?? 0);

  return {
    id: lite._id,
    username: lite.username || `Citizen_${lite._id.slice(-4)}`,
    countryId: lite.country,
    countryName: cInfo.nameAr,
    countryCode: cInfo.code,
    muId: lite.mu,
    muName: lite.mu ? muNameMap.get(lite.mu) : undefined,
    level: Number(lite.leveling?.level ?? 1),
    weeklyDamage,
    totalDamage,
    estimatedDailyDamage: Math.round(weeklyDamage / 7),
    playstyle,
    isPilled: readiness.isPilled,
    hasDebuff: readiness.hasDebuff,
    isPillReady: readiness.isPillReady,
    buffsPercent,
    debuffsPercent,
    hungerCurrent: Number(hungerCurrent.toFixed(1)),
    hungerMax: Number(hungerMax.toFixed(1)),
    healthCurrent: Math.round(healthCurrent),
    healthMax: Math.round(healthMax),
    energyCurrent: Math.round(energyCurrent),
    energyMax: Math.round(energyMax),
    avatarUrl: lite.avatarUrl,
    skills: skillLevels,
    source: 'live',
  };
}

async function fetchLiveOverview(): Promise<OverviewPayload> {
  const [countriesRaw, alliancesPaged, battlesPaged, weeklyUsersRank, totalUsersRank, weeklyMuRank, totalMuRank] =
    await Promise.all([
      trpcGet<any[]>('country.getAllCountries'),
      trpcGet<{ items: any[] }>('alliance.getManyPaginated', { limit: 50 }),
      trpcGet<{ items: any[] }>('battle.getBattles', { isActive: true, limit: 100 }),
      trpcGet<{ items: any[] }>('ranking.getRanking', { rankingType: 'weeklyUserDamages' }),
      trpcGet<{ items: any[] }>('ranking.getRanking', { rankingType: 'userDamages' }),
      trpcGet<{ items: any[] }>('ranking.getRanking', { rankingType: 'muWeeklyDamages' }),
      trpcGet<{ items: any[] }>('ranking.getRanking', { rankingType: 'muDamages' }),
    ]);

  const iraqRaw =
    countriesRaw.find((c) => c._id === IRAQ_ID || c.code === 'iq') ?? countriesRaw[0];
  const iraqAlliesSet = new Set<string>(iraqRaw?.allies ?? []);

  const alliances = alliancesPaged?.items ?? [];
  const iraqAllianceRaw = alliances.find((a) =>
    (a.memberCountries ?? []).some((m: any) => m.country === iraqRaw._id)
  );
  const allianceCountryIds = new Set<string>(
    (iraqAllianceRaw?.memberCountries ?? []).map((m: any) => m.country)
  );

  const countryMap = new Map<string, { name: string; nameAr: string; code: string }>();
  for (const c of countriesRaw) {
    countryMap.set(c._id, {
      name: c.name,
      nameAr: getCountryNameAr(c.code, c.name),
      code: c.code || 'xx',
    });
  }

  const countries: CountrySummary[] = countriesRaw.map((c) => {
    const weeklyDamage = Number(c.rankings?.weeklyCountryDamages?.value ?? 0);
    return {
      id: c._id,
      name: c.name,
      nameAr: getCountryNameAr(c.code, c.name),
      code: c.code || 'xx',
      isIraq: c._id === iraqRaw._id,
      isInIraqAlliance: allianceCountryIds.has(c._id),
      isIraqAlly: iraqAlliesSet.has(c._id),
      weeklyDamage,
      totalDamage: Number(c.rankings?.countryDamages?.value ?? 0),
      weeklyDamagePerCitizen: Number(c.rankings?.weeklyCountryDamagesPerCitizen?.value ?? 0),
      estimatedDailyDamage: Math.round(weeklyDamage / 7),
      activePopulation: Number(c.rankings?.countryActivePopulation?.value ?? 0),
      development: Number(c.rankings?.countryDevelopment?.value ?? 0),
      wealth: Number(c.rankings?.countryWealth?.value ?? 0),
      activeWarsCount: Array.isArray(c.warsWith) ? c.warsWith.length : 0,
      weeklyRank: Number(c.rankings?.weeklyCountryDamages?.rank ?? 999),
      weeklyTier: String(c.rankings?.weeklyCountryDamages?.tier ?? 'bronze'),
      incomeTax: Number(c.taxes?.income ?? 0),
      marketTax: Number(c.taxes?.market ?? 0),
    };
  });

  const iraqSummary = countries.find((c) => c.isIraq) ?? countries[0];

  const activeFronts: BattleFront[] = (battlesPaged?.items ?? []).map((b) => {
    const atkId = b.attacker?.country ?? '';
    const defId = b.defender?.country ?? '';
    const atkInfo = countryMap.get(atkId) ?? { name: 'Unknown', nameAr: 'غير معروف', code: 'xx' };
    const defInfo = countryMap.get(defId) ?? { name: 'Unknown', nameAr: 'غير معروف', code: 'xx' };
    return {
      id: b._id,
      type: b.type || 'battle',
      attackerCountryId: atkId,
      attackerName: atkInfo.nameAr,
      attackerCode: atkInfo.code,
      attackerDamage: Number(b.attacker?.damages ?? 0),
      attackerHits: Number(b.attacker?.hitCount ?? 0),
      defenderCountryId: defId,
      defenderName: defInfo.nameAr,
      defenderCode: defInfo.code,
      defenderDamage: Number(b.defender?.damages ?? 0),
      defenderHits: Number(b.defender?.hitCount ?? 0),
      involvesIraq: atkId === iraqRaw._id || defId === iraqRaw._id,
      involvesAlliance: allianceCountryIds.has(atkId) || allianceCountryIds.has(defId),
      involvesAlly: iraqAlliesSet.has(atkId) || iraqAlliesSet.has(defId),
      createdAt: b.createdAt,
    };
  });

  const allianceFrontsCount = activeFronts.filter(
    (f) => f.involvesIraq || f.involvesAlliance || f.involvesAlly
  ).length;

  const allianceSummary: AllianceSummary = iraqAllianceRaw
    ? {
        id: iraqAllianceRaw._id,
        name: iraqAllianceRaw.name,
        memberCount: (iraqAllianceRaw.memberCountries ?? []).length,
        weeklyDamage: Number(iraqAllianceRaw.rankings?.allianceWeeklyDamages?.value ?? 0),
        totalDamage: Number(iraqAllianceRaw.rankings?.allianceDamages?.value ?? 0),
        estimatedDailyDamage: Math.round(
          Number(iraqAllianceRaw.rankings?.allianceWeeklyDamages?.value ?? 0) / 7
        ),
        population: Number(iraqAllianceRaw.rankings?.alliancePopulation?.value ?? 0),
        development: Number(
          iraqAllianceRaw.rankings?.allianceDevelopment?.value ?? iraqAllianceRaw.currentDevelopment ?? 0
        ),
        weeklyDamagePerCitizen: Number(
          iraqAllianceRaw.rankings?.allianceWeeklyDamagesPerCitizen?.value ?? 0
        ),
        weeklyRank: Number(iraqAllianceRaw.rankings?.allianceWeeklyDamages?.rank ?? 0),
        activeFrontsCount: allianceFrontsCount,
      }
    : {
        id: 'iraq-coalition',
        name: 'تحالف العراق',
        memberCount: iraqAlliesSet.size + 1,
        weeklyDamage: countries
          .filter((c) => c.isIraq || c.isIraqAlly)
          .reduce((s, c) => s + c.weeklyDamage, 0),
        totalDamage: countries
          .filter((c) => c.isIraq || c.isIraqAlly)
          .reduce((s, c) => s + c.totalDamage, 0),
        estimatedDailyDamage: Math.round(
          countries
            .filter((c) => c.isIraq || c.isIraqAlly)
            .reduce((s, c) => s + c.weeklyDamage, 0) / 7
        ),
        population: countries
          .filter((c) => c.isIraq || c.isIraqAlly)
          .reduce((s, c) => s + c.activePopulation, 0),
        development: countries
          .filter((c) => c.isIraq || c.isIraqAlly)
          .reduce((s, c) => s + c.development, 0),
        weeklyDamagePerCitizen: 0,
        weeklyRank: 0,
        activeFrontsCount: allianceFrontsCount,
      };

  // Fetch recent Iraqi citizens + Iraqi MUs for real active fighter coverage
  const [iraqUsersPage, latestMusPage, dimeoMu] = await Promise.all([
    trpcGet<{ items: Array<{ _id: string }> }>('user.getUsersByCountry', {
      countryId: iraqRaw._id,
      limit: 15,
    }).catch(() => ({ items: [] })),
    trpcGet<{ items: any[] }>('mu.getManyPaginated', { limit: 50 }).catch(() => ({ items: [] })),
    trpcGet<any>('mu.getById', { muId: '698c31a3ac44388ff13ea32a' }, 5000).catch(() => null),
  ]);

  const muNameMap = new Map<string, string>();
  for (const m of latestMusPage?.items ?? []) {
    if (m._id && m.name) muNameMap.set(m._id, m.name);
  }
  if (dimeoMu?._id && dimeoMu?.name) {
    muNameMap.set(dimeoMu._id, dimeoMu.name);
  }

  // Enrich top MUs (first 18 weekly MUs + top total MUs)
  const topWeeklyRankMus = (weeklyMuRank?.items ?? []).slice(0, 18);
  const topTotalRankMus = (totalMuRank?.items ?? []).slice(0, 12);
  const uniqueMuIds = Array.from(
    new Set([
      ...topWeeklyRankMus.map((m: any) => m.mu),
      ...topTotalRankMus.map((m: any) => m.mu),
      '698c31a3ac44388ff13ea32a',
    ])
  ).slice(0, 22);

  const muDetails = await mapWithConcurrency(uniqueMuIds, 6, async (muId) => {
    const mu = await trpcGet<any>('mu.getById', { muId }, 5000);
    if (!mu?._id) return null;
    muNameMap.set(mu._id, mu.name);
    return mu;
  });
  const muByIdMap = new Map<string, any>(muDetails.map((m) => [m._id, m]));

  const buildMuSummary = (rankItem: any): MuSummary => {
    const detail = muByIdMap.get(rankItem.mu);
    const cId = detail?.country ?? '';
    const cInfo = countryMap.get(cId) ?? { name: 'Unknown', nameAr: 'تحالف دولي', code: 'xx' };
    const weeklyDmg = Number(
      rankItem.type === 'muWeeklyDamages'
        ? rankItem.value
        : detail?.rankings?.muWeeklyDamages?.value ?? 0
    );
    const totalDmg = Number(
      rankItem.type === 'muDamages'
        ? rankItem.value
        : detail?.rankings?.muDamages?.value ?? 0
    );
    return {
      id: rankItem.mu,
      name: detail?.name ?? `MU-${String(rankItem.mu).slice(-5)}`,
      countryId: cId,
      countryName: cInfo.nameAr,
      countryCode: cInfo.code,
      memberCount: Array.isArray(detail?.members) ? detail.members.length : 0,
      level: Number(detail?.leveling?.level ?? 1),
      weeklyDamage: weeklyDmg,
      totalDamage: totalDmg,
      estimatedDailyDamage: Math.round(weeklyDmg / 7),
      monthlyDamage: Number(detail?.leveling?.monthlyDamages ?? 0),
      rank: Number(rankItem.rank ?? 0),
      tier: String(rankItem.tier ?? ''),
      avatarUrl: detail?.avatarUrl,
    };
  };

  const topWeeklyMus = topWeeklyRankMus.map(buildMuSummary);
  const topTotalMus = topTotalRankMus.map(buildMuSummary);

  // Collect candidate user IDs to scan live skills/pills/debuffs/playstyles:
  // 1) Iraq & Alliance users in global weekly ranking
  // 2) Active Iraqi MU members (from DiMeo + any Iraq/Alliance MUs in topWeeklyMus)
  // 3) Recent Iraqi citizens from getUsersByCountry
  // 4) Global top 10 weekly users + top 6 total users
  const weeklyRankUsers = weeklyUsersRank?.items ?? [];
  const totalRankUsers = totalUsersRank?.items ?? [];

  const iraqAndAllianceRankUserIds = weeklyRankUsers
    .filter((u: any) => u.country === iraqRaw._id || allianceCountryIds.has(u.country) || iraqAlliesSet.has(u.country))
    .slice(0, 16)
    .map((u: any) => u.user);

  const iraqMuMemberIds = Array.isArray(dimeoMu?.members) ? dimeoMu.members.slice(0, 14) : [];
  const iraqRecentIds = (iraqUsersPage?.items ?? []).slice(0, 6).map((u) => u._id);
  const globalTopIds = weeklyRankUsers.slice(0, 10).map((u: any) => u.user);
  const globalTotalIds = totalRankUsers.slice(0, 6).map((u: any) => u.user);

  const allIdsToScan = Array.from(
    new Set([...iraqAndAllianceRankUserIds, ...iraqMuMemberIds, ...iraqRecentIds, ...globalTopIds, ...globalTotalIds])
  ).slice(0, 42);

  const scannedCitizens = await mapWithConcurrency(allIdsToScan, 8, (uid) =>
    scanUserSnapshot(uid, countryMap, muNameMap)
  );
  const citizenById = new Map<string, CitizenSnapshot>(scannedCitizens.map((c) => [c.id, c]));

  const iraqSample = scannedCitizens
    .filter((c) => c.countryId === iraqRaw._id)
    .sort((a, b) => b.weeklyDamage - a.weeklyDamage || b.level - a.level);
  const allianceSample = scannedCitizens
    .filter(
      (c) => c.countryId === iraqRaw._id || allianceCountryIds.has(c.countryId) || iraqAlliesSet.has(c.countryId)
    )
    .sort((a, b) => b.weeklyDamage - a.weeklyDamage || b.level - a.level);

  // Build leaderboards preserving exact ranking order
  const topWeeklyCitizens: CitizenSnapshot[] = weeklyRankUsers.slice(0, 20).map((item: any) => {
    const scanned = citizenById.get(item.user);
    if (scanned) return { ...scanned, weeklyDamage: Number(item.value ?? scanned.weeklyDamage) };
    const cInfo = countryMap.get(item.country) ?? { name: 'Unknown', nameAr: 'غير معروف', code: 'xx' };
    return {
      id: item.user,
      username: `مقاتل #${item.rank}`,
      countryId: item.country ?? '',
      countryName: cInfo.nameAr,
      countryCode: cInfo.code,
      muId: item.mu,
      muName: item.mu ? muNameMap.get(item.mu) : undefined,
      level: 0,
      weeklyDamage: Number(item.value ?? 0),
      totalDamage: 0,
      estimatedDailyDamage: Math.round(Number(item.value ?? 0) / 7),
      playstyle: 'war',
      isPilled: false,
      hasDebuff: false,
      isPillReady: false,
      buffsPercent: 0,
      debuffsPercent: 0,
      hungerCurrent: 0,
      hungerMax: 4,
      healthCurrent: 0,
      healthMax: 100,
      energyCurrent: 0,
      energyMax: 100,
      skills: {},
      source: 'live',
    };
  });

  const topTotalCitizens: CitizenSnapshot[] = totalRankUsers.slice(0, 15).map((item: any) => {
    const scanned = citizenById.get(item.user);
    if (scanned) return { ...scanned, totalDamage: Number(item.value ?? scanned.totalDamage) };
    const cInfo = countryMap.get(item.country) ?? { name: 'Unknown', nameAr: 'غير معروف', code: 'xx' };
    return {
      id: item.user,
      username: `مقاتل #${item.rank}`,
      countryId: item.country ?? '',
      countryName: cInfo.nameAr,
      countryCode: cInfo.code,
      muId: item.mu,
      muName: item.mu ? muNameMap.get(item.mu) : undefined,
      level: 0,
      weeklyDamage: 0,
      totalDamage: Number(item.value ?? 0),
      estimatedDailyDamage: 0,
      playstyle: 'war',
      isPilled: false,
      hasDebuff: false,
      isPillReady: false,
      buffsPercent: 0,
      debuffsPercent: 0,
      hungerCurrent: 0,
      hungerMax: 4,
      healthCurrent: 0,
      healthMax: 100,
      energyCurrent: 0,
      energyMax: 100,
      skills: {},
      source: 'live',
    };
  });

  return {
    sourceMode: 'live',
    sourceNoteAr: `مباشر من WarEra API — تم فحص ${scannedCitizens.length} مواطناً نشطاً في العينة المباشرة (${iraqSample.length} من العراق، ${allianceSample.length} من التحالف والحلفاء).`,
    fetchedAt: new Date().toISOString(),
    scannedCitizensCount: scannedCitizens.length,
    iraq: iraqSummary,
    alliance: allianceSummary,
    alliesCount: iraqAlliesSet.size,
    countries: countries.sort((a, b) => b.weeklyDamage - a.weeklyDamage),
    activeFronts,
    topWeeklyCitizens,
    topTotalCitizens,
    topWeeklyMus,
    topTotalMus,
    iraqCitizensSample: iraqSample,
    iraqPillStats: summarizePillReadiness(iraqSample),
    iraqRoleBreakdown: summarizeRoleBreakdown(iraqSample.map((c) => c.playstyle)),
    alliancePillStats: summarizePillReadiness(allianceSample),
    allianceRoleBreakdown: summarizeRoleBreakdown(allianceSample.map((c) => c.playstyle)),
  };
}

async function getOverviewWithCache(forceRefresh = false): Promise<OverviewPayload> {
  const key = 'overview';
  const cached = memoryCache.get(key) as CacheEntry<OverviewPayload> | undefined;
  if (!forceRefresh && cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  try {
    const liveData = await fetchLiveOverview();
    memoryCache.set(key, { data: liveData, expiresAt: Date.now() + CACHE_TTL_MS });
    return liveData;
  } catch (err) {
    console.warn('WarEra live fetch failed, falling back to demo payload:', (err as Error).message);
    if (cached) {
      return {
        ...cached.data,
        sourceMode: 'partial-live',
        sourceNoteAr: 'بيانات مخزنة مؤقتاً من آخر اتصال مباشر بسبب ضغط الخادم المؤقت.',
      };
    }
    return buildDemoOverviewPayload();
  }
}

async function createApp() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  app.get('/api/warera/overview', async (req, res) => {
    const refresh = req.query.refresh === '1';
    const data = await getOverviewWithCache(refresh);
    res.json(data);
  });

  app.get('/api/warera/lookup-user', async (req, res) => {
    const q = String(req.query.q ?? '').trim();
    if (!q) {
      res.status(400).json({ error: 'يرجى إدخال معرف اللاعب (User ID).' });
      return;
    }

    try {
      const countriesRaw = await trpcGet<any[]>('country.getAllCountries');
      const countryMap = new Map<string, { name: string; nameAr: string; code: string }>();
      for (const c of countriesRaw) {
        countryMap.set(c._id, {
          name: c.name,
          nameAr: getCountryNameAr(c.code, c.name),
          code: c.code || 'xx',
        });
      }

      const snapshot = await scanUserSnapshot(q, countryMap, new Map());
      if (!snapshot) {
        res.status(404).json({ error: 'لم يتم العثور على هذا اللاعب في واجهة WarEra.' });
        return;
      }
      res.json({ citizen: snapshot, fetchedAt: new Date().toISOString() });
    } catch (err) {
      res.status(404).json({
        error: `تعذر جلب بيانات اللاعب (${(err as Error).message}). تأكد من صحة معرف اللاعب (User ID).`,
      });
    }
  });

  app.get('/api/warera/lookup-mu', async (req, res) => {
    const id = String(req.query.id ?? '').trim();
    if (!id) {
      res.status(400).json({ error: 'يرجى إدخال معرف الوحدة العسكرية (MU ID).' });
      return;
    }

    try {
      const [mu, countriesRaw] = await Promise.all([
        trpcGet<any>('mu.getById', { muId: id }),
        trpcGet<any[]>('country.getAllCountries'),
      ]);

      if (!mu?._id) {
        res.status(404).json({ error: 'لم يتم العثور على هذه الوحدة العسكرية.' });
        return;
      }

      const countryMap = new Map<string, { name: string; nameAr: string; code: string }>();
      for (const c of countriesRaw) {
        countryMap.set(c._id, {
          name: c.name,
          nameAr: getCountryNameAr(c.code, c.name),
          code: c.code || 'xx',
        });
      }

      const memberIds: string[] = Array.isArray(mu.members) ? mu.members.slice(0, 25) : [];
      const muNameMap = new Map<string, string>([[mu._id, mu.name]]);
      const members = await mapWithConcurrency(memberIds, 8, (uid) =>
        scanUserSnapshot(uid, countryMap, muNameMap)
      );

      const cInfo = countryMap.get(mu.country) ?? {
        name: 'Unknown',
        nameAr: 'غير معروفة',
        code: 'xx',
      };

      const weeklyDamage = Number(mu.rankings?.muWeeklyDamages?.value ?? 0);
      const totalDamage = Number(mu.rankings?.muDamages?.value ?? 0);

      const summary: MuSummary = {
        id: mu._id,
        name: mu.name,
        countryId: mu.country ?? '',
        countryName: cInfo.nameAr,
        countryCode: cInfo.code,
        memberCount: Array.isArray(mu.members) ? mu.members.length : members.length,
        level: Number(mu.leveling?.level ?? 1),
        weeklyDamage,
        totalDamage,
        estimatedDailyDamage: Math.round(weeklyDamage / 7),
        monthlyDamage: Number(mu.leveling?.monthlyDamages ?? 0),
        rank: Number(mu.rankings?.muWeeklyDamages?.rank ?? 0),
        tier: String(mu.rankings?.muWeeklyDamages?.tier ?? ''),
        avatarUrl: mu.avatarUrl,
        pillStats: summarizePillReadiness(members),
        roleBreakdown: summarizeRoleBreakdown(members.map((m) => m.playstyle)),
      };

      res.json({
        mu: summary,
        members,
        totalMembersInMu: Array.isArray(mu.members) ? mu.members.length : members.length,
        scannedCount: members.length,
        fetchedAt: new Date().toISOString(),
      });
    } catch (err) {
      res.status(404).json({
        error: `تعذر جلب بيانات الوحدة العسكرية (${(err as Error).message}).`,
      });
    }
  });

  app.post('/api/ai/recommend-build', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error:
          'مفتاح الذكاء الاصطناعي (GEMINI_API_KEY) غير مضبوط في إعدادات الخادم (Settings > Secrets). تعمل الحاسبة الرياضية الفورية بشكل كامل دون الحاجة للمفتاح.',
      });
      return;
    }

    const {
      level = 30,
      companiesOwned = 2,
      workersCount = 2,
      playstyle = 'war',
      pillUsage = 'standard',
      budgetTier = 'medium',
      recommendedSkills = {},
    } = req.body ?? {};

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const prompt = `حلل وضع هذا اللاعب في لعبة WarEra وقدم له أفضل خطة بناء وتجهيز عسكري/اقتصادي بالعربية:
- المستوى (Level): ${level}
- عدد الشركات: ${companiesOwned}
- عدد العمال: ${workersCount}
- النمط المطلوب: ${playstyle}
- استخدام الكبسولات (Pills +60% لمدة 8 ساعات يتبعه تأثير سلبي 15.5 ساعة): ${pillUsage}
- الميزانية التقريبية للعتاد: ${budgetTier}
- التوزيع الرياضي المبدئي للمهارات: ${JSON.stringify(recommendedSkills)}

معلومات اللعبة الدقيقة:
- الأسلحة: Knife (شائع), Gun (غير شائع), Rifle (نادر), Sniper (ملحمي), Tank (أسطوري), Jet (خرافي).
- الدروع: Helmet (يزيد Crit Damage), Chest & Pants (Armor مع soft-cap بعد 50%), Boots (Dodge), Gloves (Precision للوصول لـ 100%).
- الذخيرة: Light (+10%), Medium (+20%), Heavy (+40%).
- الطعام: Bread (+10% HP), Steak (+15% HP), Cooked Fish (+20% HP).`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction:
          'أنت مستشار تكتيكي خبير في لعبة WarEra تخدم مجتمع العراق والتحالف. قدم نصائح دقيقة، واقعية، مختصرة، وباللغة العربية فقط بدون مبالغات، مع التركيز على نسب السلاح والدروع والوصول لدقة 100% وتجنب فخ الديباف.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              recommendedPathTitle: { type: 'string' },
              skillDistributionSummary: { type: 'string' },
              recommendedEquipmentSet: {
                type: 'object',
                properties: {
                  weapon: { type: 'string' },
                  helmet: { type: 'string' },
                  chestAndPants: { type: 'string' },
                  boots: { type: 'string' },
                  gloves: { type: 'string' },
                  ammoAndFood: { type: 'string' },
                  pillStrategy: { type: 'string' },
                },
                required: [
                  'weapon',
                  'helmet',
                  'chestAndPants',
                  'boots',
                  'gloves',
                  'ammoAndFood',
                  'pillStrategy',
                ],
              },
              ratioTargets: {
                type: 'array',
                items: { type: 'string' },
              },
              warGuideSteps: {
                type: 'array',
                items: { type: 'string' },
              },
              tradeoffsAndWarnings: {
                type: 'array',
                items: { type: 'string' },
              },
            },
            required: [
              'recommendedPathTitle',
              'skillDistributionSummary',
              'recommendedEquipmentSet',
              'ratioTargets',
              'warGuideSteps',
              'tradeoffsAndWarnings',
            ],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'لم يُرجع نموذج الذكاء الاصطناعي نصاً صالحاً.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json({ recommendation: parsed, generatedAt: new Date().toISOString() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'خطأ غير معروف';
      res.status(500).json({ error: `تعذر الحصول على توصية الذكاء الاصطناعي: ${msg}` });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(process.cwd(), 'dist');

  if (isProd && fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`War 7ayawi server listening on http://localhost:${port}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
