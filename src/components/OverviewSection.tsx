import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Download, Loader2, Radar, Search, UserCheck } from 'lucide-react';
import type { CitizenSnapshot, OverviewPayload, PlaystyleMode, UnifiedPlayerProfile } from '../types/warera';
import type { NavTab } from './WorkspaceShell';
import { calculatePotentialDamage } from '../lib/communityToolsMath';
import { getPlaystyleLabelAr, getTierLabelAr } from '../lib/countryNamesAr';
import { countryCodeToFlag, formatCompactNumber, formatExactNumber } from '../lib/formatters';
import { citizenToUnifiedProfile } from '../lib/playerProfile';
import { getWarEraRequestHeaders } from '../lib/wareraApiKey';
import { EntityAvatar } from './EntityAvatar';
import { SkillIcon } from './WarEraIcons';

interface OverviewSectionProps {
  data: OverviewPayload;
  unifiedProfile: UnifiedPlayerProfile;
  onUpdateProfile: (next: UnifiedPlayerProfile) => void;
  onInspectCountry: (countryId: string) => void;
  onOpenBuilderForCitizen: (citizen: CitizenSnapshot) => void;
  onInspectCitizen?: (citizen: CitizenSnapshot) => void;
  onNavigateTab: (tab: NavTab) => void;
}

export function OverviewSection({
  data,
  unifiedProfile,
  onUpdateProfile,
  onInspectCountry,
  onOpenBuilderForCitizen,
  onInspectCitizen,
  onNavigateTab,
}: OverviewSectionProps) {
  const [readinessScope, setReadinessScope] = useState<'iraq' | 'alliance'>('iraq');
  const [potScope, setPotScope] = useState<'iraq' | 'alliance'>('iraq');
  const [mobRatePct, setMobRatePct] = useState(70);
  const [profileSavedToast, setProfileSavedToast] = useState(false);
  const [nameDropdownOpen, setNameDropdownOpen] = useState(false);
  const [liveSuggestions, setLiveSuggestions] = useState<CitizenSnapshot[]>([]);
  const [isSearchingName, setIsSearchingName] = useState(false);
  const [isImportingName, setIsImportingName] = useState(false);
  const [importStatusMsg, setImportStatusMsg] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [highlightedIdx, setHighlightedIdx] = useState(-1);
  const nameBoxRef = useRef<HTMLDivElement | null>(null);
  const lastImportedNameRef = useRef<string>('');
  const searchReqSeqRef = useRef(0);

  const localCitizensPool = useMemo(() => {
    const map = new Map<string, CitizenSnapshot>();
    const lists = [
      data.topWeeklyCitizens ?? [],
      data.topTotalCitizens ?? [],
      data.topWealthCitizens ?? [],
      data.iraqCitizensSample ?? [],
    ];
    for (const list of lists) {
      for (const c of list) {
        if (c?.id && c.username && !map.has(c.id)) {
          map.set(c.id, c);
        }
      }
    }
    return Array.from(map.values());
  }, [data]);

  const localSuggestions = useMemo(() => {
    const q = unifiedProfile.username.trim().toLowerCase();
    if (!q) return localCitizensPool.slice(0, 6);
    const matched = localCitizensPool.filter(
      (c) =>
        c.username.toLowerCase().includes(q) ||
        c.id.toLowerCase() === q
    );
    matched.sort((a, b) => {
      const aExact = a.username.toLowerCase() === q ? 1 : 0;
      const bExact = b.username.toLowerCase() === q ? 1 : 0;
      if (aExact !== bExact) return bExact - aExact;
      const aStarts = a.username.toLowerCase().startsWith(q) ? 1 : 0;
      const bStarts = b.username.toLowerCase().startsWith(q) ? 1 : 0;
      if (aStarts !== bStarts) return bStarts - aStarts;
      return (b.weeklyDamage || 0) - (a.weeklyDamage || 0);
    });
    return matched.slice(0, 6);
  }, [localCitizensPool, unifiedProfile.username]);

  const suggestions = useMemo(() => {
    const seen = new Set<string>();
    const merged: CitizenSnapshot[] = [];
    for (const c of [...liveSuggestions, ...localSuggestions]) {
      if (c?.id && !seen.has(c.id)) {
        seen.add(c.id);
        merged.push(c);
      }
    }
    return merged.slice(0, 8);
  }, [liveSuggestions, localSuggestions]);

  useEffect(() => {
    function handleOutsideClick(ev: MouseEvent) {
      if (nameBoxRef.current && !nameBoxRef.current.contains(ev.target as Node)) {
        setNameDropdownOpen(false);
        setHighlightedIdx(-1);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  useEffect(() => {
    const q = unifiedProfile.username.trim();
    if (!nameDropdownOpen || q.length < 2 || q === lastImportedNameRef.current) {
      if (q.length < 2) setLiveSuggestions([]);
      return;
    }

    const seq = ++searchReqSeqRef.current;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsSearchingName(true);
      try {
        const res = await fetch(`/api/warera/lookup-user?q=${encodeURIComponent(q)}`, {
          headers: getWarEraRequestHeaders(),
          signal: controller.signal,
        });
        if (seq !== searchReqSeqRef.current) return;
        if (!res.ok) {
          setLiveSuggestions([]);
          return;
        }
        const json = (await res.json()) as {
          citizen?: CitizenSnapshot;
          matches?: CitizenSnapshot[];
        };
        const matches =
          Array.isArray(json.matches) && json.matches.length > 0
            ? json.matches
            : json.citizen
              ? [json.citizen]
              : [];
        setLiveSuggestions(matches);
        setHighlightedIdx(-1);
      } catch {
        if (seq === searchReqSeqRef.current) {
          setLiveSuggestions([]);
        }
      } finally {
        if (seq === searchReqSeqRef.current) {
          setIsSearchingName(false);
        }
      }
    }, 280);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [unifiedProfile.username, nameDropdownOpen]);

  function applyImportedCitizen(citizen: CitizenSnapshot, sourceNote = 'من اللعبة مباشرة') {
    const nextProfile = citizenToUnifiedProfile(citizen, unifiedProfile);
    lastImportedNameRef.current = citizen.username;
    onUpdateProfile(nextProfile);
    setNameDropdownOpen(false);
    setHighlightedIdx(-1);
    setLiveSuggestions([]);
    setProfileSavedToast(true);
    setImportStatusMsg({
      type: 'ok',
      text: `تم استيراد بيانات ${citizen.username} (Lv.${citizen.level}) ${sourceNote} ✓`,
    });
    window.setTimeout(() => setProfileSavedToast(false), 1800);
    window.setTimeout(() => setImportStatusMsg(null), 4500);
  }

  async function importPlayerDirectFromGame(rawQuery: string) {
    const q = rawQuery.trim();
    if (!q) return;
    setIsImportingName(true);
    setImportStatusMsg(null);
    setNameDropdownOpen(false);
    try {
      const res = await fetch(`/api/warera/lookup-user?q=${encodeURIComponent(q)}`, {
        headers: getWarEraRequestHeaders(),
      });
      if (!res.ok) {
        let msg = `لم يتم العثور على لاعب باسم "${q}" في WarEra.`;
        try {
          const errJson = (await res.json()) as { error?: string };
          if (errJson?.error) msg = errJson.error;
        } catch {
          // keep fallback message
        }
        throw new Error(msg);
      }
      const json = (await res.json()) as {
        citizen?: CitizenSnapshot;
        matches?: CitizenSnapshot[];
      };
      const match =
        (Array.isArray(json.matches) &&
          json.matches.find((m) => m.username.toLowerCase() === q.toLowerCase())) ||
        json.citizen ||
        json.matches?.[0];
      if (!match) throw new Error(`لم يتم العثور على لاعب باسم "${q}".`);
      applyImportedCitizen(match, 'مباشرة من WarEra');
    } catch (err) {
      setImportStatusMsg({
        type: 'error',
        text: (err as Error).message || 'تعذر استيراد اللاعب من اللعبة حالياً.',
      });
      window.setTimeout(() => setImportStatusMsg(null), 5000);
    } finally {
      setIsImportingName(false);
    }
  }

  function handleNameKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      if (!nameDropdownOpen) {
        setNameDropdownOpen(true);
        return;
      }
      if (suggestions.length > 0) {
        e.preventDefault();
        setHighlightedIdx((prev) => (prev + 1) % suggestions.length);
      }
    } else if (e.key === 'ArrowUp') {
      if (suggestions.length > 0) {
        e.preventDefault();
        setHighlightedIdx((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
      }
    } else if (e.key === 'Escape') {
      setNameDropdownOpen(false);
      setHighlightedIdx(-1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (nameDropdownOpen && highlightedIdx >= 0 && suggestions[highlightedIdx]) {
        applyImportedCitizen(suggestions[highlightedIdx], 'من القائمة المقترحة');
      } else {
        void importPlayerDirectFromGame(unifiedProfile.username);
      }
    }
  }

  const potActiveCount =
    potScope === 'iraq'
      ? Math.max(10, data.iraq.activePopulation)
      : Math.max(100, data.alliance.population);
  const potAvgDmg =
    potScope === 'iraq'
      ? Math.max(1000, Math.round(data.iraq.estimatedDailyDamage / Math.max(1, data.iraq.activePopulation)))
      : Math.max(1000, Math.round(data.alliance.estimatedDailyDamage / Math.max(1, data.alliance.population)));
  const potPillStats = potScope === 'iraq' ? data.iraqPillStats : data.alliancePillStats;

  const potential = useMemo(
    () =>
      calculatePotentialDamage({
        activePlayers: potActiveCount,
        avgDailyDamage: potAvgDmg,
        readyToPillCount: potPillStats.readyToPillCount || 5,
        pilledCount: potPillStats.pilledCount || 2,
        debuffedCount: potPillStats.debuffedCount || 2,
        mobilizationRatePct: mobRatePct,
      }),
    [potActiveCount, potAvgDmg, potPillStats, mobRatePct]
  );

  function handleDownloadSnapshot() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `war7ayawi-snapshot-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const activePillStats = readinessScope === 'iraq' ? data.iraqPillStats : data.alliancePillStats;
  const activeRoleStats = readinessScope === 'iraq' ? data.iraqRoleBreakdown : data.allianceRoleBreakdown;
  const pillTotal = Math.max(1, activePillStats.sampleSize);
  const roleTotal = Math.max(1, activeRoleStats.sampleSize);

  const iraqShareOfAlliance =
    data.alliance.weeklyDamage > 0
      ? ((data.iraq.weeklyDamage / data.alliance.weeklyDamage) * 100).toFixed(1)
      : '0';

  const topAllies = data.countries
    .filter((c) => !c.isIraq && (c.isInIraqAlliance || c.isIraqAlly))
    .slice(0, 6);

  return (
    <div className="space-y-8">
      {/* P3 Unified Player Profile Quick-Sync Bar */}
      <section
        aria-labelledby="unified-profile-heading"
        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
            <div>
              <h2 id="unified-profile-heading" className="text-sm font-bold text-[var(--text-primary)]">
                بطاقة اللاعب الموحدة (تزامن تلقائي مع المحاكي وحاسبة البيلد والمستشار)
              </h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                أي تعديل هنا يُحفظ محلياً ويملأ تلقائياً مستواك وسلاحك وعلاوة HQ في جميع حاسبات القتال والبناء.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onUpdateProfile(unifiedProfile);
                setProfileSavedToast(true);
                setTimeout(() => setProfileSavedToast(false), 1800);
              }}
              className="rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-fg)]"
            >
              {profileSavedToast ? 'تم التزامن ✓' : 'حفظ ومزامنة'}
            </button>
            <button
              type="button"
              onClick={handleDownloadSnapshot}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>لقطة أوفلاين (JSON)</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 text-xs">
          <div ref={nameBoxRef} className="relative space-y-1">
            <label htmlFor="unified-profile-name" className="flex items-center justify-between text-[var(--text-muted)]">
              <span>الاسم</span>
              <span className="text-[10px] opacity-80">Enter للاستيراد</span>
            </label>
            <div className="relative">
              <input
                id="unified-profile-name"
                type="text"
                autoComplete="off"
                placeholder="اكتب اسم اللاعب..."
                value={unifiedProfile.username}
                onFocus={() => setNameDropdownOpen(true)}
                onKeyDown={handleNameKeyDown}
                onChange={(e) => {
                  lastImportedNameRef.current = '';
                  setNameDropdownOpen(true);
                  setHighlightedIdx(-1);
                  onUpdateProfile({ ...unifiedProfile, username: e.target.value });
                }}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-1.5 pr-2.5 pl-7 text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
              <button
                type="button"
                aria-label="استيراد اللاعب من اللعبة"
                title="استيراد بيانات اللاعب مباشرة من WarEra"
                disabled={isImportingName || !unifiedProfile.username.trim()}
                onClick={() => void importPlayerDirectFromGame(unifiedProfile.username)}
                className="absolute left-1.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--accent-primary)] disabled:opacity-40"
              >
                {isImportingName || isSearchingName ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent-primary)]" aria-hidden="true" />
                ) : (
                  <Search className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            </div>

            {nameDropdownOpen && (suggestions.length > 0 || isSearchingName || unifiedProfile.username.trim().length >= 2) && (
              <div
                role="listbox"
                aria-label="اقتراحات اللاعبين"
                className="absolute right-0 top-full z-40 mt-1.5 w-72 max-w-[85vw] overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xl"
              >
                {isSearchingName && suggestions.length === 0 ? (
                  <div className="flex items-center gap-2 px-3 py-2.5 text-[11px] text-[var(--text-muted)]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent-primary)]" />
                    <span>جارٍ جلب الاقتراحات من WarEra...</span>
                  </div>
                ) : suggestions.length === 0 ? (
                  <div className="px-3 py-2.5 text-[11px] text-[var(--text-muted)]">
                    لا توجد اقتراحات مطابقة حالياً — اضغط <strong className="text-[var(--text-primary)]">Enter</strong> للبحث والاستيراد المباشر.
                  </div>
                ) : (
                  <ul className="max-h-64 divide-y divide-[var(--border-subtle)] overflow-y-auto">
                    {suggestions.map((c, idx) => (
                      <li key={c.id} role="option" aria-selected={idx === highlightedIdx}>
                        <button
                          type="button"
                          onMouseEnter={() => setHighlightedIdx(idx)}
                          onClick={() => applyImportedCitizen(c, 'من WarEra')}
                          className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-right transition-colors ${
                            idx === highlightedIdx
                              ? 'bg-[var(--accent-soft)]'
                              : 'hover:bg-[var(--bg-elevated)]'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <EntityAvatar src={c.avatarUrl} name={c.username} size="xs" />
                            <div className="min-w-0">
                              <bdi dir="ltr" className="block truncate text-xs font-bold text-[var(--text-primary)]">
                                {c.username}
                              </bdi>
                              <span className="block truncate text-[10px] text-[var(--text-muted)]">
                                {countryCodeToFlag(c.countryCode)} {c.countryName} · Lv.{c.level} · {getPlaystyleLabelAr(c.playstyle)}
                              </span>
                            </div>
                          </div>
                          <span className="shrink-0 font-mono-num text-[10px] font-semibold text-[var(--accent-primary)]">
                            {formatCompactNumber(c.weeklyDamage)}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[10px] text-[var(--text-muted)] flex items-center justify-between">
                  <span>اختر لاعباً أو اضغط Enter</span>
                  {isSearchingName && <Loader2 className="h-3 w-3 animate-spin text-[var(--accent-primary)]" />}
                </div>
              </div>
            )}
          </div>
          <label className="space-y-1">
            <span className="text-[var(--text-muted)]">المستوى (Lv)</span>
            <input
              type="number"
              min={1}
              max={100}
              value={unifiedProfile.level}
              onChange={(e) =>
                onUpdateProfile({ ...unifiedProfile, level: Math.max(1, Math.min(100, Number(e.target.value) || 1)) })
              }
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono-num text-[var(--text-primary)]"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[var(--text-muted)]">النمط</span>
            <select
              value={unifiedProfile.playstyle}
              onChange={(e) => onUpdateProfile({ ...unifiedProfile, playstyle: e.target.value as PlaystyleMode })}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[var(--text-primary)]"
            >
              <option value="war">حربي (War)</option>
              <option value="eco">ايكو (Eco)</option>
              <option value="looter">لوتر (Looter)</option>
              <option value="hybrid">هجين (Hybrid)</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-[var(--text-muted)]">السلاح المفضل</span>
            <select
              value={unifiedProfile.preferredWeapon}
              onChange={(e) =>
                onUpdateProfile({
                  ...unifiedProfile,
                  preferredWeapon: e.target.value as UnifiedPlayerProfile['preferredWeapon'],
                })
              }
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[var(--text-primary)]"
            >
              <option value="knife">سكين (عادي)</option>
              <option value="gun">مسدس (غير شائع)</option>
              <option value="rifle">بندقية (نادر)</option>
              <option value="sniper">قناصة (ملحمي)</option>
              <option value="tank">دبابة (أسطوري)</option>
              <option value="jet">طائرة (خرافي)</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-[var(--text-muted)]">علاوة HQ (%)</span>
            <input
              type="number"
              min={0}
              max={150}
              value={unifiedProfile.hqBonusPct}
              onChange={(e) =>
                onUpdateProfile({ ...unifiedProfile, hqBonusPct: Math.max(0, Number(e.target.value) || 0) })
              }
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono-num text-[var(--text-primary)]"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[var(--text-muted)]">الشركات / العمال</span>
            <div className="grid grid-cols-2 gap-1">
              <input
                type="number"
                min={0}
                max={12}
                aria-label="عدد الشركات"
                value={unifiedProfile.companiesOwned}
                onChange={(e) =>
                  onUpdateProfile({ ...unifiedProfile, companiesOwned: Math.max(0, Number(e.target.value) || 0) })
                }
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1.5 font-mono-num text-[var(--text-primary)]"
              />
              <input
                type="number"
                min={0}
                max={25}
                aria-label="عدد العمال"
                value={unifiedProfile.workersCount}
                onChange={(e) =>
                  onUpdateProfile({ ...unifiedProfile, workersCount: Math.max(0, Number(e.target.value) || 0) })
                }
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1.5 font-mono-num text-[var(--text-primary)]"
              />
            </div>
          </label>
        </div>

        {importStatusMsg && (
          <div
            role="status"
            className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
              importStatusMsg.type === 'ok'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300'
            }`}
          >
            {importStatusMsg.text}
          </div>
        )}
      </section>

      {/* Primary Command Summary: Iraq vs Alliance */}
      <section aria-labelledby="command-overview-heading" className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Iraq Card */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
            <div>
              <p className="text-xs font-medium text-[var(--accent-primary)]">مركز العمليات الوطني</p>
              <h1 id="command-overview-heading" className="mt-1 text-2xl font-bold text-[var(--text-primary)]">
                {countryCodeToFlag(data.iraq.code)} العراق ({data.iraq.name})
              </h1>
            </div>
            <div className="text-left text-xs text-[var(--text-muted)]">
              <span>الترتيب الأسبوعي: </span>
              <span className="font-mono-num font-semibold text-[var(--text-primary)]">#{data.iraq.weeklyRank}</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>التصنيف: {getTierLabelAr(data.iraq.weeklyTier)}</span>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3">
            <div>
              <p className="text-xs text-[var(--text-muted)]">الدمج اليومي التقديري</p>
              <p className="mt-1 font-mono-num text-xl font-bold text-[var(--accent-primary)]">
                {formatCompactNumber(data.iraq.estimatedDailyDamage)}
              </p>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">معدل أسبوعي ÷ 7</p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)]">الدمج الأسبوعي</p>
              <p className="mt-1 font-mono-num text-xl font-bold text-[var(--text-primary)]">
                {formatCompactNumber(data.iraq.weeklyDamage)}
              </p>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                {iraqShareOfAlliance}% من تحالف {data.alliance.name}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)]">التوتل الكلي</p>
              <p className="mt-1 font-mono-num text-xl font-bold text-[var(--text-primary)]">
                {formatCompactNumber(data.iraq.totalDamage)}
              </p>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">إجمالي الضرر التراكمي</p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)]">دمج المواطن (أسبوعي)</p>
              <p className="mt-1 font-mono-num text-lg font-semibold text-[var(--text-secondary)]">
                {formatCompactNumber(data.iraq.weeklyDamagePerCitizen)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)]">المواطنون النشطون</p>
              <p className="mt-1 font-mono-num text-lg font-semibold text-[var(--text-secondary)]">
                {formatExactNumber(data.iraq.activePopulation)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)]">الجبهات والحروب النشطة</p>
              <p className="mt-1 font-mono-num text-lg font-semibold text-[var(--text-secondary)]">
                {formatExactNumber(data.iraq.activeWarsCount)}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4 text-xs text-[var(--text-muted)]">
            <div>
              <span>التطوير: </span>
              <span className="font-mono-num text-[var(--text-secondary)]">{data.iraq.development.toFixed(1)}</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span>ضريبة الدخل: </span>
              <span className="font-mono-num text-[var(--text-secondary)]">{data.iraq.incomeTax}%</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span>الحلفاء: </span>
              <span className="font-mono-num text-[var(--text-secondary)]">{data.alliesCount}</span>
            </div>
            <button
              type="button"
              onClick={() => onInspectCountry(data.iraq.id)}
              className="text-[var(--accent-primary)] hover:text-[var(--accent-hover)] font-medium underline underline-offset-4"
            >
              تفاصيل العراق الكاملة
            </button>
          </div>
        </div>

        {/* Alliance Card */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
            <div>
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">التحالف الرسمي والدول الحليفة</p>
              <h2 className="mt-1 text-2xl font-bold text-[var(--text-primary)]">تحالف {data.alliance.name}</h2>
            </div>
            <div className="text-left text-xs text-[var(--text-muted)]">
              <span>الأعضاء: </span>
              <span className="font-mono-num font-semibold text-[var(--text-primary)]">{data.alliance.memberCount} دولة</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>الترتيب: </span>
              <span className="font-mono-num font-semibold text-[var(--text-primary)]">#{data.alliance.weeklyRank || '—'}</span>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3">
            <div>
              <p className="text-xs text-[var(--text-muted)]">الدمج اليومي للتحالف</p>
              <p className="mt-1 font-mono-num text-xl font-bold text-emerald-700 dark:text-emerald-400">
                {formatCompactNumber(data.alliance.estimatedDailyDamage)}
              </p>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">معدل يومي تقديري</p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)]">الأسبوعي للتحالف</p>
              <p className="mt-1 font-mono-num text-xl font-bold text-[var(--text-primary)]">
                {formatCompactNumber(data.alliance.weeklyDamage)}
              </p>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">مجموع دول التحالف</p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)]">التوتل للتحالف</p>
              <p className="mt-1 font-mono-num text-xl font-bold text-[var(--text-primary)]">
                {formatCompactNumber(data.alliance.totalDamage)}
              </p>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">التاريخي التراكمي</p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)]">دمج المواطن بالتحالف</p>
              <p className="mt-1 font-mono-num text-lg font-semibold text-[var(--text-secondary)]">
                {formatCompactNumber(data.alliance.weeklyDamagePerCitizen)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)]">قوة التحالف البشرية</p>
              <p className="mt-1 font-mono-num text-lg font-semibold text-[var(--text-secondary)]">
                {formatExactNumber(data.alliance.population)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)]">جبهات التحالف المفتوحة</p>
              <p className="mt-1 font-mono-num text-lg font-semibold text-[var(--text-secondary)]">
                {formatExactNumber(data.alliance.activeFrontsCount)}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4 text-xs text-[var(--text-muted)]">
            <div>
              <span>التطوير الإجمالي: </span>
              <span className="font-mono-num text-[var(--text-secondary)]">{formatExactNumber(data.alliance.development)}</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span>إجمالي الجبهات العالمية: </span>
              <span className="font-mono-num text-[var(--text-secondary)]">{data.activeFronts.length}</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('countries')}
              className="text-emerald-700 dark:text-emerald-400 hover:opacity-80 font-medium underline underline-offset-4"
            >
              عرض كل دول التحالف والحلفاء
            </button>
          </div>
        </div>
      </section>

      {/* Quick Tactical Tools Shortcuts */}
      <section aria-label="وصول سريع للأدوات القتالية والتخطيط" className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <button
          type="button"
          onClick={() => onNavigateTab('combatSim')}
          className="flex items-center gap-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-right hover:border-[var(--accent-primary)]"
        >
          <img src="/assets/warera/items/sniper.png" alt="محاكي السيت" className="h-11 w-11 object-contain shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[var(--accent-primary)]">محاكي السيت والضرر</div>
            <div className="mt-0.5 text-sm font-bold text-[var(--text-primary)]">حساب الدمج الفعلي والسلاح والدروع</div>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              تجهيز العتاد والذخيرة والطعام والكبسولة بصرياً وحدود Soft-Cap.
            </p>
          </div>
        </button>
        <button
          type="button"
          onClick={() => onNavigateTab('builder')}
          className="flex items-center gap-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-right hover:border-[var(--accent-primary)]"
        >
          <img src="/assets/warera/items/helmet.png" alt="حاسبة البيلد" className="h-11 w-11 object-contain shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">حاسبة البيلد + الذكاء</div>
            <div className="mt-0.5 text-sm font-bold text-[var(--text-primary)]">ترشيح توزيع المهارات والأدوات بالذكاء</div>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              توصية تلقائية حسب المستوى والشركات والعمال مع خبير AI تكتيكي.
            </p>
          </div>
        </button>
        <button
          type="button"
          onClick={() => onNavigateTab('leagues')}
          className="flex items-center gap-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-right hover:border-[var(--accent-primary)]"
        >
          <img src="/assets/warera/items/case1.png" alt="دوري الوحدات والنقل" className="h-11 w-11 object-contain shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-sky-700 dark:text-sky-400">دوري الوحدات والنقل</div>
            <div className="mt-0.5 text-sm font-bold text-[var(--text-primary)]">
              تصنيف العراق ووحدة <bdi dir="ltr">United</bdi> ووحدة <bdi dir="ltr">DiMeo</bdi> وخطة الترقية
            </div>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              مقارنة الدوريات الحية وترشيح نقل اللاعبين من ← إلى الأفضل.
            </p>
          </div>
        </button>
      </section>

      {/* WarEra+ v2.0: Where Iraq Stands (Rank Neighbors + Metric Percentiles) */}
      {(data.rankingNeighbors?.length || data.iraqPercentiles?.length) ? (
        <section
          aria-labelledby="iraq-stands-heading"
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-5"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
            <h2 id="iraq-stands-heading" className="text-base font-bold text-[var(--text-primary)]">
              أين يقف العراق عالمياً؟ (مقارنة الجيران والمؤشرات)
            </h2>
            <span className="text-xs text-[var(--text-muted)]">
              مستوحى من WarEra+ · بيانات الترتيب الأسبوعي المباشرة
            </span>
          </div>

          {data.rankingNeighbors && data.rankingNeighbors.length > 0 && (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
              {data.rankingNeighbors.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => onInspectCountry(n.id)}
                  className={`rounded-lg border p-3 text-right ${
                    n.isIraq
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)]/50'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className={`font-mono-num font-bold ${n.isIraq ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'}`}>
                      #{n.rank}
                    </span>
                    {n.isAlliance && !n.isIraq && (
                      <span className="text-[10px] font-medium text-emerald-700 dark:text-emerald-400">حليف</span>
                    )}
                  </div>
                  <div className="mt-1 truncate text-xs font-bold text-[var(--text-primary)]">
                    {countryCodeToFlag(n.code)} {n.nameAr}
                  </div>
                  <div className="mt-0.5 font-mono-num text-[11px] text-[var(--text-secondary)]">
                    {formatCompactNumber(n.weeklyDamage)}
                  </div>
                </button>
              ))}
            </div>
          )}

          {data.iraqPercentiles && data.iraqPercentiles.length > 0 && (
            <div className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3 pt-1">
              {data.iraqPercentiles.map((m) => (
                <div key={m.key} className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[var(--text-secondary)]">{m.labelAr}</span>
                    <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                      #{m.rank} / {m.totalCountries}{' '}
                      <span className="text-[var(--accent-primary)]">(أعلى {Math.max(1, 100 - m.percentile + 1)}%)</span>
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                    <div
                      className={`h-full rounded-full ${
                        m.category === 'war'
                          ? 'bg-amber-500'
                          : m.category === 'nation'
                            ? 'bg-emerald-500'
                            : 'bg-sky-500'
                      }`}
                      style={{ width: `${Math.min(100, m.percentile)}%` }}
                    />
                  </div>
                  <div className="flex justify-between font-mono-num text-[10px] text-[var(--text-muted)]">
                    <span>القيمة: {formatCompactNumber(m.value)}</span>
                    <span>الأعلى عالمياً: {formatCompactNumber(m.maxValue)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : null}

      {/* Readiness, Pills, Debuffs & Role Classification */}
      <section
        aria-labelledby="readiness-heading"
        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <h2 id="readiness-heading" className="text-lg font-bold text-[var(--text-primary)]">
              تحليل الجاهزية، الكبسولات (Pills)، التأثيرات السلبية، وتوزيع الأنماط
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              {data.sourceMode === 'demo'
                ? 'عينة نموذجية توضيحية (Demo) — ليست قراءة مباشرة من اللعبة.'
                : `مؤشرات مبنية على الفحص المباشر لعينة من ${activePillStats.sampleSize} مواطناً نشطاً عبر ملفات مهاراتهم وحالة الكبسولات والبار الحالي.`}
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-[var(--bg-elevated)] p-1 border border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => setReadinessScope('iraq')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                readinessScope === 'iraq'
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-fg)] font-semibold'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              عينة العراق ({data.iraqPillStats.sampleSize})
            </button>
            <button
              type="button"
              onClick={() => setReadinessScope('alliance')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                readinessScope === 'alliance'
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-fg)] font-semibold'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              العراق + التحالف والحلفاء ({data.alliancePillStats.sampleSize})
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-2">
          {/* Pill & Debuff Readiness */}
          <div className="space-y-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--text-secondary)]">
              <img src="/assets/warera/items/cocain.png" alt="الكبسولة" className="h-5 w-5 object-contain" />
              <span>حالة الكبسولات (Pills) والاستعداد الميداني</span>
            </h3>
            <div className="space-y-3">
              {[
                {
                  label: 'مكبسل حالياً (Active Pill / Buff)',
                  count: activePillStats.pilledCount,
                  color: 'bg-emerald-500',
                  textColor: 'text-emerald-700 dark:text-emerald-400',
                },
                {
                  label: 'مستعد يكبسل (Pill-Ready: جوع وطاقة كافيان)',
                  count: activePillStats.readyToPillCount,
                  color: 'bg-amber-500',
                  textColor: 'text-amber-700 dark:text-amber-400',
                },
                {
                  label: 'لديه تأثير سلبي (Debuff Active)',
                  count: activePillStats.debuffedCount,
                  color: 'bg-rose-500',
                  textColor: 'text-rose-700 dark:text-rose-400',
                },
                {
                  label: 'شريط جوع/طاقة منخفض أو فترة تهدئة',
                  count: activePillStats.cooldownOrLowBarCount,
                  color: 'bg-slate-500',
                  textColor: 'text-[var(--text-muted)]',
                },
              ].map((row) => {
                const pct = Math.round((row.count / pillTotal) * 100);
                return (
                  <div key={row.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[var(--text-secondary)]">{row.label}</span>
                      <span className={`font-mono-num font-semibold ${row.textColor}`}>
                        {row.count} / {activePillStats.sampleSize} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                      <div
                        className={`h-full rounded-full ${row.color}`}
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Playstyle Classification */}
          <div className="space-y-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--text-secondary)]">
              <SkillIcon skill="attack" alt="الأنماط" size={18} />
              <span>تصنيف اللاعبين (حربي / ايكو / لوتر / هجين)</span>
            </h3>
            <div className="space-y-3">
              {[
                {
                  label: 'حربي (War — هجوم وحرجة ودقة)',
                  skill: 'attack' as const,
                  count: activeRoleStats.war,
                  color: 'bg-rose-500',
                  textColor: 'text-rose-700 dark:text-rose-400',
                },
                {
                  label: 'ايكو (Eco — شركات وإدارة وإنتاج)',
                  skill: 'companies' as const,
                  count: activeRoleStats.eco,
                  color: 'bg-emerald-500',
                  textColor: 'text-emerald-700 dark:text-emerald-400',
                },
                {
                  label: 'لوتر (Looter — غنائم وصناديق)',
                  skill: 'lootChance' as const,
                  count: activeRoleStats.looter,
                  color: 'bg-amber-500',
                  textColor: 'text-amber-700 dark:text-amber-400',
                },
                {
                  label: 'هجين / متوازن (Hybrid)',
                  skill: 'precision' as const,
                  count: activeRoleStats.hybrid,
                  color: 'bg-sky-500',
                  textColor: 'text-sky-700 dark:text-sky-400',
                },
                {
                  label: 'قيد التطوير (أقل من Lv.20)',
                  skill: 'energy' as const,
                  count: activeRoleStats.levelingUnder20 ?? 0,
                  color: 'bg-slate-400',
                  textColor: 'text-[var(--text-muted)]',
                },
              ].map((row) => {
                const pct = Math.round((row.count / roleTotal) * 100);
                return (
                  <div key={row.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-2 text-[var(--text-secondary)]">
                        <SkillIcon skill={row.skill} alt={row.label} size={15} />
                        <span>{row.label}</span>
                      </span>
                      <span className={`font-mono-num font-semibold ${row.textColor}`}>
                        {row.count} / {activeRoleStats.sampleSize} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                      <div
                        className={`h-full rounded-full ${row.color}`}
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Merged Intel Radar: Potential Max Damage & Mobilization */}
      <section
        aria-labelledby="potential-radar-heading"
        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-2">
            <Radar className="h-5 w-5 text-[var(--accent-primary)]" aria-hidden="true" />
            <div>
              <h2 id="potential-radar-heading" className="text-base font-bold text-[var(--text-primary)]">
                رادار الدمج الكامن الأقصى والاستنفار (Potential Damage Surge)
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                يحسب سقف الدمج اليومي عند تفعيل الكبسولات (+60%) للمقاتلين المستعدين الآن.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1 text-xs">
            <button
              type="button"
              onClick={() => setPotScope('iraq')}
              className={`rounded-md px-3 py-1 font-medium ${
                potScope === 'iraq'
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-fg)] font-semibold'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              العراق ({formatExactNumber(data.iraq.activePopulation)})
            </button>
            <button
              type="button"
              onClick={() => setPotScope('alliance')}
              className={`rounded-md px-3 py-1 font-medium ${
                potScope === 'alliance'
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-fg)] font-semibold'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              تحالف {data.alliance.name} ({formatExactNumber(data.alliance.population)})
            </button>
          </div>
        </div>

        <label className="block space-y-1.5 text-xs">
          <span className="flex justify-between text-[var(--text-muted)]">
            <span>نسبة استنفار الجاهزين للكبسة الآن</span>
            <span className="font-mono-num font-bold text-[var(--text-primary)]">{mobRatePct}%</span>
          </span>
          <input
            type="range"
            min={10}
            max={100}
            step={5}
            value={mobRatePct}
            onChange={(e) => setMobRatePct(Number(e.target.value))}
            className="w-full accent-[var(--accent-primary)]"
          />
        </label>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
          <div className="rounded-lg bg-[var(--bg-elevated)] p-3">
            <span className="block text-[11px] text-[var(--text-muted)]">الدمج اليومي الأساسي</span>
            <span className="font-mono-num text-lg font-bold text-[var(--text-primary)]">
              {formatCompactNumber(potential.baselineDailyDamage)}
            </span>
          </div>
          <div className="rounded-lg bg-[var(--bg-elevated)] p-3">
            <span className="block text-[11px] text-[var(--text-muted)]">بعد الاستنفار الآن</span>
            <span className="font-mono-num text-lg font-bold text-emerald-700 dark:text-emerald-400">
              {formatCompactNumber(potential.mobilizedSurgeDamage)}
            </span>
          </div>
          <div className="rounded-lg bg-[var(--bg-elevated)] p-3">
            <span className="block text-[11px] text-[var(--text-muted)]">السقف الأقصى (+60%)</span>
            <span className="font-mono-num text-lg font-bold text-amber-700 dark:text-amber-400">
              {formatCompactNumber(potential.potentialMaxDailyDamage)}
            </span>
          </div>
          <div className="rounded-lg bg-[var(--bg-elevated)] p-3">
            <span className="block text-[11px] text-[var(--text-muted)]">القفزة والمستنفرون</span>
            <span className="font-mono-num text-lg font-bold text-[var(--accent-primary)]">
              +{potential.upliftPercent}% ({formatExactNumber(potential.estimatedActiveFighters)})
            </span>
          </div>
        </div>
      </section>

      {/* WarEra+ v2.0: Top Damage Makers, Strategic Resources, Level Histogram & Iraq Government */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Who Makes the Damage */}
        {data.topDamageMakers && data.topDamageMakers.length > 0 && (
          <section className="xl:col-span-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
              <h2 className="text-base font-bold text-[var(--text-primary)]">من يصنع الضرر؟ (أعلى مساهمي العينة)</h2>
              <span className="font-mono-num text-xs font-semibold text-[var(--accent-primary)]">
                أول {data.topDamageMakers.length} = {data.topDamageSharePercent ?? 0}% من العينة
              </span>
            </div>
            <div className="space-y-2.5">
              {data.topDamageMakers.slice(0, 8).map((maker, idx) => (
                <div key={maker.id} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[var(--text-primary)] font-medium">
                      <span className="font-mono-num text-[var(--text-muted)] ml-1.5">#{idx + 1}</span>
                      {(() => {
                        const found = data.iraqCitizensSample.find((c) => c.id === maker.id);
                        return found && onInspectCitizen ? (
                          <button
                            type="button"
                            onClick={() => onInspectCitizen(found)}
                            className="hover:text-[var(--accent-primary)] hover:underline underline-offset-2"
                          >
                            <bdi dir="ltr">{maker.username}</bdi>
                          </button>
                        ) : (
                          <bdi dir="ltr">{maker.username}</bdi>
                        );
                      })()}{' '}
                      <span className="font-mono-num text-[11px] text-[var(--text-muted)]">Lv.{maker.level}</span>
                    </span>
                    <span className="font-mono-num text-[var(--text-secondary)] whitespace-nowrap">
                      {formatCompactNumber(maker.weeklyDamage)}{' '}
                      <span className="text-[var(--accent-primary)]">({maker.sharePercent}%)</span>
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                    <div
                      className="h-full rounded-full bg-[var(--accent-primary)]"
                      style={{ width: `${Math.min(100, Math.max(4, maker.sharePercent))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Strategic Resources + Level Buckets */}
        <section className={`${data.topDamageMakers?.length ? 'xl:col-span-6' : 'xl:col-span-12'} rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-6`}>
          {data.allianceStrategicResources && data.allianceStrategicResources.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  الموارد الاستراتيجية لتحالف {data.alliance.name}
                </h2>
                <span className="text-[11px] text-[var(--text-muted)]">عتبات التفعيل: 1 / 4 / 9</span>
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {data.allianceStrategicResources.map((res) => (
                  <div
                    key={res.key}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs"
                  >
                    <div className="font-semibold text-[var(--text-primary)] truncate">
                      {res.labelAr.split('(')[0].trim()}
                    </div>
                    <div className="mt-1 flex items-center justify-between font-mono-num">
                      <span className="text-sm font-bold text-[var(--accent-primary)]">{res.count}</span>
                      <span className="flex items-center gap-1" aria-label={`مستوى التفعيل ${res.activeTiers} من 3`}>
                        {[1, 2, 3].map((dot) => (
                          <span
                            key={dot}
                            className={`h-2 w-2 rounded-full ${
                              dot <= res.activeTiers ? 'bg-emerald-500' : 'bg-[var(--border-subtle)]'
                            }`}
                          />
                        ))}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[10px] text-[var(--text-muted)]">{res.bonusLabelAr}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.levelBuckets && data.levelBuckets.length > 0 && (
            <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">توزيع مستويات عينة العراق</h3>
                <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
                  أقل من 20: {data.levelingUnder20Count ?? 0}
                </span>
              </div>
              <div className="grid grid-cols-6 gap-2 items-end h-24 pt-2">
                {data.levelBuckets.map((b) => (
                  <div key={b.label} className="flex flex-col items-center gap-1 h-full justify-end">
                    <span className="font-mono-num text-[10px] text-[var(--text-secondary)]">{b.count}</span>
                    <div
                      className="w-full rounded-t bg-emerald-500/80 min-h-[4px]"
                      style={{ height: `${Math.max(8, Math.min(100, b.percentage * 2.2))}%` }}
                    />
                    <span className="font-mono-num text-[10px] text-[var(--text-muted)]">{b.label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Live Iraq Government Snapshot */}
      {data.iraqGovernment && (
        <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
            <h2 className="text-sm font-bold text-[var(--text-primary)]">الحكومة العراقية الحالية (مباشر)</h2>
            <span className="font-mono-num text-xs text-[var(--text-muted)]">
              أعضاء البرلمان: {data.iraqGovernment.congressCount}
            </span>
          </div>
          <div className="flex flex-wrap gap-2.5 text-xs">
            {data.iraqGovernment.president && (
              <div className="rounded-lg border border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] px-3 py-1.5">
                <span className="text-[var(--accent-primary)] font-semibold">الرئيس: </span>
                <span className="font-bold text-[var(--text-primary)]">{data.iraqGovernment.president.username}</span>
              </div>
            )}
            {data.iraqGovernment.vicePresident && (
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5">
                <span className="text-[var(--text-muted)]">نائب الرئيس: </span>
                <span className="font-semibold text-[var(--text-primary)]">{data.iraqGovernment.vicePresident.username}</span>
              </div>
            )}
            {data.iraqGovernment.ministers.map((min) => (
              <div
                key={`${min.id}-${min.roleAr}`}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5"
              >
                <span className="text-[var(--text-muted)]">{min.roleAr}: </span>
                <span className="font-medium text-[var(--text-primary)]">{min.username}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Two-Column Lower Intelligence: Top Allied Partners & Scanned Iraqi Citizens */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Top Allied Countries Snapshot */}
        <section className="xl:col-span-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <h2 className="text-base font-bold text-[var(--text-primary)]">أقوى دول التحالف والحلفاء (أسبوعياً)</h2>
            <button
              type="button"
              onClick={() => onNavigateTab('countries')}
              className="text-xs text-[var(--accent-primary)] hover:text-[var(--accent-hover)]"
            >
              الكل ({data.alliesCount + data.alliance.memberCount})
            </button>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                  <th className="py-2 font-medium">الدولة</th>
                  <th className="py-2 font-medium">الدمج اليومي</th>
                  <th className="py-2 font-medium">المواطنون</th>
                  <th className="py-2 font-medium">الجبهات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {topAllies.map((country) => (
                  <tr
                    key={country.id}
                    className="hover:bg-[var(--bg-elevated)] transition-colors"
                  >
                    <td className="py-2.5">
                      <button
                        type="button"
                        onClick={() => onInspectCountry(country.id)}
                        className="font-medium text-[var(--text-primary)] hover:text-[var(--accent-primary)] text-right"
                      >
                        {countryCodeToFlag(country.code)} {country.nameAr}
                      </button>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        {country.isInIraqAlliance ? `تحالف ${data.alliance.name}` : 'حليف للعراق'}
                      </div>
                    </td>
                    <td className="py-2.5 font-mono-num text-[var(--text-secondary)]">
                      {formatCompactNumber(country.estimatedDailyDamage)}
                    </td>
                    <td className="py-2.5 font-mono-num text-[var(--text-secondary)]">
                      {formatExactNumber(country.activePopulation)}
                    </td>
                    <td className="py-2.5 font-mono-num text-[var(--text-secondary)]">
                      {country.activeWarsCount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Scanned Citizens Snapshot */}
        <section className="xl:col-span-7 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">عينة مواطني العراق المفحوصة</h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                حالة الكبسولة والنمط مبنية على قراءة المهارات وشريط الجوع والطاقة
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('fronts')}
              className="text-xs text-[var(--accent-primary)] hover:text-[var(--accent-hover)]"
            >
              فحص أي لاعب أو MU
            </button>
          </div>

          {data.iraqCitizensSample.length === 0 ? (
            <div className="py-10 text-center text-sm text-[var(--text-muted)]">
              لم تتوفر بيانات عينة مواطنين من المصدر الحالي. يمكنك فحص أي معرف لاعب من تبويب الجبهات والوحدات.
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                    <th className="py-2 font-medium">المواطن</th>
                    <th className="py-2 font-medium">المستوى</th>
                    <th className="py-2 font-medium">النمط</th>
                    <th className="py-2 font-medium">حالة الكبسولة</th>
                    <th className="py-2 font-medium">الدمج الأسبوعي</th>
                    <th className="py-2 font-medium">إجراء</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {data.iraqCitizensSample.slice(0, 8).map((citizen) => (
                    <tr key={citizen.id} className="hover:bg-[var(--bg-elevated)] transition-colors">
                      <td className="py-2.5">
                        {onInspectCitizen ? (
                          <button
                            type="button"
                            onClick={() => onInspectCitizen(citizen)}
                            className="font-medium text-[var(--text-primary)] hover:text-[var(--accent-primary)] hover:underline underline-offset-2 text-right"
                          >
                            <bdi dir="ltr">{citizen.username}</bdi>
                          </button>
                        ) : (
                          <div className="font-medium text-[var(--text-primary)]"><bdi dir="ltr">{citizen.username}</bdi></div>
                        )}
                        <div className="font-mono-num text-[11px] text-[var(--text-muted)]">
                          جوع {citizen.hungerCurrent}/{citizen.hungerMax} · طاقة {citizen.energyCurrent}/{citizen.energyMax}
                        </div>
                      </td>
                      <td className="py-2.5 font-mono-num text-[var(--text-secondary)]">{citizen.level}</td>
                      <td className="py-2.5 text-[var(--text-secondary)]">{getPlaystyleLabelAr(citizen.playstyle)}</td>
                      <td className="py-2.5">
                        {citizen.isPilled ? (
                          <span className="text-emerald-700 dark:text-emerald-400 font-medium">مكبسل (+{citizen.buffsPercent}%)</span>
                        ) : citizen.hasDebuff ? (
                          <span className="text-rose-700 dark:text-rose-400 font-medium">تأثير سلبي ({citizen.debuffsPercent}%)</span>
                        ) : citizen.isPillReady ? (
                          <span className="text-amber-700 dark:text-amber-400 font-medium">مستعد يكبسل</span>
                        ) : (
                          <span className="text-[var(--text-muted)]">طاقة/جوع منخفض</span>
                        )}
                      </td>
                      <td className="py-2.5 font-mono-num text-[var(--text-secondary)]">
                        {formatCompactNumber(citizen.weeklyDamage)}
                      </td>
                      <td className="py-2.5">
                        <button
                          type="button"
                          onClick={() => onOpenBuilderForCitizen(citizen)}
                          className="text-[var(--accent-primary)] hover:text-[var(--accent-hover)] underline underline-offset-2 whitespace-nowrap"
                        >
                          تحليل البيلد
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
