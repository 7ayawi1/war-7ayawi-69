import type {
  BattleFront,
  CitizenSnapshot,
  CountryMetricPercentile,
  CountrySummary,
  LevelBucket,
  LootOpportunity,
  MuLeagueEntry,
  MuLeagueTier,
  MuLeagueTierThresholds,
  MuTransferRecommendation,
  RankingNeighbor,
  RoleBreakdown,
  StrategicResourceItem,
  TopDamageMaker,
} from '../types/warera';

export const DEFAULT_MU_TIER_THRESHOLDS: MuLeagueTierThresholds = {
  bronze: 229,
  silver: 218305,
  gold: 668777,
  platinum: 2435948,
  diamond: 9239837,
  master: 22750582,
};

export const ORDERED_LEAGUE_TIERS: MuLeagueTier[] = [
  'bronze',
  'silver',
  'gold',
  'platinum',
  'diamond',
  'master',
];

export function getTierDisplayAr(tier: MuLeagueTier | string | undefined): string {
  switch ((tier ?? '').toLowerCase()) {
    case 'master':
      return 'ماستر (Master)';
    case 'diamond':
      return 'ألماسي (Diamond)';
    case 'platinum':
      return 'بلاتيني (Platinum)';
    case 'gold':
      return 'ذهبي (Gold)';
    case 'silver':
      return 'فضي (Silver)';
    case 'bronze':
      return 'برونزي (Bronze)';
    default:
      return 'غير مصنف';
  }
}

export function getTierIndex(tier: MuLeagueTier): number {
  return ORDERED_LEAGUE_TIERS.indexOf(tier);
}

/**
 * Computes MU dorm member capacity using WarEra's upgrade curve: base 5 + dormLevel * 4.
 * Observed live: dorm Lv.1=5..9, Lv.4=21, Lv.5=25.
 */
export function getDormMaxMembers(dormLevel: number): number {
  const clamped = Math.max(0, Math.min(10, Math.floor(dormLevel)));
  if (clamped <= 0) return 5;
  return 5 + clamped * 4;
}

/**
 * Observed live HQ damage bonus: +5% per HQ level (Lv.4 = +20%).
 */
export function getHqBonusPercent(hqLevel: number): number {
  const clamped = Math.max(0, Math.min(10, Math.floor(hqLevel)));
  return clamped * 5;
}

function getTierThreshold(
  thresholds: MuLeagueTierThresholds,
  tier: MuLeagueTier
): number {
  switch (tier) {
    case 'bronze':
      return thresholds.bronze;
    case 'silver':
      return thresholds.silver;
    case 'gold':
      return thresholds.gold;
    case 'platinum':
      return thresholds.platinum;
    case 'diamond':
      return thresholds.diamond;
    case 'master':
      return thresholds.master;
    default:
      return 0;
  }
}

export function classifyMuTier(
  weeklyDamage: number,
  thresholds: MuLeagueTierThresholds = DEFAULT_MU_TIER_THRESHOLDS
): {
  tier: MuLeagueTier;
  nextTier: MuLeagueTier | null;
  gapToNextTier: number;
  progressToNextTierPct: number;
} {
  const dmg = Math.max(0, weeklyDamage);
  let tier: MuLeagueTier = 'unranked';

  if (dmg >= thresholds.master) tier = 'master';
  else if (dmg >= thresholds.diamond) tier = 'diamond';
  else if (dmg >= thresholds.platinum) tier = 'platinum';
  else if (dmg >= thresholds.gold) tier = 'gold';
  else if (dmg >= thresholds.silver) tier = 'silver';
  else if (dmg >= thresholds.bronze) tier = 'bronze';

  if (tier === 'master') {
    return {
      tier,
      nextTier: null,
      gapToNextTier: 0,
      progressToNextTierPct: 100,
    };
  }

  const nextIdx = tier === 'unranked' ? 0 : getTierIndex(tier) + 1;
  const nextTier = ORDERED_LEAGUE_TIERS[nextIdx];
  const floor = getTierThreshold(thresholds, tier);
  const ceil = getTierThreshold(thresholds, nextTier);
  const span = Math.max(1, ceil - floor);
  const progress = Math.max(0, Math.min(100, Math.round(((dmg - floor) / span) * 100)));

  return {
    tier,
    nextTier,
    gapToNextTier: Math.max(0, Math.ceil(ceil - dmg)),
    progressToNextTierPct: progress,
  };
}

/**
 * Generates actionable transfer / merge recommendations ("انقل من ← إلى")
 * to promote stronger or nearly-promoting Iraqi/regional MUs into higher leagues.
 */
export function buildMuTransferRecommendations(
  units: MuLeagueEntry[],
  thresholds: MuLeagueTierThresholds = DEFAULT_MU_TIER_THRESHOLDS
): MuTransferRecommendation[] {
  const recommendations: MuTransferRecommendation[] = [];

  const targets = units
    .filter((u) => u.nextTier !== null && u.openSlots > 0 && u.weeklyDamage > 0)
    .sort((a, b) => b.progressToNextTierPct - a.progressToNextTierPct || a.gapToNextTier - b.gapToNextTier);

  const donors = units
    .filter((u) => u.memberCount >= 1 && u.tier !== 'master' && u.tier !== 'diamond')
    .sort((a, b) => a.avgDamagePerMember - b.avgDamagePerMember || a.weeklyDamage - b.weeklyDamage);

  for (const target of targets) {
    if (recommendations.length >= 8) break;
    // Focus promotion recommendations on units that are meaningfully active
    if (target.tier === 'unranked' && target.memberCount < 3) continue;

    // Find best donor MU (preferring same country first, or regional ally)
    const candidateDonors = donors
      .filter((d) => d.id !== target.id && d.weeklyDamage > 0)
      .filter((d) => getTierIndex(d.tier) <= getTierIndex(target.tier))
      .sort((a, b) => {
        const sameCountryA = a.countryCode === target.countryCode ? 0 : 1;
        const sameCountryB = b.countryCode === target.countryCode ? 0 : 1;
        if (sameCountryA !== sameCountryB) return sameCountryA - sameCountryB;
        // Prefer donors with decent weekly dmg per member to actually help push target
        return b.avgDamagePerMember - a.avgDamagePerMember;
      });

    const bestDonor = candidateDonors[0];
    if (!bestDonor) continue;

    const maxTransferable = Math.min(target.openSlots, Math.max(1, Math.min(bestDonor.memberCount, 5)));
    const donorAvg = Math.max(1, bestDonor.avgDamagePerMember);
    // Transfer bonus accounts for target HQ upgrade advantage over donor HQ
    const hqMult = (100 + target.hqBonusPercent) / (100 + bestDonor.hqBonusPercent);
    const effectivePerPlayer = Math.round(donorAvg * hqMult);

    const neededForPromo = Math.max(1, Math.ceil(target.gapToNextTier / Math.max(1, effectivePerPlayer)));
    const suggestedPlayers = Math.min(maxTransferable, neededForPromo);
    const estimatedAdded = suggestedPlayers * effectivePerPlayer;
    const projectedWeekly = target.weeklyDamage + estimatedAdded;
    const nextTierThreshold =
      target.nextTier !== null ? getTierThreshold(thresholds, target.nextTier) : Infinity;
    const willPromote = target.nextTier !== null && projectedWeekly >= nextTierThreshold;

    const priority: 'high' | 'medium' | 'low' =
      willPromote && target.progressToNextTierPct >= 45
        ? 'high'
        : willPromote || target.progressToNextTierPct >= 65
          ? 'medium'
          : 'low';

    const hqAdvantageText =
      target.hqBonusPercent > bestDonor.hqBonusPercent
        ? ` مع ميزة مقر أعلى (+${target.hqBonusPercent - bestDonor.hqBonusPercent}% دمج)`
        : '';

    const nextTierLabel = getTierDisplayAr(target.nextTier ?? undefined);
    const promoText = willPromote
      ? `يرفع الوحدة مباشرة إلى دوري ${nextTierLabel}.`
      : `يقلّص الفجوة نحو ${nextTierLabel} إلى ${Math.max(0, Math.round(target.gapToNextTier - estimatedAdded)).toLocaleString('en-US')} دمج أسبوعي.`;

    recommendations.push({
      id: `${bestDonor.id}->${target.id}`,
      fromMuId: bestDonor.id,
      fromMuName: bestDonor.name,
      fromCountryCode: bestDonor.countryCode,
      fromTier: bestDonor.tier,
      toMuId: target.id,
      toMuName: target.name,
      toCountryCode: target.countryCode,
      toTier: target.tier,
      targetNextTier: target.nextTier,
      suggestedPlayers,
      estimatedAddedWeeklyDamage: estimatedAdded,
      gapBefore: target.gapToNextTier,
      projectedWeeklyDamage: projectedWeekly,
      willPromote,
      priority,
      reasonAr: `نقل ${suggestedPlayers} لاعبين نشطين من "${bestDonor.name}" إلى "${target.name}" (${target.openSlots} مقعد شاغر)${hqAdvantageText} — ${promoText}`,
    });
  }

  return recommendations.sort((a, b) => {
    const score = { high: 3, medium: 2, low: 1 };
    if (score[b.priority] !== score[a.priority]) return score[b.priority] - score[a.priority];
    if (b.willPromote !== a.willPromote) return Number(b.willPromote) - Number(a.willPromote);
    return b.estimatedAddedWeeklyDamage - a.estimatedAddedWeeklyDamage;
  });
}

export function buildLevelBuckets(citizens: Array<{ level: number }>): {
  buckets: LevelBucket[];
  under20Count: number;
} {
  const defs = [
    { label: '1–10', min: 1, max: 10 },
    { label: '11–20', min: 11, max: 20 },
    { label: '21–30', min: 21, max: 30 },
    { label: '31–40', min: 31, max: 40 },
    { label: '41–50', min: 41, max: 50 },
    { label: '51+', min: 51, max: 999 },
  ];
  const counts = defs.map(() => 0);
  let under20Count = 0;

  for (const c of citizens) {
    const lvl = Math.max(1, c.level || 1);
    if (lvl < 20) under20Count += 1;
    const idx = defs.findIndex((d) => lvl >= d.min && lvl <= d.max);
    if (idx >= 0) counts[idx] += 1;
  }

  const total = Math.max(1, citizens.length);
  return {
    buckets: defs.map((d, i) => ({
      ...d,
      count: counts[i],
      percentage: Math.round((counts[i] / total) * 100),
    })),
    under20Count,
  };
}

export function summarizeRoleBreakdownWithLeveling(
  citizens: Array<{ playstyle: 'war' | 'eco' | 'looter' | 'hybrid'; level: number }>
): RoleBreakdown {
  const out: RoleBreakdown = {
    war: 0,
    eco: 0,
    looter: 0,
    hybrid: 0,
    levelingUnder20: 0,
    sampleSize: citizens.length,
  };
  for (const c of citizens) {
    if (c.level > 0 && c.level < 20) {
      out.levelingUnder20 = (out.levelingUnder20 ?? 0) + 1;
    } else {
      out[c.playstyle] += 1;
    }
  }
  return out;
}

export function buildTopDamageMakers(
  citizens: CitizenSnapshot[],
  limit = 10
): { makers: TopDamageMaker[]; sharePercent: number } {
  const sorted = [...citizens]
    .filter((c) => c.weeklyDamage > 0)
    .sort((a, b) => b.weeklyDamage - a.weeklyDamage);
  const totalDamage = sorted.reduce((sum, c) => sum + c.weeklyDamage, 0);
  if (totalDamage <= 0) return { makers: [], sharePercent: 0 };

  const top = sorted.slice(0, limit);
  const topSum = top.reduce((sum, c) => sum + c.weeklyDamage, 0);
  return {
    makers: top.map((c) => ({
      id: c.id,
      username: c.username,
      level: c.level,
      muName: c.muName,
      weeklyDamage: c.weeklyDamage,
      sharePercent: Number(((c.weeklyDamage / totalDamage) * 100).toFixed(1)),
      playstyle: c.playstyle,
    })),
    sharePercent: Math.round((topSum / totalDamage) * 100),
  };
}

export function buildRankingNeighbors(
  countries: CountrySummary[],
  iraqId: string,
  span = 2
): RankingNeighbor[] {
  const sorted = [...countries].sort((a, b) => b.weeklyDamage - a.weeklyDamage);
  const idx = sorted.findIndex((c) => c.id === iraqId || c.isIraq);
  if (idx < 0) return [];
  const start = Math.max(0, idx - span);
  const end = Math.min(sorted.length, idx + span + 1);
  return sorted.slice(start, end).map((c, i) => ({
    id: c.id,
    code: c.code,
    nameAr: c.nameAr,
    rank: start + i + 1,
    weeklyDamage: c.weeklyDamage,
    isIraq: c.id === iraqId || c.isIraq,
    isAlliance: c.isInIraqAlliance,
  }));
}

export function buildCountryMetricPercentiles(
  countries: CountrySummary[],
  target: CountrySummary
): CountryMetricPercentile[] {
  if (countries.length === 0) return [];

  const defs: Array<{
    key: string;
    labelAr: string;
    category: 'war' | 'nation' | 'economy';
    getter: (c: CountrySummary) => number;
    unit: string;
  }> = [
    { key: 'weeklyDamage', labelAr: 'الدمج الأسبوعي', category: 'war', getter: (c) => c.weeklyDamage, unit: '' },
    { key: 'totalDamage', labelAr: 'الضرر الكلي', category: 'war', getter: (c) => c.totalDamage, unit: '' },
    { key: 'weeklyDamagePerCitizen', labelAr: 'ضرر المواطن', category: 'war', getter: (c) => c.weeklyDamagePerCitizen, unit: '' },
    { key: 'activePopulation', labelAr: 'السكان النشطون', category: 'nation', getter: (c) => c.activePopulation, unit: 'مواطن' },
    { key: 'development', labelAr: 'مستوى التطوير', category: 'nation', getter: (c) => c.development, unit: '' },
    { key: 'wealth', labelAr: 'الثروة الوطنية', category: 'economy', getter: (c) => c.wealth, unit: '' },
  ];

  const total = countries.length;
  return defs.map((def) => {
    const vals = countries.map(def.getter).sort((a, b) => b - a);
    const val = def.getter(target);
    const rankIdx = vals.findIndex((v) => val >= v);
    const rank = rankIdx >= 0 ? rankIdx + 1 : total;
    const minValue = vals[vals.length - 1] ?? 0;
    const maxValue = vals[0] ?? 1;
    const percentile = Math.max(1, Math.min(100, Math.round(((total - rank + 1) / total) * 100)));

    return {
      key: def.key,
      labelAr: def.labelAr,
      category: def.category,
      value: val,
      rank,
      totalCountries: total,
      percentile,
      minValue,
      maxValue,
      unit: def.unit,
    };
  });
}

const STRATEGIC_RESOURCE_META: Record<string, { labelAr: string; bonusLabelAr: string }> = {
  rareEarths: { labelAr: 'عناصر نادرة (Rare Elements)', bonusLabelAr: '+إنتاجية' },
  gold: { labelAr: 'ذهب (Gold)', bonusLabelAr: '+إدارة' },
  lithium: { labelAr: 'ليثيوم (Lithium)', bonusLabelAr: '+طاقة' },
  coal: { labelAr: 'فحم (Coal)', bonusLabelAr: '+دقة' },
  diamonds: { labelAr: 'ألماس (Diamonds)', bonusLabelAr: '+صحة' },
  uranium: { labelAr: 'يورانيوم (Uranium)', bonusLabelAr: '+فرصة غنائم' },
};

export function summarizeStrategicResources(
  resourceCounts: Record<string, number>
): StrategicResourceItem[] {
  const keys = ['rareEarths', 'gold', 'lithium', 'coal', 'diamonds', 'uranium'];
  return keys.map((key) => {
    const count = Math.max(0, Math.floor(resourceCounts[key] ?? 0));
    const activeTiers = count >= 9 ? 3 : count >= 4 ? 2 : count >= 1 ? 1 : 0;
    const nextTierTarget = count >= 9 ? 9 : count >= 4 ? 9 : count >= 1 ? 4 : 1;
    const meta = STRATEGIC_RESOURCE_META[key];
    return {
      key,
      labelAr: meta.labelAr,
      bonusLabelAr: meta.bonusLabelAr,
      count,
      nextTierTarget,
      activeTiers,
    };
  });
}

export function extractLootOpportunities(fronts: BattleFront[], limit = 8): LootOpportunity[] {
  const opportunities: LootOpportunity[] = [];
  for (const f of fronts) {
    const coalition = f.involvesIraq || f.involvesAlliance || f.involvesAlly;
    if ((f.attackerMoneyPool ?? 0) > 0 || (f.attackerOrdersCount ?? 0) > 0) {
      opportunities.push({
        battleId: f.id,
        attackerName: f.attackerName,
        attackerCode: f.attackerCode,
        defenderName: f.defenderName,
        defenderCode: f.defenderCode,
        side: 'attacker',
        sideName: f.attackerName,
        moneyPool: Number((f.attackerMoneyPool ?? 0).toFixed(2)),
        ordersCount: f.attackerOrdersCount ?? 0,
        totalHits: f.attackerHits,
        involvesCoalition: coalition,
        type: f.type,
      });
    }
    if ((f.defenderMoneyPool ?? 0) > 0 || (f.defenderOrdersCount ?? 0) > 0) {
      opportunities.push({
        battleId: f.id,
        attackerName: f.attackerName,
        attackerCode: f.attackerCode,
        defenderName: f.defenderName,
        defenderCode: f.defenderCode,
        side: 'defender',
        sideName: f.defenderName,
        moneyPool: Number((f.defenderMoneyPool ?? 0).toFixed(2)),
        ordersCount: f.defenderOrdersCount ?? 0,
        totalHits: f.defenderHits,
        involvesCoalition: coalition,
        type: f.type,
      });
    }
  }
  return opportunities
    .sort((a, b) => {
      if (b.moneyPool !== a.moneyPool) return b.moneyPool - a.moneyPool;
      if (b.involvesCoalition !== a.involvesCoalition) return Number(b.involvesCoalition) - Number(a.involvesCoalition);
      return b.ordersCount - a.ordersCount;
    })
    .slice(0, limit);
}
