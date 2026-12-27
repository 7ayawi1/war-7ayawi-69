import { useEffect, useMemo, useState } from 'react';
import type { CitizenSnapshot, SkillKey } from '../types/warera';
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
import { createEmptySkillLevels, getSkillStatValue } from '../lib/wareraMath';
import { formatCompactNumber, formatExactNumber } from '../lib/formatters';

interface CombatSimulatorSectionProps {
  importedCitizen: CitizenSnapshot | null;
}

export function CombatSimulatorSection({ importedCitizen }: CombatSimulatorSectionProps) {
  const [skills, setSkills] = useState<Record<SkillKey, number>>(() => ({
    ...createEmptySkillLevels(),
    attack: 7,
    criticalChance: 7,
    criticalDamages: 6,
    precision: 6,
    health: 4,
    hunger: 5,
    armor: 3,
    dodge: 3,
    lootChance: 3,
  }));

  const [militaryRankPercent, setMilitaryRankPercent] = useState<number>(45);
  const [weapon, setWeapon] = useState<WeaponCode>('rifle');
  const [helmetTier, setHelmetTier] = useState<number>(3);
  const [chestTier, setChestTier] = useState<number>(3);
  const [pantsTier, setPantsTier] = useState<number>(3);
  const [bootsTier, setBootsTier] = useState<number>(3);
  const [glovesTier, setGlovesTier] = useState<number>(3);
  const [ammo, setAmmo] = useState<AmmoCode>('ammo');
  const [food, setFood] = useState<FoodCode>('steak');
  const [usePill, setUsePill] = useState<boolean>(true);
  const [countryOrderBonus, setCountryOrderBonus] = useState<boolean>(true);
  const [muOrderBonus, setMuOrderBonus] = useState<boolean>(true);
  const [patrioticBonus, setPatrioticBonus] = useState<boolean>(false);

  const [foodPrice, setFoodPrice] = useState<number>(2.4);
  const [ammoPrice, setAmmoPrice] = useState<number>(0.75);
  const [pillPrice, setPillPrice] = useState<number>(18);

  useEffect(() => {
    if (!importedCitizen) return;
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[var(--text-primary)]">
            محاكي القتال وتجهيز السيت الكامل (Combat & Set Simulator)
          </h1>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            حساب مباشر لنسب السلاح والخوذة والدرع والقفازات والحذاء والذخيرة والكبسولة (+{PILL_CONFIG.percentAttack}% لمدة{' '}
            {PILL_CONFIG.buffDurationHours} ساعات) وفق معادلات WarEra.
          </p>
        </div>

        {/* Presets */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
          {[
            { id: 'starter' as const, label: 'سيت اقتصادي T2' },
            { id: 'standard' as const, label: 'سيت حربي T3' },
            { id: 'elite' as const, label: 'سيت نخبة T4' },
            { id: 'mythic' as const, label: 'أقصى عتاد T6' },
          ].map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applySetPreset(p.id)}
              className="rounded-lg px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--accent-soft)] hover:text-[var(--text-primary)] whitespace-nowrap transition-colors"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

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
        <div>
          <span className="text-[var(--text-muted)]">الصناديق المتوقعة (Loot)</span>
          <div className="mt-1 font-mono-num text-lg font-bold text-[var(--text-primary)]">
            ~{simOut.estimatedCasesDrop} صندوق
          </div>
          <div className="font-mono-num text-[11px] text-[var(--text-muted)]">
            فرص سقوط: {simOut.estimatedLootRolls}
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

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Equipment Set & Consumables Panel */}
        <section className="xl:col-span-7 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-5">
          <h2 className="text-base font-bold text-[var(--text-primary)] border-b border-[var(--border-subtle)] pb-3">
            1. تجهيز السيت (الأسلحة، الدروع، الذخيرة، الكبسولة)
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
            <div>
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

            <div>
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

            <div>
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

            <div>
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

            <div>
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

            <div>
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

            <div>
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

            <div>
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

          {/* Toggles: Pill & War Orders */}
          <div className="border-t border-[var(--border-subtle)] pt-4 space-y-3 text-xs">
            <span className="block font-semibold text-[var(--text-secondary)]">
              الكبسولة وأوامر الجبهة (+% هجوم)
            </span>
            <div className="flex flex-wrap gap-2">
              {[
                {
                  active: usePill,
                  toggle: () => setUsePill((v) => !v),
                  label: `كبسولة (+${PILL_CONFIG.percentAttack}% / ${PILL_CONFIG.buffDurationHours}س)`,
                },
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
            ).map(([key, label]) => (
              <div key={key} className="flex items-center justify-between gap-3">
                <span className="text-[var(--text-secondary)] truncate">{label}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <input
                    type="range"
                    min={0}
                    max={10}
                    aria-label={label}
                    value={skills[key]}
                    onChange={(e) =>
                      setSkills((prev) => ({ ...prev, [key]: Number(e.target.value) }))
                    }
                    className="w-24 accent-[var(--accent-primary)]"
                  />
                  <span className="w-10 text-left font-mono-num font-bold text-[var(--accent-primary)]">
                    Lv.{skills[key]}
                  </span>
                </div>
              </div>
            ))}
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
    </div>
  );
}
