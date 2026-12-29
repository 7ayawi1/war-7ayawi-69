import { useCallback, useEffect, useState } from 'react';
import { WorkspaceShell, type AppTheme, type NavTab } from './components/WorkspaceShell';
import { OverviewSection } from './components/OverviewSection';
import { CountriesSection } from './components/CountriesSection';
import { FrontsAndMusSection } from './components/FrontsAndMusSection';
import { RankingsSection } from './components/RankingsSection';
import { EconomyMarketSection } from './components/EconomyMarketSection';
import { PoliticsPressSection } from './components/PoliticsPressSection';
import { CombatSimulatorSection } from './components/CombatSimulatorSection';
import { BuildAndSimSection } from './components/BuildAndSimSection';
import { WarBlueprintSection } from './components/WarBlueprintSection';
import { MuLeaguesSection } from './components/MuLeaguesSection';
import { AiAdvisorPanel } from './components/AiAdvisorPanel';
import { PlayerCardModal } from './components/PlayerCardModal';
import { ApiKeySettingsModal } from './components/ApiKeySettingsModal';
import type { AiAdvisorMode, CitizenSnapshot, OverviewPayload, UnifiedPlayerProfile } from './types/warera';
import { formatTimeArabic } from './lib/formatters';
import { getWarEraRequestHeaders, loadUserWarEraApiKey } from './lib/wareraApiKey';
import {
  citizenToUnifiedProfile,
  loadUnifiedProfile,
  saveUnifiedProfile,
} from './lib/playerProfile';

const THEME_STORAGE_KEY = 'war7ayawi_theme';

function getInitialTheme(): AppTheme {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'obsidian' || saved === 'emerald' || saved === 'light') {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'obsidian';
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [theme, setTheme] = useState<AppTheme>(getInitialTheme);
  const [overview, setOverview] = useState<OverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedCountryId, setSelectedCountryId] = useState<string | null>(null);
  const [importedCitizen, setImportedCitizen] = useState<CitizenSnapshot | null>(null);
  const [unifiedProfile, setUnifiedProfile] = useState<UnifiedPlayerProfile>(loadUnifiedProfile);
  const [selectedMuIdForFronts, setSelectedMuIdForFronts] = useState<string | null>(null);
  const [advisorMode, setAdvisorMode] = useState<AiAdvisorMode>('muLeague');
  const [advisorQuestion, setAdvisorQuestion] = useState<string>('');
  const [inspectedCitizen, setInspectedCitizen] = useState<CitizenSnapshot | null>(null);
  const [apiKeyModalOpen, setApiKeyModalOpen] = useState(false);
  const [hasUserApiKey, setHasUserApiKey] = useState(() =>
    typeof window !== 'undefined' ? Boolean(loadUserWarEraApiKey()) : false
  );

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    if (theme === 'light') {
      root.classList.remove('dark');
    } else {
      root.classList.add('dark');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const loadOverview = useCallback(async (forceRefresh = false) => {
    if (forceRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const url = forceRefresh ? '/api/warera/overview?refresh=1' : '/api/warera/overview';
      const res = await fetch(url, { headers: getWarEraRequestHeaders() });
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

  function handleUpdateProfile(next: UnifiedPlayerProfile) {
    setUnifiedProfile(next);
    saveUnifiedProfile(next);
  }

  function handleInspectCountry(countryId: string) {
    setSelectedCountryId(countryId);
    setActiveTab('countries');
  }

  function handleOpenBuilderForCitizen(citizen: CitizenSnapshot) {
    setImportedCitizen(citizen);
    handleUpdateProfile(citizenToUnifiedProfile(citizen, unifiedProfile));
    setActiveTab('builder');
  }

  function handleOpenAiAdvisor(mode: AiAdvisorMode, presetQuestion?: string) {
    setAdvisorMode(mode);
    setAdvisorQuestion(presetQuestion ?? '');
    setActiveTab('advisor');
  }

  function handleInspectMuMembers(muId: string) {
    setSelectedMuIdForFronts(muId);
    setActiveTab('fronts');
  }

  const sourceBadgeLabel =
    overview?.sourceMode === 'live'
      ? 'مباشر من WarEra API'
      : overview?.sourceMode === 'partial-live'
        ? 'بيانات مخزنة من آخر اتصال مباشر'
        : 'بيانات نموذجية تجريبية (Demo)';

  const sourceBadgeColor =
    overview?.sourceMode === 'live'
      ? 'text-emerald-700 dark:text-emerald-400'
      : overview?.sourceMode === 'partial-live'
        ? 'text-amber-700 dark:text-amber-400'
        : 'text-rose-700 dark:text-rose-400';

  return (
    <WorkspaceShell
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      theme={theme}
      onChangeTheme={setTheme}
      onRefresh={() => void loadOverview(true)}
      isRefreshing={refreshing}
      onOpenApiKeyModal={() => setApiKeyModalOpen(true)}
      isApiBoosted={Boolean(overview?.hasServerApiKey || hasUserApiKey)}
    >
      {/* Data Transparency Strip */}
      {overview && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[var(--text-muted)]">حالة المصدر:</span>
            <span className={`font-semibold ${sourceBadgeColor}`}>{sourceBadgeLabel}</span>
            <span className="text-[var(--text-muted)]" aria-hidden="true">
              ·
            </span>
            <span className="text-[var(--text-muted)]">{overview.sourceNoteAr}</span>
          </div>
          <div className="font-mono-num text-[var(--text-muted)] whitespace-nowrap">
            آخر تحديث: {formatTimeArabic(overview.fetchedAt)}
          </div>
        </div>
      )}

      {loading && !overview ? (
        <div className="space-y-6" aria-busy="true" aria-label="جاري تحميل البيانات">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="h-64 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] animate-pulse" />
            <div className="h-64 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] animate-pulse" />
          </div>
          <div className="h-56 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] animate-pulse" />
        </div>
      ) : error && !overview ? (
        <div className="rounded-xl border border-rose-500/40 bg-[var(--bg-surface)] p-8 text-center">
          <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>
          <button
            type="button"
            onClick={() => void loadOverview(true)}
            className="mt-4 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
          >
            إعادة المحاولة
          </button>
        </div>
      ) : overview ? (
        <>
          {activeTab === 'overview' && (
            <OverviewSection
              data={overview}
              unifiedProfile={unifiedProfile}
              onUpdateProfile={handleUpdateProfile}
              onInspectCountry={handleInspectCountry}
              onOpenBuilderForCitizen={handleOpenBuilderForCitizen}
              onInspectCitizen={setInspectedCitizen}
              onNavigateTab={setActiveTab}
            />
          )}

          {activeTab === 'countries' && (
            <CountriesSection
              countries={overview.countries}
              allianceName={overview.alliance.name}
              allianceMemberCount={overview.alliance.memberCount}
              alliesCount={overview.alliesCount}
              activeFronts={overview.activeFronts}
              allianceStrategicResources={overview.allianceStrategicResources}
              selectedCountryId={selectedCountryId}
              onSelectCountry={setSelectedCountryId}
            />
          )}

          {activeTab === 'fronts' && (
            <FrontsAndMusSection
              activeFronts={overview.activeFronts}
              lootOpportunities={overview.lootOpportunities}
              topMus={overview.topWeeklyMus}
              overview={overview}
              initialMuId={selectedMuIdForFronts}
              onClearInitialMuId={() => setSelectedMuIdForFronts(null)}
              onOpenBuilderForCitizen={handleOpenBuilderForCitizen}
              onInspectCitizen={setInspectedCitizen}
              onOpenAiAdvisor={handleOpenAiAdvisor}
            />
          )}

          {activeTab === 'leagues' && (
            <MuLeaguesSection
              onOpenAiAdvisor={handleOpenAiAdvisor}
              onInspectMuMembers={handleInspectMuMembers}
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
              onInspectCitizen={setInspectedCitizen}
            />
          )}

          {activeTab === 'economy' && <EconomyMarketSection overview={overview} />}

          {activeTab === 'politics' && <PoliticsPressSection overview={overview} />}

          {activeTab === 'combatSim' && (
            <CombatSimulatorSection
              importedCitizen={importedCitizen}
              unifiedProfile={unifiedProfile}
            />
          )}

          {activeTab === 'builder' && (
            <BuildAndSimSection
              importedCitizen={importedCitizen}
              unifiedProfile={unifiedProfile}
              onClearImported={() => setImportedCitizen(null)}
            />
          )}

          {activeTab === 'advisor' && (
            <AiAdvisorPanel
              overview={overview}
              initialMode={advisorMode}
              initialQuestion={advisorQuestion}
              unifiedProfile={unifiedProfile}
              onInspectCitizen={setInspectedCitizen}
            />
          )}

          {activeTab === 'blueprint' && <WarBlueprintSection />}
        </>
      ) : null}

      <PlayerCardModal
        citizen={inspectedCitizen}
        onClose={() => setInspectedCitizen(null)}
        onOpenBuilderForCitizen={handleOpenBuilderForCitizen}
        onOpenApiKeyModal={() => setApiKeyModalOpen(true)}
        hasServerApiKey={overview?.hasServerApiKey}
      />

      <ApiKeySettingsModal
        open={apiKeyModalOpen}
        onClose={() => setApiKeyModalOpen(false)}
        hasServerApiKey={overview?.hasServerApiKey}
        onKeyChanged={() => {
          setHasUserApiKey(Boolean(loadUserWarEraApiKey()));
          void loadOverview(true);
        }}
      />
    </WorkspaceShell>
  );
}
