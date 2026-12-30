import type { CitizenSnapshot } from '../types/warera';
import type { GameItemImageCode } from './wareraAssets';

// === 1. Loss-per-1M (Million) & Bounty/Contract Calculator ===
export interface BountyContractInput {
  bountyPer1M: number;
  maxLossPer1M: number;
  contractDamageTarget: number;
  costPer1MDamage: number;
  expectedLootPer1M?: number;
}

export interface BountyContractResult {
  costPer1M: number;
  effectiveRevenuePer1M: number;
  netPer1M: number;
  lossPer1M: number;
  breakEvenBountyPer1M: number;
  withinLossLimit: boolean;
  totalRevenue: number;
  totalCost: number;
  totalNet: number;
  verdictAr: string;
}

export function calculateBountyContract(input: BountyContractInput): BountyContractResult {
  const bounty = Math.max(0, Number(input.bountyPer1M || 0));
  const maxLoss = Math.max(0, Number(input.maxLossPer1M || 0));
  const targetDmg = Math.max(0, Number(input.contractDamageTarget || 0));
  const cost1M = Math.max(0, Number(input.costPer1MDamage || 0));
  const loot1M = Math.max(0, Number(input.expectedLootPer1M || 0));

  const effectiveRevenuePer1M = bounty + loot1M;
  const netPer1M = effectiveRevenuePer1M - cost1M;
  const lossPer1M = netPer1M < 0 ? Math.abs(netPer1M) : 0;
  const breakEvenBountyPer1M = Math.max(0, cost1M - loot1M);
  const withinLossLimit = lossPer1M <= maxLoss;

  const millions = targetDmg / 1_000_000;
  const totalRevenue = effectiveRevenuePer1M * millions;
  const totalCost = cost1M * millions;
  const totalNet = netPer1M * millions;

  let verdictAr = 'صفقة رابحة — نفّذ العقد فوراً';
  if (netPer1M < 0 && withinLossLimit) {
    verdictAr = `خسارة مقبولة ضمن الحد (${lossPer1M.toFixed(1)} <= ${maxLoss.toFixed(1)} / 1M)`;
  } else if (!withinLossLimit) {
    verdictAr = `تجاوز حد الخسارة! أوقف الضرب (${lossPer1M.toFixed(1)} > ${maxLoss.toFixed(1)} / 1M)`;
  }

  return {
    costPer1M: Number(cost1M.toFixed(2)),
    effectiveRevenuePer1M: Number(effectiveRevenuePer1M.toFixed(2)),
    netPer1M: Number(netPer1M.toFixed(2)),
    lossPer1M: Number(lossPer1M.toFixed(2)),
    breakEvenBountyPer1M: Number(breakEvenBountyPer1M.toFixed(2)),
    withinLossLimit,
    totalRevenue: Number(totalRevenue.toFixed(2)),
    totalCost: Number(totalCost.toFixed(2)),
    totalNet: Number(totalNet.toFixed(2)),
    verdictAr,
  };
}

// === 2. Tiered Equipment Set Recommender (Common / Rare / Epic / Legendary) ===
export type EquipmentTierChoice = 'common' | 'rare' | 'epic' | 'legendary';

export interface EquipmentSlotRecommendation {
  slotAr: string;
  itemCode: GameItemImageCode;
  itemNameAr: string;
  statRatioAr: string;
  unitPrice: number;
  efficiencyScore: number;
}

export interface EquipmentTierPlan {
  tier: EquipmentTierChoice;
  labelAr: string;
  subtitleAr: string;
  accentClass: string;
  slots: EquipmentSlotRecommendation[];
  totalSetPrice: number;
  estimatedDamageMultiplierPct: number;
  costPer1PctBonus: number;
  isBestValue: boolean;
}

const DEFAULT_FALLBACK_PRICES: Record<string, number> = {
  knife: 1.5,
  gun: 8,
  rifle: 28,
  sniper: 85,
  tank: 240,
  helmet: 45,
  chest: 60,
  pants: 42,
  gloves: 38,
  boots: 35,
  lightAmmo: 0.14,
  ammo: 0.42,
  heavyAmmo: 1.35,
  bread: 0.35,
  steak: 1.4,
  cookedFish: 2.1,
  cocain: 18,
};

function getPrice(prices: Record<string, number>, code: string, fallbackMult = 1): number {
  const live = Number(prices[code] ?? 0);
  if (Number.isFinite(live) && live > 0) return Number((live * fallbackMult).toFixed(2));
  return Number(((DEFAULT_FALLBACK_PRICES[code] ?? 10) * fallbackMult).toFixed(2));
}

export function buildEquipmentTierPlans(marketPrices: Record<string, number> = {}): EquipmentTierPlan[] {
  const tiers: Array<Omit<EquipmentTierPlan, 'isBestValue'>> = [
    {
      tier: 'common',
      labelAr: 'اقتصادي / عادي',
      subtitleAr: 'مناسب للمجندين ومهام الدمج الخفيف بأقل تكلفة',
      accentClass: 'border-slate-400/50 text-slate-300',
      estimatedDamageMultiplierPct: 32,
      slots: [
        { slotAr: 'السلاح', itemCode: 'gun', itemNameAr: 'مسدس (Gun)', statRatioAr: '+18% هجوم أساسي', unitPrice: getPrice(marketPrices, 'gun'), efficiencyScore: 92 },
        { slotAr: 'الخوذة', itemCode: 'helmet', itemNameAr: 'خوذة عادية', statRatioAr: '+6% ضرر حرج', unitPrice: getPrice(marketPrices, 'helmet', 0.4), efficiencyScore: 84 },
        { slotAr: 'الدرع والبنطال', itemCode: 'chest', itemNameAr: 'درع خفيف', statRatioAr: '+12% حماية (Armor)', unitPrice: getPrice(marketPrices, 'chest', 0.4), efficiencyScore: 88 },
        { slotAr: 'القفازات', itemCode: 'gloves', itemNameAr: 'قفازات دقة', statRatioAr: '+8% دقة (Precision)', unitPrice: getPrice(marketPrices, 'gloves', 0.4), efficiencyScore: 90 },
        { slotAr: 'الحذاء', itemCode: 'boots', itemNameAr: 'حذاء مراوغة', statRatioAr: '+5% مراوغة (Dodge)', unitPrice: getPrice(marketPrices, 'boots', 0.4), efficiencyScore: 80 },
        { slotAr: 'الذخيرة ×100', itemCode: 'lightAmmo', itemNameAr: 'ذخيرة خفيفة', statRatioAr: '+10% ضرر لكل ضربة', unitPrice: Number((getPrice(marketPrices, 'lightAmmo') * 100).toFixed(2)), efficiencyScore: 96 },
      ],
      totalSetPrice: 0,
      costPer1PctBonus: 0,
    },
    {
      tier: 'rare',
      labelAr: 'نادر متوازن',
      subtitleAr: 'أفضل توازن يومي للمنافسة في الدوري مع سعر معقول',
      accentClass: 'border-cyan-500/60 text-cyan-300',
      estimatedDamageMultiplierPct: 68,
      slots: [
        { slotAr: 'السلاح', itemCode: 'rifle', itemNameAr: 'بندقية (Rifle)', statRatioAr: '+38% هجوم · +10% حرجة', unitPrice: getPrice(marketPrices, 'rifle'), efficiencyScore: 94 },
        { slotAr: 'الخوذة', itemCode: 'helmet', itemNameAr: 'خوذة نادرة', statRatioAr: '+14% ضرر حرج', unitPrice: getPrice(marketPrices, 'helmet', 1), efficiencyScore: 89 },
        { slotAr: 'الدرع والبنطال', itemCode: 'chest', itemNameAr: 'درع نادر', statRatioAr: '+24% حماية (Armor)', unitPrice: getPrice(marketPrices, 'chest', 1), efficiencyScore: 87 },
        { slotAr: 'القفازات', itemCode: 'gloves', itemNameAr: 'قفازات نادرة', statRatioAr: '+18% دقة للوصول إلى 100%', unitPrice: getPrice(marketPrices, 'gloves', 1), efficiencyScore: 95 },
        { slotAr: 'الحذاء', itemCode: 'boots', itemNameAr: 'حذاء نادر', statRatioAr: '+11% مراوغة', unitPrice: getPrice(marketPrices, 'boots', 1), efficiencyScore: 83 },
        { slotAr: 'الذخيرة ×100', itemCode: 'ammo', itemNameAr: 'ذخيرة متوسطة', statRatioAr: '+20% ضرر لكل ضربة', unitPrice: Number((getPrice(marketPrices, 'ammo') * 100).toFixed(2)), efficiencyScore: 92 },
      ],
      totalSetPrice: 0,
      costPer1PctBonus: 0,
    },
    {
      tier: 'epic',
      labelAr: 'ملحمي قتالي (Epic)',
      subtitleAr: 'مثالي لحروب الحسم ودفع الوحدات نحو الدوري الألماسي',
      accentClass: 'border-purple-500/70 text-purple-300',
      estimatedDamageMultiplierPct: 118,
      slots: [
        { slotAr: 'السلاح', itemCode: 'sniper', itemNameAr: 'قناص (Sniper)', statRatioAr: '+68% هجوم · +18% حرجة', unitPrice: getPrice(marketPrices, 'sniper'), efficiencyScore: 95 },
        { slotAr: 'الخوذة', itemCode: 'helmet', itemNameAr: 'خوذة ملحمية', statRatioAr: '+26% ضرر حرج', unitPrice: getPrice(marketPrices, 'helmet', 2.2), efficiencyScore: 91 },
        { slotAr: 'الدرع والبنطال', itemCode: 'chest', itemNameAr: 'درع ملحمي', statRatioAr: '+36% حماية (تحت Soft-Cap)', unitPrice: getPrice(marketPrices, 'chest', 2.1), efficiencyScore: 88 },
        { slotAr: 'القفازات', itemCode: 'gloves', itemNameAr: 'قفازات ملحمية', statRatioAr: '+28% دقة (مثالي للثقيل)', unitPrice: getPrice(marketPrices, 'gloves', 2.2), efficiencyScore: 96 },
        { slotAr: 'الحذاء', itemCode: 'boots', itemNameAr: 'حذاء ملحمي', statRatioAr: '+18% مراوغة', unitPrice: getPrice(marketPrices, 'boots', 2.0), efficiencyScore: 85 },
        { slotAr: 'الذخيرة ×100', itemCode: 'ammo', itemNameAr: 'ذخيرة متوسطة + كبسولة', statRatioAr: '+20% ذخيرة · +60% بف', unitPrice: Number((getPrice(marketPrices, 'ammo') * 100 + getPrice(marketPrices, 'cocain')).toFixed(2)), efficiencyScore: 94 },
      ],
      totalSetPrice: 0,
      costPer1PctBonus: 0,
    },
    {
      tier: 'legendary',
      labelAr: 'أسطوري / ماستر (Legendary)',
      subtitleAr: 'أعلى كفاءة نارية مطلقة لجولات الماستر والعقود الكبرى',
      accentClass: 'border-amber-500/80 text-amber-300',
      estimatedDamageMultiplierPct: 182,
      slots: [
        { slotAr: 'السلاح', itemCode: 'tank', itemNameAr: 'دبابة (Tank)', statRatioAr: '+112% هجوم · +28% حرجة', unitPrice: getPrice(marketPrices, 'tank'), efficiencyScore: 93 },
        { slotAr: 'الخوذة', itemCode: 'helmet', itemNameAr: 'خوذة أسطورية', statRatioAr: '+40% ضرر حرج', unitPrice: getPrice(marketPrices, 'helmet', 4.5), efficiencyScore: 86 },
        { slotAr: 'الدرع والبنطال', itemCode: 'chest', itemNameAr: 'درع أسطوري', statRatioAr: '+48% حماية مثالية', unitPrice: getPrice(marketPrices, 'chest', 4.4), efficiencyScore: 84 },
        { slotAr: 'القفازات', itemCode: 'gloves', itemNameAr: 'قفازات أسطورية', statRatioAr: '+38% دقة مضمونة', unitPrice: getPrice(marketPrices, 'gloves', 4.2), efficiencyScore: 91 },
        { slotAr: 'الحذاء', itemCode: 'boots', itemNameAr: 'حذاء أسطوري', statRatioAr: '+26% مراوغة', unitPrice: getPrice(marketPrices, 'boots', 4.0), efficiencyScore: 82 },
        { slotAr: 'الذخيرة ×100', itemCode: 'heavyAmmo', itemNameAr: 'ذخيرة ثقيلة + كبسولة', statRatioAr: '+40% ذخيرة · +60% بف', unitPrice: Number((getPrice(marketPrices, 'heavyAmmo') * 100 + getPrice(marketPrices, 'cocain')).toFixed(2)), efficiencyScore: 89 },
      ],
      totalSetPrice: 0,
      costPer1PctBonus: 0,
    },
  ];

  for (const t of tiers) {
    t.totalSetPrice = Number(t.slots.reduce((s, slot) => s + slot.unitPrice, 0).toFixed(2));
    t.costPer1PctBonus = Number((t.totalSetPrice / Math.max(1, t.estimatedDamageMultiplierPct)).toFixed(2));
  }

  let bestIdx = 0;
  for (let i = 1; i < tiers.length; i++) {
    if (tiers[i].costPer1PctBonus < tiers[bestIdx].costPer1PctBonus) {
      bestIdx = i;
    }
  }

  return tiers.map((t, idx) => ({ ...t, isBestValue: idx === bestIdx }));
}

// === 3. 1vs1 Head-to-Head Duel Estimator ===
export interface DuelResult {
  scoreA: number;
  scoreB: number;
  winProbabilityA: number;
  winProbabilityB: number;
  winner: 'A' | 'B' | 'draw';
  edgeReasonsAr: string[];
}

export function comparePlayers1v1(a: CitizenSnapshot, b: CitizenSnapshot): DuelResult {
  const combatPower = (p: CitizenSnapshot) => {
    const s = p.skills || {};
    const skillsPower =
      (s.attack ?? 0) * 18 +
      (s.criticalChance ?? 0) * 12 +
      (s.criticalDamages ?? 0) * 14 +
      (s.precision ?? 0) * 10 +
      (s.health ?? 0) * 9 +
      (s.armor ?? 0) * 8 +
      (s.dodge ?? 0) * 7 +
      (s.hunger ?? 0) * 5;
    const lvlPower = (p.level || 1) * 6;
    const wkPower = Math.log10(Math.max(10, p.weeklyDamage || 0)) * 26;
    const totalPower = Math.log10(Math.max(10, p.totalDamage || 0)) * 12;
    const wealthPower = Math.log10(Math.max(10, p.wealth || 0)) * 6;
    const pillFactor = p.isPilled ? 1.2 : p.hasDebuff ? 0.85 : 1;
    return (skillsPower + lvlPower + wkPower + totalPower + wealthPower) * pillFactor;
  };

  const rawA = combatPower(a);
  const rawB = combatPower(b);
  const scoreA = Math.round(rawA);
  const scoreB = Math.round(rawB);
  const total = Math.max(1, rawA + rawB);
  const winProbabilityA = Math.round((rawA / total) * 100);
  const winProbabilityB = 100 - winProbabilityA;

  const edgeReasonsAr: string[] = [];
  if (Math.abs(a.weeklyDamage - b.weeklyDamage) > 500_000) {
    const leader = a.weeklyDamage > b.weeklyDamage ? a.username : b.username;
    edgeReasonsAr.push(`تفوّق واضح في الدمج الأسبوعي لصالح ${leader}`);
  }
  if (a.level !== b.level) {
    const leader = a.level > b.level ? a.username : b.username;
    edgeReasonsAr.push(`فارق مستوى لصالح ${leader} (Lv.${Math.max(a.level, b.level)})`);
  }
  if ((a.wealth || 0) !== (b.wealth || 0)) {
    const leader = (a.wealth || 0) > (b.wealth || 0) ? a.username : b.username;
    edgeReasonsAr.push(`قدرة تمويلية أعلى لصالح ${leader}`);
  }
  if (a.isPilled !== b.isPilled) {
    const leader = a.isPilled ? a.username : b.username;
    edgeReasonsAr.push(`${leader} يمتلك أفضلية كبسولة نشطة (+60%)`);
  }

  return {
    scoreA,
    scoreB,
    winProbabilityA,
    winProbabilityB,
    winner:
      Math.abs(rawA - rawB) < 0.01
        ? a.weeklyDamage === b.weeklyDamage
          ? 'draw'
          : a.weeklyDamage > b.weeklyDamage
            ? 'A'
            : 'B'
        : rawA > rawB
          ? 'A'
          : 'B',
    edgeReasonsAr,
  };
}

// === 4. Independent Per-Slot Gear Color/Rarity Custom Loadout Builder ===
export type RarityColorKey = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'mythic';

export interface CustomColorLoadoutInput {
  weapon: RarityColorKey;
  helmet: RarityColorKey;
  chest: RarityColorKey;
  pants: RarityColorKey;
  gloves: RarityColorKey;
  boots: RarityColorKey;
  ammo: 'none' | 'lightAmmo' | 'ammo' | 'heavyAmmo';
  food: 'bread' | 'steak' | 'cookedFish';
  usePill: boolean;
  hitsPerSession: number;
}

export interface CustomColorSlotResult {
  slotKey: string;
  slotAr: string;
  itemCode: GameItemImageCode;
  itemNameAr: string;
  rarity: RarityColorKey;
  rarityLabelAr: string;
  tier: number;
  unitPrice: number;
  statSummaryAr: string;
}

export interface CustomColorLoadoutResult {
  slots: CustomColorSlotResult[];
  totalGearCost: number;
  consumablesCost: number;
  grandTotalCost: number;
  estimatedDamageBonusPct: number;
  costPer1PctBonus: number;
}

const RARITY_COLOR_META: Record<
  RarityColorKey,
  { tier: number; labelAr: string; mult: number; weaponCode: GameItemImageCode; weaponAr: string }
> = {
  common: { tier: 1, labelAr: 'رمادي (عادي)', mult: 0.4, weaponCode: 'knife', weaponAr: 'سكين' },
  uncommon: { tier: 2, labelAr: 'أخضر (غير شائع)', mult: 0.7, weaponCode: 'gun', weaponAr: 'مسدس' },
  rare: { tier: 3, labelAr: 'أزرق (نادر)', mult: 1.0, weaponCode: 'rifle', weaponAr: 'بندقية' },
  epic: { tier: 4, labelAr: 'بنفسجي (ملحمي)', mult: 2.1, weaponCode: 'sniper', weaponAr: 'قناصة' },
  legendary: { tier: 5, labelAr: 'ذهبي (أسطوري)', mult: 4.3, weaponCode: 'tank', weaponAr: 'دبابة' },
  mythic: { tier: 6, labelAr: 'أحمر (خرافي)', mult: 7.5, weaponCode: 'jet', weaponAr: 'طائرة' },
};

export function calculateCustomColorLoadout(
  input: CustomColorLoadoutInput,
  marketPrices: Record<string, number> = {}
): CustomColorLoadoutResult {
  const hits = Math.max(1, Math.round(input.hitsPerSession || 50));
  const wMeta = RARITY_COLOR_META[input.weapon];
  const hMeta = RARITY_COLOR_META[input.helmet];
  const cMeta = RARITY_COLOR_META[input.chest];
  const pMeta = RARITY_COLOR_META[input.pants];
  const gMeta = RARITY_COLOR_META[input.gloves];
  const bMeta = RARITY_COLOR_META[input.boots];

  const weaponBonusMap: Record<RarityColorKey, number> = {
    common: 10, uncommon: 20, rare: 38, epic: 68, legendary: 112, mythic: 165,
  };
  const helmetCritMap: Record<RarityColorKey, number> = {
    common: 6, uncommon: 10, rare: 14, epic: 26, legendary: 40, mythic: 56,
  };
  const armorPartMap: Record<RarityColorKey, number> = {
    common: 6, uncommon: 9, rare: 12, epic: 18, legendary: 24, mythic: 30,
  };
  const glovesPrecMap: Record<RarityColorKey, number> = {
    common: 8, uncommon: 13, rare: 18, epic: 28, legendary: 38, mythic: 48,
  };
  const bootsDodgeMap: Record<RarityColorKey, number> = {
    common: 5, uncommon: 8, rare: 11, epic: 18, legendary: 26, mythic: 34,
  };

  const wFallback: Record<string, number> = { knife: 1.5, gun: 8, rifle: 28, sniper: 85, tank: 240, jet: 540 };
  const weaponPrice =
    Number(marketPrices[wMeta.weaponCode] ?? 0) > 0
      ? Number(Number(marketPrices[wMeta.weaponCode]).toFixed(2))
      : wFallback[wMeta.weaponCode] ?? 28;

  const gearSlots: CustomColorSlotResult[] = [
    {
      slotKey: 'weapon',
      slotAr: 'السلاح',
      itemCode: wMeta.weaponCode,
      itemNameAr: wMeta.weaponAr,
      rarity: input.weapon,
      rarityLabelAr: wMeta.labelAr,
      tier: wMeta.tier,
      unitPrice: weaponPrice,
      statSummaryAr: `+${weaponBonusMap[input.weapon]}% هجوم أساسي`,
    },
    {
      slotKey: 'helmet',
      slotAr: 'الخوذة',
      itemCode: 'helmet',
      itemNameAr: 'خوذة قتالية',
      rarity: input.helmet,
      rarityLabelAr: hMeta.labelAr,
      tier: hMeta.tier,
      unitPrice: getPrice(marketPrices, 'helmet', hMeta.mult),
      statSummaryAr: `+${helmetCritMap[input.helmet]}% ضرر حرج`,
    },
    {
      slotKey: 'chest',
      slotAr: 'درع الصدر',
      itemCode: 'chest',
      itemNameAr: 'درع صدر',
      rarity: input.chest,
      rarityLabelAr: cMeta.labelAr,
      tier: cMeta.tier,
      unitPrice: getPrice(marketPrices, 'chest', cMeta.mult),
      statSummaryAr: `+${armorPartMap[input.chest]}% حماية (Armor)`,
    },
    {
      slotKey: 'pants',
      slotAr: 'البنطال',
      itemCode: 'pants',
      itemNameAr: 'بنطال تكتيكي',
      rarity: input.pants,
      rarityLabelAr: pMeta.labelAr,
      tier: pMeta.tier,
      unitPrice: getPrice(marketPrices, 'pants', pMeta.mult),
      statSummaryAr: `+${armorPartMap[input.pants]}% حماية (Armor)`,
    },
    {
      slotKey: 'gloves',
      slotAr: 'القفازات',
      itemCode: 'gloves',
      itemNameAr: 'قفازات دقة',
      rarity: input.gloves,
      rarityLabelAr: gMeta.labelAr,
      tier: gMeta.tier,
      unitPrice: getPrice(marketPrices, 'gloves', gMeta.mult),
      statSummaryAr: `+${glovesPrecMap[input.gloves]}% دقة (Precision)`,
    },
    {
      slotKey: 'boots',
      slotAr: 'الحذاء',
      itemCode: 'boots',
      itemNameAr: 'حذاء مراوغة',
      rarity: input.boots,
      rarityLabelAr: bMeta.labelAr,
      tier: bMeta.tier,
      unitPrice: getPrice(marketPrices, 'boots', bMeta.mult),
      statSummaryAr: `+${bootsDodgeMap[input.boots]}% مراوغة (Dodge)`,
    },
  ];

  const ammoBonusPct =
    input.ammo === 'heavyAmmo' ? 40 : input.ammo === 'ammo' ? 20 : input.ammo === 'lightAmmo' ? 10 : 0;
  const ammoUnitCost = input.ammo === 'none' ? 0 : getPrice(marketPrices, input.ammo);
  const ammoTotalCost = Number((ammoUnitCost * hits).toFixed(2));

  const foodUnitsNeeded = Math.max(1, Math.ceil(hits / 10));
  const foodUnitCost = getPrice(marketPrices, input.food);
  const foodTotalCost = Number((foodUnitCost * foodUnitsNeeded).toFixed(2));
  const foodLabel = input.food === 'cookedFish' ? 'سمك مطبوخ' : input.food === 'steak' ? 'ستيك' : 'خبز';

  const pillCost = input.usePill ? getPrice(marketPrices, 'cocain') : 0;

  const totalGearCost = Number(gearSlots.reduce((s, x) => s + x.unitPrice, 0).toFixed(2));
  const consumablesCost = Number((ammoTotalCost + foodTotalCost + pillCost).toFixed(2));
  const grandTotalCost = Number((totalGearCost + consumablesCost).toFixed(2));

  const pillBonusPct = input.usePill ? 60 : 0;
  const estimatedDamageBonusPct = Number(
    (
      weaponBonusMap[input.weapon] +
      helmetCritMap[input.helmet] * 0.45 +
      glovesPrecMap[input.gloves] * 0.35 +
      ammoBonusPct +
      pillBonusPct
    ).toFixed(1)
  );
  const costPer1PctBonus = Number(
    (grandTotalCost / Math.max(1, estimatedDamageBonusPct)).toFixed(2)
  );

  const ammoRarity: RarityColorKey =
    input.ammo === 'heavyAmmo' ? 'legendary' : input.ammo === 'ammo' ? 'rare' : 'uncommon';
  const foodRarity: RarityColorKey =
    input.food === 'cookedFish' ? 'epic' : input.food === 'steak' ? 'rare' : 'common';

  const fullSlots: CustomColorSlotResult[] = [
    ...gearSlots,
    {
      slotKey: 'ammo',
      slotAr: `الذخيرة (×${hits})`,
      itemCode: input.ammo === 'none' ? 'lightAmmo' : input.ammo,
      itemNameAr:
        input.ammo === 'heavyAmmo'
          ? 'ذخيرة ثقيلة'
          : input.ammo === 'ammo'
            ? 'ذخيرة متوسطة'
            : input.ammo === 'lightAmmo'
              ? 'ذخيرة خفيفة'
              : 'بدون ذخيرة',
      rarity: ammoRarity,
      rarityLabelAr: input.ammo === 'none' ? 'غير مجهّز' : RARITY_COLOR_META[ammoRarity].labelAr,
      tier: input.ammo === 'none' ? 0 : RARITY_COLOR_META[ammoRarity].tier,
      unitPrice: ammoTotalCost,
      statSummaryAr: input.ammo === 'none' ? '0% ضرر إضافي' : `+${ammoBonusPct}% ضرر لكل ضربة`,
    },
    {
      slotKey: 'food',
      slotAr: `الطعام (×${foodUnitsNeeded})`,
      itemCode: input.food,
      itemNameAr: foodLabel,
      rarity: foodRarity,
      rarityLabelAr: RARITY_COLOR_META[foodRarity].labelAr,
      tier: RARITY_COLOR_META[foodRarity].tier,
      unitPrice: foodTotalCost,
      statSummaryAr:
        input.food === 'cookedFish'
          ? 'يعوض +20% صحة/وجبة'
          : input.food === 'steak'
            ? 'يعوض +15% صحة/وجبة'
            : 'يعوض +10% صحة/وجبة',
    },
    {
      slotKey: 'pill',
      slotAr: 'الكبسولة',
      itemCode: 'cocain',
      itemNameAr: input.usePill ? 'كبسولة فعالة' : 'بدون كبسولة',
      rarity: input.usePill ? 'legendary' : 'common',
      rarityLabelAr: input.usePill ? 'مفعّلة (+60%)' : 'معطّلة',
      tier: input.usePill ? 5 : 0,
      unitPrice: pillCost,
      statSummaryAr: input.usePill ? '+60% هجوم لمدة 8 ساعات' : 'بدون بف أو دي بف',
    },
  ];

  return {
    slots: fullSlots,
    totalGearCost,
    consumablesCost,
    grandTotalCost,
    estimatedDamageBonusPct,
    costPer1PctBonus,
  };
}

// === 5. Battle Profit & Loss Calculator (±10% Confidence Range) ===
export interface BattleProfitInput {
  hits: number;
  weaponWearCost: number;
  ammoUnitPrice: number;
  foodUnits: number;
  foodUnitPrice: number;
  usePill: boolean;
  pillUnitPrice: number;
  lootCasesValue: number;
  bountyEarnings: number;
  companyIncome: number;
}

export interface BattleProfitResult {
  ammoCost: number;
  foodCost: number;
  pillCost: number;
  totalSpent: number;
  totalRevenue: number;
  netProfit: number;
  netMin10Pct: number;
  netMax10Pct: number;
  roiPct: number;
  isProfitable: boolean;
  verdictAr: string;
}

export function calculateBattleProfitRange(input: BattleProfitInput): BattleProfitResult {
  const hits = Math.max(0, input.hits || 0);
  const ammoCost = hits * Math.max(0, input.ammoUnitPrice || 0);
  const foodCost = Math.max(0, input.foodUnits || 0) * Math.max(0, input.foodUnitPrice || 0);
  const pillCost = input.usePill ? Math.max(0, input.pillUnitPrice || 0) : 0;
  const weaponWear = Math.max(0, input.weaponWearCost || 0);

  const totalSpent = weaponWear + ammoCost + foodCost + pillCost;
  const totalRevenue =
    Math.max(0, input.lootCasesValue || 0) +
    Math.max(0, input.bountyEarnings || 0) +
    Math.max(0, input.companyIncome || 0);
  const netProfit = totalRevenue - totalSpent;
  const margin = Math.max(Math.abs(netProfit) * 0.1, totalSpent * 0.05);
  const netMin10Pct = netProfit - margin;
  const netMax10Pct = netProfit + margin;
  const roiPct = totalSpent > 0 ? (netProfit / totalSpent) * 100 : 0;

  let verdictAr = 'المعركة مربحة تقريباً بعد خصم كامل الصرفيات';
  if (netProfit < 0 && Math.abs(netProfit) <= totalSpent * 0.1) {
    verdictAr = 'قريب من نقطة التعادل (هامش خسارة طفيف أقل من 10%)';
  } else if (netProfit < 0) {
    verdictAr = 'معركة خاسرة مالياً — راجع سعر الذخيرة أو اطلب باونتي أعلى';
  }

  return {
    ammoCost: Number(ammoCost.toFixed(2)),
    foodCost: Number(foodCost.toFixed(2)),
    pillCost: Number(pillCost.toFixed(2)),
    totalSpent: Number(totalSpent.toFixed(2)),
    totalRevenue: Number(totalRevenue.toFixed(2)),
    netProfit: Number(netProfit.toFixed(2)),
    netMin10Pct: Number(netMin10Pct.toFixed(2)),
    netMax10Pct: Number(netMax10Pct.toFixed(2)),
    roiPct: Number(roiPct.toFixed(1)),
    isProfitable: netProfit >= 0,
    verdictAr,
  };
}

