import type { SkillKey } from '../types/warera';
import { getSkillStatValue } from './wareraMath';

export type RarityTier = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'mythic';
export type WeaponCode = 'none' | 'knife' | 'gun' | 'rifle' | 'sniper' | 'tank' | 'jet';
export type AmmoCode = 'none' | 'lightAmmo' | 'ammo' | 'heavyAmmo';
export type FoodCode = 'bread' | 'steak' | 'cookedFish';

export interface WeaponSpec {
  code: WeaponCode;
  labelAr: string;
  rarity: RarityTier | 'none';
  attackMin: number;
  attackMax: number;
  critChanceMin: number;
  critChanceMax: number;
}

export interface ArmorSlotSpec {
  tier: number; // 0..6
  labelAr: string;
  rarity: RarityTier | 'none';
  statMin: number;
  statMax: number;
}

export const WEAPON_CATALOG: WeaponSpec[] = [
  { code: 'none', labelAr: 'بدون سلاح', rarity: 'none', attackMin: 0, attackMax: 0, critChanceMin: 0, critChanceMax: 0 },
  { code: 'knife', labelAr: 'سكين (Knife — شائع)', rarity: 'common', attackMin: 21, attackMax: 40, critChanceMin: 1, critChanceMax: 5 },
  { code: 'gun', labelAr: 'مسدس (Gun — غير شائع)', rarity: 'uncommon', attackMin: 51, attackMax: 60, critChanceMin: 6, critChanceMax: 10 },
  { code: 'rifle', labelAr: 'بندقية (Rifle — نادر)', rarity: 'rare', attackMin: 71, attackMax: 90, critChanceMin: 11, critChanceMax: 15 },
  { code: 'sniper', labelAr: 'قناص (Sniper — ملحمي)', rarity: 'epic', attackMin: 101, attackMax: 130, critChanceMin: 16, critChanceMax: 20 },
  { code: 'tank', labelAr: 'دبابة (Tank — أسطوري)', rarity: 'legendary', attackMin: 141, attackMax: 170, critChanceMin: 26, critChanceMax: 35 },
  { code: 'jet', labelAr: 'طائرة (Jet — خرافي)', rarity: 'mythic', attackMin: 221, attackMax: 300, critChanceMin: 41, critChanceMax: 50 },
];

export const HELMET_TIERS: ArmorSlotSpec[] = [
  { tier: 0, labelAr: 'بدون خوذة', rarity: 'none', statMin: 0, statMax: 0 },
  { tier: 1, labelAr: 'خوذة T1 (شائع)', rarity: 'common', statMin: 1, statMax: 15 },
  { tier: 2, labelAr: 'خوذة T2 (غير شائع)', rarity: 'uncommon', statMin: 16, statMax: 30 },
  { tier: 3, labelAr: 'خوذة T3 (نادر)', rarity: 'rare', statMin: 31, statMax: 50 },
  { tier: 4, labelAr: 'خوذة T4 (ملحمي)', rarity: 'epic', statMin: 71, statMax: 90 },
  { tier: 5, labelAr: 'خوذة T5 (أسطوري)', rarity: 'legendary', statMin: 91, statMax: 110 },
  { tier: 6, labelAr: 'خوذة T6 (خرافي)', rarity: 'mythic', statMin: 121, statMax: 150 },
];

export const CHEST_PANTS_TIERS: ArmorSlotSpec[] = [
  { tier: 0, labelAr: 'بدون درع', rarity: 'none', statMin: 0, statMax: 0 },
  { tier: 1, labelAr: 'T1 (شائع)', rarity: 'common', statMin: 1, statMax: 5 },
  { tier: 2, labelAr: 'T2 (غير شائع)', rarity: 'uncommon', statMin: 6, statMax: 10 },
  { tier: 3, labelAr: 'T3 (نادر)', rarity: 'rare', statMin: 11, statMax: 15 },
  { tier: 4, labelAr: 'T4 (ملحمي)', rarity: 'epic', statMin: 21, statMax: 30 },
  { tier: 5, labelAr: 'T5 (أسطوري)', rarity: 'legendary', statMin: 36, statMax: 50 },
  { tier: 6, labelAr: 'T6 (خرافي)', rarity: 'mythic', statMin: 56, statMax: 70 },
];

export const BOOTS_GLOVES_TIERS: ArmorSlotSpec[] = [
  { tier: 0, labelAr: 'بدون قطعة', rarity: 'none', statMin: 0, statMax: 0 },
  { tier: 1, labelAr: 'T1 (شائع)', rarity: 'common', statMin: 1, statMax: 5 },
  { tier: 2, labelAr: 'T2 (غير شائع)', rarity: 'uncommon', statMin: 6, statMax: 10 },
  { tier: 3, labelAr: 'T3 (نادر)', rarity: 'rare', statMin: 11, statMax: 15 },
  { tier: 4, labelAr: 'T4 (ملحمي)', rarity: 'epic', statMin: 21, statMax: 25 },
  { tier: 5, labelAr: 'T5 (أسطوري)', rarity: 'legendary', statMin: 31, statMax: 40 },
  { tier: 6, labelAr: 'T6 (خرافي)', rarity: 'mythic', statMin: 51, statMax: 60 },
];

export const AMMO_CATALOG: Array<{ code: AmmoCode; labelAr: string; bonusPercent: number; defaultPrice: number }> = [
  { code: 'none', labelAr: 'بدون ذخيرة (0%)', bonusPercent: 0, defaultPrice: 0 },
  { code: 'lightAmmo', labelAr: 'ذخيرة خفيفة (+10%)', bonusPercent: 10, defaultPrice: 0.35 },
  { code: 'ammo', labelAr: 'ذخيرة متوسطة (+20%)', bonusPercent: 20, defaultPrice: 0.75 },
  { code: 'heavyAmmo', labelAr: 'ذخيرة ثقيلة (+40%)', bonusPercent: 40, defaultPrice: 1.6 },
];

export const FOOD_CATALOG: Array<{ code: FoodCode; labelAr: string; healthRegenPercent: number; hungerCost: number; defaultPrice: number }> = [
  { code: 'bread', labelAr: 'خبز (Bread — +10% صحة)', healthRegenPercent: 10, hungerCost: 1, defaultPrice: 1.2 },
  { code: 'steak', labelAr: 'ستيك (Steak — +15% صحة)', healthRegenPercent: 15, hungerCost: 1, defaultPrice: 2.4 },
  { code: 'cookedFish', labelAr: 'سمك مطبوخ (Fish — +20% صحة)', healthRegenPercent: 20, hungerCost: 1, defaultPrice: 3.5 },
];

export const PILL_CONFIG = {
  percentAttack: 60,
  buffDurationHours: 8,
  debuffDurationHours: 15.5,
  hungerCost: 2,
};

export interface CombatSimulationInput {
  skills: Record<SkillKey, number>;
  militaryRankPercent: number; // e.g., 0..100
  weapon: WeaponCode;
  helmetTier: number;
  chestTier: number;
  pantsTier: number;
  bootsTier: number;
  glovesTier: number;
  ammo: AmmoCode;
  food: FoodCode;
  usePill: boolean;
  countryOrderBonus: boolean; // +10%
  muOrderBonus: boolean; // +10%
  patrioticBonus: boolean; // +20%
  foodPrice: number;
  ammoPrice: number;
  pillPrice: number;
  availableHunger: number;
}

export interface CombatSimulationOutput {
  baseAttack: number;
  weaponAttackMid: number;
  attackMultiplierPercent: number;
  effectiveAttack: number;
  critChancePercent: number;
  critDamagePercent: number;
  precisionPercent: number;
  rawArmorPercent: number;
  effectiveArmorPercent: number;
  rawDodgePercent: number;
  effectiveDodgePercent: number;
  normalHitDamage: number;
  critHitDamage: number;
  missedHitDamage: number;
  expectedAvgHitDamage: number;
  hpLossPerAttack: number;
  estimatedHits: number;
  totalExpectedDamage: number;
  estimatedLootRolls: number;
  estimatedCasesDrop: number;
  consumablesCost: number;
  costPer10kDamage: number;
}

export function applySoftCap(rawValue: number, threshold = 50, slope = 0.45): number {
  if (rawValue <= threshold) return Math.round(rawValue);
  return Math.round(threshold + (rawValue - threshold) * slope);
}

function midStat(min: number, max: number): number {
  return Math.round((min + max) / 2);
}

export function runCombatSimulation(input: CombatSimulationInput): CombatSimulationOutput {
  const weaponSpec = WEAPON_CATALOG.find((w) => w.code === input.weapon) ?? WEAPON_CATALOG[0];
  const helmetSpec = HELMET_TIERS[input.helmetTier] ?? HELMET_TIERS[0];
  const chestSpec = CHEST_PANTS_TIERS[input.chestTier] ?? CHEST_PANTS_TIERS[0];
  const pantsSpec = CHEST_PANTS_TIERS[input.pantsTier] ?? CHEST_PANTS_TIERS[0];
  const bootsSpec = BOOTS_GLOVES_TIERS[input.bootsTier] ?? BOOTS_GLOVES_TIERS[0];
  const glovesSpec = BOOTS_GLOVES_TIERS[input.glovesTier] ?? BOOTS_GLOVES_TIERS[0];
  const ammoSpec = AMMO_CATALOG.find((a) => a.code === input.ammo) ?? AMMO_CATALOG[0];
  const foodSpec = FOOD_CATALOG.find((f) => f.code === input.food) ?? FOOD_CATALOG[0];

  const baseAttack = getSkillStatValue('attack', input.skills.attack);
  const weaponAttackMid = midStat(weaponSpec.attackMin, weaponSpec.attackMax);

  const pillBonus = input.usePill ? PILL_CONFIG.percentAttack : 0;
  const orderBonuses =
    (input.countryOrderBonus ? 10 : 0) +
    (input.muOrderBonus ? 10 : 0) +
    (input.patrioticBonus ? 20 : 0);

  const attackMultiplierPercent =
    input.militaryRankPercent + ammoSpec.bonusPercent + pillBonus + orderBonuses;

  const effectiveAttack = Math.round(
    (baseAttack + weaponAttackMid) * (1 + attackMultiplierPercent / 100)
  );

  const critChancePercent = Math.min(
    100,
    getSkillStatValue('criticalChance', input.skills.criticalChance) +
      midStat(weaponSpec.critChanceMin, weaponSpec.critChanceMax)
  );

  const critDamagePercent =
    getSkillStatValue('criticalDamages', input.skills.criticalDamages) +
    midStat(helmetSpec.statMin, helmetSpec.statMax);

  const precisionPercent = Math.min(
    100,
    getSkillStatValue('precision', input.skills.precision) +
      midStat(glovesSpec.statMin, glovesSpec.statMax)
  );

  const rawArmorPercent =
    getSkillStatValue('armor', input.skills.armor) +
    midStat(chestSpec.statMin, chestSpec.statMax) +
    midStat(pantsSpec.statMin, pantsSpec.statMax);
  const effectiveArmorPercent = Math.min(85, applySoftCap(rawArmorPercent, 50, 0.45));

  const rawDodgePercent =
    getSkillStatValue('dodge', input.skills.dodge) +
    midStat(bootsSpec.statMin, bootsSpec.statMax);
  const effectiveDodgePercent = Math.min(80, applySoftCap(rawDodgePercent, 50, 0.55));

  const normalHitDamage = effectiveAttack;
  const critHitDamage = Math.round(effectiveAttack * (1 + critDamagePercent / 100));
  const missedHitDamage = Math.round(effectiveAttack * 0.5);

  const pHit = precisionPercent / 100;
  const pCrit = critChancePercent / 100;
  const expectedHitOnConnect = (1 - pCrit) * normalHitDamage + pCrit * critHitDamage;
  const expectedAvgHitDamage = Math.round(
    pHit * expectedHitOnConnect + (1 - pHit) * missedHitDamage
  );

  // WarEra base health cost per attack is 10, mitigated by armor & dodge
  const baseHealthCost = 10;
  const afterArmor = baseHealthCost * (1 - effectiveArmorPercent / 100);
  const hpLossPerAttack = Number(
    Math.max(0.8, afterArmor * (1 - effectiveDodgePercent / 100)).toFixed(2)
  );

  const maxHealth = getSkillStatValue('health', input.skills.health);
  const usableHungerForFood = Math.max(
    0,
    input.availableHunger - (input.usePill ? PILL_CONFIG.hungerCost : 0)
  );
  const foodCount = Math.floor(usableHungerForFood / foodSpec.hungerCost);
  const totalHpPool =
    maxHealth + foodCount * (maxHealth * (foodSpec.healthRegenPercent / 100));

  const estimatedHits = Math.max(1, Math.floor(totalHpPool / hpLossPerAttack));
  const totalExpectedDamage = estimatedHits * expectedAvgHitDamage;

  const lootChancePercent = getSkillStatValue('lootChance', input.skills.lootChance);
  const estimatedLootRolls = Number(((estimatedHits * lootChancePercent) / 100).toFixed(2));
  // Based on gameConfig.battle: casesPer1kDamagesInPool: 1
  const estimatedCasesDrop = Number(
    (estimatedLootRolls * 0.35 + totalExpectedDamage / 25000).toFixed(2)
  );

  const consumablesCost = Number(
    (
      foodCount * input.foodPrice +
      estimatedHits * input.ammoPrice +
      (input.usePill ? input.pillPrice : 0)
    ).toFixed(2)
  );

  const costPer10kDamage =
    totalExpectedDamage > 0
      ? Number(((consumablesCost / totalExpectedDamage) * 10000).toFixed(2))
      : 0;

  return {
    baseAttack,
    weaponAttackMid,
    attackMultiplierPercent,
    effectiveAttack,
    critChancePercent,
    critDamagePercent,
    precisionPercent,
    rawArmorPercent,
    effectiveArmorPercent,
    rawDodgePercent,
    effectiveDodgePercent,
    normalHitDamage,
    critHitDamage,
    missedHitDamage,
    expectedAvgHitDamage,
    hpLossPerAttack,
    estimatedHits,
    totalExpectedDamage,
    estimatedLootRolls,
    estimatedCasesDrop,
    consumablesCost,
    costPer10kDamage,
  };
}
