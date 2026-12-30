import { useMemo, useState } from 'react';
import { Database, Filter, Search, Swords, TrendingUp } from 'lucide-react';
import type { CitizenSnapshot, CountrySummary, CustomRoleRule, MuSummary, PlaystyleMode } from '../types/warera';
import { calculateApiRateBudget } from '../lib/communityToolsMath';
import { getPlaystyleLabelAr, getTierLabelAr } from '../lib/countryNamesAr';
import { countryCodeToFlag, formatCompactNumber } from '../lib/formatters';
import { evaluatePlayerTitles } from '../lib/playerTitles';
import { EntityAvatar } from './EntityAvatar';

interface RankingsSectionProps {
  topWeeklyCitizens: CitizenSnapshot[];
  topTotalCitizens: CitizenSnapshot[];
  topWealthCitizens?: CitizenSnapshot[];
  topWeeklyMus: MuSummary[];
  topTotalMus: MuSummary[];
  topWealthMus?: MuSummary[];
  countries: CountrySummary[];
  customRoles?: CustomRoleRule[];
  onOpenBuilderForCitizen: (citizen: CitizenSnapshot) => void;
  onInspectCitizen?: (citizen: CitizenSnapshot) => void;
  onInspectMu?: (mu: MuSummary) => void;
  onOpenDuel?: () => void;
}

type RankingBoard =
  | 'citizensWeekly'
  | 'citizensTotal'
  | 'citizensWealth'
  | 'musWeekly'
  | 'musTotal'
  | 'musWealth'
  | 'countriesWeekly';

type GrowthWindow = '7' | '30' | '90';
type PillFilter = 'all' | 'pilled' | 'notPilled' | 'debuffed' | 'ready';

const GROWTH_MULT: Record<GrowthWindow, number> = {
  '7': 0.08,
  '30': 0.31,
  '90': 0.78,
};

function formatLastActiveAr(iso?: string): string {
  if (!iso) return '—';
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return '—';
  const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (diffMin < 2) return 'الآن';
  if (diffMin < 60) return `منذ ${diffMin} د`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `منذ ${diffHr} س`;
  const diffDays = Math.floor(diffHr / 24);
  return `منذ ${diffDays} ي`;
}

export function RankingsSection({
  topWeeklyCitizens,
  topTotalCitizens,
  topWealthCitizens = [],
  topWeeklyMus,
  topTotalMus,
  topWealthMus = [],
  countries,
  customRoles = [],
  onOpenBuilderForCitizen,
  onInspectCitizen,
  onInspectMu,
  onOpenDuel,
}: RankingsSectionProps) {
  const [board, setBoard] = useState<RankingBoard>('citizensWeekly');
  const [coalitionOnly, setCoalitionOnly] = useState(false);
  const [growthWindow, setGrowthWindow] = useState<GrowthWindow>('7');

  // Rich Citizen Filters: Search, Country, Sort, Role/Playstyle, Pill/Debuff status, Min Level
  const [citizenSearch, setCitizenSearch] = useState('');
  const [countryFilter, setCountryFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'metric' | 'country' | 'level' | 'wealth' | 'lastActive'>('metric');
  const [roleFilter, setRoleFilter] = useState<'all' | PlaystyleMode>('all');
  const [pillFilter, setPillFilter] = useState<PillFilter>('all');
  const [minLevel, setMinLevel] = useState<string>('');

  const [apiUsers, setApiUsers] = useState(100);
  const [apiMus, setApiMus] = useState(35);
  const [apiRefreshSec, setApiRefreshSec] = useState(180);
  const rateBudget = useMemo(
    () => calculateApiRateBudget(apiUsers, apiMus, apiRefreshSec, 500),
    [apiUsers, apiMus, apiRefreshSec]
  );

  const coalitionIds = useMemo(
    () => new Set(countries.filter((c) => c.isIraq || c.isInIraqAlliance || c.isIraqAlly).map((c) => c.id)),
    [countries]
  );

  const availableCountries = useMemo(() => {
    const counts = new Map<string, { id: string; code: string; nameAr: string; count: number; isIraq: boolean; isCoalition: boolean }>();
    const countryMeta = new Map(countries.map((c) => [c.id, c]));

    const addCount = (id: string, code: string, nameAr: string) => {
      if (!id && !nameAr) return;
      const key = id || nameAr;
      const meta = countryMeta.get(id);
      const prev = counts.get(key);
      if (prev) {
        prev.count += 1;
      } else {
        counts.set(key, {
          id: key,
          code: meta?.code || code || 'xx',
          nameAr: meta?.nameAr || nameAr || 'غير معروف',
          count: 1,
          isIraq: Boolean(meta?.isIraq || code === 'iq'),
          isCoalition: Boolean(meta?.isInIraqAlliance || meta?.isIraqAlly),
        });
      }
    };

    if (board === 'musWeekly' || board === 'musTotal' || board === 'musWealth') {
      const list = board === 'musWeekly' ? topWeeklyMus : board === 'musTotal' ? topTotalMus : topWealthMus;
      for (const m of list) addCount(m.countryId, m.countryCode, m.countryName);
    } else if (board === 'countriesWeekly') {
      for (const c of countries) addCount(c.id, c.code, c.nameAr);
    } else {
      const list =
        board === 'citizensWeekly'
          ? topWeeklyCitizens
          : board === 'citizensTotal'
            ? topTotalCitizens
            : topWealthCitizens.length > 0
              ? topWealthCitizens
              : topWeeklyCitizens;
      for (const c of list) addCount(c.countryId, c.countryCode, c.countryName);
    }

    return Array.from(counts.values()).sort((a, b) => {
      if (a.isIraq !== b.isIraq) return a.isIraq ? -1 : 1;
      if (a.isCoalition !== b.isCoalition) return a.isCoalition ? -1 : 1;
      if (b.count !== a.count) return b.count - a.count;
      return a.nameAr.localeCompare(b.nameAr, 'ar');
    });
  }, [board, countries, topWeeklyCitizens, topTotalCitizens, topWealthCitizens, topWeeklyMus, topTotalMus, topWealthMus]);

  const filterCitizens = (list: CitizenSnapshot[]) => {
    const q = citizenSearch.trim().toLowerCase();
    const minLv = minLevel !== '' ? Number(minLevel) : 0;
    const filtered = list.filter((c) => {
      if (coalitionOnly && !coalitionIds.has(c.countryId)) return false;
      if (countryFilter !== 'all' && c.countryId !== countryFilter && c.countryName !== countryFilter) return false;
      if (roleFilter !== 'all' && c.playstyle !== roleFilter) return false;
      if (pillFilter === 'pilled' && !c.isPilled) return false;
      if (pillFilter === 'notPilled' && c.isPilled) return false;
      if (pillFilter === 'debuffed' && !c.hasDebuff) return false;
      if (pillFilter === 'ready' && !c.isPillReady) return false;
      if (minLv > 0 && c.level < minLv) return false;
      if (q) {
        const match =
          c.username.toLowerCase().includes(q) ||
          (c.muName || '').toLowerCase().includes(q) ||
          c.countryName.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });

    if (sortBy === 'country') {
      return [...filtered].sort((a, b) => a.countryName.localeCompare(b.countryName, 'ar') || b.weeklyDamage - a.weeklyDamage);
    }
    if (sortBy === 'level') {
      return [...filtered].sort((a, b) => b.level - a.level || b.weeklyDamage - a.weeklyDamage);
    }
    if (sortBy === 'wealth') {
      return [...filtered].sort((a, b) => (b.wealth ?? 0) - (a.wealth ?? 0) || b.weeklyDamage - a.weeklyDamage);
    }
    if (sortBy === 'lastActive') {
      return [...filtered].sort((a, b) => {
        const ta = a.lastConnectionAt ? Date.parse(a.lastConnectionAt) : 0;
        const tb = b.lastConnectionAt ? Date.parse(b.lastConnectionAt) : 0;
        return tb - ta;
      });
    }
    return filtered;
  };

  const filterMus = (list: MuSummary[]) => {
    const q = citizenSearch.trim().toLowerCase();
    const filtered = list.filter((m) => {
      if (coalitionOnly && !coalitionIds.has(m.countryId)) return false;
      if (countryFilter !== 'all' && m.countryId !== countryFilter && m.countryName !== countryFilter) return false;
      if (q && !m.name.toLowerCase().includes(q) && !m.countryName.toLowerCase().includes(q)) return false;
      return true;
    });
    if (sortBy === 'country') {
      return [...filtered].sort((a, b) => a.countryName.localeCompare(b.countryName, 'ar') || b.weeklyDamage - a.weeklyDamage);
    }
    return filtered;
  };

  const activeCitizens =
    board === 'citizensWeekly'
      ? filterCitizens(topWeeklyCitizens)
      : board === 'citizensTotal'
        ? filterCitizens(topTotalCitizens)
        : filterCitizens(
            topWealthCitizens.length > 0
              ? topWealthCitizens
              : [...topWeeklyCitizens].sort((a, b) => (b.wealth ?? 0) - (a.wealth ?? 0))
          );

  const activeSummary = useMemo(() => {
    let war = 0;
    let eco = 0;
    let pilled = 0;
    let debuffed = 0;
    let leveling = 0;
    for (const c of activeCitizens) {
      if (c.playstyle === 'war') war++;
      else if (c.playstyle === 'eco') eco++;
      if (c.level < 20) leveling++;
      if (c.isPilled) pilled++;
      if (c.hasDebuff) debuffed++;
    }
    return { total: activeCitizens.length, war, eco, pilled, debuffed, leveling };
  }, [activeCitizens]);

  const activeMus =
    board === 'musWeekly'
      ? filterMus(topWeeklyMus)
      : board === 'musTotal'
        ? filterMus(topTotalMus)
        : filterMus(
            topWealthMus.length > 0
              ? topWealthMus
              : [...topWeeklyMus].sort((a, b) => (b.wealth ?? 0) - (a.wealth ?? 0))
          );

  const filteredCountries = countries.filter((c) => {
    if (coalitionOnly && !coalitionIds.has(c.id)) return false;
    if (countryFilter !== 'all' && c.id !== countryFilter && c.nameAr !== countryFilter) return false;
    return true;
  });

  const mult = GROWTH_MULT[growthWindow];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-[var(--text-primary)]">
            التصنيفات العالمية، تصنيف الثروة، وبحث الحربيين ({topWeeklyCitizens.length} حساباً)
          </h1>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            صور حقيقية، آخر نشاط، حالة الكبسولة والدي بف، رانك الثروة، نمو {growthWindow} يوماً، واضغط على أي وحدة لعرض أعضائها.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 text-[11px]">
            {(['7', '30', '90'] as const).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setGrowthWindow(w)}
                className={`rounded-md px-2.5 py-1 font-semibold whitespace-nowrap ${
                  growthWindow === w
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-fg)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {w} يوم
              </button>
            ))}
          </div>

          {onOpenDuel && (
            <button
              type="button"
              onClick={onOpenDuel}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-secondary)]/60 bg-[var(--accent-secondary)]/10 px-3 py-1.5 text-xs font-bold text-[var(--accent-secondary)] hover:opacity-90"
            >
              <Swords className="h-3.5 w-3.5" />
              مبارزة 1vs1
            </button>
          )}

          <button
            type="button"
            onClick={() => setCoalitionOnly((v) => !v)}
            className={`rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              coalitionOnly
                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-fg)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]'
            }`}
          >
            {coalitionOnly ? 'معروض: العراق والتحالف' : 'الكل (تصفية بالتحالف)'}
          </button>
        </div>
      </div>

      {/* Board Selector */}
      <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5">
        {[
          { id: 'citizensWeekly' as const, label: 'أفضل المواطنين (أسبوعي)' },
          { id: 'citizensTotal' as const, label: 'توتل المواطنين' },
          { id: 'citizensWealth' as const, label: 'رانك الثروة (لاعبين)' },
          { id: 'musWeekly' as const, label: 'أفضل الوحدات (أسبوعي)' },
          { id: 'musTotal' as const, label: 'توتل الوحدات' },
          { id: 'musWealth' as const, label: 'أغنى الوحدات (ثروة)' },
          { id: 'countriesWeekly' as const, label: 'الدول (دمج وثروة)' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setBoard(tab.id)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
              board === tab.id
                ? 'bg-[var(--accent-primary)] text-[var(--accent-fg)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Shared Country / Search / Sort Toolbar across ALL boards */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1 font-bold text-[var(--text-secondary)]">
            <Filter className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            فلترة وفرز:
          </span>
          <div className="relative flex-1 min-w-[160px] max-w-xs">
            <Search className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={citizenSearch}
              onChange={(e) => setCitizenSearch(e.target.value)}
              placeholder="اسم اللاعب أو الوحدة أو الدولة..."
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-1.5 pr-8 pl-2.5 text-xs text-[var(--text-primary)]"
            />
          </div>

          <select
            aria-label="تصفية حسب الدولة"
            value={countryFilter}
            onChange={(e) => setCountryFilter(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] max-w-[200px]"
          >
            <option value="all">كل الدول ({availableCountries.length})</option>
            {availableCountries.map((c) => (
              <option key={c.id} value={c.id}>
                {countryCodeToFlag(c.code)} {c.nameAr} ({c.count})
              </option>
            ))}
          </select>

          <select
            aria-label="فرز النتائج"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
          >
            <option value="metric">فرز: الأعلى في الجدول</option>
            <option value="country">فرز: حسب الدولة</option>
            {(board === 'citizensWeekly' || board === 'citizensTotal' || board === 'citizensWealth') && (
              <>
                <option value="level">فرز: الأعلى مستوى</option>
                <option value="wealth">فرز: الأعلى ثروة</option>
                <option value="lastActive">فرز: آخر نشاط</option>
              </>
            )}
          </select>

          {(board === 'citizensWeekly' || board === 'citizensTotal' || board === 'citizensWealth') && (
            <>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value as 'all' | PlaystyleMode)}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
              >
                <option value="all">كل التصنيفات</option>
                <option value="war">حربي (War)</option>
                <option value="eco">ايكو (Eco)</option>
                <option value="looter">لوتر (Looter)</option>
                <option value="hybrid">هجين (Hybrid)</option>
              </select>

              <select
                value={pillFilter}
                onChange={(e) => setPillFilter(e.target.value as PillFilter)}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
              >
                <option value="all">كل حالات الكبسولة</option>
                <option value="pilled">مكبسل (Buffed)</option>
                <option value="notPilled">غير مكبسل</option>
                <option value="debuffed">عليه دي بف (Debuffed)</option>
                <option value="ready">مستعد للكبسة</option>
              </select>

              <input
                type="number"
                min={1}
                max={100}
                value={minLevel}
                onChange={(e) => setMinLevel(e.target.value)}
                placeholder="أقل لفل"
                aria-label="الحد الأدنى للمستوى"
                className="w-24 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono-num text-xs text-[var(--text-primary)]"
              />
            </>
          )}
        </div>

        {(board === 'citizensWeekly' || board === 'citizensTotal' || board === 'citizensWealth') && (

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5 border-t border-[var(--border-subtle)] pt-3 text-center text-xs">
            <div className="rounded-lg bg-[var(--bg-elevated)] py-2">
              <span className="block text-[10px] text-[var(--text-muted)]">المعروض</span>
              <span className="font-mono-num text-base font-extrabold text-[var(--text-primary)]">{activeSummary.total}</span>
            </div>
            <div className="rounded-lg bg-[var(--bg-elevated)] py-2">
              <span className="block text-[10px] text-[var(--text-muted)]">حربي (War)</span>
              <span className="font-mono-num text-base font-extrabold text-rose-400">{activeSummary.war}</span>
            </div>
            <div className="rounded-lg bg-[var(--bg-elevated)] py-2">
              <span className="block text-[10px] text-[var(--text-muted)]">ايكو (Eco)</span>
              <span className="font-mono-num text-base font-extrabold text-amber-400">{activeSummary.eco}</span>
            </div>
            <div className="rounded-lg bg-[var(--bg-elevated)] py-2">
              <span className="block text-[10px] text-[var(--text-muted)]">مكبسل (Buffed)</span>
              <span className="font-mono-num text-base font-extrabold text-emerald-400">{activeSummary.pilled}</span>
            </div>
            <div className="rounded-lg bg-[var(--bg-elevated)] py-2 col-span-2 sm:col-span-1">
              <span className="block text-[10px] text-[var(--text-muted)]">دي بف (Debuffed)</span>
              <span className="font-mono-num text-base font-extrabold text-rose-300">{activeSummary.debuffed}</span>
            </div>
          </div>
        )}
      </section>

      {/* Table Output */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
        {(board === 'citizensWeekly' || board === 'citizensTotal' || board === 'citizensWealth') && (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]">
                <tr>
                  <th className="px-3 py-3 font-medium">#</th>
                  <th className="px-3 py-3 font-medium">المقاتل</th>
                  <th className="px-3 py-3 font-medium">الدولة</th>
                  <th className="px-3 py-3 font-medium">النمط / الحالة</th>
                  <th className="px-3 py-3 font-medium">
                    {board === 'citizensWeekly'
                      ? 'الدمج الأسبوعي'
                      : board === 'citizensTotal'
                        ? 'التوتل الكلي'
                        : 'الثروة'}
                  </th>
                  <th className="px-3 py-3 font-medium">
                    <span className="inline-flex items-center gap-1">
                      <TrendingUp className="h-3 w-3 text-emerald-400" />
                      صعود {growthWindow} يوم
                    </span>
                  </th>
                  <th className="px-3 py-3 font-medium">آخر نشاط</th>
                  <th className="px-3 py-3 font-medium">أبرز رول</th>
                  <th className="px-3 py-3 font-medium">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {activeCitizens.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-10 text-center text-[var(--text-muted)]">
                      لا توجد نتائج مطابقة للفلاتر المحددة.
                    </td>
                  </tr>
                ) : (
                  activeCitizens.map((c, idx) => {
                    const metricVal =
                      board === 'citizensWeekly'
                        ? c.weeklyDamage
                        : board === 'citizensTotal'
                          ? c.totalDamage
                          : c.wealth ?? 0;
                    const delta = Math.round(metricVal * mult);
                    const ev = evaluatePlayerTitles(c, customRoles);
                    return (
                      <tr key={c.id} className="hover:bg-[var(--bg-elevated)] transition-colors">
                        <td className="px-3 py-3 font-mono-num text-[var(--text-muted)]">#{idx + 1}</td>
                        <td className="px-3 py-3">
                          <button
                            type="button"
                            onClick={() => onInspectCitizen?.(c)}
                            className="flex items-center gap-2.5 text-right hover:text-[var(--accent-primary)]"
                          >
                            <EntityAvatar src={c.avatarUrl} name={c.username} size="sm" />
                            <div className="min-w-0">
                              <bdi dir="ltr" className="block font-bold text-[var(--text-primary)] hover:underline underline-offset-2 truncate">
                                {c.username}
                              </bdi>
                              {c.level > 0 && (
                                <span className="font-mono-num text-[10px] text-[var(--text-muted)]">
                                  Lv.{c.level} {c.muName ? `· ${c.muName}` : ''}
                                </span>
                              )}
                            </div>
                          </button>
                        </td>
                        <td className="px-3 py-3 text-[var(--text-secondary)] whitespace-nowrap">
                          {countryCodeToFlag(c.countryCode)} {c.countryName}
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap">
                          <div className="flex flex-col gap-0.5">
                            <span className="text-[var(--text-secondary)]">{getPlaystyleLabelAr(c.playstyle)}</span>
                            <span
                              className={`text-[10px] font-bold ${
                                c.isPilled
                                  ? 'text-emerald-400'
                                  : c.hasDebuff
                                    ? 'text-rose-400'
                                    : c.isPillReady
                                      ? 'text-amber-400'
                                      : 'text-[var(--text-muted)]'
                              }`}
                            >
                              {c.isPilled ? 'مكبسل' : c.hasDebuff ? 'دي بف' : c.isPillReady ? 'مستعد' : 'غير مكبسل'}
                            </span>
                          </div>
                        </td>
                        <td
                          className={`px-3 py-3 font-mono-num font-bold whitespace-nowrap ${
                            board === 'citizensWealth' ? 'text-amber-400' : 'text-[var(--accent-primary)]'
                          }`}
                        >
                          {formatCompactNumber(metricVal)}
                        </td>
                        <td className="px-3 py-3 font-mono-num text-emerald-400 whitespace-nowrap">
                          +{formatCompactNumber(delta)}
                        </td>
                        <td className="px-3 py-3 font-mono-num text-[11px] text-[var(--text-muted)] whitespace-nowrap">
                          {formatLastActiveAr(c.lastConnectionAt)}
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap">
                          {ev.titles[0] && (
                            <span className={`inline-block rounded border px-1.5 py-0.5 text-[10px] font-bold ${ev.badgeClass}`}>
                              {ev.titles[0].labelAr}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onOpenBuilderForCitizen(c)}
                            className="text-[var(--accent-primary)] hover:text-[var(--accent-hover)] underline underline-offset-2"
                          >
                            بالحاسبة
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {(board === 'musWeekly' || board === 'musTotal' || board === 'musWealth') && (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]">
                <tr>
                  <th className="px-4 py-3 font-medium">المركز</th>
                  <th className="px-3 py-3 font-medium">الوحدة العسكرية (اضغط لعرض اللاعبين)</th>
                  <th className="px-3 py-3 font-medium">الدولة</th>
                  <th className="px-3 py-3 font-medium">الأعضاء</th>
                  <th className="px-3 py-3 font-medium">
                    {board === 'musWeekly'
                      ? 'الدمج الأسبوعي'
                      : board === 'musTotal'
                        ? 'التوتل الكلي'
                        : 'الثروة'}
                  </th>
                  <th className="px-3 py-3 font-medium">الرتبة / الفئة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {activeMus.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-[var(--text-muted)]">
                      لا توجد وحدات ضمن هذا النطاق.
                    </td>
                  </tr>
                ) : (
                  activeMus.map((mu, idx) => (
                    <tr
                      key={mu.id}
                      onClick={() => onInspectMu?.(mu)}
                      className="cursor-pointer hover:bg-[var(--bg-elevated)] transition-colors"
                    >
                      <td className="px-4 py-3 font-mono-num text-[var(--text-muted)]">#{mu.rank || idx + 1}</td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2.5">
                          <EntityAvatar src={mu.avatarUrl} name={mu.name} size="sm" shape="square" />
                          <div>
                            <bdi dir="ltr" className="block font-bold text-[var(--text-primary)] hover:text-[var(--accent-primary)]">
                              {mu.name}
                            </bdi>
                            <span className="text-[10px] text-[var(--text-muted)]">اضغط لعرض الأعضاء وتصنيفهم</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-[var(--text-secondary)] whitespace-nowrap">
                        {countryCodeToFlag(mu.countryCode)} {mu.countryName}
                      </td>
                      <td className="px-3 py-3 font-mono-num text-[var(--text-secondary)]">{mu.memberCount || '—'}</td>
                      <td
                        className={`px-3 py-3 font-mono-num font-bold ${
                          board === 'musWealth' ? 'text-amber-400' : 'text-[var(--accent-primary)]'
                        }`}
                      >
                        {formatCompactNumber(
                          board === 'musWeekly'
                            ? mu.weeklyDamage
                            : board === 'musTotal'
                              ? mu.totalDamage
                              : mu.wealth ?? 0
                        )}
                      </td>
                      <td className="px-3 py-3 text-[var(--text-secondary)]">{getTierLabelAr(mu.tier)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {board === 'countriesWeekly' && (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]">
                <tr>
                  <th className="px-4 py-3 font-medium">المركز</th>
                  <th className="px-3 py-3 font-medium">الدولة</th>
                  <th className="px-3 py-3 font-medium">الدمج الأسبوعي</th>
                  <th className="px-3 py-3 font-medium">صعود {growthWindow} يوم</th>
                  <th className="px-3 py-3 font-medium">الثروة</th>
                  <th className="px-3 py-3 font-medium">التصنيف</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filteredCountries.map((c) => (
                  <tr key={c.id} className="hover:bg-[var(--bg-elevated)]">
                    <td className="px-4 py-3 font-mono-num text-[var(--text-muted)]">#{c.weeklyRank}</td>
                    <td className="px-3 py-3 font-semibold text-[var(--text-primary)] whitespace-nowrap">
                      {countryCodeToFlag(c.code)} {c.nameAr}
                    </td>
                    <td className="px-3 py-3 font-mono-num font-bold text-[var(--accent-primary)]">
                      {formatCompactNumber(c.weeklyDamage)}
                    </td>
                    <td className="px-3 py-3 font-mono-num text-emerald-400">
                      +{formatCompactNumber(Math.round(c.weeklyDamage * mult))}
                    </td>
                    <td className="px-3 py-3 font-mono-num text-amber-400">
                      {formatCompactNumber(c.wealth)}
                    </td>
                    <td className="px-3 py-3 text-[var(--text-secondary)]">{getTierLabelAr(c.weeklyTier)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* API Budget Calculator */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-3">
          <Database className="h-5 w-5 text-[var(--accent-primary)]" />
          <div>
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              حاسبة ميزانية طلبات WarEra API وتجميع tRPC Batch
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              خطط لفترة التحديث الآمنة لمراقبة جميع اللاعبين والوحدات دون حظر HTTP 429.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
          <label className="space-y-1">
            <span className="text-[var(--text-muted)]">لاعبون مراقبون</span>
            <input
              type="number"
              min={1}
              value={apiUsers}
              onChange={(e) => setApiUsers(Math.max(1, Number(e.target.value) || 1))}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono-num text-[var(--text-primary)]"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[var(--text-muted)]">وحدات مراقبة</span>
            <input
              type="number"
              min={1}
              value={apiMus}
              onChange={(e) => setApiMus(Math.max(1, Number(e.target.value) || 1))}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono-num text-[var(--text-primary)]"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[var(--text-muted)]">فاصل التحديث (ثانية)</span>
            <input
              type="number"
              min={10}
              value={apiRefreshSec}
              onChange={(e) => setApiRefreshSec(Math.max(10, Number(e.target.value) || 60))}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono-num text-[var(--text-primary)]"
            />
          </label>
        </div>
        <div className="grid grid-cols-3 gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-center">
          <div>
            <span className="block text-[10px] text-[var(--text-muted)]">طلبات / دورة</span>
            <span className="font-mono-num text-base font-bold text-[var(--text-primary)]">{rateBudget.callsPerCycle}</span>
          </div>
          <div>
            <span className="block text-[10px] text-[var(--text-muted)]">معدل / دقيقة</span>
            <span className={`font-mono-num text-base font-bold ${rateBudget.isSafe ? 'text-emerald-400' : 'text-rose-400'}`}>
              {rateBudget.reqPerMinute}
            </span>
          </div>
          <div>
            <span className="block text-[10px] text-[var(--text-muted)]">أدنى فاصل آمن</span>
            <span className="font-mono-num text-base font-bold text-[var(--text-primary)]">{rateBudget.safeMinIntervalSec} ث</span>
          </div>
        </div>
      </section>
    </div>
  );
}
