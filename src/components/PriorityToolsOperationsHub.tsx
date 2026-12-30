import {
  AlertTriangle,
  CheckCircle2,
  Coins,
  Crosshair,
  History,
  RefreshCw,
  Send,
  Share2,
  TrendingUp,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { GrowthSnapshotPoint, OverviewPayload } from '../types/warera';
import { calculateBountyContract } from '../lib/warCalculationsV2';
import { formatCompactNumber } from '../lib/formatters';
import { auth } from '../lib/firebase';
import {
  fetchHistorySnapshotsForGrowth,
  saveHistorySnapshotToFirestore,
} from '../lib/firestoreStore';

export type PriorityToolId = 'bounty' | 'discord' | 'archive';

interface PriorityToolsOperationsHubProps {
  initialTool?: PriorityToolId;
  overview?: OverviewPayload;
}

const DISCORD_WEBHOOK_STORAGE_KEY = 'war7ayawi_discord_webhook_url';

function filterByDays(points: GrowthSnapshotPoint[], days: number): GrowthSnapshotPoint[] {
  const cutoff = Date.now() - days * 86_400_000;
  return points
    .filter((p) => {
      const ts = p.recordedAt ? Date.parse(p.recordedAt) : 0;
      return Number.isFinite(ts) && ts >= cutoff;
    })
    .sort((a, b) => Date.parse(a.recordedAt || '') - Date.parse(b.recordedAt || ''));
}

function calcGrowthPct(points: GrowthSnapshotPoint[], field: 'weeklyDamage' | 'wealth'): string {
  if (points.length < 2) return '—';
  const first = Number(points[0][field] || 0);
  const last = Number(points[points.length - 1][field] || 0);
  if (first <= 0) return last > 0 ? '+100%' : '0%';
  const pct = ((last - first) / first) * 100;
  return `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%`;
}

export function PriorityToolsOperationsHub({
  initialTool = 'bounty',
  overview,
}: PriorityToolsOperationsHubProps) {
  const [activeTool, setActiveTool] = useState<PriorityToolId>(initialTool);

  useEffect(() => {
    setActiveTool(initialTool);
  }, [initialTool]);

  // ==========================================
  // Tool 2: Smart Bounty Hunter (Per 1,000,000 / 1M Damage)
  // ==========================================
  const [maxLossPer1M, setMaxLossPer1M] = useState<number>(450);
  const [costPer1MDamage, setCostPer1MDamage] = useState<number>(1850);
  const [expectedLootPer1M, setExpectedLootPer1M] = useState<number>(250);
  const [contractDmgMillions, setContractDmgMillions] = useState<number>(5);

  const liveContracts = useMemo(() => {
    const targetDmg = Math.max(0.5, contractDmgMillions) * 1_000_000;
    const frontsById = new Map((overview?.activeFronts ?? []).map((f) => [f.id, f]));
    const fromLoot = (overview?.lootOpportunities ?? [])
      .filter((op) => op.moneyPool > 0)
      .map((op) => {
        const battle = frontsById.get(op.battleId);
        const sideDamage = battle
          ? op.side === 'attacker'
            ? battle.attackerDamage
            : battle.defenderDamage
          : 0;
        const ratePer1M =
          sideDamage >= 1_000_000
            ? Math.round((op.moneyPool / sideDamage) * 1_000_000)
            : 0;
        return {
          id: `${op.battleId}-${op.side}`,
          title: `${op.attackerName} ضد ${op.defenderName} (${op.sideName})`,
          meta: `مجمع: ${formatCompactNumber(op.moneyPool)} · ${op.ordersCount} أمر`,
          bountyPer1M: ratePer1M,
          isLive: true,
        };
      })
      .filter((item) => item.bountyPer1M > 0)
      .slice(0, 6);

    if (fromLoot.length > 0) {
      return fromLoot.map((c) => ({
        ...c,
        calc: calculateBountyContract({
          bountyPer1M: c.bountyPer1M,
          maxLossPer1M,
          contractDamageTarget: targetDmg,
          costPer1MDamage,
          expectedLootPer1M,
        }),
      }));
    }

    const fallbackScenarios = [
      { id: 'sim-high', title: 'مثال عقد باونتي مرتفع (2,200 / 1M)', meta: 'سيناريو مرجعي', bountyPer1M: 2200, isLive: false },
      { id: 'sim-mid', title: 'مثال عقد متوسط ضمن الحد (1,450 / 1M)', meta: 'سيناريو مرجعي', bountyPer1M: 1450, isLive: false },
      { id: 'sim-low', title: 'مثال عقد منخفض يتجاوز الحد (800 / 1M)', meta: 'سيناريو مرجعي', bountyPer1M: 800, isLive: false },
    ];
    return fallbackScenarios.map((c) => ({
      ...c,
      calc: calculateBountyContract({
        bountyPer1M: c.bountyPer1M,
        maxLossPer1M,
        contractDamageTarget: targetDmg,
        costPer1MDamage,
        expectedLootPer1M,
      }),
    }));
  }, [overview?.lootOpportunities, overview?.activeFronts, maxLossPer1M, costPer1MDamage, expectedLootPer1M, contractDmgMillions]);

  // ==========================================
  // Tool 4: Real Discord Webhook & Flex Cards
  // ==========================================
  const [webhookUrl, setWebhookUrl] = useState<string>(() => {
    try {
      return window.localStorage.getItem(DISCORD_WEBHOOK_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [discordTitle, setDiscordTitle] = useState<string>('تقرير جاهزية العراق — War 7ayawi');
  const [discordMessage, setDiscordMessage] = useState<string>(() => {
    if (!overview) return 'ملخص سريع من منصة War 7ayawi التحليلية.';
    return [
      `🇮🇶 **العراق:** ${formatCompactNumber(overview.iraq.weeklyDamage)} أسبوعي (#${overview.iraq.weeklyRank})`,
      `🛡️ **التحالف (${overview.alliance.name}):** ${formatCompactNumber(overview.alliance.weeklyDamage)} أسبوعي`,
      `💰 **ثروة العراق:** ${formatCompactNumber(overview.iraq.wealth)}`,
      `⚔️ **الجبهات النشطة:** ${overview.activeFronts.length}`,
    ].join('\n');
  });
  const [discordSending, setDiscordSending] = useState(false);
  const [discordStatus, setDiscordStatus] = useState<{ ok: boolean; text: string } | null>(null);

  async function handleSendRealWebhook() {
    const trimmed = webhookUrl.trim();
    if (!trimmed) {
      setDiscordStatus({ ok: false, text: 'أدخل رابط Discord Webhook أولاً.' });
      return;
    }
    try {
      window.localStorage.setItem(DISCORD_WEBHOOK_STORAGE_KEY, trimmed);
    } catch {
      // ignore storage errors
    }
    setDiscordSending(true);
    setDiscordStatus(null);
    try {
      const res = await fetch('/api/warera/discord-notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          webhookUrl: trimmed,
          title: discordTitle.trim() || 'تنبيه War 7ayawi',
          message: discordMessage.trim(),
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setDiscordStatus({ ok: false, text: json.error || 'تعذر الإرسال إلى Discord.' });
      } else {
        setDiscordStatus({ ok: true, text: 'تم الإرسال إلى سيرفر Discord بنجاح ✓' });
      }
    } catch {
      setDiscordStatus({ ok: false, text: 'تعذر الاتصال بالخادم.' });
    } finally {
      setDiscordSending(false);
    }
  }

  // ==========================================
  // Tool 5: Real Daily Historical Snapshots (Firestore 7 / 30 / 90 days)
  // ==========================================
  const [archiveRange, setArchiveRange] = useState<'7' | '30' | '90'>('7');
  const [countrySnapshots, setCountrySnapshots] = useState<GrowthSnapshotPoint[]>([]);
  const [allianceSnapshots, setAllianceSnapshots] = useState<GrowthSnapshotPoint[]>([]);
  const [loadingArchive, setLoadingArchive] = useState(false);
  const [savingSnapshot, setSavingSnapshot] = useState(false);
  const [snapshotStatus, setSnapshotStatus] = useState<{ ok: boolean; text: string } | null>(null);

  const loadSnapshots = useCallback(async () => {
    setLoadingArchive(true);
    try {
      const [cSnaps, aSnaps] = await Promise.all([
        fetchHistorySnapshotsForGrowth('country'),
        fetchHistorySnapshotsForGrowth('alliance'),
      ]);
      const iraqId = overview?.iraq.id;
      setCountrySnapshots(
        iraqId ? cSnaps.filter((s) => s.entityId === iraqId || s.entityName === 'العراق') : cSnaps
      );
      setAllianceSnapshots(aSnaps);
    } finally {
      setLoadingArchive(false);
    }
  }, [overview?.iraq.id]);

  useEffect(() => {
    if (activeTool === 'archive') {
      void loadSnapshots();
    }
  }, [activeTool, loadSnapshots]);

  const rangedCountryPoints = useMemo(
    () => filterByDays(countrySnapshots, Number(archiveRange)),
    [countrySnapshots, archiveRange]
  );

  const maxWeeklyInChart = useMemo(() => {
    const vals = rangedCountryPoints.map((p) => p.weeklyDamage || 0);
    return Math.max(1, ...vals);
  }, [rangedCountryPoints]);

  async function handleSaveTodaySnapshot() {
    if (!overview) return;
    if (!auth.currentUser?.emailVerified) {
      setSnapshotStatus({
        ok: false,
        text: 'لحفظ اللقطة اليومية في Firestore، سجّل الدخول بحساب Google الموثّق أولاً (من زر الرولات أو حساب الإدارة).',
      });
      return;
    }
    setSavingSnapshot(true);
    setSnapshotStatus(null);
    try {
      const recordedAt = new Date().toISOString();
      await Promise.all([
        saveHistorySnapshotToFirestore({
          entityType: 'country',
          entityId: overview.iraq.id,
          entityName: overview.iraq.nameAr,
          weeklyDamage: overview.iraq.weeklyDamage,
          totalDamage: overview.iraq.totalDamage,
          wealth: overview.iraq.wealth,
          recordedAt,
        }),
        saveHistorySnapshotToFirestore({
          entityType: 'alliance',
          entityId: overview.alliance.id,
          entityName: overview.alliance.name,
          weeklyDamage: overview.alliance.weeklyDamage,
          totalDamage: overview.alliance.totalDamage,
          wealth: overview.iraq.wealth,
          recordedAt,
        }),
      ]);
      await loadSnapshots();
      setSnapshotStatus({
        ok: true,
        text: 'تم حفظ لقطة اليوم (العراق + التحالف) في Firestore بنجاح ✓',
      });
    } catch {
      setSnapshotStatus({ ok: false, text: 'تعذر حفظ اللقطة اليومية في قاعدة البيانات.' });
    } finally {
      setSavingSnapshot(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Focused 3-Tool Selector (Only user-approved tools) */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2">
        {(
          [
            { id: 'bounty', label: '2. صياد العقود والباونتي (لكل 1M)', icon: Crosshair },
            { id: 'discord', label: '4. كروت Discord Webhook الحقيقي', icon: Share2 },
            { id: 'archive', label: '5. الأرشيف اليومي (7/30/90 يوم)', icon: History },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTool === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTool(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all whitespace-nowrap ${
                active
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-fg)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TOOL 2: Smart Bounty Hunter (Per 1,000,000 Damage) */}
      {activeTool === 'bounty' && (
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
          <div className="border-b border-[var(--border-subtle)] pb-3">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[var(--text-primary)]">
              <Coins className="h-5 w-5 text-[var(--accent-primary)]" />
              صياد العقود والباونتي الذكي (الحساب لكل مليون دمج · 1M)
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              يقارن العقود المتاحة مع تكلفتك وحد الخسارة المقبول لكل 1,000,000 دمج ويعطيك الصافي وقرار التنفيذ أو الإيقاف.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
            <label className="space-y-1">
              <span className="text-[var(--text-muted)]">حد الخسارة الأقصى لكل 1M</span>
              <input
                type="number"
                step="25"
                min={0}
                value={maxLossPer1M}
                onChange={(e) => setMaxLossPer1M(Math.max(0, Number(e.target.value) || 0))}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono-num text-[var(--text-primary)]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[var(--text-muted)]">تكلفتك لكل 1M دمج</span>
              <input
                type="number"
                step="50"
                min={0}
                value={costPer1MDamage}
                onChange={(e) => setCostPer1MDamage(Math.max(0, Number(e.target.value) || 0))}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono-num text-[var(--text-primary)]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[var(--text-muted)]">لوت متوقع لكل 1M</span>
              <input
                type="number"
                step="25"
                min={0}
                value={expectedLootPer1M}
                onChange={(e) => setExpectedLootPer1M(Math.max(0, Number(e.target.value) || 0))}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono-num text-[var(--text-primary)]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[var(--text-muted)]">حجم العقد (بالمليون)</span>
              <input
                type="number"
                step="1"
                min={0.5}
                value={contractDmgMillions}
                onChange={(e) => setContractDmgMillions(Math.max(0.5, Number(e.target.value) || 1))}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono-num text-[var(--text-primary)]"
              />
            </label>
          </div>

          <div className="space-y-2.5">
            {liveContracts.map(({ id, title, meta, bountyPer1M, isLive, calc }) => (
              <div
                key={id}
                className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 text-xs ${
                  calc.withinLossLimit
                    ? calc.netPer1M >= 0
                      ? 'border-emerald-500/40 bg-emerald-500/5'
                      : 'border-amber-500/40 bg-amber-500/5'
                    : 'border-rose-500/40 bg-rose-500/5'
                }`}
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2 font-bold text-[var(--text-primary)]">
                    <span className="truncate">{title}</span>
                    <span className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]">
                      {isLive ? 'جبهة حية' : 'مثال'}
                    </span>
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)] font-mono-num">
                    الباونتي: {bountyPer1M.toLocaleString('en-US')} / 1M · التعادل: {calc.breakEvenBountyPer1M.toFixed(1)} / 1M · {meta}
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-left font-mono-num">
                    <div className={`text-sm font-extrabold ${calc.netPer1M >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {calc.netPer1M >= 0 ? '+' : ''}
                      {calc.netPer1M.toFixed(1)} / 1M
                    </div>
                    <div className="text-[10px] text-[var(--text-muted)]">
                      إجمالي ({contractDmgMillions}M): {calc.totalNet >= 0 ? '+' : ''}
                      {formatCompactNumber(calc.totalNet)}
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
                      calc.withinLossLimit
                        ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                        : 'border-rose-500/50 bg-rose-500/15 text-rose-300'
                    }`}
                  >
                    {calc.withinLossLimit ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5" />
                    )}
                    {calc.withinLossLimit ? 'مقبول' : 'أوقف الضرب'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TOOL 4: Real Discord Webhook */}
      {activeTool === 'discord' && (
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
          <div className="border-b border-[var(--border-subtle)] pb-3">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[var(--text-primary)]">
              <Share2 className="h-5 w-5 text-indigo-400" />
              إرسال بطاقات وتقارير Discord Webhook الحقيقي
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              يرسل إشعارات وتقارير فعلية إلى قناة الديسكورد الخاصة بوحدتك. ولتصدير صور PNG مباشرة افتح أي بطاقة لاعب أو حلبة مبارزة 1vs1.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 text-xs">
            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="text-[var(--text-muted)]">رابط Discord Webhook URL (يُحفظ في متصفحك)</span>
                <input
                  type="url"
                  dir="ltr"
                  placeholder="https://discord.com/api/webhooks/..."
                  value={webhookUrl}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono text-[11px] text-[var(--text-primary)]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[var(--text-muted)]">عنوان الرسالة</span>
                <input
                  type="text"
                  value={discordTitle}
                  onChange={(e) => setDiscordTitle(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[var(--text-muted)]">محتوى التقرير</span>
                <textarea
                  rows={4}
                  value={discordMessage}
                  onChange={(e) => setDiscordMessage(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
                />
              </label>
              <button
                type="button"
                disabled={discordSending}
                onClick={() => void handleSendRealWebhook()}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{discordSending ? 'جارٍ الإرسال...' : 'إرسال فعلي إلى Discord'}</span>
              </button>
              {discordStatus && (
                <p className={`font-semibold ${discordStatus.ok ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {discordStatus.text}
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-indigo-500/35 bg-[#2b2d31] p-4 text-white space-y-2.5">
              <div className="text-[11px] font-bold text-indigo-300">معاينة Discord Embed</div>
              <div className="border-r-4 border-amber-500 pr-3 space-y-2">
                <div className="text-sm font-extrabold text-amber-300">{discordTitle}</div>
                <div className="whitespace-pre-line text-xs leading-relaxed text-gray-200">{discordMessage}</div>
                <div className="text-[10px] text-gray-400">War 7ayawi Ops · warera.io</div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* TOOL 5: Real Firestore Daily Historical Snapshots (7 / 30 / 90 days) */}
      {activeTool === 'archive' && (
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
            <div>
              <h2 className="flex items-center gap-2 text-base font-extrabold text-[var(--text-primary)]">
                <History className="h-5 w-5 text-cyan-400" />
                الأرشيف اليومي وسجلات النمو الحقيقية (7 / 30 / 90 يوماً)
              </h2>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                بيانات فعلية مخزنة في Firestore (مجموعة history_snapshots) — بدون أي أرقام تقديرية وهمية.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void loadSnapshots()}
                disabled={loadingArchive}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingArchive ? 'animate-spin' : ''}`} />
                <span>تحديث السجل</span>
              </button>
              <button
                type="button"
                onClick={() => void handleSaveTodaySnapshot()}
                disabled={savingSnapshot || !overview}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-bold text-[var(--accent-fg)] disabled:opacity-50"
              >
                <TrendingUp className="h-3.5 w-3.5" />
                <span>{savingSnapshot ? 'جارٍ الحفظ...' : 'حفظ لقطة اليوم'}</span>
              </button>
            </div>
          </div>

          {snapshotStatus && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                snapshotStatus.ok
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
              }`}
            >
              {snapshotStatus.text}
            </div>
          )}

          <div className="flex items-center gap-2">
            {(['7', '30', '90'] as const).map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => setArchiveRange(days)}
                className={`rounded-lg px-4 py-1.5 text-xs font-bold ${
                  archiveRange === days
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-fg)]'
                    : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                }`}
              >
                آخر {days} يوم
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 text-center">
              <span className="text-[11px] text-[var(--text-muted)]">نمو الدمج الأسبوعي</span>
              <div className="mt-1 font-mono-num text-xl font-black text-emerald-400">
                {calcGrowthPct(rangedCountryPoints, 'weeklyDamage')}
              </div>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 text-center">
              <span className="text-[11px] text-[var(--text-muted)]">نمو الثروة</span>
              <div className="mt-1 font-mono-num text-xl font-black text-amber-400">
                {calcGrowthPct(rangedCountryPoints, 'wealth')}
              </div>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 text-center">
              <span className="text-[11px] text-[var(--text-muted)]">لقطات العراق</span>
              <div className="mt-1 font-mono-num text-xl font-bold text-[var(--text-primary)]">
                {rangedCountryPoints.length}
              </div>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 text-center">
              <span className="text-[11px] text-[var(--text-muted)]">لقطات التحالف</span>
              <div className="mt-1 font-mono-num text-xl font-bold text-[var(--text-primary)]">
                {filterByDays(allianceSnapshots, Number(archiveRange)).length}
              </div>
            </div>
          </div>

          {rangedCountryPoints.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 text-center text-xs text-[var(--text-muted)]">
              لا توجد لقطات يومية محفوظة بعد لهذه الفترة. اضغط <strong>حفظ لقطة اليوم</strong> بعد تسجيل الدخول لبدء بناء منحنى النمو الحقيقي 7 / 30 / 90 يوماً.
            </div>
          ) : (
            <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
              <div className="text-xs font-bold text-[var(--text-secondary)]">
                سجل اللقطات الفعلي (العراق — الدمج الأسبوعي)
              </div>
              <div className="space-y-2">
                {rangedCountryPoints.slice(-14).map((pt) => {
                  const pct = Math.max(4, Math.round(((pt.weeklyDamage || 0) / maxWeeklyInChart) * 100));
                  const dateLabel = pt.recordedAt ? pt.recordedAt.slice(0, 10) : '—';
                  return (
                    <div key={`${pt.entityId}-${pt.recordedAt}`} className="grid grid-cols-[84px_1fr_auto] items-center gap-3 text-xs">
                      <span className="font-mono-num text-[11px] text-[var(--text-muted)]">{dateLabel}</span>
                      <div className="h-2.5 overflow-hidden rounded-full bg-[var(--bg-surface)]">
                        <div className="h-full rounded-full bg-[var(--accent-primary)]" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="font-mono-num font-bold text-[var(--text-primary)]">
                        {formatCompactNumber(pt.weeklyDamage)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
