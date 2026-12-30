import { Palette, Shield, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  buildEquipmentTierPlans,
  calculateCustomColorLoadout,
  type EquipmentTierChoice,
  type RarityColorKey,
} from '../lib/warCalculationsV2';
import { getRarityMeta } from '../lib/wareraAssets';
import { getWarEraRequestHeaders } from '../lib/wareraApiKey';
import { GameItemIcon } from './WarEraIcons';

const COLOR_OPTIONS: Array<{ key: RarityColorKey; label: string; dot: string }> = [
  { key: 'common', label: 'رمادي (عادي)', dot: '#94a3b8' },
  { key: 'uncommon', label: 'أخضر (غير شائع)', dot: '#10b981' },
  { key: 'rare', label: 'أزرق (نادر)', dot: '#38bdf8' },
  { key: 'epic', label: 'بنفسجي (ملحمي)', dot: '#a855f7' },
  { key: 'legendary', label: 'ذهبي (أسطوري)', dot: '#f59e0b' },
  { key: 'mythic', label: 'أحمر (خرافي)', dot: '#ef4444' },
];

export function EquipmentTierRecommender() {
  const [prices, setPrices] = useState<Record<string, number>>({});
  const [mode, setMode] = useState<'custom' | 'presets'>('custom');
  const [activeTier, setActiveTier] = useState<EquipmentTierChoice>('epic');
  const [isLivePrices, setIsLivePrices] = useState(false);

  // Independent per-slot colors/rarities (defaults match user example: gold weapon, purple armor, green ammo, fish)
  const [weaponColor, setWeaponColor] = useState<RarityColorKey>('legendary');
  const [helmetColor, setHelmetColor] = useState<RarityColorKey>('epic');
  const [chestColor, setChestColor] = useState<RarityColorKey>('epic');
  const [pantsColor, setPantsColor] = useState<RarityColorKey>('epic');
  const [glovesColor, setGlovesColor] = useState<RarityColorKey>('epic');
  const [bootsColor, setBootsColor] = useState<RarityColorKey>('epic');
  const [ammoChoice, setAmmoChoice] = useState<'none' | 'lightAmmo' | 'ammo' | 'heavyAmmo'>('lightAmmo');
  const [foodChoice, setFoodChoice] = useState<'bread' | 'steak' | 'cookedFish'>('cookedFish');
  const [usePill, setUsePill] = useState(true);
  const [hitsPerSession, setHitsPerSession] = useState(50);

  useEffect(() => {
    fetch('/api/warera/market', { headers: getWarEraRequestHeaders() })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.prices && typeof data.prices === 'object') {
          setPrices(data.prices);
          setIsLivePrices(true);
        }
      })
      .catch(() => {});
  }, []);

  const plans = useMemo(() => buildEquipmentTierPlans(prices), [prices]);
  const selected = plans.find((p) => p.tier === activeTier) ?? plans[2];

  const customLoadout = useMemo(
    () =>
      calculateCustomColorLoadout(
        {
          weapon: weaponColor,
          helmet: helmetColor,
          chest: chestColor,
          pants: pantsColor,
          gloves: glovesColor,
          boots: bootsColor,
          ammo: ammoChoice,
          food: foodChoice,
          usePill,
          hitsPerSession,
        },
        prices
      ),
    [weaponColor, helmetColor, chestColor, pantsColor, glovesColor, bootsColor, ammoChoice, foodChoice, usePill, hitsPerSession, prices]
  );

  const renderColorSelect = (
    id: string,
    label: string,
    value: RarityColorKey,
    onChange: (v: RarityColorKey) => void
  ) => (
    <label htmlFor={id} className="space-y-1 text-xs">
      <span className="flex items-center gap-1.5 font-medium text-[var(--text-secondary)]">
        <span
          className="inline-block h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: COLOR_OPTIONS.find((c) => c.key === value)?.dot ?? '#94a3b8' }}
        />
        {label}
      </span>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value as RarityColorKey)}
        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-2 text-xs text-[var(--text-primary)]"
      >
        {COLOR_OPTIONS.map((c) => (
          <option key={c.key} value={c.key}>
            {c.label}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-extrabold text-[var(--text-primary)]">
            <Shield className="h-5 w-5 text-[var(--accent-primary)]" />
            مرشح السيت والمعدات (اختيار الألوان لكل قطعة + سيتات جاهزة)
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            اختر لون كل قطعة بحرية (مثلاً سلاح ذهبي + دروع بنفسجية + طلق أخضر + سمك + مع/بدون كبسولة) أو قارن السيتات الجاهزة
            {isLivePrices ? ' (مربوط بسوق WarEra الحي)' : ' (أسعار مرجعية تقديرية)'}.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1 text-xs">
          <button
            type="button"
            onClick={() => setMode('custom')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-bold whitespace-nowrap ${
              mode === 'custom'
                ? 'bg-[var(--accent-primary)] text-[var(--accent-fg)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Palette className="h-3.5 w-3.5" />
            بناء مخصص بالألوان
          </button>
          <button
            type="button"
            onClick={() => setMode('presets')}
            className={`rounded-lg px-3 py-1.5 font-bold whitespace-nowrap ${
              mode === 'presets'
                ? 'bg-[var(--accent-primary)] text-[var(--accent-fg)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            السيتات الجاهزة
          </button>
        </div>
      </div>

      {mode === 'custom' ? (
        <div className="space-y-4">
          {/* Independent Controls */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {renderColorSelect('gear-weapon-color', 'السلاح', weaponColor, setWeaponColor)}
            {renderColorSelect('gear-helmet-color', 'الخوذة', helmetColor, setHelmetColor)}
            {renderColorSelect('gear-chest-color', 'درع الصدر', chestColor, setChestColor)}
            {renderColorSelect('gear-pants-color', 'البنطال', pantsColor, setPantsColor)}
            {renderColorSelect('gear-gloves-color', 'القفازات', glovesColor, setGlovesColor)}
            {renderColorSelect('gear-boots-color', 'الحذاء', bootsColor, setBootsColor)}

            <label htmlFor="gear-ammo-sel" className="space-y-1 text-xs">
              <span className="font-medium text-[var(--text-secondary)]">الذخيرة (الطلق)</span>
              <select
                id="gear-ammo-sel"
                value={ammoChoice}
                onChange={(e) => setAmmoChoice(e.target.value as typeof ammoChoice)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-2 text-xs text-[var(--text-primary)]"
              >
                <option value="none">بدون ذخيرة</option>
                <option value="lightAmmo">أخضر خفيف (+10%)</option>
                <option value="ammo">أزرق متوسط (+20%)</option>
                <option value="heavyAmmo">ذهبي ثقيل (+40%)</option>
              </select>
            </label>

            <label htmlFor="gear-food-sel" className="space-y-1 text-xs">
              <span className="font-medium text-[var(--text-secondary)]">الطعام</span>
              <select
                id="gear-food-sel"
                value={foodChoice}
                onChange={(e) => setFoodChoice(e.target.value as typeof foodChoice)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-2 text-xs text-[var(--text-primary)]"
              >
                <option value="cookedFish">سمك مطبوخ (+20% صحة)</option>
                <option value="steak">ستيك (+15% صحة)</option>
                <option value="bread">خبز (+10% صحة)</option>
              </select>
            </label>

            <label htmlFor="gear-hits-input" className="space-y-1 text-xs">
              <span className="font-medium text-[var(--text-secondary)]">عدد الضربات</span>
              <input
                id="gear-hits-input"
                type="number"
                min={1}
                max={1000}
                value={hitsPerSession}
                onChange={(e) => setHitsPerSession(Math.max(1, Number(e.target.value) || 1))}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-2 font-mono-num text-xs text-[var(--text-primary)]"
              />
            </label>

            <div className="flex items-end">
              <button
                type="button"
                onClick={() => setUsePill((v) => !v)}
                className={`w-full rounded-lg border px-3 py-2 text-xs font-bold transition-colors ${
                  usePill
                    ? 'border-amber-500/70 bg-amber-500/15 text-amber-300'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                }`}
              >
                {usePill ? '✓ مع كبسولة (+60%)' : 'بدون كبسولة'}
              </button>
            </div>
          </div>

          {/* Summary KPIs */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
              <span className="block text-[11px] text-[var(--text-muted)]">تكلفة المعدات (السيت)</span>
              <span className="font-mono-num text-lg font-extrabold text-[var(--text-primary)]">
                {customLoadout.totalGearCost.toLocaleString()} عملة
              </span>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
              <span className="block text-[11px] text-[var(--text-muted)]">الاستهلاك ({hitsPerSession} ضربة)</span>
              <span className="font-mono-num text-lg font-extrabold text-amber-400">
                {customLoadout.consumablesCost.toLocaleString()} عملة
              </span>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
              <span className="block text-[11px] text-[var(--text-muted)]">مضاعفة الضرر التقريبية</span>
              <span className="font-mono-num text-lg font-extrabold text-[var(--accent-primary)]">
                +{customLoadout.estimatedDamageBonusPct}%
              </span>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
              <span className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
                تكلفة كل 1% زيادة ضرر
              </span>
              <span className="font-mono-num text-lg font-extrabold text-emerald-400">
                {customLoadout.costPer1PctBonus.toFixed(2)} عملة
              </span>
            </div>
          </div>

          {/* Visual Slots Grid */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {customLoadout.slots.map((slot) => {
              const rMeta = slot.tier > 0 ? getRarityMeta(slot.tier) : null;
              return (
                <div
                  key={slot.slotKey}
                  className={`flex items-center gap-3 rounded-xl border p-3 ${
                    rMeta
                      ? `${rMeta.borderClass} ${rMeta.bgClass}`
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] opacity-60'
                  }`}
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                    <GameItemIcon code={slot.itemCode} size="md" alt={slot.itemNameAr} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold text-[var(--accent-primary)]">{slot.slotAr}</span>
                      <span className="font-mono-num text-[11px] font-bold text-amber-400">
                        {slot.unitPrice.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-[var(--text-primary)] truncate">{slot.itemNameAr}</span>
                      <span className={`text-[10px] font-semibold ${rMeta ? rMeta.textClass : 'text-[var(--text-muted)]'}`}>
                        ({slot.rarityLabelAr})
                      </span>
                    </div>
                    <span className="block text-[11px] text-[var(--text-muted)] truncate">{slot.statSummaryAr}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {plans.map((p) => (
              <button
                key={p.tier}
                type="button"
                onClick={() => setActiveTier(p.tier)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-all whitespace-nowrap ${
                  activeTier === p.tier
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-fg)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]'
                }`}
              >
                {p.labelAr}
                {p.isBestValue && (
                  <span className="mr-1.5 rounded bg-emerald-500/20 px-1 py-0.5 text-[9px] text-emerald-300">
                    الأنسب
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
              <span className="block text-[11px] text-[var(--text-muted)]">إجمالي تكلفة السيت</span>
              <span className="font-mono-num text-xl font-extrabold text-[var(--text-primary)]">
                {selected.totalSetPrice.toLocaleString()} عملة
              </span>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
              <span className="block text-[11px] text-[var(--text-muted)]">مضاعفة الضرر المتوقعة</span>
              <span className="font-mono-num text-xl font-extrabold text-[var(--accent-primary)]">
                +{selected.estimatedDamageMultiplierPct}%
              </span>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
              <span className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
                تكلفة كل 1% زيادة ضرر
              </span>
              <span className="font-mono-num text-xl font-extrabold text-emerald-400">
                {selected.costPer1PctBonus.toFixed(2)} عملة
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {selected.slots.map((slot) => (
              <div
                key={`${selected.tier}-${slot.slotAr}`}
                className="flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                  <GameItemIcon code={slot.itemCode} size="md" alt={slot.itemNameAr} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold text-[var(--accent-primary)]">{slot.slotAr}</span>
                    <span className="font-mono-num text-[11px] font-bold text-amber-400">
                      {slot.unitPrice.toFixed(2)}
                    </span>
                  </div>
                  <span className="block text-xs font-bold text-[var(--text-primary)] truncate">{slot.itemNameAr}</span>
                  <span className="block text-[11px] text-[var(--text-muted)] truncate">{slot.statRatioAr}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
