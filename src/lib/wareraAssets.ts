import type { SkillKey } from '../types/warera';
import type { AmmoCode, FoodCode, WeaponCode } from './combatSim';

export interface RarityMeta {
  tier: number;
  code: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'mythic';
  labelAr: string;
  weaponCode: WeaponCode;
  borderClass: string;
  bgClass: string;
  textClass: string;
  dotColor: string;
}

export const RARITY_TIERS: RarityMeta[] = [
  {
    tier: 1,
    code: 'common',
    labelAr: 'عادي',
    weaponCode: 'knife',
    borderClass: 'border-slate-400/70',
    bgClass: 'bg-slate-500/10',
    textClass: 'text-slate-600 dark:text-slate-300',
    dotColor: '#94a3b8',
  },
  {
    tier: 2,
    code: 'uncommon',
    labelAr: 'غير شائع',
    weaponCode: 'gun',
    borderClass: 'border-emerald-500/75',
    bgClass: 'bg-emerald-500/10',
    textClass: 'text-emerald-700 dark:text-emerald-400',
    dotColor: '#10b981',
  },
  {
    tier: 3,
    code: 'rare',
    labelAr: 'نادر',
    weaponCode: 'rifle',
    borderClass: 'border-sky-500/80',
    bgClass: 'bg-sky-500/10',
    textClass: 'text-sky-700 dark:text-sky-400',
    dotColor: '#38bdf8',
  },
  {
    tier: 4,
    code: 'epic',
    labelAr: 'ملحمي',
    weaponCode: 'sniper',
    borderClass: 'border-purple-500/80',
    bgClass: 'bg-purple-500/10',
    textClass: 'text-purple-700 dark:text-purple-400',
    dotColor: '#a855f7',
  },
  {
    tier: 5,
    code: 'legendary',
    labelAr: 'أسطوري',
    weaponCode: 'tank',
    borderClass: 'border-amber-500/85',
    bgClass: 'bg-amber-500/10',
    textClass: 'text-amber-700 dark:text-amber-400',
    dotColor: '#f59e0b',
  },
  {
    tier: 6,
    code: 'mythic',
    labelAr: 'خرافي',
    weaponCode: 'jet',
    borderClass: 'border-rose-500/90',
    bgClass: 'bg-rose-500/10',
    textClass: 'text-rose-700 dark:text-rose-400',
    dotColor: '#ef4444',
  },
];

export const WEAPON_TIER_MAP: Record<WeaponCode, number> = {
  none: 0,
  knife: 1,
  gun: 2,
  rifle: 3,
  sniper: 4,
  tank: 5,
  jet: 6,
};

export const AMMO_TIER_MAP: Record<AmmoCode, number> = {
  none: 0,
  lightAmmo: 2,
  ammo: 3,
  heavyAmmo: 5,
};

export const FOOD_TIER_MAP: Record<FoodCode, number> = {
  bread: 1,
  steak: 3,
  cookedFish: 4,
};

export function getRarityMeta(tier: number): RarityMeta {
  return RARITY_TIERS.find((r) => r.tier === tier) ?? RARITY_TIERS[0];
}

export type GameItemImageCode =
  | 'ammo'
  | 'boots'
  | 'bread'
  | 'case1'
  | 'case2'
  | 'chest'
  | 'coca'
  | 'cocain'
  | 'concrete'
  | 'cookedFish'
  | 'fish'
  | 'gloves'
  | 'grain'
  | 'gun'
  | 'heavyAmmo'
  | 'helmet'
  | 'iron'
  | 'jet'
  | 'knife'
  | 'lead'
  | 'lightAmmo'
  | 'limestone'
  | 'livestock'
  | 'oil'
  | 'pants'
  | 'paper'
  | 'petroleum'
  | 'rifle'
  | 'scraps'
  | 'sniper'
  | 'steak'
  | 'steel'
  | 'tank'
  | 'wood';

export function getGameItemImageSrc(code: GameItemImageCode): string {
  return `/assets/warera/items/${code}.png`;
}

export function getSkillIconSrc(skill: SkillKey): string {
  return `/assets/warera/skills/${skill}.svg`;
}
