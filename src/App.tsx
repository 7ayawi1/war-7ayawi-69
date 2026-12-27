import { useCallback, useEffect, useState } from 'react';
import { TopBar, type NavTab } from './components/TopBar';
import { OverviewSection } from './components/OverviewSection';
import { CountriesSection } from './components/CountriesSection';
import { FrontsAndMusSection } from './components/FrontsAndMusSection';
import { RankingsSection } from './components/RankingsSection';
import { BuildAndSimSection } from './components/BuildAndSimSection';
import type { CitizenSnapshot, OverviewPayload } from './types/warera';
import { formatTimeArabic } from './lib/formatters';

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [overview, setOverview] = useState<OverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedCountryId, setSelectedCountryId] = useState<string | null>(null);
  const [importedCitizen, setImportedCitizen] = useState<CitizenSnapshot | null>(null);

  const loadOverview = useCallback(async (forceRefresh = false) => {
    if (forceRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const url = forceRefresh ? '/api/warera/overview?refresh=1' : '/api/warera/overview';
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const payload = (await res.json()) as OverviewPayload;
      setOverview(payload);
      setSelectedCountryId((prev) => prev ?? payload.iraq.id);
    } catch {
      setError('تعذر تحميل بيانات لوحة War 7ayawi. يرجى المحاولة مرة أخرى.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview(false);
  }, [loadOverview]);

  function handleInspectCountry(countryId: string) {
    setSelectedCountryId(countryId);
    setActiveTab('countries');
  }

  function handleOpenBuilderForCitizen(citizen: CitizenSnapshot) {
    setImportedCitizen(citizen);
    setActiveTab('builder');
  }

  const sourceBadgeLabel =
    overview?.sourceMode === 'live'
      ? 'مباشر من WarEra API'
      : overview?.sourceMode === 'partial-live'
        ? 'بيانات مخزنة من آخر اتصال مباشر'
        : 'بيانات نموذجية تجريبية (Demo)';

  const sourceBadgeColor =
    overview?.sourceMode === 'live'
      ? 'text-emerald-400'
      : overview?.sourceMode === 'partial-live'
        ? 'text-amber-400'
        : 'text-rose-400';

  return (
    <div className="min-h-screen bg-[#0B1117] text-slate-100 flex flex-col">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onRefresh={() => void loadOverview(true)}
        isRefreshing={refreshing}
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {/* Data Transparency Strip */}
        {overview && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-slate-400">حالة المصدر:</span>
              <span className={`font-semibold ${sourceBadgeColor}`}>{sourceBadgeLabel}</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="text-slate-400">{overview.sourceNoteAr}</span>
            </div>
            <div className="font-mono-num text-slate-400 whitespace-nowrap">
              آخر تحديث: {formatTimeArabic(overview.fetchedAt)}
            </div>
          </div>
        )}

        {loading && !overview ? (
          <div className="space-y-6" aria-busy="true" aria-label="جاري تحميل البيانات">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="h-64 rounded-xl border border-slate-800 bg-[#111827] animate-pulse" />
              <div className="h-64 rounded-xl border border-slate-800 bg-[#111827] animate-pulse" />
            </div>
            <div className="h-56 rounded-xl border border-slate-800 bg-[#111827] animate-pulse" />
          </div>
        ) : error && !overview ? (
          <div className="rounded-xl border border-rose-900/60 bg-[#111827] p-8 text-center">
            <p className="text-sm text-rose-400">{error}</p>
            <button
              type="button"
              onClick={() => void loadOverview(true)}
              className="mt-4 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400"
            >
              إعادة المحاولة
            </button>
          </div>
        ) : overview ? (
          <>
            {activeTab === 'overview' && (
              <OverviewSection
                data={overview}
                onInspectCountry={handleInspectCountry}
                onOpenBuilderForCitizen={handleOpenBuilderForCitizen}
                onNavigateTab={setActiveTab}
              />
            )}

            {activeTab === 'countries' && (
              <CountriesSection
                countries={overview.countries}
                allianceName={overview.alliance.name}
                activeFronts={overview.activeFronts}
                selectedCountryId={selectedCountryId}
                onSelectCountry={setSelectedCountryId}
              />
            )}

            {activeTab === 'fronts' && (
              <FrontsAndMusSection
                activeFronts={overview.activeFronts}
                topMus={overview.topWeeklyMus}
                onOpenBuilderForCitizen={handleOpenBuilderForCitizen}
              />
            )}

            {activeTab === 'rankings' && (
              <RankingsSection
                topWeeklyCitizens={overview.topWeeklyCitizens}
                topTotalCitizens={overview.topTotalCitizens}
                topWeeklyMus={overview.topWeeklyMus}
                topTotalMus={overview.topTotalMus}
                countries={overview.countries}
                onOpenBuilderForCitizen={handleOpenBuilderForCitizen}
              />
            )}

            {activeTab === 'builder' && (
              <BuildAndSimSection
                importedCitizen={importedCitizen}
                onClearImported={() => setImportedCitizen(null)}
              />
            )}
          </>
        ) : null}
      </main>

      <footer className="border-t border-slate-800/80 py-4 text-center text-xs text-slate-500">
        War 7ayawi — منصة تحليلات مجتمع WarEra العربية · جميع التقديرات والحسابات تُعرض بشفافية مصدر واضحة
      </footer>
    </div>
  );
}
