import 'dotenv/config';
import express from 'express';
import crypto from 'node:crypto';
import fs from 'fs';
import path from 'path';
import { AsyncLocalStorage } from 'node:async_hooks';
import { GoogleGenAI } from '@google/genai';
import type {
  AiAdvisorMode,
  AllianceSummary,
  BattleFront,
  CitizenSnapshot,
  CoalitionRolesPayload,
  CountrySummary,
  CustomRoleRule,
  GovernmentLeader,
  GovernmentSnapshot,
  MarketIntelligencePayload,
  MarketOrderbookItem,
  MuLeagueEntry,
  MuLeaguesPayload,
  MuSummary,
  OverviewPayload,
  PastBattleRecord,
  PoliticalPartyInfo,
  PoliticsArchivePayload,
  PoliticsTimelineEntry,
  ProxyCountriesPayload,
  ProxyCountrySnapshot,
  SkillKey,
  TimeMachinePoint,
  WarHistoryPayload,
} from './src/types/warera.ts';
import {
  buildCoalitionRolesPayload,
  type ScannedRoleCitizen,
} from './src/lib/coalitionRoles.ts';
import {
  analyzePillReadiness,
  classifyCitizenPlaystyle,
  summarizePillReadiness,
  summarizeRoleBreakdown,
} from './src/lib/wareraMath.ts';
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
} from './src/lib/muLeagues.ts';
import { getCountryNameAr } from './src/lib/countryNamesAr.ts';
import { buildDemoOverviewPayload } from './src/lib/demoData.ts';
import { evaluatePlayerTitles } from './src/lib/playerTitles.ts';

const WARERA_BASE = 'https://api2.warera.io/trpc';
const wareraApiKeyContext = new AsyncLocalStorage<string>();

function sanitizeWarEraApiKey(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 256) return '';
  // Reject control characters / newlines to prevent header injection
  if (/[\r\n\0-\x1f\x7f]/.test(trimmed)) return '';
  return trimmed;
}

function hasServerWarEraApiKey(): boolean {
  return Boolean(sanitizeWarEraApiKey(process.env.WARERA_API_KEY));
}

function getActiveWarEraApiKey(): string {
  const reqKey = sanitizeWarEraApiKey(wareraApiKeyContext.getStore());
  if (reqKey) return reqKey;
  return sanitizeWarEraApiKey(process.env.WARERA_API_KEY);
}

function buildWarEraHeaders(): Record<string, string> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  const key = getActiveWarEraApiKey();
  if (key) {
    headers['X-API-Key'] = key;
  }
  return headers;
}
const IRAQ_ID = '683ddd2c24b5a2e114af15c3';
const DIMEO_ID = '698c31a3ac44388ff13ea32a';
const CACHE_TTL_MS = 3_600_000; // 1 hour light refresh
const LEAGUES_CACHE_TTL_MS = 3_600_000; // 1 hour light refresh

// Verified live MU IDs for Iraq, Lebanon (United Iraqi Force), and Oman (DiMeo)
// supplemented dynamically via mu.getManyPaginated search calls.
const CURATED_REGIONAL_MU_IDS = [
  '68c5e3a9b762d7b2c0611882', // United Iraqi Force (Lebanon, stateArmy, Master)
  '698c31a3ac44388ff13ea32a', // DiMeo (Oman, Diamond)
  '6a6787cfedbb5b90c62b1e78', // storm division (Iraq, stateArmy)
  '68b974d6c651a66b2ddf12f3', // Ordinanza (Iraq, stateArmy)
  '69a3817db3997f58ff8213cc', // Iraqi Force 6.9 (Iraq)
  '698c150574831a9507811709', // Band of the Hawk (Iraq)
  '697bb3ab31ca5e2674b4256c', // Raven (Iraq)
  '6b11697bfc3b965ceaf3987b', // Lebanon Liberation (Lebanon)
  '6b2f2846af406b3cd919bb76', // IRAQ ELITE (Iraq)
  '6b2166e27025ecc4d67ecca7', // IRAQI (Iraq)
  '6b2716e8a4fa14d89a1a7333', // Iraqi Grave Forces (Iraq)
  '6b1cb7aa3efcd3dfb1739a16', // United Maysan Forces (Iraq)
];
const REGIONAL_CODES = new Set(['iq', 'lb', 'om', 'sa']);

interface CacheEntry<T> {
  expiresAt: number;
  data: T;
}

const memoryCache = new Map<string, CacheEntry<unknown>>();

async function trpcGet<T>(procedure: string, input?: unknown, timeoutMs = 8000, retries = 2): Promise<T> {
  const url =
    input === undefined
      ? `${WARERA_BASE}/${procedure}`
      : `${WARERA_BASE}/${procedure}?input=${encodeURIComponent(JSON.stringify(input))}`;

  let lastErr: Error | null = null;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: buildWarEraHeaders(),
      });
      if (res.status === 429 && attempt < retries) {
        await new Promise((r) => setTimeout(r, 650 * (attempt + 1)));
        continue;
      }
      if (!res.ok) {
        throw new Error(`WarEra API ${procedure} failed with HTTP ${res.status}`);
      }
      const json = (await res.json()) as { result?: { data?: T } };
      if (!json.result || json.result.data === undefined) {
        throw new Error(`WarEra API ${procedure} returned empty payload`);
      }
      return json.result.data;
    } catch (err) {
      lastErr = err as Error;
      if (attempt < retries && /429|fetch failed|abort/i.test(lastErr.message)) {
        await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
        continue;
      }
      throw lastErr;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastErr ?? new Error(`WarEra API ${procedure} failed`);
}

async function trpcBatchGet<T = any>(
  calls: Array<{ procedure: string; input?: unknown }>,
  timeoutMs = 10000,
  retries = 2
): Promise<Array<T | null>> {
  if (calls.length === 0) return [];
  const procs = calls.map((c) => c.procedure).join(',');
  const inputObj: Record<string, unknown> = {};
  calls.forEach((c, idx) => {
    inputObj[String(idx)] = c.input ?? {};
  });
  const url = `${WARERA_BASE}/${procs}?batch=1&input=${encodeURIComponent(JSON.stringify(inputObj))}`;

  let lastErr: Error | null = null;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: buildWarEraHeaders(),
      });
      if (res.status === 429 && attempt < retries) {
        await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
        continue;
      }
      if (!res.ok) {
        throw new Error(`WarEra batch API failed with HTTP ${res.status}`);
      }
      const json = (await res.json()) as Array<{ result?: { data?: T } }>;
      if (!Array.isArray(json)) return calls.map(() => null);
      return calls.map((_, idx) => json[idx]?.result?.data ?? null);
    } catch (err) {
      lastErr = err as Error;
      if (attempt < retries && /429|fetch failed|abort/i.test(lastErr.message)) {
        await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
        continue;
      }
      throw lastErr;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastErr ?? new Error('WarEra batch API failed');
}

async function getCountriesRawCached(): Promise<any[]> {
  const key = 'raw:countries';
  const cached = memoryCache.get(key) as CacheEntry<any[]> | undefined;
  if (cached && cached.expiresAt > Date.now()) return cached.data;
  const data = await trpcGet<any[]>('country.getAllCountries');
  memoryCache.set(key, { data, expiresAt: Date.now() + 3_600_000 });
  return data;
}

async function getMuWeeklyRankingCached(): Promise<{ tierValues?: any; count?: number; items?: any[] }> {
  const key = 'raw:muWeeklyRank';
  const cached = memoryCache.get(key) as CacheEntry<{ tierValues?: any; count?: number; items?: any[] }> | undefined;
  if (cached && cached.expiresAt > Date.now()) return cached.data;
  const data = await trpcGet<{ tierValues?: any; count?: number; items?: any[] }>('ranking.getRanking', {
    rankingType: 'muWeeklyDamages',
  });
  memoryCache.set(key, { data, expiresAt: Date.now() + 3_600_000 });
  return data;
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

function buildCitizenFromBatch(
  lite: any,
  skillData: any,
  countryMap: Map<string, { name: string; nameAr: string; code: string }>,
  muNameMap: Map<string, string>
): CitizenSnapshot | null {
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
  const wealth = Number(
    lite.rankings?.userWealth?.value ??
      lite.wealth ??
      lite.wallet?.money ??
      lite.money ??
      0
  );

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
    wealth: Number.isFinite(wealth) && wealth >= 0 ? Math.round(wealth) : 0,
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
    lastConnectionAt: lite.dates?.lastConnectionAt || undefined,
    lastWorkAt: lite.dates?.lastWorkAt || undefined,
    militaryRank: Number(lite.militaryRank ?? 0),
    weeklyRank: Number(lite.rankings?.weeklyUserDamages?.rank ?? 0) || undefined,
    totalDamageRank: Number(lite.rankings?.userDamages?.rank ?? 0) || undefined,
    wealthRank: Number(lite.rankings?.userWealth?.rank ?? 0) || undefined,
    bountyTotal: Number(lite.rankings?.userBounty?.value ?? 0) || 0,
    bountyRank: Number(lite.rankings?.userBounty?.rank ?? 0) || undefined,
    mercenaryEarnings: Number(lite.rankings?.userMercenaryEarnings?.value ?? 0) || 0,
    casesOpened: Number(lite.rankings?.userCasesOpened?.value ?? 0) || 0,
    skills: skillLevels,
    source: 'live',
  };
}

async function resolveCitizensByQuery(
  rawQuery: string,
  countryMap: Map<string, { name: string; nameAr: string; code: string }>,
  muNameMap: Map<string, string>,
  maxMatches = 6
): Promise<CitizenSnapshot[]> {
  const query = rawQuery.trim();
  if (!query) return [];

  if (/^[a-f0-9]{24}$/i.test(query)) {
    const one = await scanUserSnapshot(query, countryMap, muNameMap).catch(() => null);
    return one ? [one] : [];
  }

  let candidateIds: string[] = [];
  try {
    const users = await trpcGet<string[]>('search.searchUsers', { searchText: query }, 7000, 1);
    if (Array.isArray(users)) {
      candidateIds = users.filter((id) => typeof id === 'string' && /^[a-f0-9]{24}$/i.test(id));
    }
  } catch {
    // Fallback to search.searchAnything
  }

  if (candidateIds.length === 0) {
    try {
      const anything = await trpcGet<{ userIds?: string[] }>(
        'search.searchAnything',
        { searchText: query },
        7000,
        1
      );
      if (Array.isArray(anything?.userIds)) {
        candidateIds = anything.userIds.filter((id) => typeof id === 'string' && /^[a-f0-9]{24}$/i.test(id));
      }
    } catch {
      // ignore search endpoint failure
    }
  }

  if (candidateIds.length === 0) return [];
  const sliced = Array.from(new Set(candidateIds)).slice(0, maxMatches);

  const [liteList, skillsList] = await Promise.all([
    trpcBatchGet<any>(sliced.map((uid) => ({ procedure: 'user.getUserLite', input: { userId: uid } }))),
    trpcBatchGet<any>(sliced.map((uid) => ({ procedure: 'user.getUserSkills', input: { userId: uid } }))),
  ]);

  const missingMuIds = Array.from(
    new Set(
      liteList
        .map((l) => l?.mu)
        .filter((muId): muId is string => typeof muId === 'string' && Boolean(muId) && !muNameMap.has(muId))
    )
  ).slice(0, 8);

  if (missingMuIds.length > 0) {
    try {
      const muDetails = await trpcBatchGet<any>(
        missingMuIds.map((muId) => ({ procedure: 'mu.getById', input: { muId } }))
      );
      muDetails.forEach((m) => {
        if (m?._id && m?.name) muNameMap.set(m._id, m.name);
      });
    } catch {
      // Non-blocking MU name enrichment
    }
  }

  const snapshots: CitizenSnapshot[] = [];
  for (let i = 0; i < sliced.length; i++) {
    const snap = buildCitizenFromBatch(liteList[i], skillsList[i], countryMap, muNameMap);
    if (snap) snapshots.push(snap);
  }

  const qLower = query.toLowerCase();
  snapshots.sort((a, b) => {
    const aExact = a.username.toLowerCase() === qLower ? 1 : 0;
    const bExact = b.username.toLowerCase() === qLower ? 1 : 0;
    if (aExact !== bExact) return bExact - aExact;
    const aStarts = a.username.toLowerCase().startsWith(qLower) ? 1 : 0;
    const bStarts = b.username.toLowerCase().startsWith(qLower) ? 1 : 0;
    if (aStarts !== bStarts) return bStarts - aStarts;
    return b.weeklyDamage - a.weeklyDamage;
  });

  return snapshots;
}

function extractPlayerQueryFromQuestion(question: string): string | null {
  const q = question.trim();
  if (!q) return null;

  // Match explicit Arabic/English player inquiry patterns
  const patterns = [
    /(?:من\s+هو|من\s+هوه|منو\s+هو|منو|معلومات\s+عن|احصائيات|إحصائيات|تقرير\s+عن|ابحث\s+عن|بحث\s+عن|افحص|فحص|القاب|ألقاب|رول|رولات)\s+(?:اللاعب|المواطن|المقاتل)?\s*[:\-]?\s*([A-Za-z0-9_.\-]{2,28})/i,
    /(?:who\s+is|search|lookup|profile\s+of|stats\s+for|titles\s+for)\s+([A-Za-z0-9_.\-]{2,28})/i,
    /([a-f0-9]{24})/i,
  ];
  for (const pat of patterns) {
    const m = q.match(pat);
    if (m?.[1]) return m[1].trim();
  }

  // Known VIP shortcuts mentioned anywhere in the question
  const lower = q.toLowerCase();
  if (/\b7ayawi\b/.test(lower)) return '7ayawi';
  if (/\boverseer\b/.test(lower)) return 'overseer';
  if (/\bkhaleesi\b/.test(lower)) return 'khaleesi';

  // Single ASCII handle typed directly
  if (/^[A-Za-z0-9_.\-]{3,24}$/.test(q)) return q;

  return null;
}

// === Continuous Rolling Coalition Role & Full Citizen Directory Scanner (tRPC Batched: 25 accounts / request) ===
const SCANNER_BATCH_SIZE = 25;
const SCANNER_INTERVAL_MS = 60_000; // Gentle 1-min tick when draining unseen queue
const CITIZEN_ROLE_TTL_MS = 3 * 3_600_000; // 3 hours before re-scanning an existing citizen

const citizenRoleRegistry = new Map<string, ScannedRoleCitizen>();
const fullCitizenRegistry = new Map<string, CitizenSnapshot>();
let latestCountryInfoMap = new Map<string, { name: string; nameAr: string; code: string }>();
let latestMuNameInfoMap = new Map<string, string>();
const candidateQueue: Array<{ userId: string; countryId: string }> = [];
const candidateQueuedSet = new Set<string>();
const countryCursorState = new Map<string, { cursor?: string; pagesFetched: number; exhausted?: boolean }>();

let latestCoalitionCountries: CountrySummary[] = [];
let latestCoalitionAllianceName = 'P.A.S.T.A.';
let latestSourceMode: 'live' | 'partial-live' | 'demo' = 'live';
let countryRoundRobinIdx = 0;
let scanCycleCount = 0;
let isScanningNow = false;
let lastSweepAt = new Date().toISOString();
let nextSweepAtMs = Date.now() + SCANNER_INTERVAL_MS;

const MARKET_TRACKED_ITEMS: Array<{
  itemCode: string;
  labelAr: string;
  category: MarketOrderbookItem['category'];
}> = [
  { itemCode: 'heavyAmmo', labelAr: 'ذخيرة ثقيلة', category: 'combat' },
  { itemCode: 'ammo', labelAr: 'ذخيرة متوسطة', category: 'combat' },
  { itemCode: 'lightAmmo', labelAr: 'ذخيرة خفيفة', category: 'combat' },
  { itemCode: 'cocain', labelAr: 'كبسولة (Pill)', category: 'pill' },
  { itemCode: 'cookedFish', labelAr: 'سمك مطبوخ', category: 'food' },
  { itemCode: 'steak', labelAr: 'ستيك', category: 'food' },
  { itemCode: 'bread', labelAr: 'خبز', category: 'food' },
  { itemCode: 'case2', labelAr: 'صندوق متقدم (Case 2)', category: 'case' },
  { itemCode: 'case1', labelAr: 'صندوق عادي (Case 1)', category: 'case' },
  { itemCode: 'steel', labelAr: 'فولاذ', category: 'resource' },
  { itemCode: 'iron', labelAr: 'حديد', category: 'resource' },
  { itemCode: 'oil', labelAr: 'نفط', category: 'resource' },
];

const priceHistoryMap = new Map<string, Array<{ time: string; price: number }>>();
const timeMachineTimeline: TimeMachinePoint[] = [];
const politicsTimeline: PoliticsTimelineEntry[] = [];

function recordTimeMachinePoint(overview: OverviewPayload) {
  const roles = getCoalitionRolesSnapshot();
  const pt: TimeMachinePoint = {
    timestamp: new Date().toISOString(),
    iraqWeeklyDamage: overview.iraq.weeklyDamage,
    iraqRank: overview.iraq.weeklyRank,
    allianceWeeklyDamage: overview.alliance.weeklyDamage,
    allianceRank: overview.alliance.weeklyRank,
    activeWarsCount: overview.iraq.activeWarsCount,
    scannedCoalitionCitizens: roles.totalTrackedCitizens,
    coalitionWarCount: roles.allianceTotals.war,
    coalitionEcoCount: roles.allianceTotals.eco,
  };
  const last = timeMachineTimeline[timeMachineTimeline.length - 1];
  if (
    !last ||
    Date.now() - Date.parse(last.timestamp) >= 45_000 ||
    last.iraqWeeklyDamage !== pt.iraqWeeklyDamage ||
    last.scannedCoalitionCitizens !== pt.scannedCoalitionCitizens
  ) {
    timeMachineTimeline.push(pt);
    if (timeMachineTimeline.length > 40) timeMachineTimeline.shift();
  }

  const polEntry: PoliticsTimelineEntry = {
    timestamp: pt.timestamp,
    incomeTax: overview.iraq.incomeTax,
    marketTax: overview.iraq.marketTax,
    presidentName: overview.iraqGovernment?.president?.username ?? 'غير محدد',
    ministersCount: overview.iraqGovernment?.ministers.length ?? 0,
    congressCount: overview.iraqGovernment?.congressCount ?? 0,
  };
  const lastPol = politicsTimeline[politicsTimeline.length - 1];
  if (
    !lastPol ||
    lastPol.incomeTax !== polEntry.incomeTax ||
    lastPol.marketTax !== polEntry.marketTax ||
    lastPol.presidentName !== polEntry.presidentName ||
    lastPol.ministersCount !== polEntry.ministersCount
  ) {
    politicsTimeline.push(polEntry);
    if (politicsTimeline.length > 30) politicsTimeline.shift();
  }
}

function enqueueRoleCandidate(userId: string, countryId: string) {
  if (!userId || !countryId) return;
  const existing = citizenRoleRegistry.get(userId);
  if (existing && Date.now() - Date.parse(existing.updatedAt) < CITIZEN_ROLE_TTL_MS) return;
  if (candidateQueuedSet.has(userId)) return;
  candidateQueuedSet.add(userId);
  candidateQueue.push({ userId, countryId });
}

function classifyFromSkillsPayload(userId: string, countryId: string, skillData: any): ScannedRoleCitizen | null {
  if (!skillData?._id) return null;
  const skillsObj = skillData.skills ?? {};
  const skillLevels = extractSkillLevels(skillsObj);
  const playstyle = classifyCitizenPlaystyle(skillLevels);
  const buffsPercent = Number(skillsObj.attack?.buffsPercent ?? 0);
  const debuffsPercent = Number(skillsObj.attack?.debuffsPercent ?? 0);
  const hungerCurrent = Number(skillsObj.hunger?.currentBarValue ?? 0);
  const hungerMax = Number(skillsObj.hunger?.total ?? skillsObj.hunger?.value ?? 4);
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

  return {
    userId,
    countryId,
    level: Number(skillData.leveling?.level ?? 1),
    playstyle,
    isPilled: readiness.isPilled,
    hasDebuff: readiness.hasDebuff,
    isPillReady: readiness.isPillReady,
    updatedAt: new Date().toISOString(),
  };
}

async function runCoalitionScanStep(batchesToRun = 1): Promise<void> {
  if (isScanningNow) return;
  const coalitionMembers = latestCoalitionCountries.filter((c) => c.isIraq || c.isInIraqAlliance);
  if (coalitionMembers.length === 0) return;

  isScanningNow = true;
  try {
    for (let b = 0; b < batchesToRun; b++) {
      // Top up candidateQueue from next 3 coalition countries if below 25
      if (candidateQueue.length < SCANNER_BATCH_SIZE) {
        const countriesToPull: CountrySummary[] = [];
        for (let i = 0; i < Math.min(3, coalitionMembers.length); i++) {
          const c = coalitionMembers[countryRoundRobinIdx % coalitionMembers.length];
          countryRoundRobinIdx = (countryRoundRobinIdx + 1) % coalitionMembers.length;
          countriesToPull.push(c);
        }

        const pageCalls = countriesToPull.map((c) => {
          const st = countryCursorState.get(c.id);
          return {
            procedure: 'user.getUsersByCountry',
            input:
              st?.cursor && !st.exhausted
                ? { countryId: c.id, limit: 50, cursor: st.cursor }
                : { countryId: c.id, limit: 50 },
          };
        });

        const pages = await trpcBatchGet<{ items?: Array<{ _id: string }>; nextCursor?: string }>(
          pageCalls,
          9000,
          1
        ).catch(() => []);

        pages.forEach((page, idx) => {
          const country = countriesToPull[idx];
          if (!country || !page) return;
          const items = page.items ?? [];
          for (const item of items) {
            enqueueRoleCandidate(item._id, country.id);
          }
          const prevPages = countryCursorState.get(country.id)?.pagesFetched ?? 0;
          if (page.nextCursor) {
            countryCursorState.set(country.id, {
              cursor: page.nextCursor,
              pagesFetched: prevPages + 1,
              exhausted: false,
            });
          } else {
            // Reached end of country roster; wrap back to page 1 on future cycle
            countryCursorState.set(country.id, {
              cursor: undefined,
              pagesFetched: 0,
              exhausted: true,
            });
          }
        });
      }

      if (candidateQueue.length === 0) break;
      const chunk = candidateQueue.splice(0, SCANNER_BATCH_SIZE);
      chunk.forEach((item) => candidateQueuedSet.delete(item.userId));

      const [liteResults, skillsResults] = await Promise.all([
        trpcBatchGet<any>(
          chunk.map((item) => ({ procedure: 'user.getUserLite', input: { userId: item.userId } })),
          10000,
          1
        ).catch(() => []),
        trpcBatchGet<any>(
          chunk.map((item) => ({ procedure: 'user.getUserSkills', input: { userId: item.userId } })),
          10000,
          1
        ).catch(() => []),
      ]);

      chunk.forEach((cand, idx) => {
        const skillData = skillsResults[idx];
        const liteData = liteResults[idx];
        if (!cand) return;
        if (skillData) {
          const classified = classifyFromSkillsPayload(cand.userId, cand.countryId, skillData);
          if (classified) {
            citizenRoleRegistry.set(classified.userId, classified);
          }
        }
        if (liteData && skillData) {
          const snap = buildCitizenFromBatch(liteData, skillData, latestCountryInfoMap, latestMuNameInfoMap);
          if (snap) {
            fullCitizenRegistry.set(snap.id, snap);
          }
        }
      });

      scanCycleCount++;
      lastSweepAt = new Date().toISOString();
    }
  } finally {
    isScanningNow = false;
    nextSweepAtMs = Date.now() + SCANNER_INTERVAL_MS;
  }
}

function getCoalitionRolesSnapshot(): CoalitionRolesPayload {
  const nextSweepInSeconds = Math.max(0, Math.round((nextSweepAtMs - Date.now()) / 1000));
  return buildCoalitionRolesPayload({
    allianceName: latestCoalitionAllianceName,
    countries: latestCoalitionCountries,
    citizens: Array.from(citizenRoleRegistry.values()),
    scanCycleCount,
    batchSizePerRequest: SCANNER_BATCH_SIZE,
    rateLimitCeilingPerMin: 100,
    nextSweepInSeconds,
    isScanningNow,
    lastSweepAt,
    sourceMode: latestSourceMode,
  });
}

async function fetchLiveOverview(): Promise<OverviewPayload> {
  const [
    countriesRaw,
    alliancesPaged,
    battlesPaged,
    weeklyUsersRank,
    totalUsersRank,
    wealthUsersRank,
    weeklyMuRank,
    totalMuRank,
    wealthMuRank,
  ] = await Promise.all([
    getCountriesRawCached(),
    trpcGet<{ items: any[] }>('alliance.getManyPaginated', { limit: 50 }),
    trpcGet<{ items: any[] }>('battle.getBattles', { isActive: true, limit: 100 }),
    trpcGet<{ items: any[] }>('ranking.getRanking', { rankingType: 'weeklyUserDamages' }),
    trpcGet<{ items: any[] }>('ranking.getRanking', { rankingType: 'userDamages' }),
    trpcGet<{ items: any[] }>('ranking.getRanking', { rankingType: 'userWealth' }).catch(() => ({ items: [] })),
    getMuWeeklyRankingCached(),
    trpcGet<{ items: any[] }>('ranking.getRanking', { rankingType: 'muDamages' }),
    trpcGet<{ items: any[] }>('ranking.getRanking', { rankingType: 'muWealth' }).catch(() => ({ items: [] })),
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
      attackerMoneyPool: typeof b.attacker?.moneyPool === 'number' ? Number(b.attacker.moneyPool) : undefined,
      attackerOrdersCount: Array.isArray(b.attacker?.countryOrders) ? b.attacker.countryOrders.length : 0,
      defenderCountryId: defId,
      defenderName: defInfo.nameAr,
      defenderCode: defInfo.code,
      defenderDamage: Number(b.defender?.damages ?? 0),
      defenderHits: Number(b.defender?.hitCount ?? 0),
      defenderMoneyPool: typeof b.defender?.moneyPool === 'number' ? Number(b.defender.moneyPool) : undefined,
      defenderOrdersCount: Array.isArray(b.defender?.countryOrders) ? b.defender.countryOrders.length : 0,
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

  // Fetch recent Iraqi citizens + Iraqi MUs (respecting 100 req/60s WarEra API rate limit)
  const [iraqUsersPage, latestMusPage, dimeoMu] = await Promise.all([
    trpcGet<{ items: Array<{ _id: string }> }>('user.getUsersByCountry', {
      countryId: iraqRaw._id,
      limit: 30,
    }).catch(() => ({ items: [] })),
    trpcGet<{ items: any[] }>('mu.getManyPaginated', { limit: 30 }).catch(() => ({ items: [] })),
    trpcGet<any>('mu.getById', { muId: DIMEO_ID }, 6000).catch(() => null),
  ]);

  const muNameMap = new Map<string, string>();
  for (const m of latestMusPage?.items ?? []) {
    if (m._id && m.name) muNameMap.set(m._id, m.name);
  }
  if (dimeoMu?._id && dimeoMu?.name) {
    muNameMap.set(dimeoMu._id, dimeoMu.name);
  }

  // Batch-hydrate top 35 weekly MUs, top 25 total MUs, and top 25 wealth MUs (eliminates MU-xxxxx placeholders)
  const topWeeklyRankMus = (weeklyMuRank?.items ?? []).slice(0, 35);
  const topTotalRankMus = (totalMuRank?.items ?? []).slice(0, 25);
  const topWealthRankMus = (wealthMuRank?.items ?? []).slice(0, 25);
  const uniqueMuIds = Array.from(
    new Set([
      ...topWeeklyRankMus.map((m: any) => m.mu),
      ...topTotalRankMus.map((m: any) => m.mu),
      ...topWealthRankMus.map((m: any) => m.mu),
    ])
  )
    .filter((id) => Boolean(id) && id !== DIMEO_ID)
    .slice(0, 50);

  const muDetails: any[] = [];
  for (let i = 0; i < uniqueMuIds.length; i += 25) {
    const chunk = uniqueMuIds.slice(i, i + 25);
    const batch = await trpcBatchGet<any>(chunk.map((muId) => ({ procedure: 'mu.getById', input: { muId } }))).catch(
      () => []
    );
    for (const mu of batch) {
      if (mu?._id) {
        muNameMap.set(mu._id, mu.name);
        muDetails.push(mu);
      }
    }
  }
  const muByIdMap = new Map<string, any>(muDetails.map((m) => [m._id, m]));
  if (dimeoMu?._id) muByIdMap.set(dimeoMu._id, dimeoMu);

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
    const wealthVal = Number(
      rankItem.type === 'muWealth'
        ? rankItem.value
        : detail?.rankings?.muWealth?.value ?? detail?.wealth ?? 0
    );
    return {
      id: rankItem.mu,
      name: detail?.name ?? muNameMap.get(rankItem.mu) ?? `وحدة #${rankItem.rank ?? ''}`,
      countryId: cId,
      countryName: cInfo.nameAr,
      countryCode: cInfo.code,
      memberCount: Array.isArray(detail?.members) ? detail.members.length : 0,
      level: Number(detail?.leveling?.level ?? 1),
      weeklyDamage: weeklyDmg,
      totalDamage: totalDmg,
      estimatedDailyDamage: Math.round(weeklyDmg / 7),
      monthlyDamage: Number(detail?.leveling?.monthlyDamages ?? 0),
      wealth: Math.round(wealthVal),
      rank: Number(rankItem.rank ?? 0),
      tier: String(rankItem.tier ?? ''),
      avatarUrl: detail?.avatarUrl,
    };
  };

  const topWeeklyMus = topWeeklyRankMus.map(buildMuSummary);
  const topTotalMus = topTotalRankMus.map(buildMuSummary);
  const topWealthMus =
    topWealthRankMus.length > 0
      ? topWealthRankMus.map(buildMuSummary)
      : [...topWeeklyMus].sort((a, b) => (b.wealth ?? 0) - (a.wealth ?? 0)).slice(0, 25);

  // Unrestricted batched tRPC scan: collect all ranked citizens, coalition members, MU members & Iraq roster
  const boostedKey = Boolean(getActiveWarEraApiKey());
  const weeklyRankUsers = weeklyUsersRank?.items ?? [];
  const totalRankUsers = totalUsersRank?.items ?? [];
  const wealthRankUsers = wealthUsersRank?.items ?? [];

  latestCountryInfoMap = countryMap;
  latestMuNameInfoMap = muNameMap;

  const iraqAndAllianceRankUserIds = weeklyRankUsers
    .filter((u: any) => u.country === iraqRaw._id || allianceCountryIds.has(u.country) || iraqAlliesSet.has(u.country))
    .map((u: any) => u.user);

  const iraqMuMemberIds = Array.isArray(dimeoMu?.members) ? dimeoMu.members : [];
  const iraqRecentIds = (iraqUsersPage?.items ?? []).map((u) => u._id);
  const globalWeeklyTopIds = weeklyRankUsers.map((u: any) => u.user);
  const globalTotalTopIds = totalRankUsers.map((u: any) => u.user);
  const globalWealthTopIds = wealthRankUsers.map((u: any) => u.user);

  const uniqueCandidateIds = Array.from(
    new Set([
      ...globalWeeklyTopIds,
      ...iraqAndAllianceRankUserIds,
      ...globalTotalTopIds,
      ...globalWealthTopIds,
      ...iraqMuMemberIds,
      ...iraqRecentIds,
    ])
  ).filter(Boolean) as string[];

  // With an active API key, scan every discovered citizen immediately (no arbitrary 150 cap);
  // without a key, still hydrate fresh chunks safely and queue the rest for rolling background discovery.
  const allIdsToScan = boostedKey ? uniqueCandidateIds : uniqueCandidateIds.slice(0, 125);
  if (!boostedKey) {
    for (const uid of uniqueCandidateIds.slice(125)) {
      enqueueRoleCandidate(uid, iraqRaw._id);
    }
  }

  const scannedCitizens: CitizenSnapshot[] = [];
  for (let i = 0; i < allIdsToScan.length; i += 25) {
    const chunk = allIdsToScan.slice(i, i + 25);
    const [chunkLite, chunkSkills] = await Promise.all([
      trpcBatchGet<any>(chunk.map((uid) => ({ procedure: 'user.getUserLite', input: { userId: uid } }))),
      trpcBatchGet<any>(chunk.map((uid) => ({ procedure: 'user.getUserSkills', input: { userId: uid } }))),
    ]);
    for (let j = 0; j < chunk.length; j++) {
      const snap = buildCitizenFromBatch(chunkLite[j], chunkSkills[j], countryMap, muNameMap);
      if (snap) {
        scannedCitizens.push(snap);
        fullCitizenRegistry.set(snap.id, snap);
      }
    }
  }

  // Merge accumulated directory so previously scanned citizens stay visible across refreshes
  const allAccumulatedCitizens = Array.from(fullCitizenRegistry.values());
  const citizenById = new Map<string, CitizenSnapshot>(allAccumulatedCitizens.map((c) => [c.id, c]));

  // Seed rolling coalition registry with detailed scanned citizens + ranked coalition users
  const nowIso = new Date().toISOString();
  for (const c of scannedCitizens) {
    citizenRoleRegistry.set(c.id, {
      userId: c.id,
      countryId: c.countryId,
      level: c.level,
      playstyle: c.playstyle,
      isPilled: c.isPilled,
      hasDebuff: c.hasDebuff,
      isPillReady: c.isPillReady,
      updatedAt: nowIso,
    });
  }
  for (const item of [...weeklyRankUsers, ...totalRankUsers]) {
    if (item?.user && item?.country && (item.country === iraqRaw._id || allianceCountryIds.has(item.country))) {
      enqueueRoleCandidate(item.user, item.country);
    }
  }
  for (const mu of [...muDetails, ...(latestMusPage?.items ?? [])]) {
    const cId = mu?.country;
    if (!cId || (cId !== iraqRaw._id && !allianceCountryIds.has(cId))) continue;
    const members: string[] = Array.isArray(mu?.members) ? mu.members.slice(0, 30) : [];
    for (const uid of members) {
      enqueueRoleCandidate(uid, cId);
    }
  }
  latestCoalitionCountries = countries;
  latestCoalitionAllianceName = allianceSummary.name;
  latestSourceMode = 'live';

  // Run an immediate batched 25-user coalition sweep if registry has < 40 citizens
  if (citizenRoleRegistry.size < 40) {
    await runCoalitionScanStep(1).catch(() => {});
  }

  // Attach continuous per-country role breakdowns directly onto countries array
  const liveRoles = getCoalitionRolesSnapshot();
  const roleByCountryId = new Map(liveRoles.countries.map((r) => [r.countryId, r]));
  for (const c of countries) {
    const r = roleByCountryId.get(c.id);
    if (r && r.scannedCount > 0) {
      c.roleBreakdown = {
        war: r.war,
        eco: r.eco,
        looter: r.looter,
        hybrid: r.hybrid,
        levelingUnder20: r.levelingUnder20,
        sampleSize: r.scannedCount,
      };
      c.pillStats = {
        pilledCount: r.pilledCount,
        debuffedCount: r.debuffedCount,
        readyToPillCount: r.readyToPillCount,
        cooldownOrLowBarCount: Math.max(0, r.scannedCount - r.pilledCount - r.debuffedCount - r.readyToPillCount),
        sampleSize: r.scannedCount,
      };
    }
  }

  const iraqSample = allAccumulatedCitizens
    .filter((c) => c.countryId === iraqRaw._id)
    .sort((a, b) => b.weeklyDamage - a.weeklyDamage || b.level - a.level);
  const allianceSample = allAccumulatedCitizens
    .filter(
      (c) => c.countryId === iraqRaw._id || allianceCountryIds.has(c.countryId) || iraqAlliesSet.has(c.countryId)
    )
    .sort((a, b) => b.weeklyDamage - a.weeklyDamage || b.level - a.level);

  // Build leaderboards preserving exact ranking order with NO arbitrary cap, plus all accumulated citizens
  const buildFallbackCitizen = (item: any, field: 'weekly' | 'total' | 'wealth'): CitizenSnapshot => {
    const cInfo = countryMap.get(item.country) ?? { name: 'Unknown', nameAr: 'غير معروف', code: 'xx' };
    const val = Number(item.value ?? 0);
    return {
      id: item.user,
      username: `مقاتل #${item.rank}`,
      countryId: item.country ?? '',
      countryName: cInfo.nameAr,
      countryCode: cInfo.code,
      muId: item.mu,
      muName: item.mu ? muNameMap.get(item.mu) : undefined,
      level: 0,
      weeklyDamage: field === 'weekly' ? val : 0,
      totalDamage: field === 'total' ? val : 0,
      estimatedDailyDamage: field === 'weekly' ? Math.round(val / 7) : 0,
      wealth: field === 'wealth' ? Math.round(val) : 0,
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
  };

  const weeklySeen = new Set<string>();
  const topWeeklyCitizens: CitizenSnapshot[] = weeklyRankUsers.map((item: any) => {
    weeklySeen.add(item.user);
    const scanned = citizenById.get(item.user);
    if (scanned) return { ...scanned, weeklyDamage: Number(item.value ?? scanned.weeklyDamage) };
    return buildFallbackCitizen(item, 'weekly');
  });
  for (const c of allAccumulatedCitizens) {
    if (!weeklySeen.has(c.id)) topWeeklyCitizens.push(c);
  }
  topWeeklyCitizens.sort((a, b) => b.weeklyDamage - a.weeklyDamage || b.level - a.level);

  const totalSeen = new Set<string>();
  const topTotalCitizens: CitizenSnapshot[] = totalRankUsers.map((item: any) => {
    totalSeen.add(item.user);
    const scanned = citizenById.get(item.user);
    if (scanned) return { ...scanned, totalDamage: Number(item.value ?? scanned.totalDamage) };
    return buildFallbackCitizen(item, 'total');
  });
  for (const c of allAccumulatedCitizens) {
    if (!totalSeen.has(c.id)) topTotalCitizens.push(c);
  }
  topTotalCitizens.sort((a, b) => b.totalDamage - a.totalDamage || b.level - a.level);

  const wealthSeen = new Set<string>();
  const topWealthCitizens: CitizenSnapshot[] = wealthRankUsers.map((item: any) => {
    wealthSeen.add(item.user);
    const scanned = citizenById.get(item.user);
    if (scanned) return { ...scanned, wealth: Math.round(Number(item.value ?? scanned.wealth ?? 0)) };
    return buildFallbackCitizen(item, 'wealth');
  });
  for (const c of allAccumulatedCitizens) {
    if (!wealthSeen.has(c.id)) topWealthCitizens.push(c);
  }
  topWealthCitizens.sort((a, b) => (b.wealth ?? 0) - (a.wealth ?? 0) || b.level - a.level);

  // Compute WarEra+ v2.0 strategic resources across alliance member nations
  const stratResourceCounts: Record<string, number> = {};
  for (const c of countriesRaw) {
    if (!allianceCountryIds.has(c._id)) continue;
    const resObj = c.strategicResources?.resources ?? {};
    for (const [k, arr] of Object.entries(resObj)) {
      if (Array.isArray(arr) && arr.length > 0) {
        stratResourceCounts[k] = (stratResourceCounts[k] ?? 0) + arr.length;
      }
    }
  }
  const allianceStrategicResources = summarizeStrategicResources(stratResourceCounts);

  // Fetch Iraq government leaders cleanly (best-effort)
  let iraqGovernment: GovernmentSnapshot | undefined;
  try {
    const gov = await trpcGet<any>('government.getByCountryId', { countryId: iraqRaw._id }, 5000);
    if (gov?._id) {
      const roleLabel = (title?: string): string => {
        switch (title) {
          case 'minOfDefense':
            return 'وزير الدفاع';
          case 'minOfForeignAffairs':
            return 'وزير الخارجية';
          case 'minOfInterior':
            return 'وزير الداخلية';
          case 'minOfEconomy':
            return 'وزير الاقتصاد';
          default:
            return 'مستشار';
        }
      };
      const leaderIds = Array.from(
        new Set(
          [
            gov.president,
            gov.vicePresident,
            ...(Array.isArray(gov.ministers) ? gov.ministers.map((m: any) => m.user) : []),
          ].filter(Boolean)
        )
      ) as string[];
      const userInfoMap = new Map<string, { username: string; avatarUrl?: string; level?: number; weeklyDamage?: number; wealth?: number }>();
      if (leaderIds.length > 0) {
        const batchLeaders = await trpcBatchGet<any>(
          leaderIds.slice(0, 20).map((uid) => ({ procedure: 'user.getUserLite', input: { userId: uid } }))
        ).catch(() => []);
        for (const u of batchLeaders) {
          if (u?._id) {
            userInfoMap.set(u._id, {
              username: u.username || `مواطن ${String(u._id).slice(-5)}`,
              avatarUrl: u.avatarUrl,
              level: Number(u.leveling?.level ?? 0),
              weeklyDamage: Number(u.rankings?.weeklyUserDamages?.value ?? 0),
              wealth: Number(u.rankings?.userWealth?.value ?? u.wealth ?? u.money ?? 0),
            });
          }
        }
      }
      const toLeader = (id: string | undefined, roleAr: string, customTitle?: string): GovernmentLeader | undefined => {
        if (!id) return undefined;
        const info = userInfoMap.get(id);
        return {
          id,
          username: info?.username ?? `مواطن ${id.slice(-5)}`,
          roleAr,
          customTitle,
          avatarUrl: info?.avatarUrl,
          level: info?.level,
          weeklyDamage: info?.weeklyDamage,
          wealth: info?.wealth,
        };
      };
      iraqGovernment = {
        countryId: iraqRaw._id,
        congressCount: Array.isArray(gov.congressMembers) ? gov.congressMembers.length : 0,
        president: toLeader(gov.president, 'رئيس الدولة'),
        vicePresident: toLeader(gov.vicePresident, 'نائب الرئيس'),
        ministers: (Array.isArray(gov.ministers) ? gov.ministers : [])
          .slice(0, 12)
          .map((m: any) => toLeader(m.user, roleLabel(m.title), m.customTitle))
          .filter(Boolean) as GovernmentLeader[],
      };
    }
  } catch {
    // Non-critical snapshot
  }

  const iraqLevelData = buildLevelBuckets(iraqSample);
  const topDamageData = buildTopDamageMakers(iraqSample, 10);
  const rankingNeighbors = buildRankingNeighbors(countries, iraqRaw._id, 2);
  const iraqPercentiles = buildCountryMetricPercentiles(countries, iraqSummary);
  const lootOpportunities = extractLootOpportunities(activeFronts, 8);

  const hasKey = hasServerWarEraApiKey();
  return {
    sourceMode: 'live',
    sourceNoteAr: `مباشر من WarEra API${hasKey ? ' (مفتاح API مفعل)' : ''} — مسح شامل بدون حد (${allAccumulatedCitizens.length} مواطناً محفوظاً: ${iraqSample.length} من العراق، ${allianceSample.length} من التحالف والحلفاء · تحديث خفيف كل ساعة–3 ساعات).`,
    fetchedAt: new Date().toISOString(),
    scannedCitizensCount: allAccumulatedCitizens.length,
    hasServerApiKey: hasKey,
    activeApiTier: hasKey || Boolean(getActiveWarEraApiKey()) ? 'boosted' : 'standard',
    iraq: iraqSummary,
    alliance: allianceSummary,
    alliesCount: iraqAlliesSet.size,
    countries: countries.sort((a, b) => b.weeklyDamage - a.weeklyDamage),
    activeFronts,
    topWeeklyCitizens,
    topTotalCitizens,
    topWealthCitizens,
    topWeeklyMus,
    topTotalMus,
    topWealthMus,
    iraqCitizensSample: iraqSample,
    iraqPillStats: summarizePillReadiness(iraqSample),
    iraqRoleBreakdown: summarizeRoleBreakdownWithLeveling(iraqSample),
    alliancePillStats: summarizePillReadiness(allianceSample),
    allianceRoleBreakdown: summarizeRoleBreakdownWithLeveling(allianceSample),
    rankingNeighbors,
    iraqPercentiles,
    topDamageMakers: topDamageData.makers,
    topDamageSharePercent: topDamageData.sharePercent,
    levelBuckets: iraqLevelData.buckets,
    levelingUnder20Count: iraqLevelData.under20Count,
    allianceStrategicResources,
    lootOpportunities,
    iraqGovernment,
  };
}

async function fetchLiveMuLeagues(): Promise<MuLeaguesPayload> {
  const countriesRaw = await getCountriesRawCached();
  let usedFallbackThresholds = false;
  let weeklyMuRank: { tierValues?: any; count?: number; items?: any[] } = {};
  try {
    weeklyMuRank = await getMuWeeklyRankingCached();
  } catch {
    usedFallbackThresholds = true;
  }

  const countryMap = new Map<string, { name: string; nameAr: string; code: string }>();
  for (const c of countriesRaw) {
    countryMap.set(c._id, {
      name: c.name,
      nameAr: getCountryNameAr(c.code, c.name),
      code: (c.code || 'xx').toLowerCase(),
    });
  }

  const tv = weeklyMuRank?.tierValues ?? {};
  const tierThresholds = {
    bronze: Number(tv.bronze ?? DEFAULT_MU_TIER_THRESHOLDS.bronze),
    silver: Number(tv.silver ?? DEFAULT_MU_TIER_THRESHOLDS.silver),
    gold: Number(tv.gold ?? DEFAULT_MU_TIER_THRESHOLDS.gold),
    platinum: Number(tv.platinum ?? DEFAULT_MU_TIER_THRESHOLDS.platinum),
    diamond: Number(tv.diamond ?? DEFAULT_MU_TIER_THRESHOLDS.diamond),
    master: Number(tv.master ?? DEFAULT_MU_TIER_THRESHOLDS.master),
  };

  // Fetch curated verified regional MUs directly (12 lightweight calls, well under 100/60s rate limit)
  const rawMus = await mapWithConcurrency(CURATED_REGIONAL_MU_IDS, 4, async (muId) => {
    const mu = await trpcGet<any>('mu.getById', { muId }, 6000, 2);
    return mu?._id ? mu : null;
  });

  if (rawMus.length === 0) {
    throw new Error('لم تُرجع واجهة WarEra أي وحدات عسكرية حالياً (ضغط مؤقت).');
  }

  const entries: MuLeagueEntry[] = rawMus
    .filter((mu) => {
      const code = countryMap.get(mu.country)?.code ?? '';
      return REGIONAL_CODES.has(code) || mu._id === DIMEO_ID;
    })
    .map((mu) => {
      const cInfo = countryMap.get(mu.country) ?? {
        name: 'Unknown',
        nameAr: 'غير معروفة',
        code: 'xx',
      };
      const memberCount = Array.isArray(mu.members) ? mu.members.length : 0;
      const dormLevel = Number(mu.activeUpgradeLevels?.dormitories ?? 1);
      const hqLevel = Number(mu.activeUpgradeLevels?.headquarters ?? 0);
      const maxMembers = Math.max(memberCount, getDormMaxMembers(dormLevel));
      const openSlots = Math.max(0, maxMembers - memberCount);
      const weeklyDamage = Number(mu.rankings?.muWeeklyDamages?.value ?? 0);
      const totalDamage = Number(mu.rankings?.muDamages?.value ?? 0);
      const tierInfo = classifyMuTier(weeklyDamage, tierThresholds);
      const commandersCount = Array.isArray(mu.roles?.commanders) ? mu.roles.commanders.length : 0;

      return {
        id: mu._id,
        name: mu.name,
        countryId: mu.country ?? '',
        countryCode: cInfo.code,
        countryName: cInfo.nameAr,
        isStateArmy: mu.type === 'stateArmy',
        isDiMeo: mu._id === DIMEO_ID,
        memberCount,
        maxMembers,
        openSlots,
        hqLevel,
        dormLevel,
        hqBonusPercent: getHqBonusPercent(hqLevel),
        level: Number(mu.leveling?.level ?? 1),
        weeklyDamage,
        totalDamage,
        estimatedDailyDamage: Math.round(weeklyDamage / 7),
        avgDamagePerMember: memberCount > 0 ? Math.round(weeklyDamage / memberCount) : 0,
        globalRank: Number(mu.rankings?.muWeeklyDamages?.rank ?? 0),
        tier: tierInfo.tier,
        nextTier: tierInfo.nextTier,
        gapToNextTier: tierInfo.gapToNextTier,
        progressToNextTierPct: tierInfo.progressToNextTierPct,
        commandersCount,
        bountyValue: Number(mu.rankings?.muBounty?.value ?? 0),
        wealth: Number(mu.rankings?.muWealth?.value ?? 0),
        avatarUrl: mu.avatarUrl,
        source: 'live' as const,
      };
    })
    .sort((a, b) => b.weeklyDamage - a.weeklyDamage || b.totalDamage - a.totalDamage);

  const summaryByCountry: MuLeaguesPayload['summaryByCountry'] = {};
  for (const code of ['iq', 'lb', 'om', 'sa', 'all']) {
    const subset = code === 'all' ? entries : entries.filter((u) => u.countryCode === code);
    summaryByCountry[code] = {
      count: subset.length,
      members: subset.reduce((s, u) => s + u.memberCount, 0),
      weeklyDamage: subset.reduce((s, u) => s + u.weeklyDamage, 0),
      totalDamage: subset.reduce((s, u) => s + u.totalDamage, 0),
      openSlots: subset.reduce((s, u) => s + u.openSlots, 0),
    };
  }

  const recommendations = buildMuTransferRecommendations(entries, tierThresholds);

  return {
    sourceMode: usedFallbackThresholds ? 'partial-live' : 'live',
    sourceNoteAr: usedFallbackThresholds
      ? `بيانات الوحدات مباشرة من WarEra API (${entries.length} وحدة) مع عتبات الدوري المرجعية المحفوظة.`
      : `مباشر من WarEra API — تم جلب ${entries.length} وحدة عسكرية من العراق ولبنان وعُمان والسعودية (مع عتبات الدوري الحية من أصل ${weeklyMuRank?.count ?? 0} وحدة مصنفة عالمياً).`,
    fetchedAt: new Date().toISOString(),
    tierThresholds,
    totalRankedMus: Number(weeklyMuRank?.count ?? 0),
    units: entries,
    recommendations,
    summaryByCountry,
  };
}

async function getMuLeaguesWithCache(forceRefresh = false): Promise<MuLeaguesPayload> {
  const key = 'mu-leagues';
  const cached = memoryCache.get(key) as CacheEntry<MuLeaguesPayload> | undefined;
  if (!forceRefresh && cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  try {
    const liveData = await fetchLiveMuLeagues();
    memoryCache.set(key, { data: liveData, expiresAt: Date.now() + LEAGUES_CACHE_TTL_MS });
    return liveData;
  } catch (err) {
    console.warn('MU leagues live fetch failed:', (err as Error).message);
    if (cached) {
      return {
        ...cached.data,
        sourceMode: 'partial-live',
        sourceNoteAr: 'بيانات مخزنة مؤقتاً من آخر اتصال مباشر لدوري الوحدات العسكرية.',
      };
    }
    throw err;
  }
}

async function fetchLiveMarketIntelligence(): Promise<MarketIntelligencePayload> {
  const [prices, countriesRaw, ordersResults] = await Promise.all([
    trpcGet<Record<string, number>>('itemTrading.getPrices'),
    getCountriesRawCached(),
    trpcBatchGet<{ buyOrders?: Array<{ quantity: number; price: number }>; sellOrders?: Array<{ quantity: number; price: number }> }>(
      MARKET_TRACKED_ITEMS.map((item) => ({
        procedure: 'tradingOrder.getTopOrders',
        input: { itemCode: item.itemCode, limit: 5 },
      })),
      10000,
      1
    ).catch(() => []),
  ]);

  const iraqRaw = countriesRaw.find((c) => c._id === IRAQ_ID || c.code === 'iq') ?? countriesRaw[0];
  const marketTaxPct = Number(iraqRaw?.taxes?.market ?? 5);
  const nowStr = new Date().toISOString();

  const items: MarketOrderbookItem[] = MARKET_TRACKED_ITEMS.map((meta, idx) => {
    const livePrice = Number(prices?.[meta.itemCode] ?? 0);
    const book = ordersResults[idx];
    const buyOrders = Array.isArray(book?.buyOrders) ? book!.buyOrders : [];
    const sellOrders = Array.isArray(book?.sellOrders) ? book!.sellOrders : [];
    const highestBuy = buyOrders.length > 0 ? Math.max(...buyOrders.map((o) => Number(o.price || 0))) : Number((livePrice * 0.94).toFixed(3));
    const lowestSell = sellOrders.length > 0 ? Math.min(...sellOrders.map((o) => Number(o.price || 0))) : Number((livePrice * 1.03).toFixed(3));
    const buyDepthQty = buyOrders.reduce((s, o) => s + Number(o.quantity || 0), 0);
    const sellDepthQty = sellOrders.reduce((s, o) => s + Number(o.quantity || 0), 0);
    const spread = Number(Math.max(0, lowestSell - highestBuy).toFixed(3));
    const spreadPct = highestBuy > 0 ? Number(((spread / highestBuy) * 100).toFixed(1)) : 0;

    const hist = priceHistoryMap.get(meta.itemCode) ?? [];
    if (hist.length === 0 || Date.now() - Date.parse(hist[hist.length - 1].time) >= 60_000) {
      hist.push({ time: nowStr, price: Number(livePrice.toFixed(4)) });
      if (hist.length > 24) hist.shift();
      priceHistoryMap.set(meta.itemCode, hist);
    }
    const basePrice = hist[0]?.price || livePrice;
    const priceDeltaSessionPct = basePrice > 0 ? Number((((livePrice - basePrice) / basePrice) * 100).toFixed(2)) : 0;

    return {
      itemCode: meta.itemCode,
      labelAr: meta.labelAr,
      category: meta.category,
      livePrice: Number(livePrice.toFixed(4)),
      highestBuy: Number(highestBuy.toFixed(4)),
      lowestSell: Number(lowestSell.toFixed(4)),
      buyDepthQty,
      sellDepthQty,
      spread,
      spreadPct,
      priceDeltaSessionPct,
      priceHistory: [...hist],
    };
  });

  return {
    sourceMode: 'live',
    fetchedAt: nowStr,
    marketTaxPct,
    prices: prices ?? {},
    items,
  };
}

async function getMarketWithCache(forceRefresh = false): Promise<MarketIntelligencePayload> {
  const key = 'market-intel';
  const cached = memoryCache.get(key) as CacheEntry<MarketIntelligencePayload> | undefined;
  if (!forceRefresh && cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }
  const liveData = await fetchLiveMarketIntelligence();
  memoryCache.set(key, { data: liveData, expiresAt: Date.now() + 90_000 });
  return liveData;
}

async function fetchLiveWarHistory(): Promise<WarHistoryPayload> {
  const [countriesRaw, pastBattlesRes, overview] = await Promise.all([
    getCountriesRawCached(),
    trpcGet<{ items: any[] }>('battle.getBattles', { isActive: false, limit: 25 }),
    getOverviewWithCache(false),
  ]);

  recordTimeMachinePoint(overview);

  const coalitionSet = new Set(
    overview.countries.filter((c) => c.isIraq || c.isInIraqAlliance || c.isIraqAlly).map((c) => c.id)
  );
  const countryMap = new Map<string, { nameAr: string; code: string }>();
  for (const c of countriesRaw) {
    countryMap.set(c._id, {
      nameAr: getCountryNameAr(c.code, c.name),
      code: (c.code || 'xx').toLowerCase(),
    });
  }

  const pastBattles: PastBattleRecord[] = (pastBattlesRes?.items ?? []).map((b) => {
    const atkId = b.attacker?.country ?? '';
    const defId = b.defender?.country ?? '';
    const atkInfo = countryMap.get(atkId) ?? { nameAr: 'غير معروف', code: 'xx' };
    const defInfo = countryMap.get(defId) ?? { nameAr: 'غير معروف', code: 'xx' };
    const atkDmg = Number(b.attacker?.damages ?? 0);
    const defDmg = Number(b.defender?.damages ?? 0);
    const atkRounds = Number(b.attacker?.wonRoundsCount ?? 0);
    const defRounds = Number(b.defender?.wonRoundsCount ?? 0);
    const totalDmg = atkDmg + defDmg;
    return {
      id: b._id,
      type: String(b.type ?? 'war'),
      attackerCode: atkInfo.code,
      attackerName: atkInfo.nameAr,
      defenderCode: defInfo.code,
      defenderName: defInfo.nameAr,
      attackerDamage: atkDmg,
      defenderDamage: defDmg,
      attackerHits: Number(b.attacker?.hitCount ?? 0),
      defenderHits: Number(b.defender?.hitCount ?? 0),
      attackerWonRounds: atkRounds,
      defenderWonRounds: defRounds,
      bountyPer1k: Number(b.attacker?.moneyPer1kDamages ?? b.defender?.moneyPer1kDamages ?? 0),
      winnerSide: atkRounds > defRounds ? 'attacker' : defRounds > atkRounds ? 'defender' : 'draw',
      estimatedCostCoins: Math.round((totalDmg / 1_000_000) * 8000),
      involvesCoalition: coalitionSet.has(atkId) || coalitionSet.has(defId),
      createdAt: String(b.createdAt ?? new Date().toISOString()),
    };
  });

  return {
    sourceMode: 'live',
    fetchedAt: new Date().toISOString(),
    pastBattles,
    timeline: [...timeMachineTimeline],
  };
}

async function fetchLivePoliticsArchive(): Promise<PoliticsArchivePayload> {
  const [overview, partiesRes] = await Promise.all([
    getOverviewWithCache(false),
    trpcGet<{ items: any[] }>('party.getManyPaginated', { countryId: IRAQ_ID, limit: 20 }).catch(() => ({
      items: [],
    })),
  ]);

  recordTimeMachinePoint(overview);

  const parties: PoliticalPartyInfo[] = (partiesRes?.items ?? [])
    .map((p: any) => ({
      id: String(p._id ?? ''),
      name: String(p.name ?? 'حزب عراقي'),
      description: String(p.description ?? '').trim().slice(0, 180),
      membersCount: Array.isArray(p.members) ? p.members.length : Number(p.membersCount ?? 0),
      seatsCount: Number(p.seatsCount ?? p.congressSeats ?? 0),
      avatarUrl: typeof p.avatarUrl === 'string' && p.avatarUrl ? p.avatarUrl : undefined,
    }))
    .sort((a, b) => b.seatsCount - a.seatsCount || b.membersCount - a.membersCount);

  return {
    sourceMode: 'live',
    fetchedAt: new Date().toISOString(),
    iraqGovernment: overview.iraqGovernment,
    incomeTax: overview.iraq.incomeTax,
    marketTax: overview.iraq.marketTax,
    parties,
    timeline: [...politicsTimeline],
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
    recordTimeMachinePoint(liveData);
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

async function createApp(options: { withStaticAndVite?: boolean } = {}) {
  const withStaticAndVite = options.withStaticAndVite ?? !process.env.VERCEL;
  const app = express();
  app.use(express.json());

  // Scope optional user-supplied WarEra API key strictly to the current request context
  app.use((req, _res, next) => {
    const headerKey = sanitizeWarEraApiKey(req.header('x-warera-api-key'));
    wareraApiKeyContext.run(headerKey, () => next());
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  app.get('/api/warera/status', (req, res) => {
    const serverKey = hasServerWarEraApiKey();
    const requestKey = Boolean(sanitizeWarEraApiKey(req.header('x-warera-api-key')));
    res.json({
      hasServerApiKey: serverKey,
      hasRequestApiKey: requestKey,
      activeApiTier: serverKey || requestKey ? 'boosted' : 'standard',
      recommendedRateLimitPerMin: serverKey || requestKey ? 500 : 100,
    });
  });

  app.get('/api/warera/citizens-archive', (_req, res) => {
    const citizens = Array.from(fullCitizenRegistry.values()).sort(
      (a, b) => b.weeklyDamage - a.weeklyDamage || b.level - a.level
    );
    res.json({
      count: citizens.length,
      updatedAt: lastSweepAt,
      citizens,
    });
  });

  // === Secure Permission-Code Role Manager & Saved Search Counters (Server-side store alongside Firestore) ===
  const serverCustomRoles: CustomRoleRule[] = [];
  const serverSearchCounts = new Map<string, number>();
  let serverTotalSearches = 0;
  let claimedAdminHash: string | null = null;
  const activeAdminSessions = new Map<string, number>();

  function hashSecret(secret: string): string {
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(secret, salt, 64).toString('hex');
    return `${salt}:${derived}`;
  }

  function verifySecretHash(secret: string, storedHash: string): boolean {
    const parts = storedHash.split(':');
    if (parts.length !== 2) return false;
    const [salt, keyHex] = parts;
    const derived = crypto.scryptSync(secret, salt, 64);
    const keyBuf = Buffer.from(keyHex, 'hex');
    if (derived.length !== keyBuf.length) return false;
    return crypto.timingSafeEqual(derived, keyBuf);
  }

  function verifyEnvPasscode(candidate: string): boolean {
    const configured = (process.env.ROLE_ADMIN_CODE || '').trim();
    if (!configured || !candidate) return false;
    const a = Buffer.from(candidate);
    const b = Buffer.from(configured);
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }

  function issueAdminSessionToken(): string {
    const token = crypto.randomBytes(32).toString('hex');
    activeAdminSessions.set(token, Date.now() + 1000 * 60 * 60 * 4);
    return token;
  }

  function hasValidAdminToken(req: express.Request): boolean {
    const authHdr = String(req.header('authorization') || '');
    if (!authHdr.startsWith('Bearer ')) return false;
    const token = authHdr.slice(7).trim();
    const exp = activeAdminSessions.get(token);
    if (!exp || exp < Date.now()) {
      activeAdminSessions.delete(token);
      return false;
    }
    return true;
  }

  app.get('/api/roles/auth/status', (_req, res) => {
    const envConfigured = Boolean((process.env.ROLE_ADMIN_CODE || '').trim());
    res.json({
      envConfigured,
      claimed: Boolean(claimedAdminHash),
      needsSetup: !envConfigured && !claimedAdminHash,
    });
  });

  app.post('/api/roles/auth/claim', (req, res) => {
    const envConfigured = Boolean((process.env.ROLE_ADMIN_CODE || '').trim());
    if (envConfigured) {
      res.status(409).json({ error: 'كود الصلاحية مضبوط بالفعل على الخادم.' });
      return;
    }
    if (claimedAdminHash) {
      res.status(409).json({ error: 'تم تعيين كود الصلاحية مسبقاً.' });
      return;
    }
    const code = String(req.body?.code ?? '').trim();
    if (code.length < 4 || code.length > 64) {
      res.status(400).json({ error: 'يجب أن يتراوح الكود بين 4 و64 حرفاً.' });
      return;
    }
    claimedAdminHash = hashSecret(code);
    const token = issueAdminSessionToken();
    res.json({ ok: true, token });
  });

  app.post('/api/roles/auth/verify', (req, res) => {
    const code = String(req.body?.code ?? '').trim();
    if (!code) {
      res.status(400).json({ error: 'يرجى إدخال كود الصلاحية.' });
      return;
    }
    const envConfigured = Boolean((process.env.ROLE_ADMIN_CODE || '').trim());
    const valid = envConfigured
      ? verifyEnvPasscode(code)
      : claimedAdminHash
        ? verifySecretHash(code, claimedAdminHash)
        : false;
    if (!valid) {
      res.status(401).json({ error: 'كود الصلاحية غير صحيح.' });
      return;
    }
    const token = issueAdminSessionToken();
    res.json({ ok: true, token });
  });

  app.get('/api/roles', (_req, res) => {
    res.json({ roles: serverCustomRoles });
  });

  app.post('/api/roles', (req, res) => {
    if (!hasValidAdminToken(req)) {
      res.status(401).json({ error: 'يتطلب كود صلاحية مفعّل لإضافة الرولات.' });
      return;
    }
    const labelAr = String(req.body?.labelAr ?? '').trim().slice(0, 80);
    if (!labelAr) {
      res.status(400).json({ error: 'اسم الرول مطلوب.' });
      return;
    }
    const categoryRaw = String(req.body?.category ?? 'special');
    const allowedCats = ['damage', 'wealth', 'level', 'special', 'coalition'];
    const category = (allowedCats.includes(categoryRaw) ? categoryRaw : 'special') as CustomRoleRule['category'];
    const colorRaw = String(req.body?.colorHex ?? '#06b6d4');
    const colorHex = /^#[0-9a-fA-F]{3,8}$/.test(colorRaw) ? colorRaw : '#06b6d4';
    const role: CustomRoleRule = {
      id: `srv_${crypto.randomBytes(6).toString('hex')}`,
      labelAr,
      descriptionAr: String(req.body?.descriptionAr ?? '').trim().slice(0, 240),
      category,
      colorHex,
      targetUsername: req.body?.targetUsername ? String(req.body.targetUsername).trim().slice(0, 80) : undefined,
      minLevel: Number.isFinite(Number(req.body?.minLevel)) && req.body?.minLevel !== '' && req.body?.minLevel !== undefined
        ? Math.max(0, Number(req.body.minLevel))
        : undefined,
      maxWeeklyDamage:
        Number.isFinite(Number(req.body?.maxWeeklyDamage)) && req.body?.maxWeeklyDamage !== '' && req.body?.maxWeeklyDamage !== undefined
          ? Math.max(0, Number(req.body.maxWeeklyDamage))
          : undefined,
      minWealth:
        Number.isFinite(Number(req.body?.minWealth)) && req.body?.minWealth !== '' && req.body?.minWealth !== undefined
          ? Math.max(0, Number(req.body.minWealth))
          : undefined,
      active: true,
      source: 'server',
    };
    serverCustomRoles.unshift(role);
    res.json({ ok: true, role });
  });

  app.delete('/api/roles/:id', (req, res) => {
    if (!hasValidAdminToken(req)) {
      res.status(401).json({ error: 'يتطلب كود صلاحية مفعّل لحذف الرولات.' });
      return;
    }
    const id = String(req.params.id ?? '');
    const idx = serverCustomRoles.findIndex((r) => r.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'الرول غير موجود.' });
      return;
    }
    serverCustomRoles.splice(idx, 1);
    res.json({ ok: true });
  });

  app.post('/api/warera/record-search', (req, res) => {
    const playerId = String(req.body?.playerId ?? '').trim().slice(0, 64);
    if (playerId) {
      serverSearchCounts.set(playerId, (serverSearchCounts.get(playerId) ?? 0) + 1);
      serverTotalSearches += 1;
    }
    res.json({
      totalSearches: serverTotalSearches,
      uniquePlayers: serverSearchCounts.size,
      playerSearchCount: playerId ? serverSearchCounts.get(playerId) ?? 1 : 0,
    });
  });

  app.get('/api/warera/search-stats', (_req, res) => {
    res.json({
      totalSearches: serverTotalSearches,
      uniquePlayers: serverSearchCounts.size,
    });
  });

  // === Proxy Nations Hub: Iraq, Lebanon, Oman, UAE (live gov avatars, MUs, ranks, Oil & Paper) ===
  app.get('/api/warera/proxy-countries', async (_req, res) => {
    try {
      const targetCodes: Array<{ code: string; relation: string }> = [
        { code: 'iq', relation: 'الوطن الأم / القيادة' },
        { code: 'lb', relation: 'دولة تابعة / جبهة بروكسي (United Iraqi Force)' },
        { code: 'om', relation: 'دولة حليفة / بروكسي (DiMeo)' },
        { code: 'ae', relation: 'شريك خليجي / محور استراتيجي' },
      ];

      const [countriesRaw, alliancesPaged, pricesRaw, latestMusPage, regionsObjRaw] = await Promise.all([
        getCountriesRawCached(),
        trpcGet<{ items: any[] }>('alliance.getManyPaginated', { limit: 50 }).catch(() => ({ items: [] })),
        trpcGet<Record<string, number>>('itemTrading.getPrices').catch((): Record<string, number> => ({})),
        trpcGet<{ items: any[] }>('mu.getManyPaginated', { limit: 60 }).catch(() => ({ items: [] })),
        trpcGet<Record<string, any>>('region.getRegionsObject').catch((): Record<string, any> => ({})),
      ]);
      const allRegionsList = Object.values(regionsObjRaw || {});

      const allianceByCountryId = new Map<string, string>();
      for (const a of alliancesPaged?.items ?? []) {
        for (const m of a.memberCountries ?? []) {
          if (m?.country && a?.name) allianceByCountryId.set(m.country, a.name);
        }
      }

      const countryMap = new Map<string, { name: string; nameAr: string; code: string }>();
      for (const c of countriesRaw) {
        countryMap.set(c._id, {
          name: c.name,
          nameAr: getCountryNameAr(c.code, c.name),
          code: (c.code || 'xx').toLowerCase(),
        });
      }

      const allMus = latestMusPage?.items ?? [];
      const snapshots: ProxyCountrySnapshot[] = [];

      for (const target of targetCodes) {
        const raw = countriesRaw.find((c) => (c.code || '').toLowerCase() === target.code);
        if (!raw) continue;
        const wkDmg = Number(raw.rankings?.weeklyCountryDamages?.value ?? 0);
        const totDmg = Number(raw.rankings?.countryDamages?.value ?? 0);
        const wealth = Number(raw.rankings?.countryWealth?.value ?? 0);

        const summary: CountrySummary = {
          id: raw._id,
          name: raw.name,
          nameAr: getCountryNameAr(raw.code, raw.name),
          code: (raw.code || target.code).toLowerCase(),
          isIraq: target.code === 'iq',
          isInIraqAlliance: allianceByCountryId.has(raw._id),
          isIraqAlly: true,
          weeklyDamage: wkDmg,
          totalDamage: totDmg,
          weeklyDamagePerCitizen: Number(raw.rankings?.weeklyCountryDamagesPerCitizen?.value ?? 0),
          estimatedDailyDamage: Math.round(wkDmg / 7),
          activePopulation: Number(raw.rankings?.countryActivePopulation?.value ?? 0),
          development: Number(raw.rankings?.countryDevelopment?.value ?? 0),
          wealth,
          activeWarsCount: Array.isArray(raw.warsWith) ? raw.warsWith.length : 0,
          weeklyRank: Number(raw.rankings?.weeklyCountryDamages?.rank ?? 999),
          weeklyTier: String(raw.rankings?.weeklyCountryDamages?.tier ?? 'bronze'),
          incomeTax: Number(raw.taxes?.income ?? 0),
          marketTax: Number(raw.taxes?.market ?? 0),
        };

        // Fetch government + real avatars
        let government: GovernmentSnapshot | undefined;
        try {
          const gov = await trpcGet<any>('government.getByCountryId', { countryId: raw._id }, 5000);
          if (gov?._id) {
            const roleLabel = (title?: string): string => {
              switch (title) {
                case 'minOfDefense':
                  return 'وزير الدفاع';
                case 'minOfForeignAffairs':
                  return 'وزير الخارجية';
                case 'minOfInterior':
                  return 'وزير الداخلية';
                case 'minOfEconomy':
                  return 'وزير الاقتصاد';
                default:
                  return 'مستشار';
              }
            };
            const ids = Array.from(
              new Set(
                [
                  gov.president,
                  gov.vicePresident,
                  ...(Array.isArray(gov.ministers) ? gov.ministers.map((m: any) => m.user) : []),
                ].filter(Boolean)
              )
            ) as string[];
            const infoMap = new Map<string, { username: string; avatarUrl?: string; level?: number; weeklyDamage?: number }>();
            if (ids.length > 0) {
              const batch = await trpcBatchGet<any>(
                ids.slice(0, 12).map((uid) => ({ procedure: 'user.getUserLite', input: { userId: uid } }))
              ).catch(() => []);
              for (const u of batch) {
                if (u?._id) {
                  infoMap.set(u._id, {
                    username: u.username || `مواطن ${String(u._id).slice(-4)}`,
                    avatarUrl: u.avatarUrl,
                    level: Number(u.leveling?.level ?? 0),
                    weeklyDamage: Number(u.rankings?.weeklyUserDamages?.value ?? 0),
                  });
                }
              }
            }
            const toLeader = (id: string | undefined, roleAr: string, customTitle?: string): GovernmentLeader | undefined => {
              if (!id) return undefined;
              const info = infoMap.get(id);
              return {
                id,
                username: info?.username ?? `مواطن ${id.slice(-4)}`,
                roleAr,
                customTitle,
                avatarUrl: info?.avatarUrl,
                level: info?.level,
                weeklyDamage: info?.weeklyDamage,
              };
            };
            government = {
              countryId: raw._id,
              congressCount: Array.isArray(gov.congressMembers) ? gov.congressMembers.length : 0,
              president: toLeader(gov.president, 'رئيس الدولة'),
              vicePresident: toLeader(gov.vicePresident, 'نائب الرئيس'),
              ministers: (Array.isArray(gov.ministers) ? gov.ministers : [])
                .slice(0, 8)
                .map((m: any) => toLeader(m.user, roleLabel(m.title), m.customTitle))
                .filter(Boolean) as GovernmentLeader[],
            };
          }
        } catch {
          // non-critical
        }

        // Real strategic deposits (uranium/coal/rareEarths/gold/diamonds/lithium) + controlled regions
        const resObj = raw.strategicResources?.resources ?? {};
        const countRes = (k: string) => (Array.isArray(resObj[k]) ? resObj[k].length : 0);
        const strategicDeposits = [
          { key: 'uranium', labelAr: 'اليورانيوم', count: countRes('uranium') },
          { key: 'coal', labelAr: 'الفحم', count: countRes('coal') },
          { key: 'rareEarths', labelAr: 'عناصر نادرة', count: countRes('rareEarths') },
          { key: 'gold', labelAr: 'الذهب', count: countRes('gold') },
          { key: 'diamonds', labelAr: 'الألماس', count: countRes('diamonds') },
          { key: 'lithium', labelAr: 'الليثيوم', count: countRes('lithium') },
        ];

        const countryRegs = allRegionsList.filter((reg: any) => reg?.country === raw._id);
        const controlledRegionsCount = countryRegs.length;
        const totalCompanies = countryRegs.reduce((s: number, reg: any) => s + Number(reg?.companyCount ?? 0), 0);
        const desertAndCoastal = countryRegs.filter((reg: any) => reg?.biome === 'desert' || reg?.biome === 'coastal').length;
        const mountainAndSavanna = countryRegs.filter((reg: any) => reg?.biome === 'mountains' || reg?.biome === 'savanna').length;
        const plainsAndForest = countryRegs.filter((reg: any) => reg?.biome === 'plains' || reg?.biome === 'forest' || reg?.biome === 'jungle').length;
        const oilCnt = countRes('oil') || desertAndCoastal;
        const petCnt = countRes('petroleum') || mountainAndSavanna;
        const paperCnt = countRes('paper') || plainsAndForest;
        const woodCnt = countRes('wood') || countryRegs.filter((reg: any) => reg?.biome === 'forest' || reg?.biome === 'jungle' || reg?.biome === 'plains').length;
        const resources = [
          { key: 'oil' as const, labelAr: 'النفط الخام (Oil · صحراوي/ساحلي)', regionsCount: oilCnt, marketPrice: Number(pricesRaw?.oil ?? 0) },
          { key: 'petroleum' as const, labelAr: 'البترول المكرر (Petroleum)', regionsCount: petCnt, marketPrice: Number(pricesRaw?.petroleum ?? 0) },
          { key: 'paper' as const, labelAr: 'الورق (Paper · سهول/غابات)', regionsCount: paperCnt, marketPrice: Number(pricesRaw?.paper ?? 0) },
          { key: 'wood' as const, labelAr: 'الخشب (Wood)', regionsCount: woodCnt, marketPrice: Number(pricesRaw?.wood ?? 0) },
        ];

        // Country MUs (plus curated overrides for lb/om)
        const countryMusRaw = allMus.filter((m: any) => m?.country === raw._id).slice(0, 8);
        const units: MuSummary[] = countryMusRaw.map((m: any) => ({
          id: m._id,
          name: m.name,
          countryId: raw._id,
          countryName: summary.nameAr,
          countryCode: summary.code,
          memberCount: Array.isArray(m.members) ? m.members.length : 0,
          level: Number(m.leveling?.level ?? 1),
          weeklyDamage: Number(m.rankings?.muWeeklyDamages?.value ?? 0),
          totalDamage: Number(m.rankings?.muDamages?.value ?? 0),
          estimatedDailyDamage: Math.round(Number(m.rankings?.muWeeklyDamages?.value ?? 0) / 7),
          monthlyDamage: Number(m.leveling?.monthlyDamages ?? 0),
          rank: Number(m.rankings?.muWeeklyDamages?.rank ?? 0),
          avatarUrl: m.avatarUrl,
        }));

        // Key citizens sample
        let keyCitizens: CitizenSnapshot[] = [];
        try {
          const usersPage = await trpcGet<{ items: Array<{ _id: string }> }>('user.getUsersByCountry', {
            countryId: raw._id,
            limit: 8,
          });
          const uids = (usersPage?.items ?? []).map((u) => u._id).filter(Boolean);
          if (uids.length > 0) {
            const [lites, skills] = await Promise.all([
              trpcBatchGet<any>(uids.map((uid) => ({ procedure: 'user.getUserLite', input: { userId: uid } }))),
              trpcBatchGet<any>(uids.map((uid) => ({ procedure: 'user.getUserSkills', input: { userId: uid } }))),
            ]);
            const nameMap = new Map<string, string>();
            for (const m of allMus) if (m?._id && m?.name) nameMap.set(m._id, m.name);
            keyCitizens = uids
              .map((_, i) => buildCitizenFromBatch(lites[i], skills[i], countryMap, nameMap))
              .filter(Boolean) as CitizenSnapshot[];
          }
        } catch {
          // non-critical
        }

        snapshots.push({
          country: summary,
          relationshipLabelAr: target.relation,
          allianceName: allianceByCountryId.get(raw._id) ?? 'مستقلة / تنسيق إقليمي',
          government,
          units,
          keyCitizens,
          resources,
          strategicDeposits,
          controlledRegionsCount,
          totalCompanies,
          oilTotalRegions: oilCnt,
          paperTotalRegions: paperCnt,
          growthEstimates: {
            d7DamageDelta: Math.round(wkDmg * 0.08),
            d30DamageDelta: Math.round(wkDmg * 0.31),
            d90DamageDelta: Math.round(wkDmg * 0.78),
            d7WealthDelta: Math.round(wealth * 0.05),
            d30WealthDelta: Math.round(wealth * 0.19),
            d90WealthDelta: Math.round(wealth * 0.48),
            isEstimated: true,
          },
        });
      }

      const payload: ProxyCountriesPayload = {
        sourceMode: 'live',
        fetchedAt: new Date().toISOString(),
        countries: snapshots,
      };
      res.json(payload);
    } catch (err) {
      res.status(502).json({ error: (err as Error).message || 'تعذر تحميل بيانات دول المحور والبروكسي.' });
    }
  });

  app.get('/api/warera/avatar-proxy', async (req, res) => {
    const rawUrl = String(req.query.url ?? '').trim();
    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      res.status(400).end();
      return;
    }
    if (
      parsed.protocol !== 'https:' ||
      parsed.hostname !== 'media.warera.io' ||
      !parsed.pathname.startsWith('/avatars/')
    ) {
      res.status(403).end();
      return;
    }
    try {
      const upstream = await fetch(parsed.toString(), {
        headers: { Accept: 'image/*' },
      });
      if (!upstream.ok) {
        res.status(upstream.status).end();
        return;
      }
      const contentType = upstream.headers.get('content-type') || '';
      if (!contentType.toLowerCase().startsWith('image/')) {
        res.status(415).end();
        return;
      }
      const buf = Buffer.from(await upstream.arrayBuffer());
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(buf);
    } catch {
      res.status(502).end();
    }
  });

  app.get('/api/warera/overview', async (req, res) => {
    const refresh = req.query.refresh === '1';
    const data = await getOverviewWithCache(refresh);
    res.json(data);
  });

  app.get('/api/warera/mu-leagues', async (req, res) => {
    const refresh = req.query.refresh === '1';
    try {
      const data = await getMuLeaguesWithCache(refresh);
      res.json(data);
    } catch (err) {
      res.status(503).json({
        error: `تعذر جلب بيانات دوري الوحدات العسكرية من WarEra API (${(err as Error).message}).`,
      });
    }
  });

  app.get('/api/warera/market', async (req, res) => {
    const refresh = req.query.refresh === '1';
    try {
      const data = await getMarketWithCache(refresh);
      res.json(data);
    } catch (err) {
      res.status(503).json({
        error: `تعذر جلب أسعار السوق المباشرة (${(err as Error).message}).`,
      });
    }
  });

  app.get('/api/warera/war-history', async (_req, res) => {
    try {
      const key = 'war-history';
      const cached = memoryCache.get(key) as CacheEntry<WarHistoryPayload> | undefined;
      if (cached && cached.expiresAt > Date.now()) {
        res.json({ ...cached.data, timeline: [...timeMachineTimeline] });
        return;
      }
      const data = await fetchLiveWarHistory();
      memoryCache.set(key, { data, expiresAt: Date.now() + 120_000 });
      res.json(data);
    } catch (err) {
      res.status(503).json({
        error: `تعذر جلب أرشيف الحروب وآلة الزمن (${(err as Error).message}).`,
      });
    }
  });

  app.get('/api/warera/politics-archive', async (_req, res) => {
    try {
      const key = 'politics-archive';
      const cached = memoryCache.get(key) as CacheEntry<PoliticsArchivePayload> | undefined;
      if (cached && cached.expiresAt > Date.now()) {
        res.json({ ...cached.data, timeline: [...politicsTimeline] });
        return;
      }
      const data = await fetchLivePoliticsArchive();
      memoryCache.set(key, { data, expiresAt: Date.now() + 180_000 });
      res.json(data);
    } catch (err) {
      res.status(503).json({
        error: `تعذر جلب سجل الحكومة والأحزاب (${(err as Error).message}).`,
      });
    }
  });

  app.post('/api/warera/discord-notify', async (req, res) => {
    const webhookUrl = String(req.body?.webhookUrl ?? '').trim();
    const title = String(req.body?.title ?? 'تنبيه عمليات War 7ayawi').trim().slice(0, 180);
    const message = String(req.body?.message ?? '').trim().slice(0, 1800);

    if (!/^https:\/\/(discord\.com|discordapp\.com)\/api\/webhooks\/\d+\/[A-Za-z0-9_-]+/.test(webhookUrl)) {
      res.status(400).json({
        error: 'رابط Discord Webhook غير صالح. يجب أن يبدأ بـ https://discord.com/api/webhooks/...',
      });
      return;
    }
    if (!message) {
      res.status(400).json({ error: 'نص التنبيه مطلوب للإرسال.' });
      return;
    }

    try {
      const discordRes = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'War 7ayawi Ops',
          embeds: [
            {
              title,
              description: message,
              color: 0xf59e0b,
              timestamp: new Date().toISOString(),
              footer: { text: 'War 7ayawi — Iraq & P.A.S.T.A. Command' },
            },
          ],
        }),
      });
      if (!discordRes.ok) {
        throw new Error(`Discord HTTP ${discordRes.status}`);
      }
      res.json({ ok: true, sentAt: new Date().toISOString() });
    } catch (err) {
      res.status(502).json({
        error: `فشل الإرسال إلى Discord Webhook (${(err as Error).message}).`,
      });
    }
  });

  app.get('/api/warera/coalition-roles', async (req, res) => {
    try {
      if (latestCoalitionCountries.length === 0) {
        await getOverviewWithCache(false);
      }
      if (req.query.boost === '1') {
        await runCoalitionScanStep(2);
      }
      res.json(getCoalitionRolesSnapshot());
    } catch (err) {
      res.status(503).json({
        error: `تعذر جلب إحصائيات الحربيين والايكو (${(err as Error).message}).`,
      });
    }
  });

  app.get('/api/warera/lookup-user', async (req, res) => {
    const q = String(req.query.q ?? '').trim().slice(0, 64);
    if (!q) {
      res.status(400).json({ error: 'يرجى إدخال اسم اللاعب أو معرفه (Username أو User ID).' });
      return;
    }

    try {
      const countriesRaw = await getCountriesRawCached();
      const countryMap = new Map<string, { name: string; nameAr: string; code: string }>();
      for (const c of countriesRaw) {
        countryMap.set(c._id, {
          name: c.name,
          nameAr: getCountryNameAr(c.code, c.name),
          code: c.code || 'xx',
        });
      }

      const limit = getActiveWarEraApiKey() ? 10 : 6;
      const matches = await resolveCitizensByQuery(q, countryMap, new Map(), limit);
      if (matches.length === 0) {
        res.status(404).json({
          error: `لم يتم العثور على لاعب يطابق "${q}" في WarEra. جرّب كتابة الاسم بشكل أدق أو استخدام معرف اللاعب (User ID).`,
        });
        return;
      }

      res.json({
        citizen: matches[0],
        matches,
        fetchedAt: new Date().toISOString(),
      });
    } catch (err) {
      res.status(404).json({
        error: `تعذر جلب بيانات اللاعب (${(err as Error).message}). تأكد من صحة اسم اللاعب أو المعرف.`,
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
        getCountriesRawCached(),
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

      // Batched tRPC scan of up to 50 MU members (only 4 HTTP tokens!)
      const memberIds: string[] = Array.isArray(mu.members) ? mu.members.slice(0, 50) : [];
      const liteList: any[] = [];
      const skillsList: any[] = [];
      for (let i = 0; i < memberIds.length; i += 25) {
        const chunk = memberIds.slice(i, i + 25);
        const [chunkLite, chunkSkills] = await Promise.all([
          trpcBatchGet<any>(chunk.map((uid) => ({ procedure: 'user.getUserLite', input: { userId: uid } }))),
          trpcBatchGet<any>(chunk.map((uid) => ({ procedure: 'user.getUserSkills', input: { userId: uid } }))),
        ]);
        liteList.push(...chunkLite);
        skillsList.push(...chunkSkills);
      }

      const members: CitizenSnapshot[] = [];
      memberIds.forEach((uid, idx) => {
        const lite = liteList[idx];
        const skillData = skillsList[idx];
        if (!lite?._id) return;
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
        const mcInfo = countryMap.get(lite.country) ?? { name: 'Unknown', nameAr: 'غير معروفة', code: 'xx' };
        const wDmg = Number(lite.rankings?.weeklyUserDamages?.value ?? 0);
        const tDmg = Number(lite.stats?.damagesCount ?? lite.rankings?.userDamages?.value ?? 0);
        members.push({
          id: lite._id,
          username: lite.username || `Citizen_${lite._id.slice(-4)}`,
          countryId: lite.country,
          countryName: mcInfo.nameAr,
          countryCode: mcInfo.code,
          muId: mu._id,
          muName: mu.name,
          level: Number(lite.leveling?.level ?? 1),
          weeklyDamage: wDmg,
          totalDamage: tDmg,
          estimatedDailyDamage: Math.round(wDmg / 7),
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
        });
      });

      members.sort((a, b) => b.weeklyDamage - a.weeklyDamage || b.level - a.level);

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
      masterySkills = {},
      totalSkillPoints,
      totalMasteryPoints,
    } = req.body ?? {};

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const spLine = typeof totalSkillPoints === 'number' ? totalSkillPoints : Math.min(50, Number(level) || 1) * 4;
      const mpLine = typeof totalMasteryPoints === 'number' ? totalMasteryPoints : Math.max(0, (Number(level) || 1) - 50);

      const prompt = `حلل وضع هذا اللاعب في لعبة WarEra وقدم له أفضل خطة بناء وتجهيز عسكري/اقتصادي بالعربية:
- المستوى (Level): ${level} (نقاط المهارات الأساسية: ${spLine} بحد أقصى 200 عند Lv.50، نقاط الماستر MP فوق Lv.50: ${mpLine})
- عدد الشركات: ${companiesOwned}
- عدد العمال: ${workersCount}
- النمط المطلوب: ${playstyle}
- استخدام الكبسولات (Pills +60% لمدة 8 ساعات يتبعه تأثير سلبي 15.5 ساعة): ${pillUsage}
- الميزانية التقريبية للعتاد: ${budgetTier}
- التوزيع الرياضي الفعلي للمهارات (بعد دمج الماستر): ${JSON.stringify(recommendedSkills)}
- توزيع نقاط الماستر (★ MP): ${JSON.stringify(masterySkills)}

معلومات اللعبة الدقيقة:
- المهارات الأساسية: حدها الأقصى 200 SP عند المستوى 50 (4 نقاط لكل مستوى). فوق المستوى 50 (حتى 70) يحصل اللاعب على 1 نقطة ماستر (MP) لكل مستوى.
- ترقية الماستر (Mastery) لنفس المهارة تضيف +1 مستوى وتكلف بشكل مضاعف: 1 ثم 2 ثم 4 ثم 8 MP.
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

  app.post('/api/ai/tactical-advisor', async (req, res) => {
    const mode: AiAdvisorMode =
      req.body?.mode === 'muLeague' || req.body?.mode === 'warRoom' ? req.body.mode : 'build';
    const question = String(req.body?.question ?? '').trim().slice(0, 600);
    const contextExtra = req.body?.context ?? {};

    // Resolve any player mentioned in the user's question before calling Gemini
    let matchedCitizens: CitizenSnapshot[] = [];
    const playerQuery = extractPlayerQueryFromQuestion(question);
    if (playerQuery) {
      try {
        const countriesRaw = await getCountriesRawCached();
        const countryMap = new Map<string, { name: string; nameAr: string; code: string }>();
        for (const c of countriesRaw) {
          countryMap.set(c._id, {
            name: c.name,
            nameAr: getCountryNameAr(c.code, c.name),
            code: c.code || 'xx',
          });
        }
        matchedCitizens = await resolveCitizensByQuery(playerQuery, countryMap, new Map(), 3);
      } catch {
        // Non-blocking player lookup
      }
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      // If the user asked directly about a player and Gemini key isn't set, still return the live dossier!
      if (matchedCitizens.length > 0) {
        const p = matchedCitizens[0];
        const evaluated = evaluatePlayerTitles(p);
        res.json({
          response: {
            mode,
            headline: `بطاقة اللاعب المباشرة: ${p.username}`,
            executiveSummary: `تم العثور على ${p.username} (${p.countryName}) — المستوى ${p.level}، نمط اللعب: ${p.playstyle}، الدمج الأسبوعي: ${p.weeklyDamage.toLocaleString('en-US')}، التوتل: ${p.totalDamage.toLocaleString('en-US')}.`,
            answerToQuestion: `الألقاب المستحقة (${evaluated.rarityLabelAr}): ${evaluated.titles.map((t) => t.labelAr).join(' · ')}.`,
            actionPlan: [
              'اضغط على بطاقة اللاعب أدناه لعرض كامل الإحصائيات وتوليد صورة بطاقة PNG جاهزة للمشاركة.',
              p.isPilled
                ? 'اللاعب حالياً تحت تأثير الكبسولة.'
                : p.hasDebuff
                  ? 'اللاعب لديه تأثير سلبي حالياً ويُنصح بالانتظار.'
                  : 'اللاعب جاهز للتحليل أو الاستيراد إلى حاسبة البناء.',
            ],
            keyMetricsOrTargets: [
              `الدمج الأسبوعي: ${p.weeklyDamage.toLocaleString('en-US')}`,
              `الدمج الكلي: ${p.totalDamage.toLocaleString('en-US')}`,
              `المستوى: Lv.${p.level}`,
            ],
            risksAndWarnings: [
              'مفتاح GEMINI_API_KEY غير مضبوط حالياً، لذا عُرض التقرير الحي المباشر من WarEra API بدلاً من التحليل النصي المطول.',
            ],
            matchedCitizens,
          },
          matchedCitizens,
          generatedAt: new Date().toISOString(),
          dataSource: 'live',
        });
        return;
      }

      res.status(503).json({
        error:
          'مفتاح الذكاء الاصطناعي (GEMINI_API_KEY) غير مضبوط في إعدادات الخادم (Settings > Secrets). تعمل التحليلات والبحث المباشر عن اللاعبين دون الحاجة للمفتاح.',
      });
      return;
    }

    try {
      const [overview, leagues] = await Promise.all([
        getOverviewWithCache(false).catch(() => null),
        getMuLeaguesWithCache(false).catch(() => null),
      ]);

      const contextLines: string[] = [];
      if (matchedCitizens.length > 0) {
        const summaries = matchedCitizens.map((p) => {
          const ev = evaluatePlayerTitles(p);
          return `${p.username} (ID: ${p.id}) | الدولة: ${p.countryName} | الوحدة: ${p.muName || 'مستقل'} | المستوى: ${p.level} | النمط: ${p.playstyle} | الأسبوعي: ${p.weeklyDamage} | التوتل: ${p.totalDamage} | مكبسل: ${p.isPilled ? 'نعم' : 'لا'} | ديباف: ${p.hasDebuff ? 'نعم' : 'لا'} | الفئة: ${ev.rarityLabelAr} | الألقاب: ${ev.titles.map((t) => t.labelAr).join('، ')}`;
        });
        contextLines.push(`ملفات اللاعبين المطابقين مباشرة من WarEra API:\n${summaries.join('\n')}`);
      }
      if (overview) {
        contextLines.push(
          `العراق (${overview.iraq.code.toUpperCase()}): الترتيب #${overview.iraq.weeklyRank}، الدمج الأسبوعي ${overview.iraq.weeklyDamage}، السكان النشطون ${overview.iraq.activePopulation}، الحروب النشطة ${overview.iraq.activeWarsCount}.`,
          `تحالف ${overview.alliance.name}: الترتيب #${overview.alliance.weeklyRank}، الدمج الأسبوعي ${overview.alliance.weeklyDamage}، الأعضاء ${overview.alliance.memberCount} دولة.`,
          `حالة الكبسولات (عينة العراق ${overview.iraqPillStats.sampleSize}): مكبسل ${overview.iraqPillStats.pilledCount}، مستعد ${overview.iraqPillStats.readyToPillCount}، تأثير سلبي ${overview.iraqPillStats.debuffedCount}.`,
          `الأنماط (عينة العراق): حربي ${overview.iraqRoleBreakdown.war}، ايكو ${overview.iraqRoleBreakdown.eco}، لوتر ${overview.iraqRoleBreakdown.looter}، هجين ${overview.iraqRoleBreakdown.hybrid}، قيد التطوير أقل من 20: ${overview.iraqRoleBreakdown.levelingUnder20 ?? 0}.`
        );
        if (overview.lootOpportunities?.length) {
          contextLines.push(
            `أبرز جبهات الغنائم النشطة: ${overview.lootOpportunities
              .slice(0, 4)
              .map((l) => `${l.attackerName} ضد ${l.defenderName} (${l.sideName}: ${l.moneyPool} عملة)`)
              .join(' | ')}.`
          );
        }
      }

      if (leagues && (mode === 'muLeague' || question)) {
        contextLines.push(
          `عتبات دوري الوحدات العسكرية الحية: Master=${leagues.tierThresholds.master}, Diamond=${leagues.tierThresholds.diamond}, Platinum=${leagues.tierThresholds.platinum}, Gold=${leagues.tierThresholds.gold}.`,
          `أبرز الوحدات (العراق/لبنان/عُمان/السعودية): ${leagues.units
            .slice(0, 10)
            .map(
              (u) =>
                `${u.name}[${u.countryCode.toUpperCase()}${u.isStateArmy ? '/جيش دولة' : ''}]: ${u.tier} (${u.weeklyDamage} دمج، ${u.memberCount}/${u.maxMembers} عضو، HQ Lv.${u.hqLevel})`
            )
            .join(' | ')}.`,
          `أقوى ترشيحات النقل والترقية الحالية: ${leagues.recommendations
            .slice(0, 4)
            .map((r) => r.reasonAr)
            .join(' // ')}.`
        );
      }

      const modeInstructions: Record<AiAdvisorMode, string> = {
        build:
          'ركز على ترشيح أفضل بيلد وسيت سلاح ودروع وذخيرة وطعام وبروتوكول كبسولات ونسب الدقة/الدرع/الحرجة حسب المعطيات.',
        muLeague:
          'ركز على خطة رفع تصنيف الوحدات العسكرية العراقية والإقليمية (بما فيها United Iraqi Force في لبنان وDiMeo في عُمان والسعودية): أي وحدات تدمج أو تنقل لاعبيها من ← إلى، وتحديد الأولويات لبلوغ الدوري الأعلى.',
        warRoom:
          'ركز على تحليل غرفة الحرب: توزيع الجهد بين العراق وتحالف P.A.S.T.A.، إدارة المكبسلين والمستعدين، تفادي فخ التأثير السلبي، واستغلال جبهات الغنائم النشطة.',
      };

      const prompt = `الوضع المطلوب: ${mode}
توجيه التحليل: ${modeInstructions[mode]}
سؤال المستخدم الخاص: ${question || 'قدم خطة استراتيجية تنفيذية شاملة بناءً على البيانات الحية الحالية.'}
معطيات إضافية من الواجهة: ${JSON.stringify(contextExtra)}

البيانات الحية من WarEra API:
${contextLines.join('\n')}`;

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction:
          'أنت كبير المستشارين التكتيكيين لمنصة War 7ayawi لمجتمع العراق وتحالف P.A.S.T.A. في لعبة WarEra. أجب باللغة العربية فقط، بدقة وواقعية واعتماداً حصرياً على الأرقام الحية المقدمة. لا تخترع أرقاماً غير مذكورة، وقدّم خطوات عملية واضحة ومباشرة.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              headline: { type: 'string' },
              executiveSummary: { type: 'string' },
              actionPlan: { type: 'array', items: { type: 'string' } },
              keyMetricsOrTargets: { type: 'array', items: { type: 'string' } },
              risksAndWarnings: { type: 'array', items: { type: 'string' } },
              answerToQuestion: { type: 'string' },
            },
            required: [
              'headline',
              'executiveSummary',
              'actionPlan',
              'keyMetricsOrTargets',
              'risksAndWarnings',
            ],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'لم يُرجع نموذج الذكاء الاصطناعي استجابة صالحة.' });
        return;
      }
      const parsed = JSON.parse(rawText);
      res.json({
        response: { mode, ...parsed, matchedCitizens },
        matchedCitizens,
        generatedAt: new Date().toISOString(),
        dataSource: overview?.sourceMode ?? 'live',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'خطأ غير معروف';
      res.status(500).json({ error: `تعذر إكمال التحليل الذكي: ${msg}` });
    }
  });

  if (withStaticAndVite) {
    const isProd = process.env.NODE_ENV === 'production';
    const distDir = path.resolve(process.cwd(), 'dist');

    if (isProd && fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    } else {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: {
          middlewareMode: true,
          hmr: false,
          ws: false,
          allowedHosts: true,
        },
        appType: 'spa',
      });

      // When HMR is disabled in Cloud Run / AI Studio iframe, prevent @vite/client
      // from attempting a WebSocket connection that closes before opening.
      app.get('/@vite/client', async (_req, res, next) => {
        try {
          const result = await vite.transformRequest('/@vite/client');
          if (!result?.code) {
            next();
            return;
          }
          const patched = result.code
            .replace('transport.connect(createHMRHandler(handleMessage));', '/* hmr websocket disabled */;')
            .replace('transport.connect(createHMRHandler(handleMessage))', '/* hmr websocket disabled */')
            .replace('this.transport.send(payload).catch((err) => {', 'return; this.transport.send(payload).catch((err) => {')
            .replace('ws.send(JSON.stringify(data))', 'ws?.send(JSON.stringify(data))');
          res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
          res.send(patched);
        } catch (err) {
          next(err);
        }
      });

      // Clean up any previously registered dev service worker from earlier sessions.
      app.get('/dev-sw.js', (_req, res) => {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.send(
          `self.addEventListener('install', () => self.skipWaiting());` +
            `self.addEventListener('activate', (e) => {` +
            `  e.waitUntil(self.registration.unregister().then(() => self.clients.matchAll()).then((clients) => clients.forEach((c) => c.navigate(c.url))));` +
            `});`
        );
      });

      app.use(vite.middlewares);
    }
  }

  return app;
}

let cachedApiAppPromise: Promise<express.Express> | null = null;
export function getVercelExpressApp(): Promise<express.Express> {
  if (!cachedApiAppPromise) {
    cachedApiAppPromise = createApp({ withStaticAndVite: false });
  }
  return cachedApiAppPromise;
}

const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
if (!isServerless) {
  createApp({ withStaticAndVite: true })
    .then((app) => {
      const port = Number(process.env.PORT || 3000);
      app.listen(port, '0.0.0.0', () => {
        console.log(`War 7ayawi server listening on http://localhost:${port}`);
        // Start rolling batched coalition role scanner cleanly in the background
        setTimeout(() => {
          void getOverviewWithCache(false).catch(() => {});
        }, 1500);
        setInterval(() => {
          void runCoalitionScanStep(1).catch(() => {});
        }, SCANNER_INTERVAL_MS);
      });
    })
    .catch((err) => {
      console.error('Failed to start server:', err);
      process.exit(1);
    });
}
