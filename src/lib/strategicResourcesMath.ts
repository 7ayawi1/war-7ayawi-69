export type ResourceRiskLevel = 'safe' | 'warning' | 'critical';

export interface ResourceBurnInput {
  currentStock: number;
  allianceWithdrawalDaily: number;
  warOrdersDaily: number;
  govLawsDaily: number;
}

export interface ResourceBurnResult {
  totalDailyBurn: number;
  runwayDays: number;
  riskLevel: ResourceRiskLevel;
  isDepletingSoon: boolean; // True when runway < 3 days (على وشك الانتهاء)
  alertLabelAr: string;
  badgeClass: string;
  glowClass: string;
}

export function calculateResourceBurnAndRunway(input: ResourceBurnInput): ResourceBurnResult {
  const stock = Math.max(0, input.currentStock);
  const totalDailyBurn = Math.max(
    1,
    Math.round(
      Math.max(0, input.allianceWithdrawalDaily) +
        Math.max(0, input.warOrdersDaily) +
        Math.max(0, input.govLawsDaily)
    )
  );

  const runwayDays = Number((stock / totalDailyBurn).toFixed(1));

  let riskLevel: ResourceRiskLevel = 'safe';
  let isDepletingSoon = false;
  let alertLabelAr = 'مخزون آمن ومستقر';
  let badgeClass = 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300';
  let glowClass = '';

  if (runwayDays <= 3) {
    riskLevel = 'critical';
    isDepletingSoon = true;
    alertLabelAr = 'على وشك الانتهاء!';
    badgeClass = 'border-rose-500/80 bg-rose-500/25 text-rose-200 animate-pulse';
    glowClass = 'shadow-[0_0_15px_rgba(244,63,94,0.65)] ring-1 ring-rose-500';
  } else if (runwayDays <= 7) {
    riskLevel = 'warning';
    isDepletingSoon = false;
    alertLabelAr = 'استهلاك مرتفع (تحذير)';
    badgeClass = 'border-amber-500/60 bg-amber-500/20 text-amber-200';
    glowClass = 'shadow-[0_0_8px_rgba(245,158,11,0.35)]';
  }

  return {
    totalDailyBurn,
    runwayDays,
    riskLevel,
    isDepletingSoon,
    alertLabelAr,
    badgeClass,
    glowClass,
  };
}

export interface BarterInput {
  fromResource: 'oil' | 'paper' | 'steel' | 'food';
  toResource: 'oil' | 'paper' | 'steel' | 'food';
  amount: number;
  marketTaxPercent?: number; // Usually 5% to 10%
}

export interface BarterResult {
  fromAmount: number;
  toAmount: number;
  exchangeRate: number;
  marketTaxSavedGold: number;
  ratioLabelAr: string;
}

// Fair baseline values in Gold equivalence:
// 1 Oil = 1.8 Gold, 1 Paper = 2.4 Gold, 1 Steel = 0.9 Gold, 1 Food = 0.4 Gold
const RESOURCE_BASE_GOLD: Record<'oil' | 'paper' | 'steel' | 'food', number> = {
  oil: 1.8,
  paper: 2.4,
  steel: 0.9,
  food: 0.4,
};

export function calculateBarterExchange(input: BarterInput): BarterResult {
  const fromPrice = RESOURCE_BASE_GOLD[input.fromResource] || 1;
  const toPrice = RESOURCE_BASE_GOLD[input.toResource] || 1;
  const rate = Number((fromPrice / toPrice).toFixed(3));
  const fromAmount = Math.max(0, input.amount);
  const toAmount = Math.round(fromAmount * rate);

  const taxPct = Math.max(0, input.marketTaxPercent ?? 5) / 100;
  const totalValueGold = fromAmount * fromPrice;
  const marketTaxSavedGold = Number((totalValueGold * taxPct).toFixed(1));

  return {
    fromAmount,
    toAmount,
    exchangeRate: rate,
    marketTaxSavedGold,
    ratioLabelAr: `1 وحدة = ${rate} وحدة`,
  };
}

export interface RequisitionEvaluationInput {
  level: number;
  weeklyDamage: number;
  daysSinceLastActive: number;
  requestedGoldValue: number;
}

export interface RequisitionEvaluationResult {
  eligibilityScore: number; // 0 - 100
  decision: 'approved' | 'review' | 'rejected';
  decisionLabelAr: string;
  recommendedGoldGrant: number;
  reasonAr: string;
}

export function evaluateMilitaryRequisition(input: RequisitionEvaluationInput): RequisitionEvaluationResult {
  const lvl = Math.max(1, input.level);
  const weekly = Math.max(0, input.weeklyDamage);
  const daysInactive = Math.max(0, input.daysSinceLastActive);
  const requested = Math.max(10, input.requestedGoldValue);

  // Score components:
  // Activity (0-30), Damage contribution (0-45), Level maturity (0-25)
  const actScore = daysInactive <= 1 ? 30 : daysInactive <= 3 ? 20 : daysInactive <= 7 ? 10 : 0;
  const dmgScore = weekly >= 20_000_000 ? 45 : weekly >= 10_000_000 ? 35 : weekly >= 5_000_000 ? 25 : weekly >= 1_000_000 ? 15 : 5;
  const lvlScore = lvl >= 45 ? 25 : lvl >= 30 ? 20 : lvl >= 20 ? 15 : 8;

  const eligibilityScore = Math.min(100, actScore + dmgScore + lvlScore);

  let maxAllowed = 100;
  if (eligibilityScore >= 80) maxAllowed = 1500;
  else if (eligibilityScore >= 60) maxAllowed = 800;
  else if (eligibilityScore >= 40) maxAllowed = 400;

  const recommendedGoldGrant = Math.min(requested, maxAllowed);

  if (eligibilityScore >= 70) {
    return {
      eligibilityScore,
      decision: 'approved',
      decisionLabelAr: 'مستحق للدعم الكامل',
      recommendedGoldGrant,
      reasonAr: 'مقاتل فعال ومنتظم في جبهات القتال بأداء أسبوعي ممتاز.',
    };
  }
  if (eligibilityScore >= 40) {
    return {
      eligibilityScore,
      decision: 'review',
      decisionLabelAr: 'دعم جزئي / مراجعة القيادة',
      recommendedGoldGrant,
      reasonAr: 'مقاتل نشط متوسط المساهمة، يُمنح دعماً جزئياً حسب توفر الاحتياطي.',
    };
  }
  return {
    eligibilityScore,
    decision: 'rejected',
    decisionLabelAr: 'غير مؤهل حالياً',
    recommendedGoldGrant: 0,
    reasonAr: 'ضعف المشاركة القتالية أو انقطاع الحساب لأيام متتالية.',
  };
}
