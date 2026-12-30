import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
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
import { RoleManagerModal } from './components/RoleManagerModal';
import { MuRosterModal } from './components/MuRosterModal';
import { ProxyCountriesSection } from './components/ProxyCountriesSection';
import { Duel1v1Section } from './components/Duel1v1Section';
import type {
  AiAdvisorMode,
  CitizenSnapshot,
  CustomRoleRule,
  MuSummary,
  OverviewPayload,
  UnifiedPlayerProfile,
} from './types/warera';
import { formatTimeArabic } from './lib/formatters';
import { getWarEraRequestHeaders, loadUserWarEraApiKey } from './lib/wareraApiKey';
import {
  citizenToUnifiedProfile,
  loadUnifiedProfile,
  saveUnifiedProfile,
} from './lib/playerProfile';
import { auth, testFirestoreConnection } from './lib/firebase';
import {
  fetchCitizensDirectoryFromFirestore,
  fetchCustomRolesFromFirestore,
  fetchGlobalSearchMetrics,
  isSignedInVerifiedAdmin,
  recordPlayerSearchInFirestore,
  saveCitizensDirectoryToFirestore,
  saveHistorySnapshotToFirestore,
} from './lib/firestoreStore';

const THEME_STORAGE_KEY = 'war7ayawi_theme_v2';

function getInitialTheme(): AppTheme {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'steel' || saved === 'royal' || saved === 'daylight') {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'steel';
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
  const [inspectedMu, setInspectedMu] = useState<{ id: string; preview?: MuSummary } | null>(null);
  const [apiKeyModalOpen, setApiKeyModalOpen] = useState(false);
  const [roleManagerOpen, setRoleManagerOpen] = useState(false);
  const [isQuickSearching, setIsQuickSearching] = useState(false);
  const [quickSearchError, setQuickSearchError] = useState<string | null>(null);
  const [hasUserApiKey, setHasUserApiKey] = useState(() =>
    typeof window !== 'undefined' ? Boolean(loadUserWarEraApiKey()) : false
  );

  // Firebase Auth, Firestore metrics, Custom Roles & in-memory Admin Permission Token
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [customRoles, setCustomRoles] = useState<CustomRoleRule[]>([]);
  const [totalSavedSearches, setTotalSavedSearches] = useState(0);
  const [uniqueSearchedPlayers, setUniqueSearchedPlayers] = useState(0);
  const [adminToken, setAdminToken] = useState<string | null>(null);

  useEffect(() => {
    void testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, (u) => {
      setFirebaseUser(u);
    });
    return unsub;
  }, []);

  const refreshRolesAndMetrics = useCallback(async () => {
    const [fsRoles, srvRolesRes, fsMetrics, srvMetricsRes] = await Promise.all([
      fetchCustomRolesFromFirestore(),
      fetch('/api/roles').then((r) => (r.ok ? r.json() : { roles: [] })).catch(() => ({ roles: [] })),
      fetchGlobalSearchMetrics(),
      fetch('/api/warera/search-stats').then((r) => (r.ok ? r.json() : { totalSearches: 0, uniquePlayers: 0 })).catch(() => ({ totalSearches: 0, uniquePlayers: 0 })),
    ]);

    const srvRoles = Array.isArray(srvRolesRes?.roles) ? (srvRolesRes.roles as CustomRoleRule[]) : [];
    const seen = new Set<string>();
    const merged: CustomRoleRule[] = [];
    for (const r of [...fsRoles, ...srvRoles]) {
      if (!seen.has(r.id)) {
        seen.add(r.id);
        merged.push(r);
      }
    }
    setCustomRoles(merged);

    const total = Math.max(fsMetrics?.totalSearches ?? 0, Number(srvMetricsRes?.totalSearches ?? 0));
    const uniq = Math.max(fsMetrics?.uniquePlayersCount ?? 0, Number(srvMetricsRes?.uniquePlayers ?? 0));
    setTotalSavedSearches(total);
    setUniqueSearchedPlayers(uniq);
  }, []);

  useEffect(() => {
    void refreshRolesAndMetrics();
  }, [refreshRolesAndMetrics, firebaseUser]);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    if (theme === 'daylight') {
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
      const [res, firestoreCitizens] = await Promise.all([
        fetch(url, { headers: getWarEraRequestHeaders() }),
        fetchCitizensDirectoryFromFirestore().catch(() => [] as CitizenSnapshot[]),
      ]);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const payload = (await res.json()) as OverviewPayload;

      // Merge Firestore persisted citizen directory so every visitor sees all saved players without a 150 cap
      const mergedById = new Map<string, CitizenSnapshot>();
      for (const c of firestoreCitizens) {
        if (c.id) mergedById.set(c.id, c);
      }
      for (const c of [
        ...payload.topWeeklyCitizens,
        ...payload.topTotalCitizens,
        ...(payload.topWealthCitizens ?? []),
        ...payload.iraqCitizensSample,
      ]) {
        if (!c.id) continue;
        const prev = mergedById.get(c.id);
        // Prefer richer live profile over placeholder or older Firestore record
        if (!prev || c.level > 0 || !prev.level) {
          mergedById.set(c.id, prev ? { ...prev, ...c, weeklyDamage: Math.max(c.weeklyDamage, prev.weeklyDamage), totalDamage: Math.max(c.totalDamage, prev.totalDamage), wealth: Math.max(c.wealth ?? 0, prev.wealth ?? 0) } : c);
        }
      }

      const allMerged = Array.from(mergedById.values());
      const mergedPayload: OverviewPayload = {
        ...payload,
        scannedCitizensCount: Math.max(payload.scannedCitizensCount, allMerged.length),
        topWeeklyCitizens: [...allMerged].sort((a, b) => b.weeklyDamage - a.weeklyDamage || b.level - a.level),
        topTotalCitizens: [...allMerged].sort((a, b) => b.totalDamage - a.totalDamage || b.level - a.level),
        topWealthCitizens: [...allMerged].sort((a, b) => (b.wealth ?? 0) - (a.wealth ?? 0) || b.level - a.level),
        iraqCitizensSample: allMerged
          .filter((c) => c.countryId === payload.iraq.id || c.countryCode === 'iq')
          .sort((a, b) => b.weeklyDamage - a.weeklyDamage || b.level - a.level),
      };

      setOverview(mergedPayload);
      setSelectedCountryId((prev) => prev ?? payload.iraq.id);

      if (auth.currentUser?.emailVerified) {
        void saveHistorySnapshotToFirestore({
          entityType: 'country',
          entityId: payload.iraq.id,
          entityName: payload.iraq.nameAr,
          weeklyDamage: payload.iraq.weeklyDamage,
          totalDamage: payload.iraq.totalDamage,
          wealth: payload.iraq.wealth,
          recordedAt: payload.fetchedAt,
        });
      }

      // If signed in as verified admin, persist full scanned citizens archive to Firestore
      if (isSignedInVerifiedAdmin()) {
        fetch('/api/warera/citizens-archive')
          .then((r) => (r.ok ? r.json() : null))
          .then((archive: { citizens?: CitizenSnapshot[] } | null) => {
            const toSave = archive?.citizens && archive.citizens.length > 0 ? archive.citizens : allMerged;
            if (toSave.length > 0) {
              void saveCitizensDirectoryToFirestore(toSave);
            }
          })
          .catch(() => {});
      }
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

  // Quiet background refresh once every 1 hour (no user toggle to prevent accidental disable)
  useEffect(() => {
    const timer = window.setInterval(() => {
      void loadOverview(false);
    }, 3_600_000);
    return () => window.clearInterval(timer);
  }, [loadOverview]);

  const handleRecordAndInspectCitizen = useCallback((citizen: CitizenSnapshot) => {
    setInspectedCitizen(citizen);
    // Persist search count in backend + Firestore (when signed in)
    fetch('/api/warera/record-search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerId: citizen.id }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((stats) => {
        if (stats) {
          setTotalSavedSearches((prev) => Math.max(prev, Number(stats.totalSearches ?? 0)));
          setUniqueSearchedPlayers((prev) => Math.max(prev, Number(stats.uniquePlayers ?? 0)));
        }
      })
      .catch(() => {});

    if (auth.currentUser?.emailVerified) {
      recordPlayerSearchInFirestore(citizen)
        .then(() => refreshRolesAndMetrics())
        .catch(() => {});
    }
  }, [refreshRolesAndMetrics]);

  const handleQuickSearchPlayer = async (query: string) => {
    setQuickSearchError(null);
    setIsQuickSearching(true);
    try {
      const res = await fetch(`/api/warera/lookup-user?q=${encodeURIComponent(query)}`, {
        headers: getWarEraRequestHeaders(),
      });
      if (!res.ok) throw new Error('لم يتم العثور على هذا اللاعب.');
      const data = (await res.json()) as { citizen?: CitizenSnapshot };
      if (!data.citizen) throw new Error('لم يتم العثور على هذا اللاعب.');
      handleRecordAndInspectCitizen(data.citizen);
    } catch (e) {
      setQuickSearchError((e as Error).message || 'تعذر العثور على اللاعب.');
      window.setTimeout(() => setQuickSearchError(null), 4000);
    } finally {
      setIsQuickSearching(false);
    }
  };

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
    const preview =
      overview?.topWeeklyMus.find((m) => m.id === muId) ??
      overview?.topTotalMus.find((m) => m.id === muId);
    setInspectedMu({ id: muId, preview });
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
      onOpenRoleManagerModal={() => setRoleManagerOpen(true)}
      isApiBoosted={Boolean(overview?.hasServerApiKey || hasUserApiKey)}
      totalSavedSearches={totalSavedSearches}
      onQuickSearchPlayer={(q) => void handleQuickSearchPlayer(q)}
      isQuickSearching={isQuickSearching}
    >
      {quickSearchError && (
        <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-400">
          {quickSearchError}
        </div>
      )}

      {/* Data Transparency Strip */}
      {overview && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[var(--text-muted)]">حالة المصدر:</span>
            <span className={`font-semibold ${sourceBadgeColor}`}>{sourceBadgeLabel}</span>
            <span className="text-[var(--text-muted)]" aria-hidden="true">·</span>
            <span className="text-[var(--text-muted)]">{overview.sourceNoteAr}</span>
          </div>
          <div className="flex flex-wrap items-center gap-3 font-mono-num text-[var(--text-muted)] whitespace-nowrap">
            <span>المحفوظون: {overview.scannedCitizensCount}</span>
            <span>بحث محفوظ: {totalSavedSearches}</span>
            <span>آخر تحديث: {formatTimeArabic(overview.fetchedAt)}</span>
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
              onInspectCitizen={handleRecordAndInspectCitizen}
              onNavigateTab={setActiveTab}
            />
          )}

          {activeTab === 'proxies' && (
            <ProxyCountriesSection
              onInspectCitizen={handleRecordAndInspectCitizen}
              onInspectMu={(mu) => setInspectedMu({ id: mu.id, preview: mu })}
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
              onInspectCitizen={handleRecordAndInspectCitizen}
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
              topWealthCitizens={overview.topWealthCitizens}
              topWeeklyMus={overview.topWeeklyMus}
              topTotalMus={overview.topTotalMus}
              topWealthMus={overview.topWealthMus}
              countries={overview.countries}
              customRoles={customRoles}
              onOpenBuilderForCitizen={handleOpenBuilderForCitizen}
              onInspectCitizen={handleRecordAndInspectCitizen}
              onInspectMu={(mu) => setInspectedMu({ id: mu.id, preview: mu })}
              onOpenDuel={() => setActiveTab('duel')}
            />
          )}

          {activeTab === 'duel' && (
            <Duel1v1Section
              seedCitizens={overview.topWeeklyCitizens}
              customRoles={customRoles}
              onInspectCitizen={handleRecordAndInspectCitizen}
            />
          )}

          {activeTab === 'economy' && <EconomyMarketSection overview={overview} />}

          {activeTab === 'politics' && (
            <PoliticsPressSection
              overview={overview}
              onInspectCitizen={handleRecordAndInspectCitizen}
            />
          )}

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
              onInspectCitizen={handleRecordAndInspectCitizen}
            />
          )}

          {activeTab === 'blueprint' && <WarBlueprintSection overview={overview} />}
        </>
      ) : null}

      <PlayerCardModal
        citizen={inspectedCitizen}
        customRoles={customRoles}
        onClose={() => setInspectedCitizen(null)}
        onOpenBuilderForCitizen={handleOpenBuilderForCitizen}
        onOpenApiKeyModal={() => setApiKeyModalOpen(true)}
        hasServerApiKey={overview?.hasServerApiKey}
      />

      <MuRosterModal
        muId={inspectedMu?.id ?? null}
        muPreview={inspectedMu?.preview ?? null}
        customRoles={customRoles}
        onClose={() => setInspectedMu(null)}
        onInspectCitizen={(c) => {
          setInspectedMu(null);
          handleRecordAndInspectCitizen(c);
        }}
      />

      <RoleManagerModal
        open={roleManagerOpen}
        onClose={() => setRoleManagerOpen(false)}
        firebaseUser={firebaseUser}
        totalSavedSearches={totalSavedSearches}
        uniqueSearchedPlayers={uniqueSearchedPlayers}
        customRoles={customRoles}
        adminToken={adminToken}
        onAdminTokenChange={setAdminToken}
        onRolesUpdated={() => void refreshRolesAndMetrics()}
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
