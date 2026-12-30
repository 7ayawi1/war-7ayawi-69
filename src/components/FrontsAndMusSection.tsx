import { Bell, Clock, History, Search, Send, Sparkles, Swords, Target } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type {
  AiAdvisorMode,
  BattleFront,
  CitizenSnapshot,
  LootOpportunity,
  MuSummary,
  OverviewPayload,
  WarHistoryPayload,
} from '../types/warera';
import {
  calculateCoalitionWarBill,
  forecastBattleOutcome,
} from '../lib/communityToolsMath';
import { calculateCombatCost } from '../lib/warCalculators';
import { getPlaystyleLabelAr } from '../lib/countryNamesAr';
import { countryCodeToFlag, formatCompactNumber, formatExactNumber, formatTimeArabic } from '../lib/formatters';
import { evaluatePlayerTitles } from '../lib/playerTitles';
import { getWarEraRequestHeaders } from '../lib/wareraApiKey';

interface FrontsAndMusSectionProps {
  activeFronts: BattleFront[];
  lootOpportunities?: LootOpportunity[];
  topMus: MuSummary[];
  overview?: OverviewPayload;
  initialMuId?: string | null;
  onClearInitialMuId?: () => void;
  onOpenBuilderForCitizen: (citizen: CitizenSnapshot) => void;
  onInspectCitizen?: (citizen: CitizenSnapshot) => void;
  onOpenAiAdvisor?: (mode: AiAdvisorMode, presetQuestion?: string) => void;
}

interface MuLookupResult {
  mu: MuSummary;
  members: CitizenSnapshot[];
  totalMembersInMu: number;
  scannedCount: number;
  fetchedAt: string;
}

const DISCORD_WEBHOOK_STORAGE_KEY = 'war7ayawi_discord_webhook_url';

function formatElapsedFrontTimer(createdAt: string | undefined, nowMs: number): string {
  if (!createdAt) return 'جولة 6 ساعات نشطة';
  const start = Date.parse(createdAt);
  if (!Number.isFinite(start)) return 'جولة 6 ساعات نشطة';
  const elapsedSec = Math.max(0, Math.floor((nowMs - start) / 1000));
  const roundLenSec = 6 * 3600;
  const remSec = Math.max(0, roundLenSec - (elapsedSec % roundLenSec));
  const h = Math.floor(remSec / 3600);
  const m = Math.floor((remSec % 3600) / 60);
  const s = remSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function FrontsAndMusSection({
  activeFronts,
  lootOpportunities = [],
  topMus,
  overview,
  initialMuId,
  onClearInitialMuId,
  onOpenBuilderForCitizen,
  onInspectCitizen,
  onOpenAiAdvisor,
}: FrontsAndMusSectionProps) {
  const [frontFilter, setFrontFilter] = useState<'coalition' | 'all'>('coalition');
  const [countryFilter, setCountryFilter] = useState<string>('all');

  const [muQuery, setMuQuery] = useState('');
  const [muLoading, setMuLoading] = useState(false);
  const [muError, setMuError] = useState<string | null>(null);
  const [muResult, setMuResult] = useState<MuLookupResult | null>(null);

  const [userQuery, setUserQuery] = useState('');
  const [userLoading, setUserLoading] = useState(false);
  const [userError, setUserError] = useState<string | null>(null);
  const [userResult, setUserResult] = useState<CitizenSnapshot | null>(null);
  const [userMatches, setUserMatches] = useState<CitizenSnapshot[]>([]);

  // P0: Live Countdown Clock
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // P0: Readiness-Filtered Bounty Hunter
  const [bountyScope, setBountyScope] = useState<'all' | 'coalition'>('all');
  const [minBountyPool, setMinBountyPool] = useState<number>(0);
  const [readinessFilter, setReadinessFilter] = useState<'pilled' | 'ready' | 'debuffed'>('pilled');

  // P0: Discord Webhook Automation
  const [webhookUrl, setWebhookUrl] = useState<string>(() => {
    try {
      return window.localStorage.getItem(DISCORD_WEBHOOK_STORAGE_KEY) ?? '';
    } catch {
      return '';
    }
  });
  const [discordPreset, setDiscordPreset] = useState<'bounty' | 'fronts' | 'pills' | 'custom'>('bounty');
  const [customDiscordMsg, setCustomDiscordMsg] = useState('');
  const [discordSending, setDiscordSending] = useState(false);
  const [discordStatus, setDiscordStatus] = useState<{ ok: boolean; text: string } | null>(null);

  // Battle Outcome Forecaster
  const leadFront = activeFronts[0];
  const [ourDmg, setOurDmg] = useState<number>(leadFront?.attackerDamage || 1_800_000);
  const [enemyDmg, setEnemyDmg] = useState<number>(leadFront?.defenderDamage || 2_250_000);
  const [ourDpm, setOurDpm] = useState<number>(18_000);
  const [enemyDpm, setEnemyDpm] = useState<number>(11_000);
  const [hoursRem, setHoursRem] = useState<number>(3.5);

  const flipForecast = useMemo(
    () => forecastBattleOutcome(ourDmg, enemyDmg, ourDpm, enemyDpm, hoursRem),
    [ourDmg, enemyDmg, ourDpm, enemyDpm, hoursRem]
  );

  // Combat Cost + Coalition War Bill
  const [ccAvgHit, setCcAvgHit] = useState<number>(920);
  const [ccHits, setCcHits] = useState<number>(120);
  const [ccWeaponPrice, setCcWeaponPrice] = useState<number>(480);
  const [ccAmmoPrice, setCcAmmoPrice] = useState<number>(1.8);
  const [ccFoodPrice, setCcFoodPrice] = useState<number>(12);
  const [ccPillPrice, setCcPillPrice] = useState<number>(420);
  const [ccBountyRate, setCcBountyRate] = useState<number>(28000);
  const [ccHqPct, setCcHqPct] = useState<number>(25);

  const combatCost = useMemo(
    () =>
      calculateCombatCost({
        avgDamagePerHit: ccAvgHit,
        hitsCount: ccHits,
        weaponPrice: ccWeaponPrice,
        weaponDurability: 100,
        ammoUnitPrice: ccAmmoPrice,
        foodUnitPrice: ccFoodPrice,
        hitsPerFood: 4,
        pillUnitPrice: ccPillPrice,
        pillsUsed: 1,
        bountyPer1000Damage: ccBountyRate / 1000,
        muHqBonusPercent: ccHqPct,
      }),
    [ccAvgHit, ccHits, ccWeaponPrice, ccAmmoPrice, ccFoodPrice, ccPillPrice, ccBountyRate, ccHqPct]
  );

  const [billTargetDmg, setBillTargetDmg] = useState<number>(25_000_000);
  const [billCostPer1M, setBillCostPer1M] = useState<number>(14_000);
  const [billNations, setBillNations] = useState<number>(overview?.alliance.memberCount ?? 18);
  const [billIraqSharePct, setBillIraqSharePct] = useState<number>(20);
  const [billLootPool, setBillLootPool] = useState<number>(lootOpportunities[0]?.moneyPool ?? 85_000);

  const warBill = useMemo(
    () =>
      calculateCoalitionWarBill({
        targetDamage: billTargetDmg,
        costPer1mDamage: billCostPer1M,
        participatingNations: billNations,
        iraqSharePercent: billIraqSharePct,
        expectedLootPool: billLootPool,
      }),
    [billTargetDmg, billCostPer1M, billNations, billIraqSharePct, billLootPool]
  );

  // P2: Past Battles Archive
  const [warHistory, setWarHistory] = useState<WarHistoryPayload | null>(null);
  const [pastFilter, setPastFilter] = useState<'all' | 'coalition'>('all');

  useEffect(() => {
    let active = true;
    fetch('/api/warera/war-history')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d) setWarHistory(d as WarHistoryPayload);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const availableFrontCountries = useMemo(() => {
    const map = new Map<string, { code: string; nameAr: string }>();
    for (const f of activeFronts) {
      if (f.attackerName) map.set(f.attackerName, { code: f.attackerCode, nameAr: f.attackerName });
      if (f.defenderName) map.set(f.defenderName, { code: f.defenderCode, nameAr: f.defenderName });
    }
    for (const op of lootOpportunities) {
      if (op.attackerName) map.set(op.attackerName, { code: op.attackerCode, nameAr: op.attackerName });
      if (op.defenderName) map.set(op.defenderName, { code: op.defenderCode, nameAr: op.defenderName });
    }
    for (const m of topMus) {
      if (m.countryName) map.set(m.countryName, { code: m.countryCode, nameAr: m.countryName });
    }
    return Array.from(map.values()).sort((a, b) => a.nameAr.localeCompare(b.nameAr, 'ar'));
  }, [activeFronts, lootOpportunities, topMus]);

  const visibleFronts = activeFronts
    .filter((f) => (frontFilter === 'coalition' ? f.involvesIraq || f.involvesAlliance || f.involvesAlly : true))
    .filter((f) => countryFilter === 'all' || f.attackerName === countryFilter || f.defenderName === countryFilter);

  const filteredBounties = useMemo(() => {
    return lootOpportunities
      .filter((op) => (bountyScope === 'coalition' ? op.involvesCoalition : true))
      .filter((op) => countryFilter === 'all' || op.attackerName === countryFilter || op.defenderName === countryFilter)
      .filter((op) => op.moneyPool >= minBountyPool);
  }, [lootOpportunities, bountyScope, minBountyPool, countryFilter]);

  async function scanMu(muId: string) {
    const id = muId.trim();
    if (!id) {
      setMuError('يرجى إدخال معرف الوحدة العسكرية (MU ID).');
      return;
    }
    setMuQuery(id);
    setMuLoading(true);
    setMuError(null);
    try {
      const res = await fetch(`/api/warera/lookup-mu?id=${encodeURIComponent(id)}`, {
        headers: getWarEraRequestHeaders(),
      });
      const json = await res.json();
      if (!res.ok) {
        setMuError(json.error || 'تعذر فحص الوحدة العسكرية.');
        setMuResult(null);
      } else {
        setMuResult(json);
      }
    } catch {
      setMuError('حدث خطأ أثناء الاتصال بالخادم لفحص الوحدة العسكرية.');
    } finally {
      setMuLoading(false);
    }
  }

  useEffect(() => {
    if (initialMuId && initialMuId.trim()) {
      void scanMu(initialMuId);
      onClearInitialMuId?.();
    }
  }, [initialMuId, onClearInitialMuId]);

  async function sendDiscordAlert() {
    const trimmed = webhookUrl.trim();
    if (!trimmed) {
      setDiscordStatus({ ok: false, text: 'يرجى إدخال رابط Discord Webhook أولاً.' });
      return;
    }
    try {
      window.localStorage.setItem(DISCORD_WEBHOOK_STORAGE_KEY, trimmed);
    } catch {
      // ignore storage errors
    }

    let title = 'تنبيه غرفة عمليات War 7ayawi';
    let message = customDiscordMsg.trim();
    if (discordPreset === 'bounty') {
      const topOp = filteredBounties[0] ?? lootOpportunities[0];
      title = 'تنبيه فرص الغنائم والعقود (Bounty Alert)';
      message = topOp
        ? `أعلى عقد حالياً: ${topOp.attackerName} × ${topOp.defenderName} (${topOp.sideName}) — مجمع مالي: ${formatExactNumber(topOp.moneyPool)} عملة (${topOp.ordersCount} أمر).`
        : 'لا توجد عقود غنائم كبيرة متاحة في هذه اللحظة.';
    } else if (discordPreset === 'fronts') {
      title = 'ملخص الجبهات النشطة للعراق والتحالف';
      const iraqFronts = activeFronts.filter((f) => f.involvesIraq || f.involvesAlliance);
      message =
        iraqFronts.length > 0
          ? iraqFronts
              .slice(0, 3)
              .map((f) => `• ${f.attackerName} ضد ${f.defenderName}: ${formatCompactNumber(f.attackerDamage)} vs ${formatCompactNumber(f.defenderDamage)}`)
              .join('\n')
          : `عدد الجبهات الكلية الجارية الآن: ${activeFronts.length} جبهة.`;
    } else if (discordPreset === 'pills' && overview) {
      title = 'تقرير جاهزية الكبسولات (Pills & Debuff Status)';
      message = `العراق — مكبسل: ${overview.iraqPillStats.pilledCount} | مستعد للكبسة: ${overview.iraqPillStats.readyToPillCount} | تأثير سلبي: ${overview.iraqPillStats.debuffedCount}\nالتحالف (${overview.alliance.name}) — مكبسل: ${overview.alliancePillStats.pilledCount} | مستعد: ${overview.alliancePillStats.readyToPillCount}`;
    }

    setDiscordSending(true);
    setDiscordStatus(null);
    try {
      const res = await fetch('/api/warera/discord-notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          webhookUrl: trimmed,
          title,
          message: message || 'تنبيه عملياتي مباشر من منصة War 7ayawi.',
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setDiscordStatus({ ok: false, text: json.error || 'تعذر إرسال التنبيه إلى Discord.' });
      } else {
        setDiscordStatus({ ok: true, text: 'تم إرسال التنبيه إلى قناة Discord بنجاح!' });
      }
    } catch {
      setDiscordStatus({ ok: false, text: 'حدث خطأ أثناء الاتصال بالخادم لإرسال تنبيه Discord.' });
    } finally {
      setDiscordSending(false);
    }
  }

  async function runCitizenSearch(queryText: string) {
    const q = queryText.trim();
    if (!q) {
      setUserError('يرجى إدخال اسم اللاعب أو معرفه (Username أو User ID).');
      return;
    }
    setUserQuery(q);
    setUserLoading(true);
    setUserError(null);
    try {
      const res = await fetch(`/api/warera/lookup-user?q=${encodeURIComponent(q)}`, {
        headers: getWarEraRequestHeaders(),
      });
      const json = await res.json();
      if (!res.ok) {
        setUserError(json.error || 'تعذر العثور على اللاعب.');
        setUserResult(null);
        setUserMatches([]);
      } else {
        setUserResult(json.citizen);
        setUserMatches(Array.isArray(json.matches) ? json.matches : [json.citizen]);
      }
    } catch {
      setUserError('حدث خطأ أثناء الاتصال بالخادم لفحص اللاعب.');
    } finally {
      setUserLoading(false);
    }
  }

  async function scanCitizen(e: React.FormEvent) {
    e.preventDefault();
    await runCitizenSearch(userQuery);
  }

  return (
    <div className="space-y-8">
      {/* Live Citizen & MU Scanners */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* MU Scanner */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <h1 className="text-lg font-bold text-[var(--text-primary)]">فاحص الوحدة العسكرية (MU Readiness Scanner)</h1>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            أدخل معرف الوحدة (أو اختر وحدة من القائمة أدناه) لفحص الأعضاء مباشرة ومعرفة عدد المكبسلين والتأثيرات السلبية والاستعداد والأنماط.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void scanMu(muQuery);
            }}
            className="mt-4 flex gap-2"
          >
            <label htmlFor="mu-id-input" className="sr-only">
              معرف الوحدة العسكرية
            </label>
            <input
              id="mu-id-input"
              type="text"
              value={muQuery}
              onChange={(e) => setMuQuery(e.target.value)}
              placeholder="مثال: 698c31a3ac44388ff13ea32a"
              className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono-num text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
            <button
              type="submit"
              disabled={muLoading}
              className="rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60 whitespace-nowrap"
            >
              {muLoading ? 'جارٍ الفحص...' : 'فحص الوحدة'}
            </button>
          </form>

          {muError && <p className="mt-3 text-xs text-rose-600 dark:text-rose-400">{muError}</p>}

          {muResult && (
            <div className="mt-5 space-y-4 border-t border-[var(--border-subtle)] pt-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-[var(--text-primary)]">
                    {countryCodeToFlag(muResult.mu.countryCode)} {muResult.mu.name}
                  </h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    {muResult.mu.countryName} · المستوى {muResult.mu.level} · تم فحص {muResult.scannedCount} من أصل{' '}
                    {muResult.totalMembersInMu} عضو
                  </p>
                </div>
                <div className="font-mono-num text-xs font-semibold text-[var(--accent-primary)]">
                  دمج أسبوعي: {formatCompactNumber(muResult.mu.weeklyDamage)}
                </div>
              </div>

              {muResult.mu.pillStats && muResult.mu.roleBreakdown && (
                <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 flex items-center gap-2">
                    <img src="/assets/warera/items/cocain.png" alt="مكبسل" className="h-6 w-6 object-contain shrink-0" />
                    <div>
                      <span className="text-[var(--text-muted)]">مكبسل</span>
                      <div className="mt-0.5 font-mono-num text-sm font-bold text-emerald-700 dark:text-emerald-400">
                        {muResult.mu.pillStats.pilledCount}
                      </div>
                    </div>
                  </div>
                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5">
                    <span className="text-[var(--text-muted)]">تأثير سلبي</span>
                    <div className="mt-0.5 font-mono-num text-sm font-bold text-rose-700 dark:text-rose-400">
                      {muResult.mu.pillStats.debuffedCount}
                    </div>
                  </div>
                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5">
                    <span className="text-[var(--text-muted)]">مستعد يكبسل</span>
                    <div className="mt-0.5 font-mono-num text-sm font-bold text-amber-700 dark:text-amber-400">
                      {muResult.mu.pillStats.readyToPillCount}
                    </div>
                  </div>
                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5">
                    <span className="text-[var(--text-muted)]">حربي / ايكو / لوتر</span>
                    <div className="mt-0.5 font-mono-num text-sm font-bold text-[var(--text-primary)]">
                      {muResult.mu.roleBreakdown.war} / {muResult.mu.roleBreakdown.eco} /{' '}
                      {muResult.mu.roleBreakdown.looter}
                    </div>
                  </div>
                </div>
              )}

              {muResult.members.length > 0 && (
                <div className="max-h-56 overflow-y-auto rounded-lg border border-[var(--border-subtle)]">
                  <table className="w-full text-right text-xs">
                    <thead className="sticky top-0 bg-[var(--bg-elevated)] text-[var(--text-muted)] border-b border-[var(--border-subtle)]">
                      <tr>
                        <th className="px-3 py-2 font-medium">العضو</th>
                        <th className="px-2 py-2 font-medium">النمط</th>
                        <th className="px-2 py-2 font-medium">الحالة</th>
                        <th className="px-2 py-2 font-medium">الأسبوعي</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {muResult.members.map((m) => (
                        <tr key={m.id} className="hover:bg-[var(--bg-elevated)]">
                          <td className="px-3 py-2 text-[var(--text-primary)]">
                            {onInspectCitizen ? (
                              <button
                                type="button"
                                onClick={() => onInspectCitizen(m)}
                                className="font-semibold text-right hover:text-[var(--accent-primary)] hover:underline underline-offset-2"
                              >
                                <bdi dir="ltr">{m.username}</bdi>
                              </button>
                            ) : (
                              <bdi dir="ltr">{m.username}</bdi>
                            )}
                          </td>
                          <td className="px-2 py-2 text-[var(--text-secondary)]">{getPlaystyleLabelAr(m.playstyle)}</td>
                          <td className="px-2 py-2">
                            {m.isPilled ? (
                              <span className="text-emerald-700 dark:text-emerald-400">مكبسل</span>
                            ) : m.hasDebuff ? (
                              <span className="text-rose-700 dark:text-rose-400">تأثير سلبي</span>
                            ) : m.isPillReady ? (
                              <span className="text-amber-700 dark:text-amber-400">مستعد</span>
                            ) : (
                              <span className="text-[var(--text-muted)]">غير جاهز</span>
                            )}
                          </td>
                          <td className="px-2 py-2 font-mono-num text-[var(--text-secondary)]">
                            {formatCompactNumber(m.weeklyDamage)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Direct Player Scanner */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">فاحص المواطن المباشر (Citizen Live Lookup)</h2>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            ابحث باسم أي لاعب (Username) أو معرفه (User ID) لعرض مهاراته وألقابه وتوليد بطاقة PNG خاصة به.
          </p>

          <form onSubmit={scanCitizen} className="mt-4 flex gap-2">
            <label htmlFor="citizen-id-input" className="sr-only">
              اسم اللاعب أو معرفه
            </label>
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                id="citizen-id-input"
                type="text"
                value={userQuery}
                onChange={(e) => setUserQuery(e.target.value)}
                placeholder="مثال: 7ayawi أو overseer أو khaleesi أو User ID"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2 pr-9 pl-3 font-mono-num text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={userLoading}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--text-primary)] px-4 py-2 text-xs font-semibold text-[var(--bg-canvas)] hover:opacity-90 disabled:opacity-60 whitespace-nowrap"
            >
              {userLoading ? 'جارٍ البحث...' : 'فحص اللاعب'}
            </button>
          </form>

          {userError && <p className="mt-3 text-xs text-rose-600 dark:text-rose-400">{userError}</p>}

          {userResult ? (
            <div className="mt-5 space-y-4 border-t border-[var(--border-subtle)] pt-4">
              {(() => {
                const ev = evaluatePlayerTitles(userResult);
                return (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <button
                          type="button"
                          onClick={() => onInspectCitizen?.(userResult)}
                          className="text-base font-bold text-[var(--text-primary)] hover:text-[var(--accent-primary)] hover:underline underline-offset-2 text-right"
                        >
                          {countryCodeToFlag(userResult.countryCode)} <bdi dir="ltr">{userResult.username}</bdi>
                        </button>
                        <p className="text-xs text-[var(--text-muted)]">
                          {userResult.countryName} · المستوى {userResult.level} · النمط:{' '}
                          {getPlaystyleLabelAr(userResult.playstyle)}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {onInspectCitizen && (
                          <button
                            type="button"
                            onClick={() => onInspectCitizen(userResult)}
                            className="rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-bold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
                          >
                            عرض البطاقة والألقاب PNG
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenBuilderForCitizen(userResult)}
                          className="rounded-lg border border-[var(--accent-primary)] bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:opacity-90"
                        >
                          استيراد للبناء
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${ev.badgeClass}`}>
                        {ev.rarityLabelAr} ({ev.titles.length})
                      </span>
                      {ev.titles.map((t) => (
                        <span key={t.id} className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${ev.badgeClass}`}>
                          {t.labelAr}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })()}

              <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                <div>
                  <span className="text-[var(--text-muted)]">الدمج الأسبوعي</span>
                  <div className="mt-0.5 font-mono-num font-bold text-[var(--text-primary)]">
                    {formatCompactNumber(userResult.weeklyDamage)}
                  </div>
                </div>
                <div>
                  <span className="text-[var(--text-muted)]">الدمج اليومي</span>
                  <div className="mt-0.5 font-mono-num font-bold text-[var(--accent-primary)]">
                    {formatCompactNumber(userResult.estimatedDailyDamage)}
                  </div>
                </div>
                <div>
                  <span className="text-[var(--text-muted)]">التوتل</span>
                  <div className="mt-0.5 font-mono-num font-bold text-[var(--text-secondary)]">
                    {formatCompactNumber(userResult.totalDamage)}
                  </div>
                </div>
                <div>
                  <span className="text-[var(--text-muted)]">حالة الكبسولة</span>
                  <div className="mt-0.5 font-semibold">
                    {userResult.isPilled ? (
                      <span className="text-emerald-700 dark:text-emerald-400">مكبسل (+{userResult.buffsPercent}%)</span>
                    ) : userResult.hasDebuff ? (
                      <span className="text-rose-700 dark:text-rose-400">تأثير سلبي ({userResult.debuffsPercent}%)</span>
                    ) : userResult.isPillReady ? (
                      <span className="text-amber-700 dark:text-amber-400">مستعد يكبسل</span>
                    ) : (
                      <span className="text-[var(--text-muted)]">شريط منخفض</span>
                    )}
                  </div>
                </div>
              </div>

              {userMatches.length > 1 && (
                <div className="border-t border-[var(--border-subtle)] pt-3 space-y-2">
                  <span className="block text-[11px] font-semibold text-[var(--text-muted)]">
                    نتائج مطابقة أخرى ({userMatches.length - 1}):
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {userMatches.slice(1).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setUserResult(m);
                          onInspectCitizen?.(m);
                        }}
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                      >
                        {countryCodeToFlag(m.countryCode)} <bdi dir="ltr">{m.username}</bdi> · Lv.{m.level}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="mt-5 border-t border-[var(--border-subtle)] pt-4 text-xs text-[var(--text-muted)] flex flex-wrap items-center gap-2">
              <span>بحث سريع:</span>
              {['7ayawi', 'overseer', 'khaleesi'].map((sampleName) => (
                <button
                  key={sampleName}
                  type="button"
                  onClick={() => void runCitizenSearch(sampleName)}
                  className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 font-mono-num text-[var(--accent-primary)] hover:border-[var(--accent-primary)]"
                >
                  <bdi dir="ltr">{sampleName}</bdi>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* P0: Readiness-Filtered Bounty Hunter */}
      {lootOpportunities.length > 0 && (
        <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
                <img src="/assets/warera/items/case2.png" alt="فرص الغنائم" className="h-5 w-5 object-contain" />
                <span>صائد الغنائم والعقود المفلتر حسب جاهزيتك (P0 Bounty Hunter)</span>
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                فلترة فورية حسب النطاق والحد الأدنى للمجمع المالي وحالة الكبسولة الحالية.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                aria-label="تصفية حسب الدولة"
                value={countryFilter}
                onChange={(e) => setCountryFilter(e.target.value)}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[var(--text-primary)] max-w-[180px]"
              >
                <option value="all">كل الدول ({availableFrontCountries.length})</option>
                {availableFrontCountries.map((c) => (
                  <option key={c.nameAr} value={c.nameAr}>
                    {countryCodeToFlag(c.code)} {c.nameAr}
                  </option>
                ))}
              </select>
              <select
                aria-label="نطاق العقود"
                value={bountyScope}
                onChange={(e) => setBountyScope(e.target.value as 'all' | 'coalition')}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[var(--text-primary)]"
              >
                <option value="all">كل الجبهات العالمية</option>
                <option value="coalition">جبهات العراق والتحالف فقط</option>
              </select>
              <select
                aria-label="الحد الأدنى للمجمع المالي"
                value={minBountyPool}
                onChange={(e) => setMinBountyPool(Number(e.target.value))}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[var(--text-primary)]"
              >
                <option value={0}>كل المجمعات</option>
                <option value={10000}>10k+ عملة</option>
                <option value={50000}>50k+ عملة</option>
                <option value={100000}>100k+ عملة</option>
              </select>
              <select
                aria-label="حالة الكبسولة للغنائم"
                value={readinessFilter}
                onChange={(e) => setReadinessFilter(e.target.value as 'pilled' | 'ready' | 'debuffed')}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[var(--text-primary)]"
              >
                <option value="pilled">حالتك: مكبسل (+60%)</option>
                <option value="ready">حالتك: مستعد للكبسة</option>
                <option value="debuffed">حالتك: تأثير سلبي (-20%)</option>
              </select>
            </div>
          </div>

          {readinessFilter === 'debuffed' && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
              تنبيه التأثير السلبي: الضرب الآن يخفض ناتجك بنسبة 20% ويرفع تكلفة كل 1M دمج. يُنصح بالانتظار أو استهداف المجمعات الضخمة فقط.
            </div>
          )}

          {filteredBounties.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">لا توجد عقود تطابق شروط الفلتر الحالي.</p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {filteredBounties.slice(0, 8).map((op) => {
                const effBonusLabel =
                  readinessFilter === 'pilled'
                    ? 'عائد مرتفع (+60%)'
                    : readinessFilter === 'ready'
                      ? 'جاهز للتفعيل'
                      : 'ربحية منخفضة (ديباف)';
                return (
                  <div
                    key={`${op.battleId}-${op.side}`}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-[var(--text-primary)] truncate">
                        {countryCodeToFlag(op.attackerCode)} {op.attackerName} × {countryCodeToFlag(op.defenderCode)} {op.defenderName}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[var(--text-muted)]">
                      <span>الجهة: <strong className="text-[var(--text-secondary)]">{op.sideName}</strong></span>
                      <span className={readinessFilter === 'debuffed' ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'}>
                        {effBonusLabel}
                      </span>
                    </div>
                    <div className="flex items-center justify-between font-mono-num pt-1 border-t border-[var(--border-subtle)]">
                      <span className="font-bold text-emerald-700 dark:text-emerald-400">
                        {op.moneyPool > 0 ? `${formatExactNumber(op.moneyPool)} عملة` : 'أوامر دولة فقط'}
                      </span>
                      <span className="text-[var(--text-muted)]">{op.ordersCount} أمر</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* P0: Real Discord Webhook Alert Panel */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
              <Bell className="h-4 w-4 text-[var(--accent-primary)]" />
              <span>مركز تنبيهات Discord Webhook الحقيقي (P0)</span>
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              أرسل إشعاراً فورياً إلى غرفة قيادة Discord الخاصة بالعراق أو التحالف عند ارتفاع الغنائم أو تغير الجبهات.
            </p>
          </div>
          {onOpenAiAdvisor && (
            <button
              type="button"
              onClick={() => onOpenAiAdvisor('warRoom', 'جهّز إحاطة عسكرية سريعة لغرفة عمليات العراق لإرسالها إلى Discord الآن.')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-primary)] bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-primary)]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>صياغة إحاطة بالذكاء</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 text-xs">
          <label className="block space-y-1 md:col-span-2">
            <span className="text-[var(--text-muted)]">رابط Discord Webhook (يُحفظ محلياً في متصفحك)</span>
            <input
              type="url"
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              placeholder="https://discord.com/api/webhooks/..."
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono-num text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[var(--text-muted)]">قالب التنبيه الجاهز</span>
            <select
              value={discordPreset}
              onChange={(e) => setDiscordPreset(e.target.value as typeof discordPreset)}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
            >
              <option value="bounty">أعلى عقد غنائم مباشر</option>
              <option value="fronts">ملخص الجبهات النشطة</option>
              <option value="pills">تقرير المكبسلين والاستعداد</option>
              <option value="custom">رسالة مخصصة</option>
            </select>
          </label>
        </div>

        {discordPreset === 'custom' && (
          <textarea
            rows={2}
            value={customDiscordMsg}
            onChange={(e) => setCustomDiscordMsg(e.target.value)}
            placeholder="اكتب نص التنبيه المخصص لإرساله إلى Discord..."
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs text-[var(--text-primary)]"
          />
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            {discordStatus && (
              <span className={`text-xs font-semibold ${discordStatus.ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                {discordStatus.text}
              </span>
            )}
          </div>
          <button
            type="button"
            disabled={discordSending}
            onClick={() => void sendDiscordAlert()}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-bold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
          >
            <Send className="h-3.5 w-3.5" />
            <span>{discordSending ? 'جارٍ الإرسال...' : 'إرسال تنبيه الآن إلى Discord'}</span>
          </button>
        </div>
      </section>

      {/* Active Fronts with Live Countdown Timers */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              الجبهات والمعارك النشطة ({visibleFronts.length})
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              متابعة فورية للمعارك الجارية الآن مع مؤقت عد تنازلي حي للجولة.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="تصفية الجبهات حسب الدولة"
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] max-w-[180px]"
            >
              <option value="all">كل الدول ({availableFrontCountries.length})</option>
              {availableFrontCountries.map((c) => (
                <option key={c.nameAr} value={c.nameAr}>
                  {countryCodeToFlag(c.code)} {c.nameAr}
                </option>
              ))}
            </select>
            <div className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1">
              <button
                type="button"
                onClick={() => setFrontFilter('coalition')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  frontFilter === 'coalition'
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-fg)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                العراق والتحالف والحلفاء
              </button>
              <button
                type="button"
                onClick={() => setFrontFilter('all')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  frontFilter === 'all'
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-fg)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                كل الجبهات النشطة ({activeFronts.length})
              </button>
            </div>
          </div>
        </div>

        {visibleFronts.length === 0 ? (
          <div className="py-10 text-center text-sm text-[var(--text-muted)]">
            لا توجد جبهات نشطة حالياً في هذا النطاق. يمكنك التبديل لعرض كل الجبهات النشطة.
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            {visibleFronts.map((front) => {
              const totalDmg = front.attackerDamage + front.defenderDamage;
              const totalHits = front.attackerHits + front.defenderHits;
              const atkPct =
                totalDmg > 0
                  ? Math.round((front.attackerDamage / totalDmg) * 100)
                  : totalHits > 0
                    ? Math.round((front.attackerHits / totalHits) * 100)
                    : 50;
              return (
                <div
                  key={front.id}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
                    <span>نوع الجبهة: {front.type === 'resistance' ? 'مقاومة' : 'غزو نظامي'}</span>
                    <span className="inline-flex items-center gap-1 font-mono-num text-[var(--accent-primary)]">
                      <Clock className="h-3 w-3" />
                      {formatElapsedFrontTimer(front.createdAt, nowMs)}
                    </span>
                    <span>
                      {front.involvesIraq
                        ? 'مشاركة عراقية'
                        : front.involvesAlliance
                          ? 'مشاركة من التحالف'
                          : front.involvesAlly
                            ? 'دولة حليفة'
                            : 'جبهة دولية'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-sm font-semibold">
                    <div className="text-[var(--text-primary)]">
                      {countryCodeToFlag(front.attackerCode)} {front.attackerName}
                    </div>
                    <span className="text-xs text-[var(--text-muted)]">ضد</span>
                    <div className="text-[var(--text-primary)]">
                      {countryCodeToFlag(front.defenderCode)} {front.defenderName}
                    </div>
                  </div>

                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--border-subtle)] flex">
                    <div className="bg-amber-500 h-full" style={{ width: `${atkPct}%` }} />
                    <div className="bg-sky-500 h-full flex-1" />
                  </div>

                  <div className="flex items-center justify-between font-mono-num text-xs text-[var(--text-secondary)]">
                    <span>
                      {formatCompactNumber(front.attackerDamage)} ({formatExactNumber(front.attackerHits)} ضربة)
                    </span>
                    <span>
                      {formatCompactNumber(front.defenderDamage)} ({formatExactNumber(front.defenderHits)} ضربة)
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Battle Forecaster + Combat Cost & Coalition War Bill */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Battle Outcome Forecaster */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
          <div className="border-b border-[var(--border-subtle)] pb-3">
            <h2 className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
              <Target className="h-4 w-4 text-[var(--accent-primary)]" />
              <span>متنبئ نتيجة المعركة وزمن الانقلاب</span>
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              يحسب الدمج النهائي المتوقع وعدد الدقائق لقلب النتيجة بناءً على وتيرة الضرب الحالية.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
            <label className="space-y-1">
              <span className="text-[var(--text-muted)]">دمجنا الحالي</span>
              <input type="number" value={ourDmg} onChange={(e) => setOurDmg(Number(e.target.value) || 0)} className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono-num text-[var(--text-primary)]" />
            </label>
            <label className="space-y-1">
              <span className="text-[var(--text-muted)]">دمج الخصم</span>
              <input type="number" value={enemyDmg} onChange={(e) => setEnemyDmg(Number(e.target.value) || 0)} className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono-num text-[var(--text-primary)]" />
            </label>
            <label className="space-y-1">
              <span className="text-[var(--text-muted)]">ساعات متبقية</span>
              <input type="number" step="0.5" value={hoursRem} onChange={(e) => setHoursRem(Number(e.target.value) || 0)} className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono-num text-[var(--text-primary)]" />
            </label>
            <label className="space-y-1">
              <span className="text-[var(--text-muted)]">وتيرتنا / دقيقة</span>
              <input type="number" value={ourDpm} onChange={(e) => setOurDpm(Number(e.target.value) || 0)} className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono-num text-[var(--text-primary)]" />
            </label>
            <label className="space-y-1">
              <span className="text-[var(--text-muted)]">وتيرة الخصم / دقيقة</span>
              <input type="number" value={enemyDpm} onChange={(e) => setEnemyDpm(Number(e.target.value) || 0)} className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono-num text-[var(--text-primary)]" />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3 rounded-lg bg-[var(--bg-elevated)] p-3.5 text-xs sm:grid-cols-4">
            <div>
              <span className="text-[var(--text-muted)]">توقع الفوز</span>
              <div className={`mt-1 font-bold ${flipForecast.ourWinChance ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
                {flipForecast.ourWinChance ? 'الفوز لصالحنا' : 'تفوق للخصم'}
              </div>
            </div>
            <div>
              <span className="text-[var(--text-muted)]">نهايتنا المتوقعة</span>
              <div className="mt-1 font-mono-num font-bold text-[var(--text-primary)]">
                {formatCompactNumber(flipForecast.projectedOurFinal)}
              </div>
            </div>
            <div>
              <span className="text-[var(--text-muted)]">نهاية الخصم</span>
              <div className="mt-1 font-mono-num font-bold text-[var(--text-secondary)]">
                {formatCompactNumber(flipForecast.projectedEnemyFinal)}
              </div>
            </div>
            <div>
              <span className="text-[var(--text-muted)]">زمن الانقلاب</span>
              <div className="mt-1 font-mono-num font-bold text-[var(--accent-primary)]">
                {flipForecast.minutesToFlip !== null ? `${flipForecast.minutesToFlip} دقيقة` : '—'}
              </div>
            </div>
          </div>
        </div>

        {/* Combat Expense & Coalition War Bill */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
          <div className="border-b border-[var(--border-subtle)] pb-3">
            <h2 className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
              <Swords className="h-4 w-4 text-[var(--accent-primary)]" />
              <span>تكلفة المعركة الفردية وفاتورة الحرب للتحالف</span>
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              حساب تكلفة كل 1K/1M دمج، نقطة التعادل للغنائم، وتقاسم فاتورة التحالف.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
            <label className="space-y-1">
              <span className="text-[var(--text-muted)]">متوسط الضربة</span>
              <input type="number" value={ccAvgHit} onChange={(e) => setCcAvgHit(Number(e.target.value) || 1)} className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1.5 font-mono-num text-[var(--text-primary)]" />
            </label>
            <label className="space-y-1">
              <span className="text-[var(--text-muted)]">عدد الضربات</span>
              <input type="number" value={ccHits} onChange={(e) => setCcHits(Number(e.target.value) || 1)} className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1.5 font-mono-num text-[var(--text-primary)]" />
            </label>
            <label className="space-y-1">
              <span className="text-[var(--text-muted)]">مكافأة لكل 1M (مليون)</span>
              <input type="number" step="100" value={ccBountyRate} onChange={(e) => setCcBountyRate(Number(e.target.value) || 0)} className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1.5 font-mono-num text-[var(--text-primary)]" />
            </label>
            <label className="space-y-1">
              <span className="text-[var(--text-muted)]">علاوة HQ %</span>
              <input type="number" value={ccHqPct} onChange={(e) => setCcHqPct(Number(e.target.value) || 0)} className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1.5 font-mono-num text-[var(--text-primary)]" />
            </label>
            <label className="space-y-1">
              <span className="text-[var(--text-muted)]">سعر السلاح</span>
              <input type="number" value={ccWeaponPrice} onChange={(e) => setCcWeaponPrice(Number(e.target.value) || 0)} className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1.5 font-mono-num text-[var(--text-primary)]" />
            </label>
            <label className="space-y-1">
              <span className="text-[var(--text-muted)]">سعر الطلقة</span>
              <input type="number" step="0.1" value={ccAmmoPrice} onChange={(e) => setCcAmmoPrice(Number(e.target.value) || 0)} className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1.5 font-mono-num text-[var(--text-primary)]" />
            </label>
            <label className="space-y-1">
              <span className="text-[var(--text-muted)]">سعر الغذاء</span>
              <input type="number" value={ccFoodPrice} onChange={(e) => setCcFoodPrice(Number(e.target.value) || 0)} className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1.5 font-mono-num text-[var(--text-primary)]" />
            </label>
            <label className="space-y-1">
              <span className="text-[var(--text-muted)]">سعر الكبسولة</span>
              <input type="number" value={ccPillPrice} onChange={(e) => setCcPillPrice(Number(e.target.value) || 0)} className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1.5 font-mono-num text-[var(--text-primary)]" />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3 rounded-lg bg-[var(--bg-elevated)] p-3 text-xs sm:grid-cols-4">
            <div>
              <span className="text-[var(--text-muted)]">تكلفة 1K دمج</span>
              <div className="mt-1 font-mono-num font-bold text-[var(--text-primary)]">{combatCost.costPer1kDamage}</div>
            </div>
            <div>
              <span className="text-[var(--text-muted)]">صافي الربح</span>
              <div className={`mt-1 font-mono-num font-bold ${combatCost.isProfitable ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
                {combatCost.netProfit} عملة
              </div>
            </div>
            <div>
              <span className="text-[var(--text-muted)]">دمج التحالف المستهدف</span>
              <input type="number" value={billTargetDmg} onChange={(e) => setBillTargetDmg(Number(e.target.value) || 0)} className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono-num text-[var(--text-primary)]" />
            </div>
            <div>
              <span className="text-[var(--text-muted)]">حصة العراق الصافية</span>
              <div className="mt-1 font-mono-num font-bold text-[var(--accent-primary)]">
                {formatExactNumber(warBill.iraqCostShare)} عملة
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* P2: Past Battles Archive */}
      {warHistory && warHistory.pastBattles.length > 0 && (
        <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
                <History className="h-4 w-4 text-[var(--accent-primary)]" />
                <span>أرشيف المعارك السابقة وفواتيرها (P2 War History)</span>
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                سجل المعارك المنتهية مع الفائز، عدد الجولات، وتقدير التكلفة الإجمالية لكل معركة.
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1 text-xs">
              <button
                type="button"
                onClick={() => setPastFilter('all')}
                className={`rounded-md px-3 py-1 ${pastFilter === 'all' ? 'bg-[var(--accent-primary)] text-[var(--accent-fg)] font-semibold' : 'text-[var(--text-secondary)]'}`}
              >
                الكل ({warHistory.pastBattles.length})
              </button>
              <button
                type="button"
                onClick={() => setPastFilter('coalition')}
                className={`rounded-md px-3 py-1 ${pastFilter === 'coalition' ? 'bg-[var(--accent-primary)] text-[var(--accent-fg)] font-semibold' : 'text-[var(--text-secondary)]'}`}
              >
                العراق والتحالف فقط
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                <tr>
                  <th className="py-2.5 px-3 font-medium">المعركة</th>
                  <th className="py-2.5 px-3 font-medium">الفائز</th>
                  <th className="py-2.5 px-3 font-medium">النتيجة (جولات)</th>
                  <th className="py-2.5 px-3 font-medium">الدمج (مهاجم × مدافع)</th>
                  <th className="py-2.5 px-3 font-medium">التكلفة المقدرة</th>
                  <th className="py-2.5 px-3 font-medium">التاريخ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {warHistory.pastBattles
                  .filter((b) => (pastFilter === 'coalition' ? b.involvesCoalition : true))
                  .filter((b) => countryFilter === 'all' || b.attackerName === countryFilter || b.defenderName === countryFilter)
                  .map((b) => (
                    <tr key={b.id} className="hover:bg-[var(--bg-elevated)]">
                      <td className="py-2.5 px-3 font-semibold text-[var(--text-primary)] whitespace-nowrap">
                        {countryCodeToFlag(b.attackerCode)} {b.attackerName} × {countryCodeToFlag(b.defenderCode)} {b.defenderName}
                      </td>
                      <td className="py-2.5 px-3 font-semibold">
                        <span className={b.winnerSide === 'attacker' ? 'text-amber-600 dark:text-amber-400' : 'text-sky-600 dark:text-sky-400'}>
                          {b.winnerSide === 'attacker' ? b.attackerName : b.winnerSide === 'defender' ? b.defenderName : 'تعادل'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-mono-num text-[var(--text-secondary)]">
                        {b.attackerWonRounds} - {b.defenderWonRounds}
                      </td>
                      <td className="py-2.5 px-3 font-mono-num text-[var(--text-secondary)]">
                        {formatCompactNumber(b.attackerDamage)} × {formatCompactNumber(b.defenderDamage)}
                      </td>
                      <td className="py-2.5 px-3 font-mono-num font-bold text-[var(--accent-primary)]">
                        {formatExactNumber(b.estimatedCostCoins)} عملة
                      </td>
                      <td className="py-2.5 px-3 font-mono-num text-[var(--text-muted)]">
                        {formatTimeArabic(b.createdAt)}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Top MUs Quick Inspector Table */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <h2 className="text-lg font-bold text-[var(--text-primary)]">الوحدات العسكرية الأعلى نشاطاً (أسبوعياً)</h2>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          انقر على "فحص الأعضاء" لأي وحدة عسكرية لمعاينة حالة الكبسولات وتوزيع الأنماط لأعضائها.
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
              <tr>
                <th className="py-2.5 px-3 font-medium">#</th>
                <th className="py-2.5 px-3 font-medium">الوحدة العسكرية</th>
                <th className="py-2.5 px-3 font-medium">الدولة</th>
                <th className="py-2.5 px-3 font-medium">الأعضاء</th>
                <th className="py-2.5 px-3 font-medium">الدمج اليومي</th>
                <th className="py-2.5 px-3 font-medium">الأسبوعي</th>
                <th className="py-2.5 px-3 font-medium">فحص مباشر</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {topMus
                .filter((m) => countryFilter === 'all' || m.countryName === countryFilter)
                .map((mu, idx) => (
                <tr key={mu.id} className="hover:bg-[var(--bg-elevated)]">
                  <td className="py-2.5 px-3 font-mono-num text-[var(--text-muted)]">{mu.rank || idx + 1}</td>
                  <td className="py-2.5 px-3 font-semibold text-[var(--text-primary)]">{mu.name}</td>
                  <td className="py-2.5 px-3 text-[var(--text-secondary)]">
                    {countryCodeToFlag(mu.countryCode)} {mu.countryName}
                  </td>
                  <td className="py-2.5 px-3 font-mono-num text-[var(--text-secondary)]">{mu.memberCount || '—'}</td>
                  <td className="py-2.5 px-3 font-mono-num font-semibold text-[var(--accent-primary)]">
                    {formatCompactNumber(mu.estimatedDailyDamage)}
                  </td>
                  <td className="py-2.5 px-3 font-mono-num text-[var(--text-primary)]">
                    {formatCompactNumber(mu.weeklyDamage)}
                  </td>
                  <td className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => void scanMu(mu.id)}
                      className="text-[var(--accent-primary)] hover:text-[var(--accent-hover)] underline underline-offset-2 whitespace-nowrap"
                    >
                      فحص الأعضاء
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
