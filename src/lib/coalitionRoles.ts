import type {
  CoalitionRolesPayload,
  CountryCoalitionRoleStats,
  CountrySummary,
  PlaystyleMode,
} from '../types/warera.ts';

export interface ScannedRoleCitizen {
  userId: string;
  countryId: string;
  level: number;
  playstyle: PlaystyleMode;
  isPilled: boolean;
  hasDebuff: boolean;
  isPillReady: boolean;
  updatedAt: string;
}

export interface CoalitionSummaryBuildInput {
  allianceName: string;
  countries: CountrySummary[];
  citizens: ScannedRoleCitizen[];
  scanCycleCount: number;
  batchSizePerRequest: number;
  rateLimitCeilingPerMin: number;
  nextSweepInSeconds: number;
  isScanningNow: boolean;
  lastSweepAt: string;
  sourceMode: 'live' | 'partial-live' | 'demo';
}

export function buildCoalitionRolesPayload(input: CoalitionSummaryBuildInput): CoalitionRolesPayload {
  const allianceMembers = input.countries.filter((c) => c.isIraq || c.isInIraqAlliance);
  const byCountry = new Map<string, ScannedRoleCitizen[]>();

  for (const c of input.citizens) {
    const list = byCountry.get(c.countryId);
    if (list) list.push(c);
    else byCountry.set(c.countryId, [c]);
  }

  const countryStats: CountryCoalitionRoleStats[] = allianceMembers.map((country) => {
    const list = byCountry.get(country.id) ?? [];
    let war = 0;
    let eco = 0;
    let looter = 0;
    let hybrid = 0;
    let levelingUnder20 = 0;
    let pilledCount = 0;
    let debuffedCount = 0;
    let readyToPillCount = 0;
    let latest = input.lastSweepAt;

    for (const u of list) {
      if (u.updatedAt > latest) latest = u.updatedAt;
      if (u.isPilled) pilledCount++;
      if (u.hasDebuff) debuffedCount++;
      if (u.isPillReady) readyToPillCount++;

      if (u.level < 20) {
        levelingUnder20++;
      } else if (u.playstyle === 'war') {
        war++;
      } else if (u.playstyle === 'eco') {
        eco++;
      } else if (u.playstyle === 'looter') {
        looter++;
      } else {
        hybrid++;
      }
    }

    return {
      countryId: country.id,
      countryCode: country.code,
      countryNameAr: country.nameAr,
      isIraq: country.isIraq,
      isInAlliance: country.isInIraqAlliance,
      activePopulation: country.activePopulation,
      scannedCount: list.length,
      war,
      eco,
      looter,
      hybrid,
      levelingUnder20,
      pilledCount,
      debuffedCount,
      readyToPillCount,
      lastUpdatedAt: latest,
    };
  });

  countryStats.sort((a, b) => {
    if (a.isIraq !== b.isIraq) return a.isIraq ? -1 : 1;
    return b.war + b.eco - (a.war + a.eco) || b.activePopulation - a.activePopulation;
  });

  const allianceTotals = countryStats.reduce(
    (acc, row) => {
      acc.scannedCount += row.scannedCount;
      acc.war += row.war;
      acc.eco += row.eco;
      acc.looter += row.looter;
      acc.hybrid += row.hybrid;
      acc.levelingUnder20 += row.levelingUnder20;
      acc.pilledCount += row.pilledCount;
      acc.debuffedCount += row.debuffedCount;
      acc.readyToPillCount += row.readyToPillCount;
      return acc;
    },
    {
      scannedCount: 0,
      war: 0,
      eco: 0,
      looter: 0,
      hybrid: 0,
      levelingUnder20: 0,
      pilledCount: 0,
      debuffedCount: 0,
      readyToPillCount: 0,
    }
  );

  const iraq = countryStats.find((c) => c.isIraq) ?? null;
  const totalAlliancePopulation = allianceMembers.reduce((s, c) => s + c.activePopulation, 0);

  return {
    sourceMode: input.sourceMode,
    allianceName: input.allianceName,
    totalTrackedCitizens: allianceTotals.scannedCount,
    totalAlliancePopulation,
    scanCycleCount: input.scanCycleCount,
    batchSizePerRequest: input.batchSizePerRequest,
    rateLimitCeilingPerMin: input.rateLimitCeilingPerMin,
    nextSweepInSeconds: input.nextSweepInSeconds,
    isScanningNow: input.isScanningNow,
    lastSweepAt: input.lastSweepAt,
    iraq,
    allianceTotals,
    countries: countryStats,
  };
}
