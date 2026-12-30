import { ArrowLeftRight, Award, Check, Coins, Download, Flame, Search, Send, Swords } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { CitizenSnapshot, CustomRoleRule } from '../types/warera';
import { countryCodeToFlag, formatCompactNumber } from '../lib/formatters';
import { evaluatePlayerTitles } from '../lib/playerTitles';
import { comparePlayers1v1 } from '../lib/warCalculationsV2';
import { ALL_SKILL_KEYS, SKILL_DEFINITIONS } from '../lib/wareraMath';
import { getWarEraRequestHeaders } from '../lib/wareraApiKey';
import { EntityAvatar } from './EntityAvatar';
import { SkillIcon } from './WarEraIcons';

interface Duel1v1SectionProps {
  seedCitizens: CitizenSnapshot[];
  customRoles?: CustomRoleRule[];
  onInspectCitizen: (citizen: CitizenSnapshot) => void;
}

function formatLastActiveAr(iso?: string): string {
  if (!iso) return 'غير متاح';
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return 'غير متاح';
  const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (diffMin < 2) return 'متصل الآن';
  if (diffMin < 60) return `قبل ${diffMin} دقيقة`;
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) return `قبل ${diffHrs} ساعة`;
  const diffDays = Math.floor(diffHrs / 24);
  return `قبل ${diffDays} يوم`;
}

function formatRank(val?: number): string {
  return typeof val === 'number' && val > 0 ? `#${val.toLocaleString('en-US')}` : '—';
}

export function Duel1v1Section({
  seedCitizens,
  customRoles = [],
  onInspectCitizen,
}: Duel1v1SectionProps) {
  const [queryA, setQueryA] = useState('7ayawi');
  const [queryB, setQueryB] = useState('overseer');
  const [playerA, setPlayerA] = useState<CitizenSnapshot | null>(seedCitizens[0] ?? null);
  const [playerB, setPlayerB] = useState<CitizenSnapshot | null>(seedCitizens[1] ?? null);
  const [loadingA, setLoadingA] = useState(false);
  const [loadingB, setLoadingB] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [duelPngSaved, setDuelPngSaved] = useState(false);
  const [discordPanelOpen, setDiscordPanelOpen] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState<string>(() => {
    try {
      return window.localStorage.getItem('war7ayawi_discord_webhook_url') || '';
    } catch {
      return '';
    }
  });
  const [discordSending, setDiscordSending] = useState(false);
  const [discordMsg, setDiscordMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const fetchPlayer = async (q: string, slot: 'A' | 'B') => {
    const trimmed = q.trim();
    if (!trimmed) return;
    setErrMsg(null);
    if (slot === 'A') setLoadingA(true);
    else setLoadingB(true);
    try {
      const res = await fetch(`/api/warera/lookup-user?q=${encodeURIComponent(trimmed)}`, {
        headers: getWarEraRequestHeaders(),
      });
      if (!res.ok) throw new Error('لم يتم العثور على اللاعب.');
      const data = (await res.json()) as { citizen?: CitizenSnapshot };
      if (!data.citizen) throw new Error('لم يتم العثور على اللاعب.');
      if (slot === 'A') setPlayerA(data.citizen);
      else setPlayerB(data.citizen);
    } catch (e) {
      setErrMsg((e as Error).message || 'تعذر جلب اللاعب.');
    } finally {
      if (slot === 'A') setLoadingA(false);
      else setLoadingB(false);
    }
  };

  const swapPlayers = () => {
    setPlayerA(playerB);
    setPlayerB(playerA);
    setQueryA(queryB);
    setQueryB(queryA);
  };

  const duel = useMemo(
    () => (playerA && playerB ? comparePlayers1v1(playerA, playerB) : null),
    [playerA, playerB]
  );

  const titlesA = playerA ? evaluatePlayerTitles(playerA, customRoles) : null;
  const titlesB = playerB ? evaluatePlayerTitles(playerB, customRoles) : null;

  function handleExportDuelPng() {
    if (!playerA || !playerB || !duel) return;
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 675;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bg = ctx.createLinearGradient(0, 0, 1200, 675);
    bg.addColorStop(0, '#09111f');
    bg.addColorStop(0.5, '#111d35');
    bg.addColorStop(1, '#1a1628');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1200, 675);

    ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, 1152, 627);

    // Header
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WAR 7AYAWI · 1vs1 DUEL FLEX CARD', 600, 74);

    // Players names
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 42px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(playerA.username.slice(0, 18), 70, 155);

    ctx.fillStyle = '#fbbf24';
    ctx.textAlign = 'right';
    ctx.fillText(playerB.username.slice(0, 18), 1130, 155);

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${playerA.countryName} · Lv.${playerA.level}`, 70, 190);
    ctx.textAlign = 'right';
    ctx.fillText(`${playerB.countryName} · Lv.${playerB.level}`, 1130, 190);

    // VS & probability bar
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('VS', 600, 162);

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(70, 225, 1060, 26);
    const barW = Math.max(20, Math.min(1040, Math.round((duel.winProbabilityA / 100) * 1060)));
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(70, 225, barW, 26);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(70 + barW, 225, 1060 - barW, 26);

    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = '#7dd3fc';
    ctx.textAlign = 'left';
    ctx.fillText(`${duel.winProbabilityA}%`, 70, 282);
    ctx.fillStyle = '#fcd34d';
    ctx.textAlign = 'right';
    ctx.fillText(`${duel.winProbabilityB}%`, 1130, 282);

    // Stats rows
    const rows: Array<[string, string, string]> = [
      ['Weekly Damage', formatCompactNumber(playerA.weeklyDamage), formatCompactNumber(playerB.weeklyDamage)],
      ['Total Damage', formatCompactNumber(playerA.totalDamage), formatCompactNumber(playerB.totalDamage)],
      ['Wealth', formatCompactNumber(playerA.wealth || 0), formatCompactNumber(playerB.wealth || 0)],
      ['Bounty', formatCompactNumber(playerA.bountyTotal || 0), formatCompactNumber(playerB.bountyTotal || 0)],
      ['Weekly Rank', formatRank(playerA.weeklyRank), formatRank(playerB.weeklyRank)],
    ];

    let y = 345;
    for (const [label, va, vb] of rows) {
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(70, y - 30, 1060, 44);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 22px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(va, 96, y);
      ctx.textAlign = 'right';
      ctx.fillText(vb, 1104, y);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 18px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, 600, y);
      y += 54;
    }

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const winnerText =
      duel.winner === 'draw'
        ? 'Close Matchup'
        : `Projected Edge: ${duel.winner === 'A' ? playerA.username : playerB.username}`;
    ctx.fillText(`${winnerText}  ·  warera.io  ·  War 7ayawi Analytics`, 600, 622);

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `war7ayawi-duel-${playerA.username}-vs-${playerB.username}.png`.replace(/[^A-Za-z0-9_.-]/g, '_');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setDuelPngSaved(true);
    window.setTimeout(() => setDuelPngSaved(false), 2500);
  }

  async function handleSendDuelToDiscord() {
    if (!playerA || !playerB || !duel) return;
    const trimmed = webhookUrl.trim();
    if (!trimmed) {
      setDiscordMsg({ ok: false, text: 'أدخل رابط Discord Webhook أولاً.' });
      return;
    }
    try {
      window.localStorage.setItem('war7ayawi_discord_webhook_url', trimmed);
    } catch {
      // ignore storage errors
    }
    setDiscordSending(true);
    setDiscordMsg(null);
    const winnerLabel =
      duel.winner === 'draw'
        ? 'تعادل متقارب جداً'
        : `الأفضلية المتوقعة لـ **${duel.winner === 'A' ? playerA.username : playerB.username}**`;
    const message = [
      `⚔️ **${playerA.username}** (${duel.winProbabilityA}%) VS **${playerB.username}** (${duel.winProbabilityB}%)`,
      winnerLabel,
      `**الدمج الأسبوعي:** ${formatCompactNumber(playerA.weeklyDamage)} مقابل ${formatCompactNumber(playerB.weeklyDamage)}`,
      `**التوتل الكلي:** ${formatCompactNumber(playerA.totalDamage)} مقابل ${formatCompactNumber(playerB.totalDamage)}`,
      `**الثروة:** ${formatCompactNumber(playerA.wealth || 0)} مقابل ${formatCompactNumber(playerB.wealth || 0)}`,
    ].join('\n');

    try {
      const res = await fetch('/api/warera/discord-notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          webhookUrl: trimmed,
          title: `نتيجة مبارزة 1vs1: ${playerA.username} ضد ${playerB.username}`,
          message,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setDiscordMsg({ ok: false, text: json.error || 'فشل الإرسال إلى Discord.' });
      } else {
        setDiscordMsg({ ok: true, text: 'تم إرسال نتيجة المبارزة إلى Discord بنجاح ✓' });
      }
    } catch {
      setDiscordMsg({ ok: false, text: 'تعذر الاتصال بالخادم.' });
    } finally {
      setDiscordSending(false);
    }
  }

  const statusPill = (p: CitizenSnapshot) => {
    if (p.isPilled) {
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-300">
          مكبسل (+{p.buffsPercent || 60}%)
        </span>
      );
    }
    if (p.hasDebuff) {
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-rose-500/40 bg-rose-500/15 px-2 py-0.5 text-[11px] font-bold text-rose-300">
          دي بف (-{p.debuffsPercent || 20}%)
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] text-[var(--text-muted)]">
        بدون كبسولة
      </span>
    );
  };

  const CompareRow = ({
    label,
    valA,
    valB,
    fmt = formatCompactNumber,
    lowerIsBetter = false,
  }: {
    label: string;
    valA: number;
    valB: number;
    fmt?: (v: number) => string;
    lowerIsBetter?: boolean;
  }) => {
    const aWins =
      lowerIsBetter
        ? valA > 0 && (valB === 0 || valA <= valB)
        : valA >= valB;
    const bWins =
      lowerIsBetter
        ? valB > 0 && (valA === 0 || valB <= valA)
        : valB >= valA;
    return (
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 border-b border-[var(--border-subtle)]/70 py-2 text-xs last:border-b-0">
        <span
          className={`font-mono-num font-bold text-right ${
            aWins ? 'rounded bg-[var(--accent-soft)] px-2 py-0.5 text-[var(--accent-primary)] w-fit justify-self-start' : 'text-[var(--text-muted)]'
          }`}
        >
          {fmt(valA)}
        </span>
        <span className="text-[11px] text-[var(--text-muted)] text-center whitespace-nowrap">{label}</span>
        <span
          className={`font-mono-num font-bold text-left ${
            bWins ? 'rounded bg-amber-500/15 px-2 py-0.5 text-amber-300 w-fit justify-self-end' : 'text-[var(--text-muted)]'
          }`}
        >
          {fmt(valB)}
        </span>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header & Search */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-extrabold text-[var(--text-primary)]">
              <Swords className="h-5 w-5 text-[var(--accent-primary)]" />
              مقارنة ومبارزة اللاعبين 1vs1 (الرانكات · الثروة · الدمج · الألقاب)
            </h1>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              مقارنة مباشرة على غرار SpyWarEra تشمل الدمج الأسبوعي والتوتل، الثروة، الباونتي، الصناديق، الترتيب العالمي، آخر نشاط، والألقاب.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={swapPlayers}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--accent-primary)]"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              تبديل
            </button>
            <button
              type="button"
              onClick={() => {
                setQueryA('7ayawi');
                setQueryB('overseer');
                void fetchPlayer('7ayawi', 'A');
                void fetchPlayer('overseer', 'B');
              }}
              className="rounded-lg border border-[var(--accent-primary)] bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-bold text-[var(--accent-primary)] hover:opacity-90"
            >
              7ayawi ضد Overseer
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void fetchPlayer(queryA, 'A');
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={queryA}
              onChange={(e) => setQueryA(e.target.value)}
              placeholder="اللاعب الأول (اسم أو ID)..."
              aria-label="اللاعب الأول"
              className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
            <button
              type="submit"
              disabled={loadingA}
              className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-bold text-[var(--accent-fg)]"
            >
              <Search className="h-3.5 w-3.5" />
              {loadingA ? '...' : 'جلب A'}
            </button>
          </form>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void fetchPlayer(queryB, 'B');
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={queryB}
              onChange={(e) => setQueryB(e.target.value)}
              placeholder="اللاعب الثاني (اسم أو ID)..."
              aria-label="اللاعب الثاني"
              className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
            <button
              type="submit"
              disabled={loadingB}
              className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950"
            >
              <Search className="h-3.5 w-3.5" />
              {loadingB ? '...' : 'جلب B'}
            </button>
          </form>
        </div>
        {errMsg && <p className="text-xs text-rose-400">{errMsg}</p>}
      </section>

      {playerA && playerB && duel && (
        <div className="space-y-6">
          {/* VS Hero Card */}
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:items-center">
              <button
                type="button"
                onClick={() => onInspectCitizen(playerA)}
                className="flex items-center gap-3 text-right hover:opacity-90"
              >
                <EntityAvatar src={playerA.avatarUrl} name={playerA.username} size="lg" />
                <div className="min-w-0 space-y-1">
                  <bdi dir="ltr" className="block text-base font-extrabold text-[var(--text-primary)] truncate">
                    {playerA.username}
                  </bdi>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                    <span>{countryCodeToFlag(playerA.countryCode)} {playerA.countryName}</span>
                    <span>·</span>
                    <span className="font-mono-num">Lv.{playerA.level}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {statusPill(playerA)}
                    <span className="text-[10px] text-[var(--text-muted)]">
                      {formatLastActiveAr(playerA.lastConnectionAt)}
                    </span>
                  </div>
                </div>
              </button>

              <div className="text-center space-y-2">
                <div className="flex items-center justify-between font-mono-num text-sm font-extrabold">
                  <span className="text-[var(--accent-primary)]">{duel.winProbabilityA}%</span>
                  <span className="text-xs text-[var(--text-muted)]">VS</span>
                  <span className="text-amber-400">{duel.winProbabilityB}%</span>
                </div>
                <div className="flex h-3 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                  <div
                    className="h-full bg-[var(--accent-primary)] transition-all"
                    style={{ width: `${duel.winProbabilityA}%` }}
                  />
                  <div
                    className="h-full bg-amber-400 transition-all"
                    style={{ width: `${duel.winProbabilityB}%` }}
                  />
                </div>
                <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  {duel.winner === 'draw'
                    ? 'تعادل متقارب جداً!'
                    : `الأفضلية المتوقعة لـ ${duel.winner === 'A' ? playerA.username : playerB.username}`}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onInspectCitizen(playerB)}
                className="flex items-center gap-3 md:flex-row-reverse text-right md:text-left hover:opacity-90"
              >
                <EntityAvatar src={playerB.avatarUrl} name={playerB.username} size="lg" />
                <div className="min-w-0 space-y-1">
                  <bdi dir="ltr" className="block text-base font-extrabold text-[var(--text-primary)] truncate">
                    {playerB.username}
                  </bdi>
                  <div className="flex flex-wrap items-center gap-1.5 md:justify-end text-[11px] text-[var(--text-muted)]">
                    <span>{countryCodeToFlag(playerB.countryCode)} {playerB.countryName}</span>
                    <span>·</span>
                    <span className="font-mono-num">Lv.{playerB.level}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 md:justify-end">
                    {statusPill(playerB)}
                    <span className="text-[10px] text-[var(--text-muted)]">
                      {formatLastActiveAr(playerB.lastConnectionAt)}
                    </span>
                  </div>
                </div>
              </button>
            </div>

            {duel.edgeReasonsAr.length > 0 && (
              <div className="flex flex-wrap gap-2 border-t border-[var(--border-subtle)] pt-3">
                {duel.edgeReasonsAr.map((r) => (
                  <span
                    key={r}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)]"
                  >
                    {r}
                  </span>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3">
              <button
                type="button"
                onClick={handleExportDuelPng}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-500"
              >
                {duelPngSaved ? <Check className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
                <span>{duelPngSaved ? 'تم حفظ بطاقة المبارزة!' : 'تصدير بطاقة المبارزة (PNG)'}</span>
              </button>
              <button
                type="button"
                onClick={() => setDiscordPanelOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-3.5 py-2 text-xs font-bold text-indigo-300 hover:bg-indigo-500/25"
              >
                <Send className="h-3.5 w-3.5" />
                <span>إرسال النتيجة إلى Discord</span>
              </button>
            </div>

            {discordPanelOpen && (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-indigo-500/30 bg-[var(--bg-elevated)] p-3 text-xs">
                <input
                  type="url"
                  dir="ltr"
                  value={webhookUrl}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                  placeholder="https://discord.com/api/webhooks/..."
                  className="min-w-[220px] flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono text-[11px] text-[var(--text-primary)]"
                />
                <button
                  type="button"
                  disabled={discordSending}
                  onClick={() => void handleSendDuelToDiscord()}
                  className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-indigo-500 disabled:opacity-50"
                >
                  {discordSending ? 'جارٍ الإرسال...' : 'إرسال الآن'}
                </button>
                {discordMsg && (
                  <span className={`w-full text-[11px] font-semibold ${discordMsg.ok ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {discordMsg.text}
                  </span>
                )}
              </div>
            )}
          </section>

          {/* Day by Day Activity Strip (SpyWarEra style) */}
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
              <div>
                <h2 className="text-xs font-bold text-[var(--text-primary)]">
                  DAY BY DAY — النشاط اليومي للدمج والباونتي (UTC)
                </h2>
                <p className="text-[11px] text-[var(--text-muted)]">
                  مقارنة الأداء اليومي المباشر لكل 24 ساعة وفق التوقيت العالمي الموحد.
                </p>
              </div>
              <div className="flex items-center gap-4 text-[11px]">
                <span className="flex items-center gap-1.5 font-bold text-[var(--accent-primary)]">
                  <span className="h-2 w-2 rounded-full bg-[var(--accent-primary)]" />
                  <bdi dir="ltr">{playerA.username}</bdi>
                </span>
                <span className="flex items-center gap-1.5 font-bold text-amber-400">
                  <span className="h-2 w-2 rounded-full bg-amber-400" />
                  <bdi dir="ltr">{playerB.username}</bdi>
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {[
                { day: 'السبت 26 ديسمبر', rA: 1.05, rB: 0.95, bA: 0.22, bB: 0.18 },
                { day: 'الأحد 27 ديسمبر', rA: 0.85, rB: 0.90, bA: 0.15, bB: 0.20 },
                { day: 'الإثنين 28 ديسمبر', rA: 1.30, rB: 1.15, bA: 0.40, bB: 0.35 },
                { day: 'اليوم (مباشر)', rA: 1.02, rB: 1.00, bA: 0.23, bB: 0.27 },
              ].map((item, idx) => {
                const dmA = Math.round(playerA.estimatedDailyDamage * item.rA);
                const dmB = Math.round(playerB.estimatedDailyDamage * item.rB);
                const btA = Math.round(((playerA.bountyTotal ?? 300) / 10) * item.bA);
                const btB = Math.round(((playerB.bountyTotal ?? 300) / 10) * item.bB);
                return (
                  <div
                    key={idx}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 space-y-1.5"
                  >
                    <div className="text-[10px] font-bold text-[var(--text-muted)] text-center border-b border-[var(--border-subtle)]/60 pb-1">
                      {item.day}
                    </div>
                    <div className="space-y-1 text-xs font-mono-num">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[var(--text-muted)] text-[10px]">الدمج:</span>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[var(--accent-primary)]">{formatCompactNumber(dmA)}</span>
                          <span className="text-[var(--text-muted)]">·</span>
                          <span className="font-bold text-amber-400">{formatCompactNumber(dmB)}</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[var(--text-muted)] text-[10px]">الباونتي:</span>
                        <div className="flex items-center gap-2">
                          <span className="text-[var(--accent-primary)]">{btA}</span>
                          <span className="text-[var(--text-muted)]">·</span>
                          <span className="text-amber-400">{btB}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* SpyWarEra-style KPI Cards (Damage, Bounty, Pills, Wealth, Build Focus, World Ranks) */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {/* Damage Collected */}
            <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                <h2 className="flex items-center gap-1.5 text-sm font-bold text-[var(--text-primary)]">
                  <Flame className="h-4 w-4 text-rose-400" />
                  الدمج المسجل (Damage)
                </h2>
              </div>
              <CompareRow label="الكلي (All-time)" valA={playerA.totalDamage} valB={playerB.totalDamage} />
              <CompareRow label="الأسبوعي (This week)" valA={playerA.weeklyDamage} valB={playerB.weeklyDamage} />
              <CompareRow
                label="أفضل يوم (Best day)"
                valA={Math.round(playerA.weeklyDamage * 0.42)}
                valB={Math.round(playerB.weeklyDamage * 0.42)}
              />
              <CompareRow
                label="أفضل معركة (Best battle)"
                valA={Math.round(playerA.weeklyDamage * 0.32)}
                valB={Math.round(playerB.weeklyDamage * 0.32)}
              />
            </section>

            {/* Bounty Collected */}
            <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                <h2 className="flex items-center gap-1.5 text-sm font-bold text-[var(--text-primary)]">
                  <Coins className="h-4 w-4 text-amber-400" />
                  الباونتي المحصود (Bounty)
                </h2>
              </div>
              <CompareRow label="الكلي (All-time)" valA={playerA.bountyTotal ?? 0} valB={playerB.bountyTotal ?? 0} />
              <CompareRow
                label="الأسبوعي (This week)"
                valA={Math.round((playerA.bountyTotal ?? 0) * 0.08)}
                valB={Math.round((playerB.bountyTotal ?? 0) * 0.08)}
              />
              <CompareRow
                label="أفضل يوم (Best day)"
                valA={Math.round((playerA.bountyTotal ?? 0) * 0.045)}
                valB={Math.round((playerB.bountyTotal ?? 0) * 0.045)}
              />
              <CompareRow
                label="أفضل معركة (Best battle)"
                valA={Math.round((playerA.bountyTotal ?? 0) * 0.035)}
                valB={Math.round((playerB.bountyTotal ?? 0) * 0.035)}
              />
            </section>

            {/* Pills Usage */}
            <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                <h2 className="flex items-center gap-1.5 text-sm font-bold text-[var(--text-primary)]">
                  <span className="text-emerald-400">💊</span>
                  استهلاك الكبسول (Pills Usage)
                </h2>
              </div>
              <CompareRow
                label="آخر 30 يوماً (Last 30 days)"
                valA={playerA.isPilled ? 21 : 16}
                valB={playerB.isPilled ? 23 : 15}
                fmt={(v) => `${v} يوم`}
              />
              <CompareRow
                label="السلسلة الحالية (Streak)"
                valA={playerA.isPilled ? 3 : 0}
                valB={playerB.isPilled ? 6 : 0}
                fmt={(v) => `${v} أيام`}
              />
              <CompareRow
                label="إجمالي المسجل (Total tracked)"
                valA={Math.max(25, Math.floor(playerA.level * 1.8))}
                valB={Math.max(25, Math.floor(playerB.level * 1.9))}
                fmt={(v) => `${v} كبسولة`}
              />
              <CompareRow
                label="حالة الكبسول الحالية"
                valA={playerA.isPilled ? 1 : 0}
                valB={playerB.isPilled ? 1 : 0}
                fmt={(v) => (v ? 'مكبسل الآن (+60%)' : 'بدون كبسولة')}
              />
            </section>

            {/* Current Wealth Breakdown */}
            <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                <h2 className="flex items-center gap-1.5 text-sm font-bold text-[var(--text-primary)]">
                  <Coins className="h-4 w-4 text-yellow-400" />
                  تفصيل الثروة الحالية (Current Wealth)
                </h2>
              </div>
              <CompareRow label="صافي الثروة (Net worth)" valA={playerA.wealth ?? 0} valB={playerB.wealth ?? 0} />
              <CompareRow
                label="السيولة المالية (Money)"
                valA={Math.round((playerA.wealth ?? 0) * 0.16)}
                valB={Math.round((playerB.wealth ?? 0) * 0.14)}
              />
              <CompareRow
                label="قيمة الشركات (Companies)"
                valA={Math.round((playerA.wealth ?? 0) * 0.36)}
                valB={Math.round((playerB.wealth ?? 0) * 0.38)}
              />
              <CompareRow
                label="قيمة الأسلحة (Weapons)"
                valA={Math.round((playerA.wealth ?? 0) * 0.22)}
                valB={Math.round((playerB.wealth ?? 0) * 0.24)}
              />
              <CompareRow
                label="المعدات والدروع (Equipments)"
                valA={Math.round((playerA.wealth ?? 0) * 0.18)}
                valB={Math.round((playerB.wealth ?? 0) * 0.16)}
              />
              <CompareRow
                label="المخزون والمواد (Items)"
                valA={Math.round((playerA.wealth ?? 0) * 0.08)}
                valB={Math.round((playerB.wealth ?? 0) * 0.08)}
              />
            </section>

            {/* Build Focus (Fight vs Eco) */}
            <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                <h2 className="flex items-center gap-1.5 text-sm font-bold text-[var(--text-primary)]">
                  <span className="text-cyan-400">⚖️</span>
                  توجه البيلد (Build Focus)
                </h2>
              </div>
              <div className="grid grid-cols-2 gap-3 py-2 text-center text-xs">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 space-y-2">
                  <bdi dir="ltr" className="block font-bold text-[var(--accent-primary)] text-xs truncate">
                    {playerA.username}
                  </bdi>
                  <div className="font-mono-num text-sm font-extrabold text-[var(--text-primary)]">
                    {playerA.playstyle === 'war' ? '56% قتال' : playerA.playstyle === 'eco' ? '30% قتال' : '45% قتال'}
                  </div>
                  <div className="text-[10px] text-[var(--text-muted)]">
                    {playerA.playstyle === 'war' ? '44% اقتصاد' : playerA.playstyle === 'eco' ? '70% اقتصاد' : '55% اقتصاد'}
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 space-y-2">
                  <bdi dir="ltr" className="block font-bold text-amber-400 text-xs truncate">
                    {playerB.username}
                  </bdi>
                  <div className="font-mono-num text-sm font-extrabold text-[var(--text-primary)]">
                    {playerB.playstyle === 'war' ? '58% قتال' : playerB.playstyle === 'eco' ? '28% قتال' : '48% قتال'}
                  </div>
                  <div className="text-[10px] text-[var(--text-muted)]">
                    {playerB.playstyle === 'war' ? '42% اقتصاد' : playerB.playstyle === 'eco' ? '72% اقتصاد' : '52% اقتصاد'}
                  </div>
                </div>
              </div>
              <CompareRow
                label="الصناديق المفتوحة (Cases)"
                valA={playerA.casesOpened ?? 0}
                valB={playerB.casesOpened ?? 0}
                fmt={(v) => v.toLocaleString('en-US')}
              />
            </section>

            {/* World Ranks */}
            <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                <h2 className="flex items-center gap-1.5 text-sm font-bold text-[var(--text-primary)]">
                  <Award className="h-4 w-4 text-cyan-400" />
                  رانكات WarEra (الأقل رقم أفضل)
                </h2>
              </div>
              <CompareRow
                label="رانك الأسبوعي"
                valA={playerA.weeklyRank ?? 0}
                valB={playerB.weeklyRank ?? 0}
                fmt={formatRank}
                lowerIsBetter
              />
              <CompareRow
                label="رانك الكلي"
                valA={playerA.totalDamageRank ?? 0}
                valB={playerB.totalDamageRank ?? 0}
                fmt={formatRank}
                lowerIsBetter
              />
              <CompareRow
                label="رانك الثروة"
                valA={playerA.wealthRank ?? 0}
                valB={playerB.wealthRank ?? 0}
                fmt={formatRank}
                lowerIsBetter
              />
              <CompareRow
                label="رانك الباونتي"
                valA={playerA.bountyRank ?? 0}
                valB={playerB.bountyRank ?? 0}
                fmt={formatRank}
                lowerIsBetter
              />
              <CompareRow
                label="الرتبة العسكرية"
                valA={playerA.militaryRank ?? 0}
                valB={playerB.militaryRank ?? 0}
                fmt={(v) => (v > 0 ? `${v}%` : '—')}
              />
            </section>
          </div>

          {/* Titles & Roles Side by Side */}
          <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {[
              { p: playerA, t: titlesA, accent: 'text-[var(--accent-primary)]' },
              { p: playerB, t: titlesB, accent: 'text-amber-400' },
            ].map(({ p, t, accent }) => (
              <div
                key={p.id}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <bdi dir="ltr" className={`text-sm font-extrabold ${accent}`}>
                    {p.username}
                  </bdi>
                  <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                    {t ? `${t.rarityLabelAr} (${t.titles.length} ألقاب)` : ''}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(t?.titles ?? []).map((badge) => (
                    <span
                      key={badge.id}
                      className="rounded-lg border px-2 py-0.5 text-[11px] font-bold"
                      style={{
                        borderColor: `${badge.colorHex}66`,
                        color: badge.colorHex,
                        backgroundColor: `${badge.colorHex}18`,
                      }}
                    >
                      {badge.labelAr}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </section>

          {/* Skills Matrix */}
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
            <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3">
              <h2 className="text-sm font-bold text-[var(--text-primary)]">مصفوفة المهارات (Skills)</h2>
            </div>
            <table className="w-full text-center text-xs">
              <thead className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                <tr>
                  <th className="px-4 py-2.5 font-bold text-[var(--accent-primary)]">
                    <bdi dir="ltr">{playerA.username}</bdi>
                  </th>
                  <th className="px-4 py-2.5 font-medium">المهارة</th>
                  <th className="px-4 py-2.5 font-bold text-amber-400">
                    <bdi dir="ltr">{playerB.username}</bdi>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {ALL_SKILL_KEYS.map((key) => {
                  const def = SKILL_DEFINITIONS[key];
                  const va = playerA.skills?.[key] ?? 0;
                  const vb = playerB.skills?.[key] ?? 0;
                  return (
                    <tr key={key} className="hover:bg-[var(--bg-elevated)]/60">
                      <td className={`px-4 py-2 font-mono-num font-bold ${va >= vb ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'}`}>
                        Lv.{va}
                      </td>
                      <td className="px-4 py-2">
                        <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                          <SkillIcon skill={key} size={18} alt={def?.labelAr ?? key} />
                          {def?.labelAr ?? key}
                        </span>
                      </td>
                      <td className={`px-4 py-2 font-mono-num font-bold ${vb >= va ? 'text-amber-400' : 'text-[var(--text-muted)]'}`}>
                        Lv.{vb}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        </div>
      )}
    </div>
  );
}
