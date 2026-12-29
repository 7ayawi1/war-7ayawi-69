import { ArrowLeft, RefreshCw, Search, Shield, Sliders, Sparkles, TrendingUp, Users } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  AiAdvisorMode,
  MuLeagueEntry,
  MuLeagueTier,
  MuLeaguesPayload,
} from '../types/warera';
import { calculateMuUpgradePlan } from '../lib/communityToolsMath';
import { getTierDisplayAr, ORDERED_LEAGUE_TIERS } from '../lib/muLeagues';
import { countryCodeToFlag, formatCompactNumber, formatExactNumber, formatTimeArabic } from '../lib/formatters';

interface MuLeaguesSectionProps {
  onOpenAiAdvisor: (mode: AiAdvisorMode, presetQuestion?: string) => void;
  onInspectMuMembers?: (muId: string) => void;
}

type CountryFilter = 'iq' | 'lb' | 'om' | 'sa' | 'dimeo' | 'all';

const COUNTRY_TABS: Array<{ id: CountryFilter; label: string }> = [
  { id: 'iq', label: 'العراق' },
  { id: 'lb', label: 'لبنان (United)' },
  { id: 'om', label: 'عُمان (DiMeo)' },
  { id: 'sa', label: 'السعودية' },
  { id: 'dimeo', label: 'ديمو (DiMeo)' },
  { id: 'all', label: 'الكل' },
];

const TIER_STYLES: Record<MuLeagueTier, string> = {
  master: 'text-purple-700 dark:text-purple-300 border-purple-500/40 bg-purple-500/10',
  diamond: 'text-sky-700 dark:text-sky-300 border-sky-500/40 bg-sky-500/10',
  platinum: 'text-emerald-700 dark:text-emerald-300 border-emerald-500/40 bg-emerald-500/10',
  gold: 'text-amber-700 dark:text-amber-300 border-amber-500/40 bg-amber-500/10',
  silver: 'text-slate-700 dark:text-slate-300 border-slate-500/40 bg-slate-500/10',
  bronze: 'text-orange-700 dark:text-orange-300 border-orange-500/40 bg-orange-500/10',
  unranked: 'text-[var(--text-muted)] border-[var(--border-subtle)] bg-[var(--bg-elevated)]',
};

const TIER_BAR_COLOR: Record<MuLeagueTier, string> = {
  master: 'bg-purple-500',
  diamond: 'bg-sky-500',
  platinum: 'bg-emerald-500',
  gold: 'bg-amber-500',
  silver: 'bg-slate-400',
  bronze: 'bg-orange-500',
  unranked: 'bg-slate-500',
};

export function MuLeaguesSection({ onOpenAiAdvisor, onInspectMuMembers }: MuLeaguesSectionProps) {
  const [payload, setPayload] = useState<MuLeaguesPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [countryFilter, setCountryFilter] = useState<CountryFilter>('iq');
  const [tierFilter, setTierFilter] = useState<MuLeagueTier | 'all'>('all');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'weekly' | 'total' | 'avg' | 'progress' | 'slots'>('weekly');
  const [selectedUnitId, setSelectedUnitId] = useState<string>('');
  const [targetHqLevel, setTargetHqLevel] = useState<number>(6);
  const [targetDormLevel, setTargetDormLevel] = useState<number>(7);

  const fetchLeagues = useCallback(async (force = false) => {
    if (force) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const url = force ? '/api/warera/mu-leagues?refresh=1' : '/api/warera/mu-leagues';
      const res = await fetch(url);
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'تعذر تحميل دوري الوحدات العسكرية.');
      } else {
        setPayload(json as MuLeaguesPayload);
      }
    } catch {
      setError('حدث خطأ في الاتصال بالخادم أثناء جلب دوري الوحدات العسكرية.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetchLeagues(false);
  }, [fetchLeagues]);

  const filteredUnits = useMemo(() => {
    if (!payload) return [];
    const q = search.trim().toLowerCase();
    return payload.units
      .filter((u) => {
        if (countryFilter === 'dimeo') return u.isDiMeo || /dimeo/i.test(u.name);
        if (countryFilter !== 'all') return u.countryCode === countryFilter;
        return true;
      })
      .filter((u) => (tierFilter === 'all' ? true : u.tier === tierFilter))
      .filter((u) => (q ? u.name.toLowerCase().includes(q) || u.countryName.includes(q) : true))
      .sort((a, b) => {
        if (sortBy === 'total') return b.totalDamage - a.totalDamage;
        if (sortBy === 'avg') return b.avgDamagePerMember - a.avgDamagePerMember;
        if (sortBy === 'progress') return b.progressToNextTierPct - a.progressToNextTierPct;
        if (sortBy === 'slots') return b.openSlots - a.openSlots;
        return b.weeklyDamage - a.weeklyDamage;
      });
  }, [payload, countryFilter, tierFilter, search, sortBy]);

  const activeStats = useMemo(() => {
    return {
      count: filteredUnits.length,
      members: filteredUnits.reduce((s, u) => s + u.memberCount, 0),
      openSlots: filteredUnits.reduce((s, u) => s + u.openSlots, 0),
      weeklyDamage: filteredUnits.reduce((s, u) => s + u.weeklyDamage, 0),
      totalDamage: filteredUnits.reduce((s, u) => s + u.totalDamage, 0),
    };
  }, [filteredUnits]);

  const relevantRecommendations = useMemo(() => {
    if (!payload) return [];
    if (countryFilter === 'all' || countryFilter === 'dimeo') return payload.recommendations;
    const matched = payload.recommendations.filter(
      (r) => r.toCountryCode === countryFilter || r.fromCountryCode === countryFilter
    );
    return matched.length > 0 ? matched : payload.recommendations;
  }, [payload, countryFilter]);

  const getRankLabel = (u: MuLeagueEntry, idx: number) =>
    u.globalRank > 0 ? `#${u.globalRank}` : `${idx + 1}`;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[var(--text-primary)]">
            دوري الوحدات العسكرية وخطة النقل والترقية
          </h1>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            متابعة تصنيف الوحدات العراقية والإقليمية (بما فيها United Iraqi Force بلبنان، DiMeo بعُمان، والسعودية) مع ترشيح نقل اللاعبين لرفع التصنيف للدوري الأعلى.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onOpenAiAdvisor(
                'muLeague',
                'حلل ترتيب الوحدات العراقية وUnited Iraqi Force وDiMeo واقترح أفضل خطة نقل لاعبين لرفع التصنيف هذا الأسبوع.'
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-primary)] bg-[var(--accent-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-primary)] hover:opacity-90 whitespace-nowrap"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>تحليل الخطة بالذكاء الاصطناعي</span>
          </button>
          <button
            type="button"
            onClick={() => void fetchLeagues(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{refreshing ? 'جارٍ التحديث...' : 'تحديث الدوري'}</span>
          </button>
        </div>
      </div>

      {payload && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5 text-xs text-[var(--text-muted)]">
          <div>
            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
              {payload.sourceMode === 'live' ? 'مباشر من WarEra API' : 'بيانات مخزنة مؤقتاً'}
            </span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{payload.sourceNoteAr}</span>
          </div>
          <span className="font-mono-num whitespace-nowrap">آخر تحديث: {formatTimeArabic(payload.fetchedAt)}</span>
        </div>
      )}

      {loading && !payload ? (
        <div className="space-y-4" aria-busy="true">
          <div className="h-24 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] animate-pulse" />
          <div className="h-72 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] animate-pulse" />
        </div>
      ) : error && !payload ? (
        <div className="rounded-xl border border-rose-500/40 bg-[var(--bg-surface)] p-8 text-center">
          <p className="text-sm text-rose-700 dark:text-rose-400">{error}</p>
          <button
            type="button"
            onClick={() => void fetchLeagues(true)}
            className="mt-4 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)]"
          >
            إعادة المحاولة
          </button>
        </div>
      ) : payload ? (
        <>
          {/* Live League Thresholds Strip (SpyWarEra style) */}
          <section
            aria-label="عتبات تصنيف الدوري الأسبوعية"
            className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
          >
            {[...ORDERED_LEAGUE_TIERS].reverse().map((tier) => {
              const threshold = payload.tierThresholds[tier as keyof typeof payload.tierThresholds];
              const active = tierFilter === tier;
              const count = payload.units.filter((u) => {
                if (countryFilter === 'dimeo') return (u.isDiMeo || /dimeo/i.test(u.name)) && u.tier === tier;
                if (countryFilter !== 'all') return u.countryCode === countryFilter && u.tier === tier;
                return u.tier === tier;
              }).length;
              return (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setTierFilter(active ? 'all' : tier)}
                  className={`rounded-xl border p-3 text-right transition-colors ${
                    active
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)]/60'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[var(--text-primary)]">{getTierDisplayAr(tier).split(' ')[0]}</span>
                    <span className="font-mono-num text-[var(--text-muted)]">{count}</span>
                  </div>
                  <div className="mt-1.5 font-mono-num text-sm font-bold text-[var(--accent-primary)]">
                    {formatCompactNumber(threshold)}+
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">الحد الأسبوعي</div>
                </button>
              );
            })}
          </section>

          {/* Country Filter & Search Bar */}
          <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1">
                {COUNTRY_TABS.map((tab) => {
                  const count =
                    tab.id === 'dimeo'
                      ? payload.units.filter((u) => u.isDiMeo || /dimeo/i.test(u.name)).length
                      : payload.summaryByCountry[tab.id]?.count ?? 0;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setCountryFilter(tab.id)}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                        countryFilter === tab.id
                          ? 'bg-[var(--accent-primary)] text-[var(--accent-fg)] font-semibold'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {tab.label} ({count})
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  aria-label="ابحث عن وحدة عسكرية"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="ابحث باسم الوحدة..."
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
                <select
                  aria-label="ترتيب الوحدات"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-primary)]"
                >
                  <option value="weekly">ترتيب: الدمج الأسبوعي</option>
                  <option value="total">ترتيب: الدمج الكلي</option>
                  <option value="avg">ترتيب: متوسط العضو</option>
                  <option value="progress">ترتيب: الأقرب للترقية</option>
                  <option value="slots">ترتيب: المقاعد الشاغرة</option>
                </select>
              </div>
            </div>

            {/* Active Filter Summary KPIs */}
            <div className="grid grid-cols-2 gap-4 border-t border-[var(--border-subtle)] pt-3 sm:grid-cols-4 text-xs">
              <div>
                <span className="text-[var(--text-muted)]">عدد الوحدات المعروضة</span>
                <div className="mt-0.5 font-mono-num text-lg font-bold text-[var(--text-primary)]">
                  {activeStats.count}
                </div>
              </div>
              <div>
                <span className="text-[var(--text-muted)]">الأعضاء / المقاعد الشاغرة</span>
                <div className="mt-0.5 font-mono-num text-lg font-bold text-[var(--text-primary)]">
                  {activeStats.members}{' '}
                  <span className="text-xs font-normal text-emerald-700 dark:text-emerald-400">
                    (+{activeStats.openSlots} شاغر)
                  </span>
                </div>
              </div>
              <div>
                <span className="text-[var(--text-muted)]">مجموع الدمج الأسبوعي</span>
                <div className="mt-0.5 font-mono-num text-lg font-bold text-[var(--accent-primary)]">
                  {formatCompactNumber(activeStats.weeklyDamage)}
                </div>
              </div>
              <div>
                <span className="text-[var(--text-muted)]">إجمالي الدمج الكلي</span>
                <div className="mt-0.5 font-mono-num text-lg font-bold text-[var(--text-secondary)]">
                  {formatCompactNumber(activeStats.totalDamage)}
                </div>
              </div>
            </div>
          </section>

          {/* Promotion & Transfer Recommender Panel */}
          <section
            aria-labelledby="transfer-plan-heading"
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
              <div>
                <h2 id="transfer-plan-heading" className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
                  <TrendingUp className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                  <span>خطة رفع التصنيف والترشيح: نقل من ← إلى الأفضل</span>
                </h2>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                  تحليل رياضي حي يحدد الوحدات الأقرب للترقية والمقاعد الشاغرة وميزة مستوى المقر (HQ) لاقتراح نقل لاعبين نشطين لرفع الدوري.
                </p>
              </div>
            </div>

            {relevantRecommendations.length === 0 ? (
              <p className="py-4 text-xs text-[var(--text-muted)]">
                لا توجد حالياً فرص نقل أو ترقية متاحة ضمن الفلتر الحالي (جرّب التبديل إلى تبويب "الكل").
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {relevantRecommendations.slice(0, 6).map((rec) => (
                  <div
                    key={rec.id}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-2.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
                        <span>
                          {countryCodeToFlag(rec.fromCountryCode)} {rec.fromMuName}
                        </span>
                        <ArrowLeft className="h-3.5 w-3.5 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
                        <span className="text-[var(--accent-primary)]">
                          {countryCodeToFlag(rec.toCountryCode)} {rec.toMuName}
                        </span>
                      </div>
                      <span
                        className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${
                          rec.willPromote
                            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                            : 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {rec.willPromote ? 'ترقية فورية' : 'تقليص الفجوة'}
                      </span>
                    </div>

                    <p className="text-[var(--text-secondary)] leading-relaxed">{rec.reasonAr}</p>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2 font-mono-num text-[11px] text-[var(--text-muted)]">
                      <span>اللاعبون المقترحون: {rec.suggestedPlayers}</span>
                      <span className="text-emerald-700 dark:text-emerald-400">
                        +{formatCompactNumber(rec.estimatedAddedWeeklyDamage)} دمج أسبوعي متوقع
                      </span>
                      <span>
                        {rec.toTier} ← {rec.targetNextTier ?? '—'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* MU League Standings Table */}
          <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                جدول ترتيب الوحدات العسكرية ({filteredUnits.length})
              </h2>
              {tierFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setTierFilter('all')}
                  className="text-xs text-[var(--accent-primary)] underline underline-offset-2"
                >
                  عرض كل الدوريات
                </button>
              )}
            </div>

            {filteredUnits.length === 0 ? (
              <div className="py-10 text-center text-sm text-[var(--text-muted)]">
                {countryFilter === 'sa'
                  ? 'لم يتم العثور على وحدات سعودية ضمن العينة الحالية من البحث الحي. جرّب البحث عن اسم وحدة محدد أو عرض تبويب "الكل".'
                  : 'لا توجد وحدات مطابقة للفلتر الحالي.'}
              </div>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                    <tr>
                      <th className="py-2.5 px-2 font-medium"># عالمي</th>
                      <th className="py-2.5 px-3 font-medium">الوحدة العسكرية</th>
                      <th className="py-2.5 px-2 font-medium">الدوري</th>
                      <th className="py-2.5 px-2 font-medium">التقدم نحو الأعلى</th>
                      <th className="py-2.5 px-2 font-medium">الأعضاء / السعة</th>
                      <th className="py-2.5 px-2 font-medium">المقر (HQ)</th>
                      <th className="py-2.5 px-2 font-medium">الدمج الأسبوعي</th>
                      <th className="py-2.5 px-2 font-medium">متوسط العضو</th>
                      {onInspectMuMembers && <th className="py-2.5 px-2 font-medium">مسح (50)</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {filteredUnits.map((u, idx) => (
                      <tr key={u.id} className="hover:bg-[var(--bg-elevated)]">
                        <td className="py-3 px-2 font-mono-num font-semibold text-[var(--text-muted)]">
                          {getRankLabel(u, idx)}
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-bold text-[var(--text-primary)]">{u.name}</span>
                            {u.isStateArmy && (
                              <span className="inline-flex items-center gap-1 rounded border border-sky-500/40 bg-sky-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-sky-700 dark:text-sky-300">
                                <Shield className="h-2.5 w-2.5" aria-hidden="true" />
                                جيش دولة
                              </span>
                            )}
                            {u.isDiMeo && (
                              <span className="rounded border border-amber-500/40 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                                DiMeo
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                            {countryCodeToFlag(u.countryCode)} {u.countryName} · {u.commandersCount} قائد · الكلي:{' '}
                            <span className="font-mono-num">{formatCompactNumber(u.totalDamage)}</span>
                          </div>
                        </td>
                        <td className="py-3 px-2">
                          <span
                            className={`inline-block rounded border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${TIER_STYLES[u.tier]}`}
                          >
                            {getTierDisplayAr(u.tier).split(' ')[0]}
                          </span>
                        </td>
                        <td className="py-3 px-2 min-w-[140px]">
                          {u.nextTier ? (
                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-[11px] font-mono-num">
                                <span className="text-[var(--text-secondary)]">
                                  {u.progressToNextTierPct}% ← {getTierDisplayAr(u.nextTier).split(' ')[0]}
                                </span>
                                <span className="text-[var(--text-muted)]">
                                  -{formatCompactNumber(u.gapToNextTier)}
                                </span>
                              </div>
                              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                                <div
                                  className={`h-full rounded-full ${TIER_BAR_COLOR[u.tier]}`}
                                  style={{ width: `${Math.min(100, u.progressToNextTierPct)}%` }}
                                />
                              </div>
                            </div>
                          ) : (
                            <span className="text-[11px] font-semibold text-purple-700 dark:text-purple-300">
                              القمة (Master)
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-2 font-mono-num text-[var(--text-secondary)] whitespace-nowrap">
                          <span className="inline-flex items-center gap-1">
                            <Users className="h-3 w-3 text-[var(--text-muted)]" aria-hidden="true" />
                            {u.memberCount}/{u.maxMembers}
                          </span>
                          {u.openSlots > 0 && (
                            <div className="text-[10px] text-emerald-700 dark:text-emerald-400">
                              {u.openSlots} شاغر (نوم Lv.{u.dormLevel})
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-2 font-mono-num text-[var(--text-secondary)] whitespace-nowrap">
                          Lv.{u.hqLevel}{' '}
                          <span className="text-emerald-700 dark:text-emerald-400">+{u.hqBonusPercent}%</span>
                        </td>
                        <td className="py-3 px-2 font-mono-num font-bold text-[var(--accent-primary)] whitespace-nowrap">
                          {formatExactNumber(u.weeklyDamage)}
                        </td>
                        <td className="py-3 px-2 font-mono-num text-[var(--text-secondary)] whitespace-nowrap">
                          {formatCompactNumber(u.avgDamagePerMember)}
                        </td>
                        {onInspectMuMembers && (
                          <td className="py-3 px-2 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => onInspectMuMembers(u.id)}
                              className="inline-flex items-center gap-1 rounded-md border border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] px-2 py-1 text-[11px] font-semibold text-[var(--accent-primary)] hover:opacity-90"
                            >
                              <Search className="h-3 w-3" />
                              <span>فحص الأعضاء</span>
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* HQ & Dorm Upgrade ROI Calculator */}
          {filteredUnits.length > 0 && (() => {
            const simUnit = filteredUnits.find((u) => u.id === selectedUnitId) ?? filteredUnits[0];
            const nextThreshold = simUnit.nextTier
              ? payload.tierThresholds[simUnit.nextTier as keyof typeof payload.tierThresholds] ?? simUnit.weeklyDamage + simUnit.gapToNextTier
              : simUnit.weeklyDamage;
            const effectiveTargetHq = Math.max(simUnit.hqLevel, targetHqLevel);
            const effectiveTargetDorm = Math.max(simUnit.dormLevel, targetDormLevel);
            const upgradePlan = calculateMuUpgradePlan({
              memberCount: simUnit.memberCount,
              avgWeeklyDamagePerMember: simUnit.avgDamagePerMember || Math.round(simUnit.weeklyDamage / Math.max(1, simUnit.memberCount)),
              currentHqLevel: simUnit.hqLevel,
              targetHqLevel: effectiveTargetHq,
              currentDormLevel: simUnit.dormLevel,
              targetDormLevel: effectiveTargetDorm,
              targetTierThreshold: nextThreshold,
              currentUnitWeeklyDamage: simUnit.weeklyDamage,
            });
            return (
              <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
                  <div>
                    <h2 className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
                      <Sliders className="h-4 w-4 text-[var(--accent-primary)]" />
                      <span>حاسبة جدوى ترقية المقر (HQ) والمهاجع (Dorm Upgrade ROI)</span>
                    </h2>
                    <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                      احسب أثر رفع مستوى المقر (+5% ضرر لكل مستوى) وتوسعة المهاجع (+4 مقاعد) للوصول إلى الدوري الأعلى.
                    </p>
                  </div>
                  <select
                    aria-label="اختيار الوحدة للمحاكاة"
                    value={simUnit.id}
                    onChange={(e) => {
                      const next = filteredUnits.find((u) => u.id === e.target.value);
                      setSelectedUnitId(e.target.value);
                      if (next) {
                        setTargetHqLevel(next.hqLevel + 1);
                        setTargetDormLevel(next.dormLevel + 1);
                      }
                    }}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-primary)]"
                  >
                    {filteredUnits.slice(0, 25).map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} (HQ {u.hqLevel} · {u.memberCount}/{u.maxMembers})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
                  <label className="space-y-1">
                    <span className="text-[var(--text-muted)]">
                      مستوى المقر المستهدف (الحالي Lv.{simUnit.hqLevel} ← Lv.{effectiveTargetHq})
                    </span>
                    <input
                      type="range"
                      min={simUnit.hqLevel}
                      max={15}
                      value={effectiveTargetHq}
                      onChange={(e) => setTargetHqLevel(Number(e.target.value))}
                      className="w-full accent-[var(--accent-primary)]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[var(--text-muted)]">
                      مستوى المهجع المستهدف (الحالي Lv.{simUnit.dormLevel} ← Lv.{effectiveTargetDorm})
                    </span>
                    <input
                      type="range"
                      min={simUnit.dormLevel}
                      max={15}
                      value={effectiveTargetDorm}
                      onChange={(e) => setTargetDormLevel(Number(e.target.value))}
                      className="w-full accent-[var(--accent-primary)]"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3 rounded-lg bg-[var(--bg-elevated)] p-4 text-xs sm:grid-cols-4">
                  <div>
                    <span className="text-[var(--text-muted)]">مقاعد إضافية</span>
                    <div className="mt-1 font-mono-num text-base font-bold text-emerald-700 dark:text-emerald-400">
                      +{upgradePlan.extraSlots} مقعد ({upgradePlan.targetMaxMembers} إجمالي)
                    </div>
                  </div>
                  <div>
                    <span className="text-[var(--text-muted)]">زيادة علاوة المقر</span>
                    <div className="mt-1 font-mono-num text-base font-bold text-[var(--accent-primary)]">
                      +{upgradePlan.hqGainPercent}%
                    </div>
                  </div>
                  <div>
                    <span className="text-[var(--text-muted)]">الدمج بعد التطوير والتعبئة</span>
                    <div className="mt-1 font-mono-num text-base font-bold text-[var(--text-primary)]">
                      {formatCompactNumber(upgradePlan.projectedWeeklyDamageWithFullDorm)}
                    </div>
                  </div>
                  <div>
                    <span className="text-[var(--text-muted)]">الوصول للدوري الأعلى</span>
                    <div className={`mt-1 font-bold ${upgradePlan.willReachTargetTier ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
                      {upgradePlan.willReachTargetTier
                        ? 'يرقي الوحدة للدوري التالي!'
                        : `يتطلب ${upgradePlan.playersNeededToPromote} لاعب نشط`}
                    </div>
                  </div>
                </div>
              </section>
            );
          })()}
        </>
      ) : null}
    </div>
  );
}
