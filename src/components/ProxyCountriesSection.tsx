import { Globe2, Landmark, Shield, TrendingUp, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { CitizenSnapshot, MuSummary, ProxyCountriesPayload } from '../types/warera';
import { countryCodeToFlag, formatCompactNumber, formatExactNumber } from '../lib/formatters';
import { getWarEraRequestHeaders } from '../lib/wareraApiKey';
import { EntityAvatar } from './EntityAvatar';
import { GameItemIcon } from './WarEraIcons';

interface ProxyCountriesSectionProps {
  onInspectCitizen: (citizen: CitizenSnapshot) => void;
  onInspectMu: (mu: MuSummary) => void;
}

export function ProxyCountriesSection({
  onInspectCitizen,
  onInspectMu,
}: ProxyCountriesSectionProps) {
  const [payload, setPayload] = useState<ProxyCountriesPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCode, setSelectedCode] = useState<string>('lb');
  const [growthWindow, setGrowthWindow] = useState<'7' | '30' | '90'>('7');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetch('/api/warera/proxy-countries', { headers: getWarEraRequestHeaders() })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as ProxyCountriesPayload;
      })
      .then((json) => {
        if (!cancelled) setPayload(json);
      })
      .catch(() => {
        if (!cancelled) setError('تعذر جلب بيانات دول المحور (العراق، لبنان، عمان، الإمارات) حالياً.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const active =
    payload?.countries.find((c) => c.country.code === selectedCode) ?? payload?.countries[0] ?? null;

  const getGrowthDelta = () => {
    if (!active) return { dmg: 0, wealth: 0 };
    if (growthWindow === '30') {
      return { dmg: active.growthEstimates.d30DamageDelta, wealth: active.growthEstimates.d30WealthDelta };
    }
    if (growthWindow === '90') {
      return { dmg: active.growthEstimates.d90DamageDelta, wealth: active.growthEstimates.d90WealthDelta };
    }
    return { dmg: active.growthEstimates.d7DamageDelta, wealth: active.growthEstimates.d7WealthDelta };
  };

  const growth = getGrowthDelta();

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-extrabold text-[var(--text-primary)]">
              <Globe2 className="h-5 w-5 text-[var(--accent-primary)]" />
              غرفة دول المحور والبروكسي (العراق · لبنان · عمان · الإمارات)
            </h1>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              متابعة فورية لمن يسيطر على كل دولة، صور الحكومة واللاعبين، الوحدات العسكرية، الترتيب العالمي، وكميات النفط والورق.
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1 text-xs">
            {(['7', '30', '90'] as const).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setGrowthWindow(w)}
                className={`rounded-lg px-3 py-1 font-semibold whitespace-nowrap ${
                  growthWindow === w
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-fg)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                نمو {w} يوم
              </button>
            ))}
          </div>
        </div>

        {/* Country Selector Cards */}
        {loading ? (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-28 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-center text-xs text-rose-400">
            {error}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {(payload?.countries ?? []).map((item) => {
              const isSelected = active?.country.code === item.country.code;
              return (
                <button
                  key={item.country.id}
                  type="button"
                  onClick={() => setSelectedCode(item.country.code)}
                  className={`rounded-xl border p-4 text-right transition-all ${
                    isSelected
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] shadow-sm'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)]/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-base font-extrabold text-[var(--text-primary)]">
                      {countryCodeToFlag(item.country.code)} {item.country.nameAr}
                    </span>
                    <span className="rounded-md bg-[var(--bg-surface)] px-2 py-0.5 font-mono-num text-[11px] font-bold text-[var(--accent-primary)]">
                      #{item.country.weeklyRank}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[var(--text-muted)] line-clamp-1">{item.relationshipLabelAr}</p>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <span className="block text-[var(--text-muted)]">النفط/البترول</span>
                      <span className="font-mono-num font-bold text-amber-400">{item.oilTotalRegions} منطقة</span>
                    </div>
                    <div>
                      <span className="block text-[var(--text-muted)]">الورق/الخشب</span>
                      <span className="font-mono-num font-bold text-emerald-400">{item.paperTotalRegions} منطقة</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Quick 4-Country Oil & Paper Monitoring Strip */}
        {!loading && !error && (payload?.countries?.length ?? 0) > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-[11px]">
            <span className="font-bold text-[var(--text-secondary)]">ملخص مراقبة النفط والورق للدول الأربع:</span>
            <div className="flex flex-wrap items-center gap-3 font-mono-num">
              {(payload?.countries ?? []).map((item) => (
                <span key={`oil-paper-${item.country.code}`} className="inline-flex items-center gap-1.5 text-[var(--text-primary)]">
                  <span>{countryCodeToFlag(item.country.code)}</span>
                  <span className="text-amber-400">نفط: {item.oilTotalRegions}</span>
                  <span className="text-[var(--text-muted)]">/</span>
                  <span className="text-emerald-400">ورق: {item.paperTotalRegions}</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Active Country Full Detail */}
      {active && (
        <div className="space-y-6">
          {/* Top Metrics */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              <span className="block text-[11px] text-[var(--text-muted)]">المسيطر / التحالف</span>
              <span className="mt-1 block text-sm font-bold text-[var(--text-primary)] truncate">
                {active.allianceName}
              </span>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              <span className="block text-[11px] text-[var(--text-muted)]">رانك الدولة العالمي</span>
              <span className="mt-1 block font-mono-num text-xl font-extrabold text-[var(--accent-primary)]">
                #{active.country.weeklyRank}
              </span>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              <span className="block text-[11px] text-[var(--text-muted)]">الأعضاء النشطون</span>
              <span className="mt-1 block font-mono-num text-xl font-extrabold text-[var(--text-primary)]">
                {formatExactNumber(active.country.activePopulation)}
              </span>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              <span className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
                نمو الدمج ({growthWindow} يوم)
              </span>
              <span className="mt-1 block font-mono-num text-lg font-extrabold text-emerald-400">
                +{formatCompactNumber(growth.dmg)}
              </span>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              <span className="block text-[11px] text-[var(--text-muted)]">نمو الثروة ({growthWindow} يوم)</span>
              <span className="mt-1 block font-mono-num text-lg font-extrabold text-amber-400">
                +{formatCompactNumber(growth.wealth)}
              </span>
            </div>
          </div>

          {/* Oil & Paper Resources + Real Strategic Deposits Strip */}
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                موارد النفط والورق والتضاريس في {active.country.nameAr}
              </h2>
              <span className="font-mono-num text-xs text-[var(--text-muted)]">
                المناطق المسيطر عليها: <strong className="text-[var(--accent-primary)]">{active.controlledRegionsCount ?? 0}</strong>
                {' · '}
                إجمالي الشركات: <strong className="text-emerald-400">{formatExactNumber(active.totalCompanies ?? 0)}</strong>
              </span>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {active.resources.map((res) => (
                <div
                  key={res.key}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <GameItemIcon code={res.key} size="md" alt={res.labelAr} />
                    <div className="min-w-0">
                      <span className="block text-xs font-bold text-[var(--text-primary)] truncate">{res.labelAr}</span>
                      <span className="block font-mono-num text-[11px] text-[var(--text-muted)]">
                        سعر السوق: {res.marketPrice > 0 ? res.marketPrice.toFixed(2) : '—'}
                      </span>
                    </div>
                  </div>
                  <span className="font-mono-num text-base font-extrabold text-[var(--accent-primary)] shrink-0">
                    {res.regionsCount}
                  </span>
                </div>
              ))}
            </div>
            {active.strategicDeposits && active.strategicDeposits.length > 0 && (
              <div className="pt-2 border-t border-[var(--border-subtle)]">
                <p className="mb-2 text-[11px] font-semibold text-[var(--text-muted)]">
                  الرواسب الاستراتيجية الفعلية (من WarEra API مباشرة):
                </p>
                <div className="flex flex-wrap gap-2">
                  {active.strategicDeposits.map((dep) => (
                    <span
                      key={dep.key}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold font-mono-num ${
                        dep.count > 0
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                      }`}
                    >
                      {dep.labelAr}: {dep.count}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Government with REAL Avatars */}
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                <Landmark className="h-4 w-4 text-[var(--accent-primary)]" />
                القيادة والحكومة (من يسيطر على {active.country.nameAr})
              </h2>
              <span className="font-mono-num text-xs text-[var(--text-muted)]">
                ضريبة الدخل {active.country.incomeTax}% · السوق {active.country.marketTax}%
              </span>
            </div>

            {active.government ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  ...(active.government.president ? [active.government.president] : []),
                  ...(active.government.vicePresident ? [active.government.vicePresident] : []),
                  ...active.government.ministers,
                ].map((leader) => (
                  <button
                    key={`${leader.id}-${leader.roleAr}`}
                    type="button"
                    onClick={() =>
                      onInspectCitizen({
                        id: leader.id,
                        username: leader.username,
                        countryId: active.country.id,
                        countryName: active.country.nameAr,
                        countryCode: active.country.code,
                        level: leader.level || 1,
                        weeklyDamage: leader.weeklyDamage || 0,
                        totalDamage: 0,
                        estimatedDailyDamage: Math.round((leader.weeklyDamage || 0) / 7),
                        wealth: leader.wealth || 0,
                        playstyle: 'war',
                        isPilled: false,
                        hasDebuff: false,
                        isPillReady: false,
                        buffsPercent: 0,
                        debuffsPercent: 0,
                        hungerCurrent: 0,
                        hungerMax: 4,
                        healthCurrent: 0,
                        healthMax: 100,
                        energyCurrent: 0,
                        energyMax: 100,
                        avatarUrl: leader.avatarUrl,
                        skills: {},
                        source: 'live',
                      })
                    }
                    className="flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-right hover:border-[var(--accent-primary)] transition-colors"
                  >
                    <EntityAvatar src={leader.avatarUrl} name={leader.username} size="md" />
                    <div className="min-w-0">
                      <span className="block text-[10px] font-semibold text-[var(--accent-primary)] truncate">
                        {leader.roleAr}
                      </span>
                      <bdi dir="ltr" className="block text-xs font-bold text-[var(--text-primary)] truncate">
                        {leader.username}
                      </bdi>
                      {leader.level ? (
                        <span className="block font-mono-num text-[10px] text-[var(--text-muted)]">Lv.{leader.level}</span>
                      ) : null}
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">لا تتوفر بيانات حكومية حالية.</p>
            )}
          </section>

          {/* MUs & Key Members */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
              <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                <Shield className="h-4 w-4 text-[var(--accent-primary)]" />
                الوحدات العسكرية في {active.country.nameAr} (اضغط لعرض الأعضاء)
              </h2>
              {active.units.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">لا توجد وحدات مسجلة حالياً ضمن العينة المباشرة.</p>
              ) : (
                <div className="space-y-2">
                  {active.units.map((mu) => (
                    <button
                      key={mu.id}
                      type="button"
                      onClick={() => onInspectMu(mu)}
                      className="flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-right hover:border-[var(--accent-primary)] transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <EntityAvatar src={mu.avatarUrl} name={mu.name} size="sm" shape="square" />
                        <div className="min-w-0">
                          <bdi dir="ltr" className="block text-xs font-bold text-[var(--text-primary)] truncate">
                            {mu.name}
                          </bdi>
                          <span className="text-[10px] text-[var(--text-muted)]">
                            {mu.memberCount} عضو · Lv.{mu.level}
                          </span>
                        </div>
                      </div>
                      <span className="font-mono-num text-xs font-bold text-[var(--accent-primary)] shrink-0">
                        {formatCompactNumber(mu.weeklyDamage)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
              <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                <Users className="h-4 w-4 text-[var(--accent-primary)]" />
                أعضاء ولاعبون في {active.country.nameAr}
              </h2>
              {active.keyCitizens.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">لم يتم العثور على عينة أعضاء مباشرة حالياً.</p>
              ) : (
                <div className="space-y-2">
                  {active.keyCitizens.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onInspectCitizen(c)}
                      className="flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-right hover:border-[var(--accent-primary)] transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <EntityAvatar src={c.avatarUrl} name={c.username} size="sm" />
                        <div className="min-w-0">
                          <bdi dir="ltr" className="block text-xs font-bold text-[var(--text-primary)] truncate">
                            {c.username}
                          </bdi>
                          <span className="text-[10px] text-[var(--text-muted)]">
                            Lv.{c.level} {c.muName ? `· ${c.muName}` : ''}
                          </span>
                        </div>
                      </div>
                      <span className="font-mono-num text-xs font-bold text-[var(--accent-primary)] shrink-0">
                        {formatCompactNumber(c.weeklyDamage)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
