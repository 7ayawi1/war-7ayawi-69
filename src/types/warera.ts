export type SkillKey =
  | 'energy'
  | 'health'
  | 'hunger'
  | 'attack'
  | 'criticalChance'
  | 'criticalDamages'
  | 'precision'
  | 'armor'
  | 'dodge'
  | 'companies'
  | 'production'
  | 'management'
  | 'lootChance';

export type PlaystyleMode = 'war' | 'eco' | 'looter' | 'hybrid';
export type PillIntensity = 'none' | 'standard' | 'heavy';

export interface SkillDefinition {
  key: SkillKey;
  labelAr: string;
  category: 'combat' | 'economy' | 'survival' | 'loot';
  baseValue: number;
  stepValue: number;
  unit: string;
  maxLevel: number;
}

export interface BuildInput {
  level: number;
  bonusSkillPoints?: number;
  companiesOwned: number;
  workersCount: number;
  playstyle: PlaystyleMode;
  pillUsage: PillIntensity;
  depositBonusPercent: number;
  weaponPower?: number;
  ammoBonusPercent?: number;
}

export interface BuildMetricsRange {
  damagePerHitMin: number;
  damagePerHitMax: number;
  dailyDamageMin: number;
  dailyDamageMax: number;
  dailyProductionMin: number;
  dailyProductionMax: number;
  estimatedDailyProfitMin: number;
  estimatedDailyProfitMax: number;
  lootChancePercent: number;
  maxCompanies: number;
  maxManagedWorkers: number;
  maxHunger: number;
  maxHealth: number;
  maxEnergy: number;
  pillCyclesPerDay: number;
}

export interface BuildRecommendation {
  nameAr: string;
  playstyle: PlaystyleMode;
  skills: Record<SkillKey, number>;
  spentPoints: number;
  totalPoints: number;
  remainingPoints: number;
  reasons: string[];
  pros: string[];
  tradeoffs: string[];
  metrics: BuildMetricsRange;
}

export interface OptimizerResult {
  recommended: BuildRecommendation;
  alternative: BuildRecommendation;
  assumptions: string[];
}

export type DataSourceMode = 'live' | 'partial-live' | 'demo';

export interface CountrySummary {
  id: string;
  name: string;
  nameAr: string;
  code: string;
  isIraq: boolean;
  isInIraqAlliance: boolean;
  isIraqAlly: boolean;
  weeklyDamage: number;
  totalDamage: number;
  weeklyDamagePerCitizen: number;
  estimatedDailyDamage: number;
  activePopulation: number;
  development: number;
  wealth: number;
  activeWarsCount: number;
  weeklyRank: number;
  weeklyTier: string;
  incomeTax: number;
  marketTax: number;
  roleBreakdown?: RoleBreakdown;
  pillStats?: PillReadinessStats;
}

export interface RoleBreakdown {
  war: number;
  eco: number;
  looter: number;
  hybrid: number;
  sampleSize: number;
}

export interface PillReadinessStats {
  pilledCount: number;
  debuffedCount: number;
  readyToPillCount: number;
  cooldownOrLowBarCount: number;
  sampleSize: number;
}

export interface CitizenSnapshot {
  id: string;
  username: string;
  countryId: string;
  countryName: string;
  countryCode: string;
  muId?: string;
  muName?: string;
  level: number;
  weeklyDamage: number;
  totalDamage: number;
  estimatedDailyDamage: number;
  playstyle: PlaystyleMode;
  isPilled: boolean;
  hasDebuff: boolean;
  isPillReady: boolean;
  buffsPercent: number;
  debuffsPercent: number;
  hungerCurrent: number;
  hungerMax: number;
  healthCurrent: number;
  healthMax: number;
  energyCurrent: number;
  energyMax: number;
  avatarUrl?: string;
  skills: Partial<Record<SkillKey, number>>;
  source: 'live' | 'demo';
}

export interface MuSummary {
  id: string;
  name: string;
  countryId: string;
  countryName: string;
  countryCode: string;
  memberCount: number;
  level: number;
  weeklyDamage: number;
  totalDamage: number;
  estimatedDailyDamage: number;
  monthlyDamage: number;
  rank?: number;
  tier?: string;
  avatarUrl?: string;
  pillStats?: PillReadinessStats;
  roleBreakdown?: RoleBreakdown;
}

export interface BattleFront {
  id: string;
  type: string;
  attackerCountryId: string;
  attackerName: string;
  attackerCode: string;
  attackerDamage: number;
  attackerHits: number;
  defenderCountryId: string;
  defenderName: string;
  defenderCode: string;
  defenderDamage: number;
  defenderHits: number;
  involvesIraq: boolean;
  involvesAlliance: boolean;
  involvesAlly: boolean;
  createdAt?: string;
}

export interface AllianceSummary {
  id: string;
  name: string;
  memberCount: number;
  weeklyDamage: number;
  totalDamage: number;
  estimatedDailyDamage: number;
  population: number;
  development: number;
  weeklyDamagePerCitizen: number;
  weeklyRank: number;
  activeFrontsCount: number;
}

export interface OverviewPayload {
  sourceMode: DataSourceMode;
  sourceNoteAr: string;
  fetchedAt: string;
  scannedCitizensCount: number;
  iraq: CountrySummary;
  alliance: AllianceSummary;
  alliesCount: number;
  countries: CountrySummary[];
  activeFronts: BattleFront[];
  topWeeklyCitizens: CitizenSnapshot[];
  topTotalCitizens: CitizenSnapshot[];
  topWeeklyMus: MuSummary[];
  topTotalMus: MuSummary[];
  iraqCitizensSample: CitizenSnapshot[];
  iraqPillStats: PillReadinessStats;
  iraqRoleBreakdown: RoleBreakdown;
  alliancePillStats: PillReadinessStats;
  allianceRoleBreakdown: RoleBreakdown;
}
