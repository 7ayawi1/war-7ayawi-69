import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { BattleFront, CountrySummary } from '../types/warera';
import { getTierLabelAr } from '../lib/countryNamesAr';
import { countryCodeToFlag, formatCompactNumber, formatExactNumber } from '../lib/formatters';

interface CountriesSectionProps {
  countries: CountrySummary[];
  allianceName: string;
  activeFronts: BattleFront[];
  selectedCountryId: string | null;
  onSelectCountry: (countryId: string) => void;
}

type ScopeFilter = 'coalition' | 'alliance' | 'allies' | 'all';
type SortBy = 'weeklyDamage' | 'totalDamage' | 'perCitizen' | 'population' | 'wars';

export function CountriesSection({
  countries,
  allianceName,
  activeFronts,
  selectedCountryId,
  onSelectCountry,
}: CountriesSectionProps) {
  const [scope, setScope] = useState<ScopeFilter>('coalition');
  const [sortBy, setSortBy] = useState<SortBy>('weeklyDamage');
  const [query, setQuery] = useState('');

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
        return b.weeklyDamage - a.weeklyDamage;
      });
  }, [countries, scope, sortBy, query]);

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
            تحليل مفصل للدمج اليومي والأسبوعي والتوتل ودمج المواطن والجبهات المفتوحة لكل دولة.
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
                    <th className="px-3 py-3 font-medium">دمج المواطن</th>
                    <th className="px-3 py-3 font-medium">النشطون</th>
                    <th className="px-3 py-3 font-medium">حروب</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {filteredCountries.map((country) => {
                    const isSelected = selectedCountry?.id === country.id;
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
                        <td className="px-3 py-2.5 font-mono-num text-[var(--text-secondary)]">
                          {formatCompactNumber(country.weeklyDamagePerCitizen)}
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
    </div>
  );
}
