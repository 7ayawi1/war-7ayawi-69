import { Clock, RefreshCw, Search, Swords, TrendingUp } from 'lucide-react';
import { type FormEvent, useEffect, useMemo, useState } from 'react';
import type { CitizenSnapshot, SkillKey, UnifiedPlayerProfile } from '../types/warera';
import {
  AMMO_CATALOG,
  BOOTS_GLOVES_TIERS,
  CHEST_PANTS_TIERS,
  FOOD_CATALOG,
  HELMET_TIERS,
  PILL_CONFIG,
  WEAPON_CATALOG,
  runCombatSimulation,
  type AmmoCode,
  type FoodCode,
  type WeaponCode,
} from '../lib/combatSim';
import { calculate24hPillCycle, calculateWeaponDuel } from '../lib/communityToolsMath';
import { calculateEdgingPlan } from '../lib/warCalculators';
import {
  AMMO_TIER_MAP,
  FOOD_TIER_MAP,
  RARITY_TIERS,
  WEAPON_TIER_MAP,
  getRarityMeta,
  type GameItemImageCode,
} from '../lib/wareraAssets';
import { createEmptySkillLevels, getSkillStatValue } from '../lib/wareraMath';
import { formatCompactNumber, formatExactNumber } from '../lib/formatters';
import { calculateBattleProfitRange } from '../lib/warCalculationsV2';
import { getWarEraRequestHeaders } from '../lib/wareraApiKey';
import { GameItemIcon, SkillIcon } from './WarEraIcons';
import { BountyLossWidget } from './BountyLossWidget';

interface CombatSimulatorSectionProps {
  importedCitizen: CitizenSnapshot | null;
  unifiedProfile?: UnifiedPlayerProfile;
}

const WEAPON_OPTIONS = [
  { id: 'knife', label: 'سكين (عادي)', power: 15, tier: 1 },
  { id: 'gun', label: 'مسدس (غير شائع)', power: 40, tier: 2 },
  { id: 'rifle', label: 'بندقية (نادر)', power: 75, tier: 3 },
  { id: 'sniper', label: 'قناصة (ملحمي)', power: 120, tier: 4 },
  { id: 'tank', label: 'دبابة (أسطوري)', power: 185, tier: 5 },
  { id: 'jet', label: 'طائرة (خرافي)', power: 260, tier: 6 },
] as const;

export function CombatSimulatorSection({ importedCitizen, unifiedProfile }: CombatSimulatorSectionProps) {
  const [skills, setSkills] = useState<Record<SkillKey, number>>(() => ({
    ...createEmptySkillLevels(),
    attack: unifiedProfile?.skills.attack ?? 7,
    criticalChance: unifiedProfile?.skills.criticalChance ?? 7,
    criticalDamages: unifiedProfile?.skills.criticalDamages ?? 6,
    precision: unifiedProfile?.skills.precision ?? 6,
    health: unifiedProfile?.skills.health ?? 4,
    hunger: unifiedProfile?.skills.hunger ?? 5,
    armor: unifiedProfile?.skills.armor ?? 3,
    dodge: unifiedProfile?.skills.dodge ?? 3,
    lootChance: unifiedProfile?.skills.lootChance ?? 3,
  }));

  const [militaryRankPercent, setMilitaryRankPercent] = useState<number>(45);
  const [weapon, setWeapon] = useState<WeaponCode>(unifiedProfile?.preferredWeapon ?? 'rifle');
  const [helmetTier, setHelmetTier] = useState<number>(3);
  const [chestTier, setChestTier] = useState<number>(3);
  const [pantsTier, setPantsTier] = useState<number>(3);
  const [bootsTier, setBootsTier] = useState<number>(3);
  const [glovesTier, setGlovesTier] = useState<number>(3);
  const [ammo, setAmmo] = useState<AmmoCode>(unifiedProfile?.ammoCode ?? 'ammo');
  const [food, setFood] = useState<FoodCode>(unifiedProfile?.foodCode ?? 'steak');
  const [usePill, setUsePill] = useState<boolean>(true);
  const [countryOrderBonus, setCountryOrderBonus] = useState<boolean>(true);
  const [muOrderBonus, setMuOrderBonus] = useState<boolean>(true);
  const [patrioticBonus, setPatrioticBonus] = useState<boolean>(false);

  const [foodPrice, setFoodPrice] = useState<number>(2.4);
  const [ammoPrice, setAmmoPrice] = useState<number>(0.75);
  const [pillPrice, setPillPrice] = useState<number>(18);
  const [livePrices, setLivePrices] = useState<Record<string, number>>({});
  const [isLivePricesLoaded, setIsLivePricesLoaded] = useState(false);

  // Direct Live Import from WarEra
  const [importQuery, setImportQuery] = useState('');
  const [importingPlayer, setImportingPlayer] = useState(false);
  const [importedName, setImportedName] = useState<string | null>(importedCitizen?.username ?? null);
  const [importError, setImportError] = useState<string | null>(null);

  // Battle Profit & Loss (±10% margin) State
  const [battleHits, setBattleHits] = useState(60);
  const [weaponWearCost, setWeaponWearCost] = useState(25);
  const [lootCasesValue, setLootCasesValue] = useState(85);
  const [bountyEarnings, setBountyEarnings] = useState(40);
  const [companyIncome, setCompanyIncome] = useState(20);

  // Weapon vs Weapon Soft-Cap Duel State
  const [duelWeaponB, setDuelWeaponB] = useState<'knife' | 'gun' | 'rifle' | 'sniper' | 'tank' | 'jet'>('rifle');
  const [enemyArmorPct, setEnemyArmorPct] = useState<number>(60);
  const [hqBonusPct, setHqBonusPct] = useState<number>(unifiedProfile?.hqBonusPct ?? 25);

  // AFK Edging & 24h Pill Cycle State
  const [hpCur, setHpCur] = useState(85);
  const [enCur, setEnCur] = useState(75);
  const [huCur, setHuCur] = useState(4);
  const [afkHours, setAfkHours] = useState(8);
  const [pillRem, setPillRem] = useState(0);
  const [debuffRem, setDebuffRem] = useState(0);
  const [hitsDuringPill, setHitsDuringPill] = useState(70);
  const [hitsDuringDebuff, setHitsDuringDebuff] = useState(10);
  const [hitsDuringClean, setHitsDuringClean] = useState(10);

  useEffect(() => {
    if (!unifiedProfile || importedCitizen) return;
    setWeapon(unifiedProfile.preferredWeapon);
    setAmmo(unifiedProfile.ammoCode);
    setFood(unifiedProfile.foodCode);
    setHqBonusPct(unifiedProfile.hqBonusPct);
    setSkills((prev) => {
      const next = { ...prev };
      (Object.keys(next) as SkillKey[]).forEach((k) => {
        if (typeof unifiedProfile.skills[k] === 'number') {
          next[k] = unifiedProfile.skills[k]!;
        }
      });
      return next;
    });
  }, [unifiedProfile, importedCitizen]);

  useEffect(() => {
    if (!importedCitizen) return;
    setImportedName(importedCitizen.username);
    if (typeof importedCitizen.militaryRank === 'number' && importedCitizen.militaryRank > 0) {
      setMilitaryRankPercent(Math.round(importedCitizen.militaryRank));
    }
    setUsePill(Boolean(importedCitizen.isPilled));
    setSkills((prev) => {
      const next = { ...prev };
      (Object.keys(next) as SkillKey[]).forEach((k) => {
        if (typeof importedCitizen.skills[k] === 'number') {
          next[k] = importedCitizen.skills[k]!;
        }
      });
      return next;
    });
  }, [importedCitizen]);

  useEffect(() => {
    fetch('/api/warera/market', { headers: getWarEraRequestHeaders() })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.prices && typeof data.prices === 'object') {
          const p = data.prices as Record<string, number>;
          setLivePrices(p);
          setIsLivePricesLoaded(true);
          if (p[ammo] > 0) setAmmoPrice(Number(p[ammo].toFixed(2)));
          if (p[food] > 0) setFoodPrice(Number(p[food].toFixed(2)));
          if (p.cocain > 0) setPillPrice(Number(p.cocain.toFixed(2)));
          if (weapon !== 'none' && p[weapon] > 0) setWeaponWearCost(Number((p[weapon] * 0.35).toFixed(2)));
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const syncLivePricesForSelection = (nextAmmo = ammo, nextFood = food, nextWeapon = weapon) => {
    if (livePrices[nextAmmo] > 0) setAmmoPrice(Number(livePrices[nextAmmo].toFixed(2)));
    if (livePrices[nextFood] > 0) setFoodPrice(Number(livePrices[nextFood].toFixed(2)));
    if (livePrices.cocain > 0) setPillPrice(Number(livePrices.cocain.toFixed(2)));
    if (nextWeapon !== 'none' && livePrices[nextWeapon] > 0) {
      setWeaponWearCost(Number((livePrices[nextWeapon] * 0.35).toFixed(2)));
    }
  };

  const handleImportPlayerFromGame = async (e: FormEvent) => {
    e.preventDefault();
    const q = importQuery.trim();
    if (!q) return;
    setImportingPlayer(true);
    setImportError(null);
    try {
      const res = await fetch(`/api/warera/lookup-user?q=${encodeURIComponent(q)}`, {
        headers: getWarEraRequestHeaders(),
      });
      if (!res.ok) throw new Error('لم يتم العثور على هذا اللاعب في اللعبة.');
      const data = (await res.json()) as { citizen?: CitizenSnapshot };
      if (!data.citizen) throw new Error('لم يتم العثور على بيانات اللاعب.');
      const c = data.citizen;
      setImportedName(c.username);
      setUsePill(Boolean(c.isPilled));
      if (typeof c.militaryRank === 'number' && c.militaryRank > 0) {
        setMilitaryRankPercent(Math.round(c.militaryRank));
      }
      setSkills((prev) => {
        const next = { ...prev };
        (Object.keys(next) as SkillKey[]).forEach((k) => {
          if (typeof c.skills?.[k] === 'number') {
            next[k] = c.skills[k]!;
          }
        });
        return next;
      });
    } catch (err) {
      setImportError((err as Error).message || 'تعذر استيراد مهارات اللاعب.');
    } finally {
      setImportingPlayer(false);
    }
  };

  function applySetPreset(preset: 'starter' | 'standard' | 'elite' | 'mythic') {
    if (preset === 'starter') {
      setWeapon('gun');
      setHelmetTier(2);
      setChestTier(2);
      setPantsTier(2);
      setBootsTier(2);
      setGlovesTier(2);
      setAmmo('lightAmmo');
      setAmmoPrice(0.35);
      setFood('bread');
      setFoodPrice(1.2);
    } else if (preset === 'standard') {
      setWeapon('rifle');
      setHelmetTier(3);
      setChestTier(3);
      setPantsTier(3);
      setBootsTier(3);
      setGlovesTier(3);
      setAmmo('ammo');
      setAmmoPrice(0.75);
      setFood('steak');
      setFoodPrice(2.4);
    } else if (preset === 'elite') {
      setWeapon('sniper');
      setHelmetTier(4);
      setChestTier(4);
      setPantsTier(4);
      setBootsTier(4);
      setGlovesTier(4);
      setAmmo('heavyAmmo');
      setAmmoPrice(1.6);
      setFood('cookedFish');
      setFoodPrice(3.5);
    } else {
      setWeapon('jet');
      setHelmetTier(6);
      setChestTier(6);
      setPantsTier(6);
      setBootsTier(6);
      setGlovesTier(6);
      setAmmo('heavyAmmo');
      setAmmoPrice(1.6);
      setFood('cookedFish');
      setFoodPrice(3.5);
    }
  }

  const availableHunger = getSkillStatValue('hunger', skills.hunger);

  const simOut = useMemo(
    () =>
      runCombatSimulation({
        skills,
        militaryRankPercent,
        weapon,
        helmetTier,
        chestTier,
        pantsTier,
        bootsTier,
        glovesTier,
        ammo,
        food,
        usePill,
        countryOrderBonus,
        muOrderBonus,
        patrioticBonus,
        foodPrice,
        ammoPrice,
        pillPrice,
        availableHunger,
      }),
    [
      skills,
      militaryRankPercent,
      weapon,
      helmetTier,
      chestTier,
      pantsTier,
      bootsTier,
      glovesTier,
      ammo,
      food,
      usePill,
      countryOrderBonus,
      muOrderBonus,
      patrioticBonus,
      foodPrice,
      ammoPrice,
      pillPrice,
      availableHunger,
    ]
  );

  const duelWeaponAId = weapon === 'none' ? 'knife' : weapon;
  const duelWeaponAObj = WEAPON_OPTIONS.find((w) => w.id === duelWeaponAId) ?? WEAPON_OPTIONS[2];
  const duelWeaponBObj = WEAPON_OPTIONS.find((w) => w.id === duelWeaponB) ?? WEAPON_OPTIONS[2];
  const ammoBonusVal = ammo === 'heavyAmmo' ? 40 : ammo === 'ammo' ? 20 : ammo === 'lightAmmo' ? 10 : 0;

  const duelResult = useMemo(
    () =>
      calculateWeaponDuel({
        baseAttack: getSkillStatValue('attack', skills.attack),
        weaponPowerA: duelWeaponAObj.power,
        weaponPowerB: duelWeaponBObj.power,
        ammoBonusPercent: ammoBonusVal,
        precisionPercent: simOut.precisionPercent,
        critChancePercent: simOut.critChancePercent,
        critDamagePercent: simOut.critDamagePercent,
        enemyArmorPercent: enemyArmorPct,
        hqBonusPercent: hqBonusPct,
        isPilled: usePill,
        hasDebuff: false,
      }),
    [skills.attack, duelWeaponAObj.power, duelWeaponBObj.power, ammoBonusVal, simOut.precisionPercent, simOut.critChancePercent, simOut.critDamagePercent, enemyArmorPct, hqBonusPct, usePill]
  );

  const maxHp = getSkillStatValue('health', skills.health);
  const maxEn = getSkillStatValue('energy', skills.energy);
  const foodHealPct = food === 'bread' ? 10 : food === 'cookedFish' ? 20 : 15;

  const edging = useMemo(
    () =>
      calculateEdgingPlan({
        healthCurrent: Math.min(hpCur, maxHp),
        healthMax: maxHp,
        hungerCurrent: Math.min(huCur, availableHunger),
        hungerMax: availableHunger,
        energyCurrent: Math.min(enCur, maxEn),
        energyMax: maxEn,
        afkHours,
        regenPerHourPercent: 10,
        hpPerHit: 10,
        energyPerWork: 10,
        foodHealPercent: foodHealPct,
        pillActiveHoursRemaining: pillRem,
        debuffHoursRemaining: debuffRem,
      }),
    [hpCur, maxHp, huCur, availableHunger, enCur, maxEn, afkHours, foodHealPct, pillRem, debuffRem]
  );

  const pillCycle = useMemo(
    () => calculate24hPillCycle(hitsDuringPill, hitsDuringDebuff, hitsDuringClean),
    [hitsDuringPill, hitsDuringDebuff, hitsDuringClean]
  );

  const battleProfit = useMemo(
    () =>
      calculateBattleProfitRange({
        hits: battleHits,
        weaponWearCost,
        ammoUnitPrice: ammoPrice,
        foodUnits: Math.max(1, Math.ceil(battleHits / 10)),
        foodUnitPrice: foodPrice,
        usePill,
        pillUnitPrice: pillPrice,
        lootCasesValue,
        bountyEarnings,
        companyIncome,
      }),
    [battleHits, weaponWearCost, ammoPrice, foodPrice, usePill, pillPrice, lootCasesValue, bountyEarnings, companyIncome]
  );

  const weaponTier = weapon === 'none' ? undefined : WEAPON_TIER_MAP[weapon];
  const ammoTier = ammo === 'none' ? undefined : AMMO_TIER_MAP[ammo];
  const foodTier = FOOD_TIER_MAP[food];

  const equippedVisualSlots: Array<{
    slotLabel: string;
    code: GameItemImageCode;
    tier?: number;
    dimmed?: boolean;
  }> = [
    {
      slotLabel: 'السلاح',
      code: weapon === 'none' ? 'knife' : weapon,
      tier: weaponTier,
      dimmed: weapon === 'none',
    },
    { slotLabel: 'الخوذة', code: 'helmet', tier: helmetTier || undefined, dimmed: helmetTier === 0 },
    { slotLabel: 'الصدر', code: 'chest', tier: chestTier || undefined, dimmed: chestTier === 0 },
    { slotLabel: 'البنطال', code: 'pants', tier: pantsTier || undefined, dimmed: pantsTier === 0 },
    { slotLabel: 'القفازات', code: 'gloves', tier: glovesTier || undefined, dimmed: glovesTier === 0 },
    { slotLabel: 'الحذاء', code: 'boots', tier: bootsTier || undefined, dimmed: bootsTier === 0 },
    {
      slotLabel: 'الذخيرة',
      code: ammo === 'none' ? 'lightAmmo' : ammo,
      tier: ammoTier,
      dimmed: ammo === 'none',
    },
    { slotLabel: 'الطعام', code: food, tier: foodTier },
    { slotLabel: 'الكبسولة', code: 'cocain', tier: usePill ? 5 : undefined, dimmed: !usePill },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[var(--text-primary)]">
            محاكي القتال وتجهيز السيت الكامل (Combat & Set Simulator)
          </h1>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            تجهيز بصري كامل لقطع السيت والأسلحة والذخيرة والكبسولة (+{PILL_CONFIG.percentAttack}% لمدة{' '}
            {PILL_CONFIG.buffDurationHours} ساعات) وفق معادلات WarEra.
          </p>
        </div>

        {/* Visual Presets with Weapon Icons instead of T2/T3/T4/T6 */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5">
          {[
            { id: 'starter' as const, label: 'طقم المسدس', rarity: getRarityMeta(2), weaponCode: 'gun' as const },
            { id: 'standard' as const, label: 'طقم البندقية', rarity: getRarityMeta(3), weaponCode: 'rifle' as const },
            { id: 'elite' as const, label: 'طقم القناص', rarity: getRarityMeta(4), weaponCode: 'sniper' as const },
            { id: 'mythic' as const, label: 'أقصى عتاد', rarity: getRarityMeta(6), weaponCode: 'jet' as const },
          ].map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applySetPreset(p.id)}
              className="inline-flex items-center gap-2 rounded-lg border border-transparent px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-subtle)] hover:bg-[var(--accent-soft)] hover:text-[var(--text-primary)] whitespace-nowrap transition-colors"
            >
              <img
                src={`/assets/warera/items/${p.weaponCode}.png`}
                alt={p.label}
                className="h-5 w-5 object-contain"
              />
              <span>{p.label}</span>
              <span className={`text-[11px] font-semibold ${p.rarity.textClass}`}>({p.rarity.labelAr})</span>
            </button>
          ))}
        </div>
      </div>

      {/* Live Game Player/Skills Import & Market Price Sync Bar */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <form onSubmit={(e) => void handleImportPlayerFromGame(e)} className="flex flex-1 min-w-[260px] flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={importQuery}
              onChange={(e) => setImportQuery(e.target.value)}
              placeholder="استورد مهارات لاعب من اللعبة (اسم أو ID مثل 7ayawi)..."
              aria-label="استيراد مهارات لاعب من اللعبة"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2 pr-9 pl-3 text-xs text-[var(--text-primary)]"
            />
          </div>
          <button
            type="submit"
            disabled={importingPlayer}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-bold text-[var(--accent-fg)] disabled:opacity-60"
          >
            {importingPlayer ? 'جارٍ الاستيراد...' : 'استيراد المهارات'}
          </button>
          {importedName && (
            <span className="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
              تم الاستيراد: <bdi dir="ltr">{importedName}</bdi>
            </span>
          )}
          {importError && <span className="text-[11px] font-semibold text-rose-400">{importError}</span>}
        </form>

        <button
          type="button"
          onClick={() => syncLivePricesForSelection()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--accent-primary)]"
        >
          <RefreshCw className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
          <span>{isLivePricesLoaded ? 'مزامنة أسعار السوق الحية' : 'الأسعار مرجعية'}</span>
        </button>
      </section>

      {/* Live Combat Telemetry Strip */}
      <section className="grid grid-cols-2 gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:grid-cols-3 lg:grid-cols-6 text-xs">
        <div>
          <span className="text-[var(--text-muted)]">متوسط الضربة الفعلي</span>
          <div className="mt-1 font-mono-num text-xl font-bold text-[var(--accent-primary)]">
            {formatExactNumber(simOut.expectedAvgHitDamage)}
          </div>
          <div className="font-mono-num text-[11px] text-[var(--text-muted)]">
            عادي {formatExactNumber(simOut.normalHitDamage)} · حرجة {formatExactNumber(simOut.critHitDamage)}
          </div>
        </div>
        <div>
          <span className="text-[var(--text-muted)]">إجمالي الدمج بالجلسة</span>
          <div className="mt-1 font-mono-num text-xl font-bold text-[var(--text-primary)]">
            {formatCompactNumber(simOut.totalExpectedDamage)}
          </div>
          <div className="font-mono-num text-[11px] text-[var(--text-muted)]">
            عبر {simOut.estimatedHits} ضربة متاحة
          </div>
        </div>
        <div>
          <span className="text-[var(--text-muted)]">الدقة والحرجة</span>
          <div className="mt-1 font-mono-num text-lg font-bold text-emerald-700 dark:text-emerald-400">
            {simOut.precisionPercent}% دقة
          </div>
          <div className="font-mono-num text-[11px] text-[var(--text-muted)]">
            حرجة {simOut.critChancePercent}% (×{simOut.critDamagePercent}%)
          </div>
        </div>
        <div>
          <span className="text-[var(--text-muted)]">الدرع والمراوغة (بعد Soft-Cap)</span>
          <div className="mt-1 font-mono-num text-lg font-bold text-sky-700 dark:text-sky-400">
            {simOut.effectiveArmorPercent}% درع · {simOut.effectiveDodgePercent}% مراوغة
          </div>
          <div className="font-mono-num text-[11px] text-[var(--text-muted)]">
            خسارة صحة/ضربة: {simOut.hpLossPerAttack} HP
          </div>
        </div>
        <div className="flex items-start gap-2.5">
          <img src="/assets/warera/items/case1.png" alt="صناديق الغنائم" className="h-9 w-9 object-contain shrink-0 mt-0.5" />
          <div>
            <span className="text-[var(--text-muted)]">الصناديق المتوقعة (Loot)</span>
            <div className="mt-0.5 font-mono-num text-lg font-bold text-[var(--text-primary)]">
              ~{simOut.estimatedCasesDrop} صندوق
            </div>
            <div className="font-mono-num text-[11px] text-[var(--text-muted)]">
              فرص سقوط: {simOut.estimatedLootRolls}
            </div>
          </div>
        </div>
        <div>
          <span className="text-[var(--text-muted)]">تكلفة الاستهلاك</span>
          <div className="mt-1 font-mono-num text-lg font-bold text-rose-700 dark:text-rose-400">
            {simOut.consumablesCost} عملة
          </div>
          <div className="font-mono-num text-[11px] text-[var(--text-muted)]">
            {simOut.costPer10kDamage} لكل 10K دمج
          </div>
        </div>
      </section>

      {/* Equipped Visual Loadout & Weapon/Gear Rarity Key */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-[var(--text-primary)]">معاينة السيت المجهّز الآن</h2>
          {/* Key Legend using actual weapon images instead of T1..T6 */}
          <div className="flex flex-wrap items-center gap-3 text-[11px]">
            <span className="text-[var(--text-muted)] font-medium">مفتاح الندرة والعتاد:</span>
            {RARITY_TIERS.map((r) => (
              <div key={r.code} className="inline-flex items-center gap-1.5">
                <img
                  src={`/assets/warera/items/${r.weaponCode}.png`}
                  alt={r.labelAr}
                  className="h-4 w-4 object-contain"
                />
                <span className={`font-semibold ${r.textClass}`}>{r.labelAr}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-9">
          {equippedVisualSlots.map((slot) => {
            const rarity = slot.tier ? getRarityMeta(slot.tier) : null;
            return (
              <div
                key={slot.slotLabel}
                className={`flex flex-col items-center justify-center rounded-xl border-2 p-2.5 text-center ${
                  slot.dimmed
                    ? 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] opacity-45'
                    : rarity
                      ? `${rarity.borderClass} ${rarity.bgClass}`
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
                }`}
              >
                <img
                  src={`/assets/warera/items/${slot.code}.png`}
                  alt={slot.slotLabel}
                  className="h-11 w-11 object-contain"
                />
                <span className="mt-1.5 text-[11px] font-semibold text-[var(--text-primary)]">
                  {slot.slotLabel}
                </span>
                <span className={`text-[10px] font-medium ${rarity ? rarity.textClass : 'text-[var(--text-muted)]'}`}>
                  {slot.dimmed ? 'غير مجهّز' : rarity?.labelAr ?? 'فعال'}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Equipment Set & Consumables Panel */}
        <section className="xl:col-span-7 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-5">
          <h2 className="text-base font-bold text-[var(--text-primary)] border-b border-[var(--border-subtle)] pb-3">
            1. تجهيز السيت (الأسلحة، الدروع، الذخيرة، الكبسولة)
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
            <div className="flex items-center gap-3">
              <GameItemIcon
                code={weapon === 'none' ? 'knife' : weapon}
                tier={weaponTier}
                alt="السلاح"
              />
              <div className="flex-1 min-w-0">
                <label htmlFor="sim-weapon-sel" className="block font-medium text-[var(--text-secondary)]">
                  السلاح (Weapon)
                </label>
                <select
                  id="sim-weapon-sel"
                  value={weapon}
                  onChange={(e) => setWeapon(e.target.value as WeaponCode)}
                  className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
                >
                  {WEAPON_CATALOG.map((w) => (
                    <option key={w.code} value={w.code}>
                      {w.labelAr}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <GameItemIcon
                code={ammo === 'none' ? 'lightAmmo' : ammo}
                tier={ammoTier}
                alt="الذخيرة"
              />
              <div className="flex-1 min-w-0">
                <label htmlFor="sim-ammo-sel" className="block font-medium text-[var(--text-secondary)]">
                  الذخيرة (Ammo)
                </label>
                <select
                  id="sim-ammo-sel"
                  value={ammo}
                  onChange={(e) => {
                    const code = e.target.value as AmmoCode;
                    setAmmo(code);
                    const found = AMMO_CATALOG.find((a) => a.code === code);
                    if (found) setAmmoPrice(found.defaultPrice);
                  }}
                  className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
                >
                  {AMMO_CATALOG.map((a) => (
                    <option key={a.code} value={a.code}>
                      {a.labelAr}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <GameItemIcon code="helmet" tier={helmetTier || undefined} alt="الخوذة" />
              <div className="flex-1 min-w-0">
                <label htmlFor="sim-helmet-sel" className="block font-medium text-[var(--text-secondary)]">
                  الخوذة — Crit Damage
                </label>
                <select
                  id="sim-helmet-sel"
                  value={helmetTier}
                  onChange={(e) => setHelmetTier(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
                >
                  {HELMET_TIERS.map((h) => (
                    <option key={h.tier} value={h.tier}>
                      {h.labelAr} ({h.statMin}-{h.statMax}%)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <GameItemIcon code="gloves" tier={glovesTier || undefined} alt="القفازات" />
              <div className="flex-1 min-w-0">
                <label htmlFor="sim-gloves-sel" className="block font-medium text-[var(--text-secondary)]">
                  القفازات — Precision (الدقة)
                </label>
                <select
                  id="sim-gloves-sel"
                  value={glovesTier}
                  onChange={(e) => setGlovesTier(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
                >
                  {BOOTS_GLOVES_TIERS.map((g) => (
                    <option key={g.tier} value={g.tier}>
                      قفازات {g.labelAr} ({g.statMin}-{g.statMax}%)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <GameItemIcon code="chest" tier={chestTier || undefined} alt="درع الصدر" />
              <div className="flex-1 min-w-0">
                <label htmlFor="sim-chest-sel" className="block font-medium text-[var(--text-secondary)]">
                  درع الصدر — Armor
                </label>
                <select
                  id="sim-chest-sel"
                  value={chestTier}
                  onChange={(e) => setChestTier(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
                >
                  {CHEST_PANTS_TIERS.map((c) => (
                    <option key={c.tier} value={c.tier}>
                      صدر {c.labelAr} ({c.statMin}-{c.statMax}%)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <GameItemIcon code="pants" tier={pantsTier || undefined} alt="البنطال" />
              <div className="flex-1 min-w-0">
                <label htmlFor="sim-pants-sel" className="block font-medium text-[var(--text-secondary)]">
                  البنطال — Armor
                </label>
                <select
                  id="sim-pants-sel"
                  value={pantsTier}
                  onChange={(e) => setPantsTier(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
                >
                  {CHEST_PANTS_TIERS.map((p) => (
                    <option key={p.tier} value={p.tier}>
                      بنطال {p.labelAr} ({p.statMin}-{p.statMax}%)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <GameItemIcon code="boots" tier={bootsTier || undefined} alt="الحذاء" />
              <div className="flex-1 min-w-0">
                <label htmlFor="sim-boots-sel" className="block font-medium text-[var(--text-secondary)]">
                  الحذاء — Dodge (المراوغة)
                </label>
                <select
                  id="sim-boots-sel"
                  value={bootsTier}
                  onChange={(e) => setBootsTier(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
                >
                  {BOOTS_GLOVES_TIERS.map((b) => (
                    <option key={b.tier} value={b.tier}>
                      حذاء {b.labelAr} ({b.statMin}-{b.statMax}%)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <GameItemIcon code={food} tier={foodTier} alt="الطعام" />
              <div className="flex-1 min-w-0">
                <label htmlFor="sim-food-sel" className="block font-medium text-[var(--text-secondary)]">
                  الطعام (Food)
                </label>
                <select
                  id="sim-food-sel"
                  value={food}
                  onChange={(e) => {
                    const code = e.target.value as FoodCode;
                    setFood(code);
                    const found = FOOD_CATALOG.find((f) => f.code === code);
                    if (found) setFoodPrice(found.defaultPrice);
                  }}
                  className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
                >
                  {FOOD_CATALOG.map((f) => (
                    <option key={f.code} value={f.code}>
                      {f.labelAr}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Toggles: Pill & War Orders */}
          <div className="border-t border-[var(--border-subtle)] pt-4 space-y-3 text-xs">
            <span className="block font-semibold text-[var(--text-secondary)]">
              الكبسولة وأوامر الجبهة (+% هجوم)
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setUsePill((v) => !v)}
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 font-medium transition-colors ${
                  usePill
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-fg)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                }`}
              >
                <img src="/assets/warera/items/cocain.png" alt="كبسولة" className="h-4 w-4 object-contain" />
                <span>
                  كبسولة (+{PILL_CONFIG.percentAttack}% / {PILL_CONFIG.buffDurationHours}س)
                </span>
              </button>
              {[
                {
                  active: countryOrderBonus,
                  toggle: () => setCountryOrderBonus((v) => !v),
                  label: 'أمر الدولة (+10%)',
                },
                {
                  active: muOrderBonus,
                  toggle: () => setMuOrderBonus((v) => !v),
                  label: 'أمر الوحدة MU (+10%)',
                },
                {
                  active: patrioticBonus,
                  toggle: () => setPatrioticBonus((v) => !v),
                  label: 'دفاع وطني (+20%)',
                },
              ].map((btn) => (
                <button
                  key={btn.label}
                  type="button"
                  onClick={btn.toggle}
                  className={`rounded-lg border px-3 py-2 font-medium transition-colors ${
                    btn.active
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-fg)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>

          {/* Market Price Inputs */}
          <div className="grid grid-cols-2 gap-4 border-t border-[var(--border-subtle)] pt-4 sm:grid-cols-4 text-xs">
            <div>
              <label htmlFor="sim-rank-pct" className="block text-[var(--text-muted)]">الرتبة العسكرية (%)</label>
              <input
                id="sim-rank-pct"
                type="number"
                min={0}
                max={150}
                value={militaryRankPercent}
                onChange={(e) => setMilitaryRankPercent(Math.max(0, Number(e.target.value)))}
                className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono-num text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label htmlFor="sim-food-pr" className="block text-[var(--text-muted)]">سعر الطعام</label>
              <input
                id="sim-food-pr"
                type="number"
                step="0.1"
                value={foodPrice}
                onChange={(e) => setFoodPrice(Math.max(0, Number(e.target.value)))}
                className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono-num text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label htmlFor="sim-ammo-pr" className="block text-[var(--text-muted)]">سعر الذخيرة/ضربة</label>
              <input
                id="sim-ammo-pr"
                type="number"
                step="0.05"
                value={ammoPrice}
                onChange={(e) => setAmmoPrice(Math.max(0, Number(e.target.value)))}
                className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono-num text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label htmlFor="sim-pill-pr" className="block text-[var(--text-muted)]">سعر الكبسولة</label>
              <input
                id="sim-pill-pr"
                type="number"
                step="1"
                value={pillPrice}
                onChange={(e) => setPillPrice(Math.max(0, Number(e.target.value)))}
                className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono-num text-[var(--text-primary)]"
              />
            </div>
          </div>
        </section>

        {/* Combat Skills & Ratios Breakdown */}
        <section className="xl:col-span-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-5">
          <h2 className="text-base font-bold text-[var(--text-primary)] border-b border-[var(--border-subtle)] pb-3">
            2. مهارات المقاتل ونسب السيت الإجمالية
          </h2>

          <div className="space-y-3 text-xs">
            {(
              [
                ['attack', 'الهجوم (Attack)'],
                ['criticalChance', 'فرصة الحرجة (Crit Chance)'],
                ['criticalDamages', 'ضرر الحرجة (Crit Damage)'],
                ['precision', 'الدقة (Precision)'],
                ['health', 'الصحة (Health)'],
                ['hunger', 'سعة الجوع (Hunger)'],
                ['armor', 'الدرع (Armor)'],
                ['dodge', 'المراوغة (Dodge)'],
                ['lootChance', 'فرصة الغنائم (Loot)'],
              ] as Array<[SkillKey, string]>
            ).map(([key, label]) => {
              const effLvl = skills[key];
              const regLvl = Math.min(10, effLvl);
              const mastLvl = Math.max(0, effLvl - 10);
              return (
                <div key={key} className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <SkillIcon skill={key} alt={label} size={18} />
                    <span className="text-[var(--text-secondary)] truncate">{label}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <input
                      type="range"
                      min={0}
                      max={15}
                      aria-label={label}
                      value={effLvl}
                      onChange={(e) =>
                        setSkills((prev) => ({ ...prev, [key]: Number(e.target.value) }))
                      }
                      className="w-24 accent-[var(--accent-primary)]"
                    />
                    <span className="w-16 text-left font-mono-num font-bold text-[var(--accent-primary)]">
                      Lv.{regLvl}
                      {mastLvl > 0 ? <span className="text-violet-400"> ★+{mastLvl}</span> : null}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="border-t border-[var(--border-subtle)] pt-4 space-y-2 text-xs">
            <h3 className="font-semibold text-[var(--text-primary)]">ملخص النسب المحسوبة</h3>
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">إجمالي معامل مضاعفة الهجوم</span>
              <span className="font-mono-num font-semibold text-[var(--accent-primary)]">
                +{simOut.attackMultiplierPercent}%
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">الدرع الخام مقابل الفعلي (Soft-Cap 50%)</span>
              <span className="font-mono-num text-[var(--text-primary)]">
                {simOut.rawArmorPercent}% ← {simOut.effectiveArmorPercent}%
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">المراوغة الخام مقابل الفعلية</span>
              <span className="font-mono-num text-[var(--text-primary)]">
                {simOut.rawDodgePercent}% ← {simOut.effectiveDodgePercent}%
              </span>
            </div>
            {simOut.precisionPercent < 95 && (
              <p className="pt-2 text-amber-700 dark:text-amber-400">
                تنبيه تكتيكي: دقتك الحالية {simOut.precisionPercent}%. يُنصح برفع القفازات أو مهارة الدقة إلى 100% لتفادي الضربات المخطئة.
              </p>
            )}
          </div>
        </section>
      </div>

      {/* Merged Combat Math: Weapon vs Weapon Duel + AFK Edging & 24h Pill Cycle */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <div className="flex items-center gap-2.5">
              <GameItemIcon code={duelWeaponAObj.id} tier={duelWeaponAObj.tier} alt={duelWeaponAObj.label} size="md" />
              <div>
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  مقارنة سلاح ضد سلاح وتأثير درع الخصم (Soft-Cap)
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  يقارن سلاحك المجهّز ({duelWeaponAObj.label}) مقابل أي سلاح بديل عبر 100 ضربة متتالية.
                </p>
              </div>
            </div>
            <Swords className="h-5 w-5 text-[var(--text-muted)] shrink-0" />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
            <label className="space-y-1">
              <span className="text-[var(--text-muted)]">السلاح البديل (ب)</span>
              <select
                value={duelWeaponB}
                onChange={(e) => setDuelWeaponB(e.target.value as typeof duelWeaponB)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-2 text-[var(--text-primary)]"
              >
                {WEAPON_OPTIONS.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[var(--text-muted)]">درع الخصم (%)</span>
              <input
                type="number"
                min={0}
                max={120}
                value={enemyArmorPct}
                onChange={(e) => setEnemyArmorPct(Number(e.target.value))}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-2 font-mono-num text-[var(--text-primary)]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[var(--text-muted)]">علاوة HQ (%)</span>
              <input
                type="number"
                min={0}
                max={150}
                value={hqBonusPct}
                onChange={(e) => setHqBonusPct(Number(e.target.value))}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-2 font-mono-num text-[var(--text-primary)]"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg bg-[var(--bg-elevated)] p-3 space-y-1">
              <div className="flex items-center gap-2 text-[var(--text-muted)]">
                <GameItemIcon code={duelWeaponAObj.id} tier={duelWeaponAObj.tier} alt={duelWeaponAObj.label} size="sm" />
                <span>سلاحك ({duelWeaponAObj.label})</span>
              </div>
              <div className="font-mono-num text-xl font-bold text-[var(--accent-primary)]">
                {formatExactNumber(duelResult.avgHitA)} / ضربة
              </div>
              <div className="font-mono-num text-[11px] text-[var(--text-muted)]">
                100 ضربة: {formatCompactNumber(duelResult.total100HitsA)}
              </div>
            </div>
            <div className="rounded-lg bg-[var(--bg-elevated)] p-3 space-y-1">
              <div className="flex items-center gap-2 text-[var(--text-muted)]">
                <GameItemIcon code={duelWeaponBObj.id} tier={duelWeaponBObj.tier} alt={duelWeaponBObj.label} size="sm" />
                <span>البديل ({duelWeaponBObj.label})</span>
              </div>
              <div className="font-mono-num text-xl font-bold text-[var(--text-primary)]">
                {formatExactNumber(duelResult.avgHitB)} / ضربة
              </div>
              <div className="font-mono-num text-[11px] text-[var(--text-muted)]">
                100 ضربة: {formatCompactNumber(duelResult.total100HitsB)}
              </div>
            </div>
          </div>

          <div className="rounded-lg bg-[var(--bg-elevated)] p-3 text-xs text-[var(--text-secondary)]">
            <strong className="text-emerald-700 dark:text-emerald-400">
              {duelResult.winnerLabelAr} ({duelResult.advantagePercent >= 0 ? '+' : ''}
              {duelResult.advantagePercent}%)
            </strong>{' '}
            · امتصاص درع الخصم الفعلي بعد Soft-Cap:{' '}
            <span className="font-mono-num font-bold text-[var(--text-primary)]">
              {duelResult.effectiveArmorMitigationPct}%
            </span>
          </div>
        </section>

        <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <div className="flex items-center gap-2.5">
              <GameItemIcon code="cocain" tier={4} alt="الكبسولة" size="md" />
              <div>
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  حاسبة الانتظار (AFK Edging) ودورة الكبسولة 24س
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  توزيع الضربات قبل الغياب والتحقق من ربحية الكبسولة (8س +60% / 15.5س -20%).
                </p>
              </div>
            </div>
            <Clock className="h-5 w-5 text-[var(--text-muted)] shrink-0" />
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-xs">
            <label className="space-y-1">
              <span className="text-[var(--text-muted)]">الصحة الحالية</span>
              <input
                type="number"
                min={0}
                max={maxHp}
                value={hpCur}
                onChange={(e) => setHpCur(Number(e.target.value))}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono-num text-[var(--text-primary)]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[var(--text-muted)]">الطاقة الحالية</span>
              <input
                type="number"
                min={0}
                max={maxEn}
                value={enCur}
                onChange={(e) => setEnCur(Number(e.target.value))}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono-num text-[var(--text-primary)]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[var(--text-muted)]">ساعات الغياب</span>
              <input
                type="number"
                min={0.5}
                max={24}
                step={0.5}
                value={afkHours}
                onChange={(e) => setAfkHours(Number(e.target.value))}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono-num text-[var(--text-primary)]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[var(--text-muted)]">الجوع الحالي</span>
              <input
                type="number"
                min={0}
                max={availableHunger}
                value={huCur}
                onChange={(e) => setHuCur(Number(e.target.value))}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono-num text-[var(--text-primary)]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[var(--text-muted)]">متبقي الكبسولة (س)</span>
              <input
                type="number"
                min={0}
                max={8}
                step={0.5}
                value={pillRem}
                onChange={(e) => setPillRem(Number(e.target.value))}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono-num text-[var(--text-primary)]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[var(--text-muted)]">متبقي الديباف (س)</span>
              <input
                type="number"
                min={0}
                max={16}
                step={0.5}
                value={debuffRem}
                onChange={(e) => setDebuffRem(Number(e.target.value))}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono-num text-[var(--text-primary)]"
              />
            </label>
          </div>

          <div className="grid grid-cols-4 gap-2 text-xs">
            <div className="rounded-lg bg-[var(--bg-elevated)] p-2.5 text-center">
              <span className="block text-[10px] text-[var(--text-muted)]">ضربات قبل النوم</span>
              <span className="font-mono-num text-base font-bold">{edging.recommendedPreAfkHits}</span>
            </div>
            <div className="rounded-lg bg-[var(--bg-elevated)] p-2.5 text-center">
              <span className="block text-[10px] text-[var(--text-muted)]">نوبات عمل</span>
              <span className="font-mono-num text-base font-bold">{edging.recommendedPreAfkWorks}</span>
            </div>
            <div className="rounded-lg bg-[var(--bg-elevated)] p-2.5 text-center">
              <span className="block text-[10px] text-[var(--text-muted)]">وجبات</span>
              <span className="font-mono-num text-base font-bold">{edging.foodUnitsRecommendedBeforeAfk}</span>
            </div>
            <div className="rounded-lg bg-[var(--bg-elevated)] p-2.5 text-center">
              <span className="block text-[10px] text-[var(--text-muted)]">صافي 24س</span>
              <span
                className={`font-mono-num text-base font-bold ${
                  pillCycle.netGainVsNoPillPercent >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'
                }`}
              >
                {pillCycle.netGainVsNoPillPercent >= 0 ? '+' : ''}
                {pillCycle.netGainVsNoPillPercent}%
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-[11px] border-t border-[var(--border-subtle)] pt-3">
            <label className="space-y-1">
              <span className="text-[var(--text-muted)]">ضربات +60%</span>
              <input type="number" min={0} value={hitsDuringPill} onChange={(e) => setHitsDuringPill(Number(e.target.value))} className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 font-mono-num" />
            </label>
            <label className="space-y-1">
              <span className="text-[var(--text-muted)]">ضربات الديباف</span>
              <input type="number" min={0} value={hitsDuringDebuff} onChange={(e) => setHitsDuringDebuff(Number(e.target.value))} className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 font-mono-num" />
            </label>
            <label className="space-y-1">
              <span className="text-[var(--text-muted)]">ضربات نظيفة</span>
              <input type="number" min={0} value={hitsDuringClean} onChange={(e) => setHitsDuringClean(Number(e.target.value))} className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 font-mono-num" />
            </label>
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            <strong className="text-[var(--text-primary)]">{edging.pillStatusLabelAr}:</strong> {pillCycle.verdictAr}
          </p>
        </section>
      </div>

      {/* Battle Profit & Loss Calculator (±10% Confidence Margin) */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[var(--text-primary)]">
              <TrendingUp className="h-5 w-5 text-emerald-400" />
              حاسبة ربح وخسارة المعركة (هامش دقة تقريبي ±10%)
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              تحسب: (الصناديق واللوت + الباونتي والعقود + دخل الشركات) − (استهلاك السلاح + الذخيرة + الطعام + الكبسولة) طوال المعركة.
            </p>
          </div>
          <span
            className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${
              battleProfit.isProfitable
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                : 'border-rose-500/40 bg-rose-500/15 text-rose-300'
            }`}
          >
            {battleProfit.isProfitable ? 'ربح متوقع' : 'خسارة متوقعة'} ({battleProfit.roiPct >= 0 ? '+' : ''}
            {battleProfit.roiPct}%)
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 text-xs">
          <label className="space-y-1">
            <span className="text-[var(--text-muted)]">عدد ضربات المعركة</span>
            <input
              type="number"
              min={1}
              value={battleHits}
              onChange={(e) => setBattleHits(Math.max(0, Number(e.target.value) || 0))}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono-num text-[var(--text-primary)]"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[var(--text-muted)]">كلفة/استهلاك السلاح</span>
            <input
              type="number"
              step="0.5"
              min={0}
              value={weaponWearCost}
              onChange={(e) => setWeaponWearCost(Math.max(0, Number(e.target.value) || 0))}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono-num text-[var(--text-primary)]"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[var(--text-muted)]">قيمة الصناديق واللوت</span>
            <input
              type="number"
              step="1"
              min={0}
              value={lootCasesValue}
              onChange={(e) => setLootCasesValue(Math.max(0, Number(e.target.value) || 0))}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono-num text-[var(--text-primary)]"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[var(--text-muted)]">الباونتي والعقود</span>
            <input
              type="number"
              step="1"
              min={0}
              value={bountyEarnings}
              onChange={(e) => setBountyEarnings(Math.max(0, Number(e.target.value) || 0))}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono-num text-[var(--text-primary)]"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[var(--text-muted)]">دخل الشركات المساعد</span>
            <input
              type="number"
              step="1"
              min={0}
              value={companyIncome}
              onChange={(e) => setCompanyIncome(Math.max(0, Number(e.target.value) || 0))}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono-num text-[var(--text-primary)]"
            />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 text-xs">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
            <span className="block text-[11px] text-[var(--text-muted)]">إجمالي الصرف</span>
            <span className="font-mono-num text-lg font-extrabold text-rose-400">
              {battleProfit.totalSpent.toFixed(2)} عملة
            </span>
            <span className="block text-[10px] text-[var(--text-muted)]">
              ذخيرة {battleProfit.ammoCost} · طعام {battleProfit.foodCost} · كبسولة {battleProfit.pillCost}
            </span>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
            <span className="block text-[11px] text-[var(--text-muted)]">إجمالي العائد</span>
            <span className="font-mono-num text-lg font-extrabold text-emerald-400">
              {battleProfit.totalRevenue.toFixed(2)} عملة
            </span>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
            <span className="block text-[11px] text-[var(--text-muted)]">صافي الربح/الخسارة</span>
            <span
              className={`font-mono-num text-lg font-extrabold ${
                battleProfit.isProfitable ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {battleProfit.netProfit >= 0 ? '+' : ''}
              {battleProfit.netProfit.toFixed(2)} عملة
            </span>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
            <span className="block text-[11px] text-[var(--text-muted)]">النطاق التقريبي (±10%)</span>
            <span className="font-mono-num text-sm font-bold text-[var(--accent-primary)]">
              {battleProfit.netMin10Pct.toFixed(1)} إلى {battleProfit.netMax10Pct.toFixed(1)}
            </span>
          </div>
        </div>
        <p className="rounded-lg bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)]">
          {battleProfit.verdictAr}
        </p>
      </section>

      {/* Max Loss per 1000 Damage & Bounty / Contract Calculator */}
      <BountyLossWidget />
    </div>
  );
}
