import { Activity, ArrowLeftRight, History, Layers, RefreshCw, Search } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  BattleFront,
  CoalitionRolesPayload,
  CountrySummary,
  StrategicResourceItem,
  WarHistoryPayload,
} from '../types/warera';
import { getTierLabelAr } from '../lib/countryNamesAr';
import { countryCodeToFlag, formatCompactNumber, formatExactNumber, formatTimeArabic } from '../lib/formatters';

interface CountriesSectionProps {
  countries: CountrySummary[];
  allianceName: string;
  allianceMemberCount?: number;
  alliesCount?: number;
  activeFronts: BattleFront[];
  allianceStrategicResources?: StrategicResourceItem[];
  selectedCountryId: string | null;
  onSelectCountry: (countryId: string) => void;
}

type ScopeFilter = 'coalition' | 'alliance' | 'allies' | 'all';
type SortBy = 'weeklyDamage' | 'totalDamage' | 'perCitizen' | 'population' | 'wars' | 'warCount' | 'ecoCount';

export function CountriesSection({
  countries,
  allianceName,
  allianceMemberCount,
  alliesCount,
  activeFronts,
  allianceStrategicResources = [],
  selectedCountryId,
  onSelectCountry,
}: CountriesSectionProps) {
  const [scope, setScope] = useState<ScopeFilter>('coalition');
  const [sortBy, setSortBy] = useState<SortBy>('weeklyDamage');
  const [query, setQuery] = useState('');
  const [coalitionRoles, setCoalitionRoles] = useState<CoalitionRolesPayload | null>(null);
  const [autoPoll, setAutoPoll] = useState(true);
  const [boosting, setBoosting] = useState(false);

  // P2: Time Machine & 1v1 Country Comparator + Strategic Resources Risk
  const [warHistory, setWarHistory] = useState<WarHistoryPayload | null>(null);
  const [timeIdx, setTimeIdx] = useState<number>(0);
  const iraqCountry = countries.find((c) => c.isIraq) ?? countries[0];
  const defaultCompareB = countries.find((c) => !c.isIraq && c.isInIraqAlliance) ?? countries[1] ?? countries[0];
  const [compareAId, setCompareAId] = useState<string>(iraqCountry?.id ?? '');
  const [compareBId, setCompareBId] = useState<string>(defaultCompareB?.id ?? '');
  const [regionDelta, setRegionDelta] = useState<number>(0);

  useEffect(() => {
    let active = true;
    fetch('/api/warera/war-history')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: WarHistoryPayload | null) => {
        if (active && d) {
          setWarHistory(d);
          setTimeIdx(Math.max(0, (d.timeline?.length ?? 1) - 1));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const loadCoalitionRoles = useCallback(async (boost = false) => {
    if (boost) setBoosting(true);
    try {
      const res = await fetch(boost ? '/api/warera/coalition-roles?boost=1' : '/api/warera/coalition-roles');
      if (res.ok) {
        const data = (await res.json()) as CoalitionRolesPayload;
        setCoalitionRoles(data);
      }
    } catch {
      // ignore transient poll errors
    } finally {
      if (boost) setBoosting(false);
    }
  }, []);

  useEffect(() => {
    void loadCoalitionRoles(false);
  }, [loadCoalitionRoles]);

  useEffect(() => {
    if (!autoPoll) return;
    const timer = setInterval(() => {
      void loadCoalitionRoles(false);
    }, 15_000);
    return () => clearInterval(timer);
  }, [autoPoll, loadCoalitionRoles]);

  const roleMap = useMemo(() => {
    const map = new Map<string, CoalitionRolesPayload['countries'][number]>();
    for (const r of coalitionRoles?.countries ?? []) {
      map.set(r.countryId, r);
    }
    return map;
  }, [coalitionRoles]);

  const filteredCountries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return countries
      .filter((c) => {
        if (scope === 'alliance') return c.isInIraqAlliance;
        if (scope === 'allies') return c.isIraqAlly;
        if (scope === 'coalition') return c.isIraq || c.isInIraqAlliance || c.isIraqAlly;
        return true;
      })
      .filter((c) => {
        if (!q) return true;
        return (
          c.nameAr.toLowerCase().includes(q) ||
          c.name.toLowerCase().includes(q) ||
          c.code.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'totalDamage') return b.totalDamage - a.totalDamage;
        if (sortBy === 'perCitizen') return b.weeklyDamagePerCitizen - a.weeklyDamagePerCitizen;
        if (sortBy === 'population') return b.activePopulation - a.activePopulation;
        if (sortBy === 'wars') return b.activeWarsCount - a.activeWarsCount;
        if (sortBy === 'warCount') return (roleMap.get(b.id)?.war ?? b.roleBreakdown?.war ?? 0) - (roleMap.get(a.id)?.war ?? a.roleBreakdown?.war ?? 0);
        if (sortBy === 'ecoCount') return (roleMap.get(b.id)?.eco ?? b.roleBreakdown?.eco ?? 0) - (roleMap.get(a.id)?.eco ?? a.roleBreakdown?.eco ?? 0);
        return b.weeklyDamage - a.weeklyDamage;
      });
  }, [countries, scope, sortBy, query, roleMap]);

  const selectedCountry =
    countries.find((c) => c.id === selectedCountryId) ?? filteredCountries[0] ?? null;

  const selectedCountryFronts = selectedCountry
    ? activeFronts.filter(
        (f) => f.attackerCountryId === selectedCountry.id || f.defenderCountryId === selectedCountry.id
      )
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[var(--text-primary)]">إحصائيات الدول والتحالف والحلفاء</h1>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            تحليل مفصل للدمج اليومي والأسبوعي والتوتل، مع رصد مستمر لأعداد الحربيين والايكو في العراق والتحالف وكل دولة عضو.
          </p>
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
            {[
              { id: 'coalition' as const, label: 'العراق والتحالف والحلفاء' },
              { id: 'alliance' as const, label: `تحالف ${allianceName}` },
              { id: 'allies' as const, label: 'حلفاء العراق' },
              { id: 'all' as const, label: 'جميع الدول' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setScope(item.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  scope === item.id
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-fg)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Continuous Iraq + Coalition War/Eco Tracker Banner */}
      {coalitionRoles && (
        <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <h2 className="text-sm font-bold text-[var(--text-primary)]">
                  التعداد المستمر للحربيين والايكو — العراق، تحالف {coalitionRoles.allianceName}، وكل دولة عضو
                </h2>
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                تجميع الدُفعات (tRPC Batch: <span className="font-mono-num">{coalitionRoles.batchSizePerRequest}</span> حساباً في طلب واحد) ·
                الممسوحون حتى الآن:{' '}
                <span className="font-mono-num font-bold text-[var(--text-primary)]">
                  {formatExactNumber(coalitionRoles.totalTrackedCitizens)}
                </span>{' '}
                (الدورة <span className="font-mono-num">{coalitionRoles.scanCycleCount}</span> · آخر تحديث {formatTimeArabic(coalitionRoles.lastSweepAt)})
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setAutoPoll((v) => !v)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                  autoPoll
                    ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                }`}
              >
                {autoPoll ? 'تحديث تلقائي مستمر (15ث)' : 'التحديث التلقائي متوقف'}
              </button>
              <button
                type="button"
                disabled={boosting}
                onClick={() => void loadCoalitionRoles(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-bold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${boosting ? 'animate-spin' : ''}`} />
                <span>{boosting ? 'جارٍ المسح...' : 'توسيع المسح (+50 حساب)'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Iraq Live Role Card */}
            {coalitionRoles.iraq && (
              <div className="rounded-lg bg-[var(--bg-elevated)] p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[var(--text-primary)]">
                    🇮🇶 العراق — المفحوصون:{' '}
                    <span className="font-mono-num">{coalitionRoles.iraq.scannedCount}</span> /{' '}
                    <span className="font-mono-num">{formatExactNumber(coalitionRoles.iraq.activePopulation)}</span>
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    جاهز للكبسة: <span className="font-mono-num font-semibold text-sky-700 dark:text-sky-400">{coalitionRoles.iraq.readyToPillCount}</span>
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-2 text-center">
                  <div className="rounded-md bg-[var(--bg-surface)] p-2">
                    <span className="block text-[11px] text-[var(--text-muted)]">حربيون</span>
                    <span className="font-mono-num text-base font-bold text-rose-700 dark:text-rose-400">{coalitionRoles.iraq.war}</span>
                  </div>
                  <div className="rounded-md bg-[var(--bg-surface)] p-2">
                    <span className="block text-[11px] text-[var(--text-muted)]">ايكو</span>
                    <span className="font-mono-num text-base font-bold text-emerald-700 dark:text-emerald-400">{coalitionRoles.iraq.eco}</span>
                  </div>
                  <div className="rounded-md bg-[var(--bg-surface)] p-2">
                    <span className="block text-[11px] text-[var(--text-muted)]">لوتر/هجين</span>
                    <span className="font-mono-num text-base font-bold text-amber-700 dark:text-amber-400">
                      {coalitionRoles.iraq.looter + coalitionRoles.iraq.hybrid}
                    </span>
                  </div>
                  <div className="rounded-md bg-[var(--bg-surface)] p-2">
                    <span className="block text-[11px] text-[var(--text-muted)]">دون Lv.20</span>
                    <span className="font-mono-num text-base font-bold text-[var(--text-secondary)]">{coalitionRoles.iraq.levelingUnder20}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Alliance Live Role Card */}
            <div className="rounded-lg bg-[var(--bg-elevated)] p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[var(--text-primary)]">
                  إجمالي تحالف {coalitionRoles.allianceName} ({coalitionRoles.countries.length} دولة) — المفحوصون:{' '}
                  <span className="font-mono-num">{coalitionRoles.allianceTotals.scannedCount}</span>
                </span>
                <span className="text-[11px] text-[var(--text-muted)]">
                  مكبسل الآن: <span className="font-mono-num font-semibold text-emerald-700 dark:text-emerald-400">{coalitionRoles.allianceTotals.pilledCount}</span>
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="rounded-md bg-[var(--bg-surface)] p-2">
                  <span className="block text-[11px] text-[var(--text-muted)]">حربيون</span>
                  <span className="font-mono-num text-base font-bold text-rose-700 dark:text-rose-400">{coalitionRoles.allianceTotals.war}</span>
                </div>
                <div className="rounded-md bg-[var(--bg-surface)] p-2">
                  <span className="block text-[11px] text-[var(--text-muted)]">ايكو</span>
                  <span className="font-mono-num text-base font-bold text-emerald-700 dark:text-emerald-400">{coalitionRoles.allianceTotals.eco}</span>
                </div>
                <div className="rounded-md bg-[var(--bg-surface)] p-2">
                  <span className="block text-[11px] text-[var(--text-muted)]">لوتر/هجين</span>
                  <span className="font-mono-num text-base font-bold text-amber-700 dark:text-amber-400">
                    {coalitionRoles.allianceTotals.looter + coalitionRoles.allianceTotals.hybrid}
                  </span>
                </div>
                <div className="rounded-md bg-[var(--bg-surface)] p-2">
                  <span className="block text-[11px] text-[var(--text-muted)]">دون Lv.20</span>
                  <span className="font-mono-num text-base font-bold text-[var(--text-secondary)]">{coalitionRoles.allianceTotals.levelingUnder20}</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Search & Sort Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <label htmlFor="country-search" className="sr-only">
            ابحث عن دولة
          </label>
          <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            id="country-search"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث باسم الدولة بالعربي أو الإنجليزي..."
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2 pr-9 pl-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-3">
          <label htmlFor="country-sort" className="text-xs text-[var(--text-muted)] whitespace-nowrap">
            ترتيب حسب:
          </label>
          <select
            id="country-sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortBy)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
          >
            <option value="weeklyDamage">الدمج اليومي / الأسبوعي</option>
            <option value="totalDamage">التوتل الكلي</option>
            <option value="perCitizen">دمج المواطن الواحد</option>
            <option value="population">السكان النشطون</option>
            <option value="warCount">عدد الحربيين المفحوصين</option>
            <option value="ecoCount">عدد الايكو المفحوصين</option>
            <option value="wars">عدد الحروب / الجبهات</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Main Table */}
        <div className="xl:col-span-8 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
          {filteredCountries.length === 0 ? (
            <div className="p-10 text-center text-sm text-[var(--text-muted)]">
              لا توجد دول مطابقة لبحثك.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]">
                  <tr>
                    <th className="px-4 py-3 font-medium">الدولة والانتماء</th>
                    <th className="px-3 py-3 font-medium">الدمج اليومي</th>
                    <th className="px-3 py-3 font-medium">الأسبوعي</th>
                    <th className="px-3 py-3 font-medium">التوتل</th>
                    <th className="px-3 py-3 font-medium">حربي / ايكو</th>
                    <th className="px-3 py-3 font-medium">النشطون</th>
                    <th className="px-3 py-3 font-medium">حروب</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {filteredCountries.map((country) => {
                    const isSelected = selectedCountry?.id === country.id;
                    const liveRole = roleMap.get(country.id);
                    const warCount = liveRole?.war ?? country.roleBreakdown?.war;
                    const ecoCount = liveRole?.eco ?? country.roleBreakdown?.eco;
                    const scannedTotal = liveRole?.scannedCount ?? country.roleBreakdown?.sampleSize ?? 0;

                    const relationText = [
                      country.isIraq ? 'المركز الرئيسي' : null,
                      country.isInIraqAlliance ? `تحالف ${allianceName}` : null,
                      country.isIraqAlly ? 'حليف للعراق' : null,
                    ]
                      .filter(Boolean)
                      .join(' · ');

                    return (
                      <tr
                        key={country.id}
                        className={`transition-colors ${
                          isSelected ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--bg-elevated)]'
                        }`}
                      >
                        <td className="px-4 py-2.5">
                          <button
                            type="button"
                            onClick={() => onSelectCountry(country.id)}
                            className="font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)] text-right"
                          >
                            {countryCodeToFlag(country.code)} {country.nameAr}
                          </button>
                          <div className="text-[11px] text-[var(--text-muted)]">
                            {relationText || country.name}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 font-mono-num font-semibold text-[var(--accent-primary)]">
                          {formatCompactNumber(country.estimatedDailyDamage)}
                        </td>
                        <td className="px-3 py-2.5 font-mono-num text-[var(--text-primary)]">
                          {formatCompactNumber(country.weeklyDamage)}
                        </td>
                        <td className="px-3 py-2.5 font-mono-num text-[var(--text-secondary)]">
                          {formatCompactNumber(country.totalDamage)}
                        </td>
                        <td className="px-3 py-2.5">
                          {scannedTotal > 0 ? (
                            <div className="font-mono-num text-[11px] whitespace-nowrap">
                              <span className="font-bold text-rose-700 dark:text-rose-400">{warCount ?? 0}</span>
                              <span className="mx-1 text-[var(--text-muted)]">/</span>
                              <span className="font-bold text-emerald-700 dark:text-emerald-400">{ecoCount ?? 0}</span>
                              <span className="block text-[10px] text-[var(--text-muted)]">
                                عينة {scannedTotal}
                              </span>
                            </div>
                          ) : (
                            <span className="text-[11px] text-[var(--text-muted)]">قيد المسح</span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 font-mono-num text-[var(--text-secondary)]">
                          {formatExactNumber(country.activePopulation)}
                        </td>
                        <td className="px-3 py-2.5 font-mono-num text-[var(--text-secondary)]">
                          {country.activeWarsCount}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Selected Country Deep Dive Panel */}
        <aside className="xl:col-span-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 h-fit">
          {selectedCountry ? (
            <div className="space-y-5">
              <div className="border-b border-[var(--border-subtle)] pb-4">
                <p className="text-xs text-[var(--accent-primary)] font-medium">تفاصيل الدولة المختارة</p>
                <h2 className="mt-1 text-xl font-bold text-[var(--text-primary)]">
                  {countryCodeToFlag(selectedCountry.code)} {selectedCountry.nameAr}
                </h2>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  {selectedCountry.name} · الترتيب #{selectedCountry.weeklyRank} ·{' '}
                  {getTierLabelAr(selectedCountry.weeklyTier)}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-[var(--text-muted)]">الدمج اليومي (تقديري)</span>
                  <div className="mt-0.5 font-mono-num text-base font-bold text-[var(--accent-primary)]">
                    {formatCompactNumber(selectedCountry.estimatedDailyDamage)}
                  </div>
                </div>
                <div>
                  <span className="text-[var(--text-muted)]">الدمج الأسبوعي</span>
                  <div className="mt-0.5 font-mono-num text-base font-bold text-[var(--text-primary)]">
                    {formatCompactNumber(selectedCountry.weeklyDamage)}
                  </div>
                </div>
                <div>
                  <span className="text-[var(--text-muted)]">التوتل التراكمي</span>
                  <div className="mt-0.5 font-mono-num text-sm font-semibold text-[var(--text-secondary)]">
                    {formatCompactNumber(selectedCountry.totalDamage)}
                  </div>
                </div>
                <div>
                  <span className="text-[var(--text-muted)]">دمج المواطن الأسبوعي</span>
                  <div className="mt-0.5 font-mono-num text-sm font-semibold text-[var(--text-secondary)]">
                    {formatCompactNumber(selectedCountry.weeklyDamagePerCitizen)}
                  </div>
                </div>
                <div>
                  <span className="text-[var(--text-muted)]">التطوير (Development)</span>
                  <div className="mt-0.5 font-mono-num text-sm font-semibold text-[var(--text-secondary)]">
                    {selectedCountry.development.toFixed(1)}
                  </div>
                </div>
                <div>
                  <span className="text-[var(--text-muted)]">الثروة (Wealth)</span>
                  <div className="mt-0.5 font-mono-num text-sm font-semibold text-[var(--text-secondary)]">
                    {formatCompactNumber(selectedCountry.wealth)}
                  </div>
                </div>
                <div>
                  <span className="text-[var(--text-muted)]">ضريبة الدخل</span>
                  <div className="mt-0.5 font-mono-num text-sm font-semibold text-[var(--text-secondary)]">
                    {selectedCountry.incomeTax}%
                  </div>
                </div>
                <div>
                  <span className="text-[var(--text-muted)]">ضريبة السوق</span>
                  <div className="mt-0.5 font-mono-num text-sm font-semibold text-[var(--text-secondary)]">
                    {selectedCountry.marketTax}%
                  </div>
                </div>
              </div>

              {(() => {
                const liveRole = roleMap.get(selectedCountry.id);
                const war = liveRole?.war ?? selectedCountry.roleBreakdown?.war;
                const eco = liveRole?.eco ?? selectedCountry.roleBreakdown?.eco;
                const looter = liveRole?.looter ?? selectedCountry.roleBreakdown?.looter ?? 0;
                const hybrid = liveRole?.hybrid ?? selectedCountry.roleBreakdown?.hybrid ?? 0;
                const under20 = liveRole?.levelingUnder20 ?? selectedCountry.roleBreakdown?.levelingUnder20 ?? 0;
                const sample = liveRole?.scannedCount ?? selectedCountry.roleBreakdown?.sampleSize ?? 0;
                if (sample === 0) return null;
                return (
                  <div className="border-t border-[var(--border-subtle)] pt-4 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[var(--text-secondary)]">توزيع الأدوار المستمر</span>
                      <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
                        عينة {sample}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-2 text-center text-xs">
                      <div className="rounded-md bg-[var(--bg-elevated)] p-2">
                        <span className="block text-[10px] text-[var(--text-muted)]">حربي</span>
                        <span className="font-mono-num font-bold text-rose-700 dark:text-rose-400">{war ?? 0}</span>
                      </div>
                      <div className="rounded-md bg-[var(--bg-elevated)] p-2">
                        <span className="block text-[10px] text-[var(--text-muted)]">ايكو</span>
                        <span className="font-mono-num font-bold text-emerald-700 dark:text-emerald-400">{eco ?? 0}</span>
                      </div>
                      <div className="rounded-md bg-[var(--bg-elevated)] p-2">
                        <span className="block text-[10px] text-[var(--text-muted)]">لوتر/هجين</span>
                        <span className="font-mono-num font-bold text-amber-700 dark:text-amber-400">{looter + hybrid}</span>
                      </div>
                      <div className="rounded-md bg-[var(--bg-elevated)] p-2">
                        <span className="block text-[10px] text-[var(--text-muted)]">دون 20</span>
                        <span className="font-mono-num font-bold text-[var(--text-secondary)]">{under20}</span>
                      </div>
                    </div>
                  </div>
                );
              })()}

              <div className="border-t border-[var(--border-subtle)] pt-4">
                <h3 className="text-xs font-semibold text-[var(--text-secondary)]">
                  الجبهات النشطة لهذه الدولة ({selectedCountryFronts.length})
                </h3>
                {selectedCountryFronts.length === 0 ? (
                  <p className="mt-2 text-xs text-[var(--text-muted)]">
                    لا توجد معركة جارية حالياً مسجلة لهذه الدولة في قائمة المعارك النشطة.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-2 text-xs">
                    {selectedCountryFronts.map((front) => (
                      <li
                        key={front.id}
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5"
                      >
                        <div className="flex items-center justify-between text-[var(--text-primary)] font-medium">
                          <span>
                            {countryCodeToFlag(front.attackerCode)} {front.attackerName}
                          </span>
                          <span className="text-[var(--text-muted)]">ضد</span>
                          <span>
                            {countryCodeToFlag(front.defenderCode)} {front.defenderName}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center justify-between font-mono-num text-[11px] text-[var(--text-muted)]">
                          <span>{formatCompactNumber(front.attackerDamage)}</span>
                          <span>{formatCompactNumber(front.defenderDamage)}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          ) : (
            <p className="text-xs text-[var(--text-muted)]">اختر دولة من الجدول لعرض تفاصيلها.</p>
          )}
        </aside>
      </div>

      {/* P2: Historical Time Machine + 1v1 Country Comparator */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Time Machine */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
                <History className="h-4 w-4 text-[var(--accent-primary)]" />
                <span>آلة الزمن للتحالف والعراق (Time Machine)</span>
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                تتبع تطور دمج العراق وتحالف {allianceName} والرتب والجبهات عبر اللقطات الزمنية المسجلة.
              </p>
            </div>
            {allianceMemberCount !== undefined && (
              <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
                {allianceMemberCount} دولة عضو · {alliesCount ?? 0} حليف
              </span>
            )}
          </div>

          {warHistory && warHistory.timeline.length > 0 ? (
            (() => {
              const safeIdx = Math.min(timeIdx, warHistory.timeline.length - 1);
              const point = warHistory.timeline[safeIdx];
              const prevPoint = safeIdx > 0 ? warHistory.timeline[safeIdx - 1] : null;
              const iraqDelta = prevPoint ? point.iraqWeeklyDamage - prevPoint.iraqWeeklyDamage : 0;
              return (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[var(--text-muted)]">اللقطة المختارة:</span>
                      <span className="font-mono-num font-semibold text-[var(--accent-primary)]">
                        {formatTimeArabic(point.timestamp)} ({safeIdx + 1}/{warHistory.timeline.length})
                      </span>
                    </div>
                    <input
                      type="range"
                      aria-label="اختيار اللقطة الزمنية"
                      min={0}
                      max={Math.max(0, warHistory.timeline.length - 1)}
                      value={safeIdx}
                      onChange={(e) => setTimeIdx(Number(e.target.value))}
                      className="w-full accent-[var(--accent-primary)]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
                    <div className="rounded-lg bg-[var(--bg-elevated)] p-3">
                      <span className="text-[var(--text-muted)]">دمج العراق الأسبوعي</span>
                      <div className="mt-1 font-mono-num text-base font-bold text-[var(--accent-primary)]">
                        {formatCompactNumber(point.iraqWeeklyDamage)}
                      </div>
                      {prevPoint && (
                        <div className={`text-[10px] font-mono-num ${iraqDelta >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                          {iraqDelta >= 0 ? `+${formatCompactNumber(iraqDelta)}` : formatCompactNumber(iraqDelta)} عن اللقطة السابقة
                        </div>
                      )}
                    </div>
                    <div className="rounded-lg bg-[var(--bg-elevated)] p-3">
                      <span className="text-[var(--text-muted)]">ترتيب العراق / التحالف</span>
                      <div className="mt-1 font-mono-num text-base font-bold text-[var(--text-primary)]">
                        #{point.iraqRank} / #{point.allianceRank}
                      </div>
                    </div>
                    <div className="rounded-lg bg-[var(--bg-elevated)] p-3">
                      <span className="text-[var(--text-muted)]">دمج التحالف الأسبوعي</span>
                      <div className="mt-1 font-mono-num text-base font-bold text-[var(--text-primary)]">
                        {formatCompactNumber(point.allianceWeeklyDamage)}
                      </div>
                    </div>
                    <div className="rounded-lg bg-[var(--bg-elevated)] p-3">
                      <span className="text-[var(--text-muted)]">الجبهات النشطة</span>
                      <div className="mt-1 font-mono-num text-sm font-bold text-amber-700 dark:text-amber-400">
                        {point.activeWarsCount}
                      </div>
                    </div>
                    <div className="rounded-lg bg-[var(--bg-elevated)] p-3">
                      <span className="text-[var(--text-muted)]">حربيون / ايكو التحالف</span>
                      <div className="mt-1 font-mono-num text-sm font-bold text-[var(--text-primary)]">
                        {point.coalitionWarCount} / {point.coalitionEcoCount}
                      </div>
                    </div>
                    <div className="rounded-lg bg-[var(--bg-elevated)] p-3">
                      <span className="text-[var(--text-muted)]">إجمالي الممسوحين</span>
                      <div className="mt-1 font-mono-num text-sm font-bold text-[var(--text-secondary)]">
                        {formatExactNumber(point.scannedCoalitionCitizens)}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()
          ) : (
            <p className="text-xs text-[var(--text-muted)]">جارٍ تحميل السجل الزمني للتواريخ...</p>
          )}
        </div>

        {/* 1v1 Country Comparator */}
        {(() => {
          const countryA = countries.find((c) => c.id === compareAId) ?? iraqCountry;
          const countryB = countries.find((c) => c.id === compareBId) ?? defaultCompareB;
          const roleA = countryA ? roleMap.get(countryA.id) : undefined;
          const roleB = countryB ? roleMap.get(countryB.id) : undefined;

          const rows = countryA && countryB
            ? [
                {
                  label: 'الترتيب الأسبوعي',
                  a: `#${countryA.weeklyRank}`,
                  b: `#${countryB.weeklyRank}`,
                  aWins: countryA.weeklyRank < countryB.weeklyRank,
                },
                {
                  label: 'الدمج اليومي التقديري',
                  a: formatCompactNumber(countryA.estimatedDailyDamage),
                  b: formatCompactNumber(countryB.estimatedDailyDamage),
                  aWins: countryA.estimatedDailyDamage >= countryB.estimatedDailyDamage,
                },
                {
                  label: 'الدمج الأسبوعي',
                  a: formatCompactNumber(countryA.weeklyDamage),
                  b: formatCompactNumber(countryB.weeklyDamage),
                  aWins: countryA.weeklyDamage >= countryB.weeklyDamage,
                },
                {
                  label: 'التوتل الكلي',
                  a: formatCompactNumber(countryA.totalDamage),
                  b: formatCompactNumber(countryB.totalDamage),
                  aWins: countryA.totalDamage >= countryB.totalDamage,
                },
                {
                  label: 'دمج المواطن الأسبوعي',
                  a: formatCompactNumber(countryA.weeklyDamagePerCitizen),
                  b: formatCompactNumber(countryB.weeklyDamagePerCitizen),
                  aWins: countryA.weeklyDamagePerCitizen >= countryB.weeklyDamagePerCitizen,
                },
                {
                  label: 'السكان النشطون',
                  a: formatExactNumber(countryA.activePopulation),
                  b: formatExactNumber(countryB.activePopulation),
                  aWins: countryA.activePopulation >= countryB.activePopulation,
                },
                {
                  label: 'حربي / ايكو (المفحوصون)',
                  a: `${roleA?.war ?? countryA.roleBreakdown?.war ?? 0} / ${roleA?.eco ?? countryA.roleBreakdown?.eco ?? 0}`,
                  b: `${roleB?.war ?? countryB.roleBreakdown?.war ?? 0} / ${roleB?.eco ?? countryB.roleBreakdown?.eco ?? 0}`,
                  aWins: (roleA?.war ?? 0) >= (roleB?.war ?? 0),
                },
                {
                  label: 'ضريبة الدخل / السوق',
                  a: `${countryA.incomeTax}% / ${countryA.marketTax}%`,
                  b: `${countryB.incomeTax}% / ${countryB.marketTax}%`,
                  aWins: countryA.incomeTax <= countryB.incomeTax,
                },
              ]
            : [];

          return (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
              <div className="border-b border-[var(--border-subtle)] pb-3">
                <h2 className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
                  <ArrowLeftRight className="h-4 w-4 text-[var(--accent-primary)]" />
                  <span>مقارن الدول المباشر (1 ضد 1)</span>
                </h2>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                  مقارنة شاملة للقوة النارية، النشاط السكاني، الضرائب، ونسبة الحربيين ضد أي دولة أخرى.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <select
                  aria-label="الدولة الأولى"
                  value={countryA?.id ?? ''}
                  onChange={(e) => setCompareAId(e.target.value)}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
                >
                  {countries.map((c) => (
                    <option key={c.id} value={c.id}>
                      {countryCodeToFlag(c.code)} {c.nameAr}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="الدولة الثانية"
                  value={countryB?.id ?? ''}
                  onChange={(e) => setCompareBId(e.target.value)}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
                >
                  {countries.map((c) => (
                    <option key={c.id} value={c.id}>
                      {countryCodeToFlag(c.code)} {c.nameAr}
                    </option>
                  ))}
                </select>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                    <tr>
                      <th className="py-2 font-medium">المؤشر</th>
                      <th className="py-2 font-medium text-[var(--text-primary)]">
                        {countryA ? `${countryCodeToFlag(countryA.code)} ${countryA.nameAr}` : 'أ'}
                      </th>
                      <th className="py-2 font-medium text-[var(--text-primary)]">
                        {countryB ? `${countryCodeToFlag(countryB.code)} ${countryB.nameAr}` : 'ب'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {rows.map((r) => (
                      <tr key={r.label}>
                        <td className="py-2 text-[var(--text-muted)]">{r.label}</td>
                        <td className={`py-2 font-mono-num font-semibold ${r.aWins ? 'text-emerald-700 dark:text-emerald-400' : 'text-[var(--text-secondary)]'}`}>
                          {r.a}
                        </td>
                        <td className={`py-2 font-mono-num font-semibold ${!r.aWins ? 'text-emerald-700 dark:text-emerald-400' : 'text-[var(--text-secondary)]'}`}>
                          {r.b}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })()}
      </section>

      {/* P2: Coalition Strategic Resources Risk Simulator */}
      {allianceStrategicResources.length > 0 && (
        <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
                <Layers className="h-4 w-4 text-[var(--accent-primary)]" />
                <span>محاكي مخاطر الموارد الاستراتيجية لتحالف {allianceName}</span>
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                اختبر أثر خسارة أو اكتساب أقاليم على مستويات مكافآت الموارد الاستراتيجية للتحالف.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[var(--text-muted)]">محاكاة تغير الأقاليم:</span>
              {[-2, -1, 0, 1, 2].map((delta) => (
                <button
                  key={delta}
                  type="button"
                  onClick={() => setRegionDelta(delta)}
                  className={`rounded-md px-2.5 py-1 font-mono-num font-semibold ${
                    regionDelta === delta
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-fg)]'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                  }`}
                >
                  {delta > 0 ? `+${delta}` : delta}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {allianceStrategicResources.map((res) => {
              const simCount = Math.max(0, res.count + regionDelta);
              const stepSize = Math.max(1, Math.round(res.nextTierTarget / Math.max(1, res.activeTiers + 1)));
              const simTiers = Math.floor(simCount / stepSize);
              const tierDiff = simTiers - res.activeTiers;
              return (
                <div
                  key={res.key}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between font-bold text-[var(--text-primary)]">
                    <span>{res.labelAr}</span>
                    <span className="font-mono-num text-[var(--accent-primary)]">{res.bonusLabelAr}</span>
                  </div>
                  <div className="flex items-center justify-between text-[var(--text-secondary)] font-mono-num">
                    <span>الحالي: {res.count} ({res.activeTiers} مستوى)</span>
                    <span>المحاكى: {simCount}</span>
                  </div>
                  {tierDiff !== 0 ? (
                    <div
                      className={`text-[11px] font-semibold ${
                        tierDiff > 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      {tierDiff > 0 ? `يرفع +${tierDiff} مستوى إضافي` : `تحذير: يخسر ${Math.abs(tierDiff)} مستوى مكافأة`}
                    </div>
                  ) : (
                    <div className="text-[11px] text-[var(--text-muted)]">
                      الهدف التالي: {res.nextTierTarget} إقليم
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
