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
  masterySkills: Record<SkillKey, number>;
  spentPoints: number;
  totalPoints: number;
  remainingPoints: number;
  spentMasteryPoints: number;
  totalMasteryPoints: number;
  remainingMasteryPoints: number;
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
  levelingUnder20?: number;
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
  wealth?: number;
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
  lastConnectionAt?: string;
  lastWorkAt?: string;
  militaryRank?: number;
  weeklyRank?: number;
  totalDamageRank?: number;
  wealthRank?: number;
  bountyTotal?: number;
  bountyRank?: number;
  mercenaryEarnings?: number;
  casesOpened?: number;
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
  wealth?: number;
  rank?: number;
  tier?: string;
  avatarUrl?: string;
  pillStats?: PillReadinessStats;
  roleBreakdown?: RoleBreakdown;
}

export type MuLeagueTier = 'master' | 'diamond' | 'platinum' | 'gold' | 'silver' | 'bronze' | 'unranked';

export interface MuLeagueTierThresholds {
  bronze: number;
  silver: number;
  gold: number;
  platinum: number;
  diamond: number;
  master: number;
}

export interface MuLeagueEntry {
  id: string;
  name: string;
  countryId: string;
  countryCode: string;
  countryName: string;
  isStateArmy: boolean;
  isDiMeo?: boolean;
  memberCount: number;
  maxMembers: number;
  openSlots: number;
  hqLevel: number;
  dormLevel: number;
  hqBonusPercent: number;
  level: number;
  weeklyDamage: number;
  totalDamage: number;
  estimatedDailyDamage: number;
  avgDamagePerMember: number;
  globalRank: number;
  tier: MuLeagueTier;
  nextTier: MuLeagueTier | null;
  gapToNextTier: number;
  progressToNextTierPct: number;
  commandersCount: number;
  bountyValue: number;
  wealth: number;
  avatarUrl?: string;
  source: 'live' | 'demo';
}

export interface MuTransferRecommendation {
  id: string;
  fromMuId: string;
  fromMuName: string;
  fromCountryCode: string;
  fromTier: MuLeagueTier;
  toMuId: string;
  toMuName: string;
  toCountryCode: string;
  toTier: MuLeagueTier;
  targetNextTier: MuLeagueTier | null;
  suggestedPlayers: number;
  estimatedAddedWeeklyDamage: number;
  gapBefore: number;
  projectedWeeklyDamage: number;
  willPromote: boolean;
  priority: 'high' | 'medium' | 'low';
  reasonAr: string;
}

export interface MuLeaguesPayload {
  sourceMode: DataSourceMode;
  sourceNoteAr: string;
  fetchedAt: string;
  tierThresholds: MuLeagueTierThresholds;
  totalRankedMus: number;
  units: MuLeagueEntry[];
  recommendations: MuTransferRecommendation[];
  summaryByCountry: Record<
    string,
    {
      count: number;
      members: number;
      weeklyDamage: number;
      totalDamage: number;
      openSlots: number;
    }
  >;
}

export interface BattleFront {
  id: string;
  type: string;
  attackerCountryId: string;
  attackerName: string;
  attackerCode: string;
  attackerDamage: number;
  attackerHits: number;
  attackerMoneyPool?: number;
  attackerOrdersCount?: number;
  defenderCountryId: string;
  defenderName: string;
  defenderCode: string;
  defenderDamage: number;
  defenderHits: number;
  defenderMoneyPool?: number;
  defenderOrdersCount?: number;
  involvesIraq: boolean;
  involvesAlliance: boolean;
  involvesAlly: boolean;
  createdAt?: string;
}

export interface LootOpportunity {
  battleId: string;
  attackerName: string;
  attackerCode: string;
  defenderName: string;
  defenderCode: string;
  side: 'attacker' | 'defender';
  sideName: string;
  moneyPool: number;
  ordersCount: number;
  totalHits: number;
  involvesCoalition: boolean;
  type: string;
}

export interface RankingNeighbor {
  id: string;
  code: string;
  nameAr: string;
  rank: number;
  weeklyDamage: number;
  isIraq: boolean;
  isAlliance: boolean;
}

export interface CountryMetricPercentile {
  key: string;
  labelAr: string;
  category: 'war' | 'nation' | 'economy';
  value: number;
  rank: number;
  totalCountries: number;
  percentile: number;
  minValue: number;
  maxValue: number;
  unit: string;
}

export interface LevelBucket {
  label: string;
  min: number;
  max: number;
  count: number;
  percentage: number;
}

export interface TopDamageMaker {
  id: string;
  username: string;
  level: number;
  muName?: string;
  weeklyDamage: number;
  sharePercent: number;
  playstyle: PlaystyleMode;
}

export interface StrategicResourceItem {
  key: string;
  labelAr: string;
  bonusLabelAr: string;
  count: number;
  nextTierTarget: number;
  activeTiers: number;
}

export interface GovernmentLeader {
  id: string;
  username: string;
  roleAr: string;
  customTitle?: string;
  avatarUrl?: string;
  level?: number;
  weeklyDamage?: number;
  wealth?: number;
}

export interface GovernmentSnapshot {
  countryId: string;
  congressCount: number;
  president?: GovernmentLeader;
  vicePresident?: GovernmentLeader;
  ministers: GovernmentLeader[];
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

export type AiAdvisorMode = 'build' | 'muLeague' | 'warRoom';

export interface AiTacticalResponse {
  mode: AiAdvisorMode;
  headline: string;
  executiveSummary: string;
  actionPlan: string[];
  keyMetricsOrTargets: string[];
  risksAndWarnings: string[];
  answerToQuestion?: string;
  matchedCitizens?: CitizenSnapshot[];
}

export interface OverviewPayload {
  sourceMode: DataSourceMode;
  sourceNoteAr: string;
  fetchedAt: string;
  scannedCitizensCount: number;
  hasServerApiKey?: boolean;
  activeApiTier?: 'standard' | 'boosted';
  iraq: CountrySummary;
  alliance: AllianceSummary;
  alliesCount: number;
  countries: CountrySummary[];
  activeFronts: BattleFront[];
  topWeeklyCitizens: CitizenSnapshot[];
  topTotalCitizens: CitizenSnapshot[];
  topWealthCitizens?: CitizenSnapshot[];
  topWeeklyMus: MuSummary[];
  topTotalMus: MuSummary[];
  topWealthMus?: MuSummary[];
  iraqCitizensSample: CitizenSnapshot[];
  iraqPillStats: PillReadinessStats;
  iraqRoleBreakdown: RoleBreakdown;
  alliancePillStats: PillReadinessStats;
  allianceRoleBreakdown: RoleBreakdown;
  // WarEra+ v2.0 enriched analytics
  rankingNeighbors?: RankingNeighbor[];
  iraqPercentiles?: CountryMetricPercentile[];
  topDamageMakers?: TopDamageMaker[];
  topDamageSharePercent?: number;
  levelBuckets?: LevelBucket[];
  levelingUnder20Count?: number;
  allianceStrategicResources?: StrategicResourceItem[];
  lootOpportunities?: LootOpportunity[];
  iraqGovernment?: GovernmentSnapshot;
}

export interface WarEraToolItem {
  name: string;
  url: string;
  description: string;
  tags: string[];
  author?: string;
  toolVisits: number;
  likes: number;
  dislikes: number;
  stars: number;
}

export interface WarEraToolsHubPayload {
  sourceMode: DataSourceMode;
  sourceUrl: string;
  fetchedAt: string;
  rateLimitNoteAr: string;
  toolsCount: number;
  totalVisits30d: number;
  tools: WarEraToolItem[];
  upcoming: string[];
}

export interface CountryCoalitionRoleStats {
  countryId: string;
  countryCode: string;
  countryNameAr: string;
  isIraq: boolean;
  isInAlliance: boolean;
  activePopulation: number;
  scannedCount: number;
  war: number;
  eco: number;
  looter: number;
  hybrid: number;
  levelingUnder20: number;
  pilledCount: number;
  debuffedCount: number;
  readyToPillCount: number;
  lastUpdatedAt: string;
}

export interface CoalitionRolesPayload {
  sourceMode: DataSourceMode;
  allianceName: string;
  totalTrackedCitizens: number;
  totalAlliancePopulation: number;
  scanCycleCount: number;
  batchSizePerRequest: number;
  rateLimitCeilingPerMin: number;
  nextSweepInSeconds: number;
  isScanningNow: boolean;
  lastSweepAt: string;
  iraq: CountryCoalitionRoleStats | null;
  allianceTotals: {
    scannedCount: number;
    war: number;
    eco: number;
    looter: number;
    hybrid: number;
    levelingUnder20: number;
    pilledCount: number;
    debuffedCount: number;
    readyToPillCount: number;
  };
  countries: CountryCoalitionRoleStats[];
}

export interface MarketOrderbookItem {
  itemCode: string;
  labelAr: string;
  category: 'combat' | 'food' | 'pill' | 'resource' | 'case';
  livePrice: number;
  highestBuy: number;
  lowestSell: number;
  buyDepthQty: number;
  sellDepthQty: number;
  spread: number;
  spreadPct: number;
  priceDeltaSessionPct: number;
  priceHistory: Array<{ time: string; price: number }>;
}

export interface MarketIntelligencePayload {
  sourceMode: DataSourceMode;
  fetchedAt: string;
  marketTaxPct: number;
  prices: Record<string, number>;
  items: MarketOrderbookItem[];
}

export interface PastBattleRecord {
  id: string;
  type: string;
  attackerCode: string;
  attackerName: string;
  defenderCode: string;
  defenderName: string;
  attackerDamage: number;
  defenderDamage: number;
  attackerHits: number;
  defenderHits: number;
  attackerWonRounds: number;
  defenderWonRounds: number;
  bountyPer1k: number;
  winnerSide: 'attacker' | 'defender' | 'draw';
  estimatedCostCoins: number;
  involvesCoalition: boolean;
  createdAt: string;
}

export interface TimeMachinePoint {
  timestamp: string;
  iraqWeeklyDamage: number;
  iraqRank: number;
  allianceWeeklyDamage: number;
  allianceRank: number;
  activeWarsCount: number;
  scannedCoalitionCitizens: number;
  coalitionWarCount: number;
  coalitionEcoCount: number;
}

export interface WarHistoryPayload {
  sourceMode: DataSourceMode;
  fetchedAt: string;
  pastBattles: PastBattleRecord[];
  timeline: TimeMachinePoint[];
}

export interface PoliticalPartyInfo {
  id: string;
  name: string;
  description: string;
  membersCount: number;
  seatsCount: number;
  avatarUrl?: string;
}

export interface PoliticsTimelineEntry {
  timestamp: string;
  incomeTax: number;
  marketTax: number;
  presidentName: string;
  ministersCount: number;
  congressCount: number;
}

export interface PoliticsArchivePayload {
  sourceMode: DataSourceMode;
  fetchedAt: string;
  iraqGovernment?: GovernmentSnapshot;
  incomeTax: number;
  marketTax: number;
  parties: PoliticalPartyInfo[];
  timeline: PoliticsTimelineEntry[];
}

export interface UnifiedPlayerProfile {
  username: string;
  userId: string;
  level: number;
  playstyle: PlaystyleMode;
  preferredWeapon: 'knife' | 'gun' | 'rifle' | 'sniper' | 'tank' | 'jet';
  ammoCode: 'lightAmmo' | 'ammo' | 'heavyAmmo';
  foodCode: 'bread' | 'steak' | 'cookedFish';
  hqBonusPct: number;
  companiesOwned: number;
  workersCount: number;
  skills: Partial<Record<SkillKey, number>>;
}

export interface CustomRoleRule {
  id: string;
  labelAr: string;
  descriptionAr: string;
  category: 'damage' | 'wealth' | 'level' | 'special' | 'coalition';
  colorHex: string;
  targetUsername?: string;
  minLevel?: number;
  maxWeeklyDamage?: number;
  minWealth?: number;
  active: boolean;
  source?: 'firestore' | 'server';
}

export interface GrowthSnapshotPoint {
  entityType: 'country' | 'player' | 'alliance';
  entityId: string;
  entityName: string;
  weeklyDamage: number;
  totalDamage: number;
  wealth: number;
  recordedAt: string;
}

export interface ProxyCountryResource {
  key: 'oil' | 'petroleum' | 'paper' | 'wood';
  labelAr: string;
  regionsCount: number;
  marketPrice: number;
}

export interface ProxyCountrySnapshot {
  country: CountrySummary;
  relationshipLabelAr: string;
  allianceName: string;
  government?: GovernmentSnapshot;
  units: MuSummary[];
  keyCitizens: CitizenSnapshot[];
  resources: ProxyCountryResource[];
  strategicDeposits?: Array<{ key: string; labelAr: string; count: number }>;
  controlledRegionsCount?: number;
  totalCompanies?: number;
  oilTotalRegions: number;
  paperTotalRegions: number;
  growthEstimates: {
    d7DamageDelta: number;
    d30DamageDelta: number;
    d90DamageDelta: number;
    d7WealthDelta: number;
    d30WealthDelta: number;
    d90WealthDelta: number;
    isEstimated: boolean;
  };
}

export interface ProxyCountriesPayload {
  sourceMode: DataSourceMode;
  fetchedAt: string;
  countries: ProxyCountrySnapshot[];
}

