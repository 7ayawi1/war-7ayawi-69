import { Award, Check, Download, KeyRound, Send, ShieldAlert, Sliders, Sparkles, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { CitizenSnapshot, CustomRoleRule, SkillKey } from '../types/warera';
import { evaluatePlayerTitles } from '../lib/playerTitles';
import { getPlaystyleLabelAr } from '../lib/countryNamesAr';
import { countryCodeToFlag, formatCompactNumber, formatExactNumber } from '../lib/formatters';
import { loadUserWarEraApiKey } from '../lib/wareraApiKey';
import { SkillIcon } from './WarEraIcons';

interface PlayerCardModalProps {
  citizen: CitizenSnapshot | null;
  customRoles?: CustomRoleRule[];
  onClose: () => void;
  onOpenBuilderForCitizen: (citizen: CitizenSnapshot) => void;
  onOpenApiKeyModal?: () => void;
  hasServerApiKey?: boolean;
}

type CardThemeId = 'gold' | 'iraq' | 'crimson';

const CARD_THEMES: Record<
  CardThemeId,
  { label: string; bgTop: string; bgBottom: string; panel: string; accent: string; sub: string; text: string }
> = {
  gold: {
    label: 'أوبسيديان ذهبي',
    bgTop: '#0b101a',
    bgBottom: '#161b26',
    panel: 'rgba(255,255,255,0.045)',
    accent: '#f59e0b',
    sub: '#94a3b8',
    text: '#f8fafc',
  },
  iraq: {
    label: 'عراقي زمردي',
    bgTop: '#041a14',
    bgBottom: '#0a2920',
    panel: 'rgba(16,185,129,0.08)',
    accent: '#10b981',
    sub: '#a7f3d0',
    text: '#ecfdf5',
  },
  crimson: {
    label: 'قرمزي أسطوري',
    bgTop: '#1a070d',
    bgBottom: '#2b0d17',
    panel: 'rgba(244,63,94,0.08)',
    accent: '#fb7185',
    sub: '#fecdd3',
    text: '#fff1f2',
  },
};

const SKILL_LABELS: Record<SkillKey, string> = {
  attack: 'الهجوم',
  criticalChance: 'فرصة الحرجة',
  criticalDamages: 'ضرر الحرجة',
  precision: 'الدقة',
  armor: 'الدرع',
  dodge: 'المراوغة',
  health: 'الصحة',
  energy: 'الطاقة',
  hunger: 'الجوع',
  companies: 'الشركات',
  production: 'الإنتاج',
  management: 'الإدارة',
  lootChance: 'الغنائم',
};

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawPlayerCardCanvas(
  canvas: HTMLCanvasElement,
  citizen: CitizenSnapshot,
  themeId: CardThemeId,
  evaluated: ReturnType<typeof evaluatePlayerTitles>,
  avatarImg: HTMLImageElement | null
) {
  const W = 1080;
  const H = 1350;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const theme = CARD_THEMES[themeId];
  const borderAccent = evaluated.cardBorderHex || theme.accent;

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, theme.bgTop);
  grad.addColorStop(1, theme.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle diagonal tactical lines
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.03)';
  ctx.lineWidth = 2;
  for (let i = -H; i < W + H; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i - H * 0.45, H);
    ctx.stroke();
  }
  ctx.restore();

  // Ambient glow orb
  const rad = ctx.createRadialGradient(W * 0.5, 220, 40, W * 0.5, 220, 480);
  rad.addColorStop(0, `${borderAccent}35`);
  rad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, W, 680);

  // Outer card frame
  ctx.strokeStyle = borderAccent;
  ctx.lineWidth = 8;
  roundRect(ctx, 34, 34, W - 68, H - 68, 42);
  ctx.stroke();

  // Subtle Iraqi tricolor strip inside top edge
  const stripY = 66;
  const stripW = W - 200;
  const seg = stripW / 3;
  ctx.fillStyle = '#ce1126';
  ctx.fillRect(100, stripY, seg, 8);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(100 + seg, stripY, seg, 8);
  ctx.fillStyle = '#007a3d';
  ctx.fillRect(100 + seg * 2, stripY, seg, 8);

  // Brand header
  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.fillStyle = theme.accent;
  ctx.font = 'bold 30px system-ui, -apple-system, sans-serif';
  ctx.fillText('WAR 7AYAWI', 84, 128);

  ctx.textAlign = 'right';
  ctx.fillStyle = theme.sub;
  ctx.font = '600 24px system-ui, -apple-system, sans-serif';
  ctx.fillText('PLAYER DOSSIER CARD', W - 84, 126);

  // Avatar Circle
  const cx = W / 2;
  const cy = 278;
  const r = 104;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r + 10, 0, Math.PI * 2);
  ctx.fillStyle = `${borderAccent}40`;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = borderAccent;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  if (avatarImg && avatarImg.complete && avatarImg.naturalWidth > 0) {
    ctx.drawImage(avatarImg, cx - r, cy - r, r * 2, r * 2);
  } else {
    const avGrad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    avGrad.addColorStop(0, borderAccent);
    avGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = avGrad;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 88px system-ui, sans-serif';
    ctx.fillText((citizen.username || '?').slice(0, 2).toUpperCase(), cx, cy + 4);
  }
  ctx.restore();

  // Username & subtitle (safe spacing & auto-scale for long names)
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'center';
  ctx.direction = 'ltr';
  ctx.fillStyle = theme.text;
  let nameFontSize = 56;
  ctx.font = `bold ${nameFontSize}px system-ui, -apple-system, sans-serif`;
  while (nameFontSize > 34 && ctx.measureText(citizen.username).width > W - 180) {
    nameFontSize -= 2;
    ctx.font = `bold ${nameFontSize}px system-ui, -apple-system, sans-serif`;
  }
  ctx.fillText(citizen.username, cx, 444);

  ctx.direction = 'rtl';
  ctx.fillStyle = theme.sub;
  ctx.font = '600 25px system-ui, -apple-system, sans-serif';
  const muText = citizen.muName ? ` · ${citizen.muName}` : ' · مستقل';
  const subText = `${citizen.countryName} · Lv.${citizen.level}${muText}`;
  ctx.fillText(subText, cx, 498, W - 160);

  // Rarity Badge Pill
  ctx.save();
  const badgeText = `الندرة: ${evaluated.rarityLabelAr} (${evaluated.titles.length} ${evaluated.titles.length === 1 ? 'لقب' : 'ألقاب'})`;
  ctx.font = 'bold 26px system-ui, sans-serif';
  const bw = Math.min(W - 180, ctx.measureText(badgeText).width + 84);
  const bx = cx - bw / 2;
  const by = 528;
  roundRect(ctx, bx, by, bw, 56, 28);
  ctx.fillStyle = `${borderAccent}26`;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = borderAccent;
  ctx.stroke();
  ctx.fillStyle = theme.text;
  ctx.fillText(badgeText, cx, by + 37);
  ctx.restore();

  // Stats KPI Grid (Weekly / Total / Daily / Wealth or Playstyle)
  const kpis = [
    { label: 'الدمج الأسبوعي', val: formatCompactNumber(citizen.weeklyDamage), color: theme.accent },
    { label: 'الدمج الكلي (Total)', val: formatCompactNumber(citizen.totalDamage), color: theme.text },
    { label: 'الثروة المقدرة', val: formatCompactNumber(citizen.wealth ?? 0), color: '#fbbf24' },
    { label: 'نمط اللعب', val: getPlaystyleLabelAr(citizen.playstyle), color: '#34d399' },
  ];

  const gridX = 84;
  const gridY = 616;
  const gap = 22;
  const boxW = (W - gridX * 2 - gap) / 2;
  const boxH = 126;

  kpis.forEach((k, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = gridX + col * (boxW + gap);
    const y = gridY + row * (boxH + gap);

    ctx.fillStyle = theme.panel;
    roundRect(ctx, x, y, boxW, boxH, 22);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.direction = 'rtl';
    ctx.fillStyle = theme.sub;
    ctx.font = '600 22px system-ui, sans-serif';
    ctx.fillText(k.label, x + boxW / 2, y + 44);

    ctx.direction = idx === 3 ? 'rtl' : 'ltr';
    ctx.fillStyle = k.color;
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.fillText(k.val, x + boxW / 2, y + 96);
  });

  // Earned Titles Section — generous vertical padding so heading NEVER collides with pills
  const titleBoxY = 910;
  const titleBoxH = 294;
  ctx.fillStyle = theme.panel;
  roundRect(ctx, 84, titleBoxY, W - 168, titleBoxH, 28);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = `${borderAccent}80`;
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = borderAccent;
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText('الألقاب والرولات المستحقة', cx, titleBoxY + 50);

  // Subtle divider line below heading
  ctx.beginPath();
  ctx.moveTo(150, titleBoxY + 72);
  ctx.lineTo(W - 150, titleBoxY + 72);
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Render titles in clean wrapped rows ALWAYS starting below divider (y >= titleBoxY + 124)
  ctx.font = 'bold 22px system-ui, sans-serif';
  const titles = evaluated.titles.map((t) => t.labelAr);
  const chipRows: string[][] = [];
  let currentRow: string[] = [];
  let currentWidth = 0;
  const maxRowWidth = W - 236;

  for (const label of titles) {
    const measured = Math.min(maxRowWidth, ctx.measureText(label).width + 42);
    if (currentRow.length > 0 && currentWidth + measured + 14 > maxRowWidth) {
      chipRows.push(currentRow);
      currentRow = [label];
      currentWidth = measured;
    } else {
      currentRow.push(label);
      currentWidth += measured + (currentRow.length > 1 ? 14 : 0);
    }
  }
  if (currentRow.length > 0) chipRows.push(currentRow);

  const visibleRows = chipRows.slice(0, 3);
  const rowStep = 62;
  const startY =
    visibleRows.length === 1
      ? titleBoxY + 180
      : visibleRows.length === 2
        ? titleBoxY + 146
        : titleBoxY + 118;

  visibleRows.forEach((row, rIdx) => {
    const widths = row.map((txt) => Math.min(maxRowWidth, ctx.measureText(txt).width + 42));
    const totalW = widths.reduce((a, b) => a + b, 0) + (row.length - 1) * 14;
    let cursorX = cx + totalW / 2;
    const y = startY + rIdx * rowStep;

    row.forEach((txt, i) => {
      const cw = widths[i];
      const chipX = cursorX - cw;
      roundRect(ctx, chipX, y - 28, cw, 48, 14);
      ctx.fillStyle = `${borderAccent}2e`;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = borderAccent;
      ctx.stroke();

      ctx.fillStyle = theme.text;
      ctx.textAlign = 'center';
      ctx.fillText(txt, chipX + cw / 2, y + 4, cw - 18);
      cursorX = chipX - 14;
    });
  });

  // Pill readiness status + Footer watermark
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  const pillText = citizen.isPilled
    ? `مكبسل الآن (\u2066+${citizen.buffsPercent}%\u2069)`
    : citizen.hasDebuff
      ? `تأثير سلبي (\u2066${citizen.debuffsPercent}%\u2069)`
      : citizen.isPillReady
        ? 'مستعد لتناول الكبسولة'
        : 'جاهزية الكبسولة قيد الشحن';
  ctx.fillStyle = citizen.isPilled ? '#34d399' : citizen.hasDebuff ? '#fb7185' : '#fbbf24';
  ctx.font = '600 24px system-ui, sans-serif';
  ctx.fillText(pillText, cx, 1244);

  ctx.direction = 'ltr';
  ctx.fillStyle = theme.sub;
  ctx.font = '500 21px system-ui, sans-serif';
  ctx.fillText(`War 7ayawi Analytics · ID: ${citizen.id.slice(-8)} · warera.io`, cx, 1284);
}

export function PlayerCardModal({
  citizen,
  customRoles = [],
  onClose,
  onOpenBuilderForCitizen,
  onOpenApiKeyModal,
  hasServerApiKey,
}: PlayerCardModalProps) {
  const [cardTheme, setCardTheme] = useState<CardThemeId>('gold');
  const [downloaded, setDownloaded] = useState(false);
  const [discordOpen, setDiscordOpen] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState<string>(() => {
    try {
      return window.localStorage.getItem('war7ayawi_discord_webhook_url') || '';
    } catch {
      return '';
    }
  });
  const [discordSending, setDiscordSending] = useState(false);
  const [discordStatus, setDiscordStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [avatarImg, setAvatarImg] = useState<HTMLImageElement | null>(null);

  const evaluated = useMemo(
    () => (citizen ? evaluatePlayerTitles(citizen, customRoles) : null),
    [citizen, customRoles]
  );

  const hasUserKey = typeof window !== 'undefined' && Boolean(loadUserWarEraApiKey());
  const isBoosted = Boolean(hasServerApiKey || hasUserKey);

  useEffect(() => {
    setAvatarImg(null);
    if (!citizen?.avatarUrl) return;
    const isWarEraMedia = /^https:\/\/media\.warera\.io\/avatars\//.test(citizen.avatarUrl);
    const imgSrc = isWarEraMedia
      ? `/api/warera/avatar-proxy?url=${encodeURIComponent(citizen.avatarUrl)}`
      : citizen.avatarUrl;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => setAvatarImg(img);
    img.onerror = () => setAvatarImg(null);
    img.src = imgSrc;
  }, [citizen?.avatarUrl]);

  useEffect(() => {
    if (!citizen || !evaluated || !canvasRef.current) return;
    drawPlayerCardCanvas(canvasRef.current, citizen, cardTheme, evaluated, avatarImg);
  }, [citizen, evaluated, cardTheme, avatarImg]);

  useEffect(() => {
    if (!citizen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [citizen, onClose]);

  if (!citizen || !evaluated) return null;

  function handleDownloadPng() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `war7ayawi-${citizen!.username.replace(/[^A-Za-z0-9_-]/g, '_')}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 2500);
  }

  async function handleSendPlayerToDiscord() {
    const trimmed = webhookUrl.trim();
    if (!trimmed) {
      setDiscordStatus({ ok: false, text: 'أدخل رابط Discord Webhook أولاً.' });
      return;
    }
    try {
      window.localStorage.setItem('war7ayawi_discord_webhook_url', trimmed);
    } catch {
      // ignore storage errors
    }
    setDiscordSending(true);
    setDiscordStatus(null);
    const titlesText = evaluated!.titles.map((t) => t.labelAr).join(' · ') || '—';
    const message = [
      `**الدولة:** ${citizen!.countryName} | **المستوى:** Lv.${citizen!.level} | **النمط:** ${getPlaystyleLabelAr(citizen!.playstyle)}`,
      `**الدمج الأسبوعي:** ${formatCompactNumber(citizen!.weeklyDamage)} | **التوتل:** ${formatCompactNumber(citizen!.totalDamage)}`,
      `**الثروة:** ${formatCompactNumber(citizen!.wealth || 0)} | **الوحدة:** ${citizen!.muName || 'بدون'}`,
      `**الندرة:** ${evaluated!.rarityLabelAr} (${evaluated!.titles.length})`,
      `**الألقاب:** ${titlesText}`,
    ].join('\n');

    try {
      const res = await fetch('/api/warera/discord-notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          webhookUrl: trimmed,
          title: `بطاقة المقاتل: ${citizen!.username}`,
          message,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setDiscordStatus({ ok: false, text: json.error || 'فشل الإرسال إلى Discord.' });
      } else {
        setDiscordStatus({ ok: true, text: 'تم إرسال بطاقة اللاعب إلى Discord بنجاح ✓' });
      }
    } catch {
      setDiscordStatus({ ok: false, text: 'تعذر الاتصال بالخادم لإرسال البطاقة.' });
    } finally {
      setDiscordSending(false);
    }
  }

  const skillEntries = Object.entries(citizen.skills || {}).filter(
    ([, v]) => typeof v === 'number' && v > 0
  ) as Array<[SkillKey, number]>;
  skillEntries.sort((a, b) => b[1] - a[1]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`ملف اللاعب ${citizen.username}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-6 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl">
        {/* Top bar */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-5 py-4 backdrop-blur-sm">
          <div className="flex items-center gap-3 min-w-0">
            {citizen.avatarUrl ? (
              <img
                src={citizen.avatarUrl}
                alt={citizen.username}
                className="h-10 w-10 rounded-full object-cover border-2 shrink-0"
                style={{ borderColor: evaluated.cardBorderHex }}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = 'none';
                }}
              />
            ) : (
              <div
                className="flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold text-white shrink-0"
                style={{ backgroundColor: evaluated.cardBorderHex }}
              >
                {citizen.username.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-[var(--text-primary)] truncate">
                  <bdi dir="ltr">{citizen.username}</bdi>
                </h2>
                <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${evaluated.badgeClass}`}>
                  <Award className="h-3 w-3" />
                  {evaluated.rarityLabelAr} ({evaluated.titles.length})
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                {countryCodeToFlag(citizen.countryCode)} {citizen.countryName} · Lv.{citizen.level} ·{' '}
                {getPlaystyleLabelAr(citizen.playstyle)}
                {citizen.muName ? (
                  <>
                    {' '}· <bdi dir="ltr">{citizen.muName}</bdi>
                  </>
                ) : null}
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="إغلاق بطاقة اللاعب"
            onClick={onClose}
            className="rounded-lg border border-[var(--border-subtle)] p-2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 p-5 lg:grid-cols-12">
          {/* Left/Main Dossier Column */}
          <div className="lg:col-span-7 space-y-5">
            {/* Titles Showcase */}
            <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                  <Sparkles className="h-4 w-4 text-[var(--accent-primary)]" />
                  <span>الألقاب والرولات المستحقة ({evaluated.titles.length})</span>
                </h3>
                {evaluated.isSpecialOverride && (
                  <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-300">
                    استثناء خاص مسجل
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {evaluated.titles.map((t) => (
                  <div
                    key={t.id}
                    title={t.descriptionAr}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${evaluated.badgeClass}`}
                  >
                    {t.labelAr}
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-[var(--text-muted)]">
                توزيع الندرة: طبيعي (لقب 1) · نادر (لقبان) · أسطوري (3 ألقاب) · طفرة (4 ألقاب) · المطور <bdi dir="ltr">7ayawi</bdi> (5 ألقاب خاصة).
              </p>
            </section>

            {/* Core Stats */}
            <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                <span className="text-[var(--text-muted)]">الدمج الأسبوعي</span>
                <div className="mt-1 font-mono-num text-base font-bold text-[var(--accent-primary)]">
                  {formatCompactNumber(citizen.weeklyDamage)}
                </div>
                <div className="font-mono-num text-[10px] text-[var(--text-muted)]">
                  {formatExactNumber(citizen.weeklyDamage)}
                </div>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                <span className="text-[var(--text-muted)]">الدمج الكلي</span>
                <div className="mt-1 font-mono-num text-base font-bold text-[var(--text-primary)]">
                  {formatCompactNumber(citizen.totalDamage)}
                </div>
                <div className="font-mono-num text-[10px] text-[var(--text-muted)]">
                  {formatExactNumber(citizen.totalDamage)}
                </div>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                <span className="text-[var(--text-muted)]">اليومي التقديري</span>
                <div className="mt-1 font-mono-num text-base font-bold text-sky-600 dark:text-sky-400">
                  {formatCompactNumber(citizen.estimatedDailyDamage)}
                </div>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 flex items-center gap-2 min-w-0">
                <img src="/assets/warera/items/cocain.png" alt="الكبسولة" className="h-6 w-6 object-contain shrink-0" />
                <div className="min-w-0">
                  <span className="text-[var(--text-muted)] block">الكبسولة</span>
                  <div className="mt-0.5 font-bold whitespace-nowrap text-[11px]">
                    {citizen.isPilled ? (
                      <span className="text-emerald-600 dark:text-emerald-400">مكبسل <bdi dir="ltr">(+{citizen.buffsPercent}%)</bdi></span>
                    ) : citizen.hasDebuff ? (
                      <span className="text-rose-600 dark:text-rose-400">ديباف <bdi dir="ltr">({citizen.debuffsPercent}%)</bdi></span>
                    ) : citizen.isPillReady ? (
                      <span className="text-amber-600 dark:text-amber-400">مستعد</span>
                    ) : (
                      <span className="text-[var(--text-muted)]">شريط منخفض</span>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* Skills Breakdown */}
            <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-3">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">توزيع المهارات الفعلي</h3>
              {skillEntries.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">لا توجد تفاصيل مهارات مسحوبة لهذا اللاعب بعد.</p>
              ) : (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 text-xs">
                  {skillEntries.map(([key, lv]) => (
                    <div
                      key={key}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2"
                    >
                      <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] truncate">
                        <SkillIcon skill={key} alt={SKILL_LABELS[key]} size={15} />
                        <span className="truncate">{SKILL_LABELS[key]}</span>
                      </span>
                      <span className="font-mono-num font-bold text-[var(--accent-primary)]">Lv.{lv}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Actions */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  onOpenBuilderForCitizen(citizen);
                  onClose();
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-bold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
              >
                <Sliders className="h-4 w-4" />
                <span>استيراد إلى حاسبة البناء</span>
              </button>

              {onOpenApiKeyModal && (
                <button
                  type="button"
                  onClick={onOpenApiKeyModal}
                  className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                >
                  <KeyRound className="h-4 w-4 text-[var(--accent-primary)]" />
                  <span>{isBoosted ? 'مفتاح API مفعل (إدارة)' : 'ربط WarEra API Key'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Right Column: Live Canvas Stats Card Generator */}
          <div className="lg:col-span-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">مولّد بطاقة الصورة (PNG)</h3>
              <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                {isBoosted ? 'وضع API المعزز' : 'جاهز للتحميل'}
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(CARD_THEMES) as CardThemeId[]).map((tid) => (
                <button
                  key={tid}
                  type="button"
                  onClick={() => setCardTheme(tid)}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    cardTheme === tid
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                  }`}
                >
                  {CARD_THEMES[tid].label}
                </button>
              ))}
            </div>

            <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-black/30 p-2">
              <canvas
                ref={canvasRef}
                data-testid="player-card-canvas"
                className="w-full h-auto rounded-lg block"
              />
            </div>

            <button
              type="button"
              onClick={handleDownloadPng}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-500 transition-colors"
            >
              {downloaded ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>تم حفظ البطاقة بنجاح!</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  <span>تحميل بطاقة الإحصائيات والألقاب (PNG)</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setDiscordOpen((v) => !v)}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-4 py-2 text-xs font-bold text-indigo-300 hover:bg-indigo-500/20 transition-colors"
            >
              <Send className="h-3.5 w-3.5" />
              <span>إرسال بطاقة اللاعب إلى Discord</span>
            </button>

            {discordOpen && (
              <div className="rounded-xl border border-indigo-500/30 bg-[var(--bg-elevated)] p-3 space-y-2 text-xs">
                <input
                  type="url"
                  dir="ltr"
                  value={webhookUrl}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                  placeholder="https://discord.com/api/webhooks/..."
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--text-primary)]"
                />
                <button
                  type="button"
                  disabled={discordSending}
                  onClick={() => void handleSendPlayerToDiscord()}
                  className="w-full rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-500 disabled:opacity-50"
                >
                  {discordSending ? 'جارٍ الإرسال...' : 'إرسال الآن'}
                </button>
                {discordStatus && (
                  <p className={`text-[11px] font-semibold ${discordStatus.ok ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {discordStatus.text}
                  </p>
                )}
              </div>
            )}

            {!isBoosted && (
              <p className="flex items-start gap-1.5 text-[11px] text-[var(--text-muted)] leading-relaxed">
                <ShieldAlert className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-500" />
                <span>
                  يمكنك ربط مفتاح WarEra API الشخصي لرفع حدود البحث والفحص الجماعي وتسريع مزامنة الحسابات.
                </span>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
