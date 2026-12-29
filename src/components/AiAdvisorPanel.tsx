import { Award, Crosshair, Send, Shield, Sparkles, Trophy, UserCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import type {
  AiAdvisorMode,
  AiTacticalResponse,
  CitizenSnapshot,
  OverviewPayload,
  UnifiedPlayerProfile,
} from '../types/warera';
import { getPlaystyleLabelAr } from '../lib/countryNamesAr';
import { countryCodeToFlag, formatCompactNumber } from '../lib/formatters';
import { evaluatePlayerTitles } from '../lib/playerTitles';
import { getWarEraRequestHeaders } from '../lib/wareraApiKey';

interface AiAdvisorPanelProps {
  overview: OverviewPayload;
  initialMode?: AiAdvisorMode;
  initialQuestion?: string;
  unifiedProfile?: UnifiedPlayerProfile;
  onInspectCitizen?: (citizen: CitizenSnapshot) => void;
}

const MODE_OPTIONS: Array<{
  id: AiAdvisorMode;
  label: string;
  desc: string;
  icon: typeof Sparkles;
  starters: string[];
}> = [
  {
    id: 'muLeague',
    label: 'دوري الوحدات والنقل',
    desc: 'خطة رفع تصنيف الوحدات العراقية ووحدة \u2066United Iraqi Force\u2069 ووحدة \u2066DiMeo\u2069 ونقل اللاعبين',
    icon: Trophy,
    starters: [
      'كيف نرفع وحدة \u2066storm division\u2069 أو \u2066Ordinanza\u2069 إلى الدوري الألماسي هذا الأسبوع؟',
      'اقترح خطة تنسيق بين الوحدات العراقية ووحدة \u2066United Iraqi Force\u2069 ووحدة \u2066DiMeo\u2069 دون إضعاف الدفاع.',
      'من هو 7ayawi وما هي ألقابه وإحصائياته المباشرة؟',
    ],
  },
  {
    id: 'warRoom',
    label: 'غرفة الحرب والغنائم',
    desc: 'تحليل وضع العراق وتحالف P.A.S.T.A. والكبسولات والجبهات ذات العائد المالي',
    icon: Shield,
    starters: [
      'ما أبرز أولويات تحالف P.A.S.T.A. الآن لإدارة المكبسلين وتقليل التأثير السلبي؟',
      'أي الجبهات النشطة تقدم أفضل فرصة غنائم ومكافآت حالياً؟',
      'قدم ملخصاً تنفيذياً سريعاً لقادة العراق لليوم القادم.',
    ],
  },
  {
    id: 'build',
    label: 'البيلد والسيت والعتاد',
    desc: 'توزيع المهارات واختيار السلاح والدروع والذخيرة وبروتوكول الكبسولة',
    icon: Crosshair,
    starters: [
      'ما أفضل توازن بين الدقة والضربة الحرجة والدرع لمقاتل مستوى 40 بميزانية متوسطة؟',
      'متى أنسب وقت لأخذ الكبسولة وتجنب فخ الديباف خلال جولات الحرب؟',
      'كيف أدمج بين شركات الإيكو والمشاركة الفعالة في جبهات العراق؟',
    ],
  },
];

export function AiAdvisorPanel({
  overview,
  initialMode = 'muLeague',
  initialQuestion = '',
  unifiedProfile,
  onInspectCitizen,
}: AiAdvisorPanelProps) {
  const [mode, setMode] = useState<AiAdvisorMode>(initialMode);
  const [question, setQuestion] = useState<string>(initialQuestion);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiTacticalResponse | null>(null);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (initialQuestion) setQuestion(initialQuestion);
  }, [initialQuestion]);

  const activeModeMeta = MODE_OPTIONS.find((m) => m.id === mode) ?? MODE_OPTIONS[0];

  async function submitAnalysis(e?: React.FormEvent, overrideQ?: string) {
    if (e) e.preventDefault();
    const finalQuestion = (overrideQ ?? question).trim();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/tactical-advisor', {
        method: 'POST',
        headers: getWarEraRequestHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          mode,
          question: finalQuestion,
          context: {
            iraqRank: overview.iraq.weeklyRank,
            allianceName: overview.alliance.name,
            playerProfile: unifiedProfile
              ? {
                  username: unifiedProfile.username,
                  level: unifiedProfile.level,
                  playstyle: unifiedProfile.playstyle,
                  preferredWeapon: unifiedProfile.preferredWeapon,
                  companiesOwned: unifiedProfile.companiesOwned,
                  hqBonusPct: unifiedProfile.hqBonusPct,
                }
              : undefined,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'تعذر الحصول على تحليل الذكاء الاصطناعي.');
      } else {
        setResult(json.response as AiTacticalResponse);
      }
    } catch {
      setError('حدث خطأ أثناء الاتصال بالخادم لتحليل البيانات.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-bold text-[var(--text-primary)]">
          <Sparkles className="h-5 w-5 text-[var(--accent-primary)]" aria-hidden="true" />
          <span>المستشار التكتيكي الذكي (AI War Room)</span>
        </h1>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          نظام ذكاء اصطناعي متصل مباشرةً ببيانات العراق وتحالف {overview.alliance.name} ودوري الوحدات العسكرية والجبهات النشطة.
        </p>
      </div>

      {/* Mode Cards */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {MODE_OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const active = mode === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setMode(opt.id)}
              className={`rounded-xl border p-4 text-right transition-colors ${
                active
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)]/50'
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                <Icon className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                <span>{opt.label}</span>
              </div>
              <p className="mt-1.5 text-xs text-[var(--text-muted)] leading-relaxed">{opt.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Live Context Strip */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 text-xs text-[var(--text-secondary)]">
        <span className="font-semibold text-[var(--accent-primary)]">السياق الحي المرفق تلقائياً:</span>
        <span>
          العراق: <strong className="font-mono-num text-[var(--text-primary)]">#{overview.iraq.weeklyRank}</strong> (
          {formatCompactNumber(overview.iraq.weeklyDamage)})
        </span>
        <span>
          {overview.alliance.name}:{' '}
          <strong className="font-mono-num text-[var(--text-primary)]">
            {formatCompactNumber(overview.alliance.weeklyDamage)}
          </strong>
        </span>
        <span>
          مكبسل: <strong className="font-mono-num text-emerald-700 dark:text-emerald-400">{overview.iraqPillStats.pilledCount}</strong> ·
          مستعد: <strong className="font-mono-num text-amber-700 dark:text-amber-400">{overview.iraqPillStats.readyToPillCount}</strong> ·
          تأثير سلبي: <strong className="font-mono-num text-rose-700 dark:text-rose-400">{overview.iraqPillStats.debuffedCount}</strong>
        </span>
        {unifiedProfile && (
          <span className="inline-flex items-center gap-1.5 text-[var(--text-primary)]">
            <UserCheck className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            <span>
              ملفك: <strong>{unifiedProfile.username}</strong> (Lv.{unifiedProfile.level} · {getPlaystyleLabelAr(unifiedProfile.playstyle)})
            </span>
          </span>
        )}
      </div>

      {/* Input Form & Starter Questions */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
        <form onSubmit={(e) => void submitAnalysis(e)} className="space-y-3">
          <label htmlFor="ai-tactical-question" className="block text-sm font-bold text-[var(--text-primary)]">
            اطرح سؤالك التكتيكي أو اطلب خطة مباشرة ({activeModeMeta.label})
          </label>
          <textarea
            id="ai-tactical-question"
            rows={3}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="مثال: اقترح خطة لنقل اللاعبين النشطين بين الوحدات العراقية لرفع تصنيفها هذا الأسبوع..."
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[var(--text-muted)]">
              يمكنك ترك السؤال فارغاً للحصول على تحليل استراتيجي شامل للوضع الحالي.
            </span>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-5 py-2.5 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{loading ? 'جارٍ التحليل الذكي...' : 'تشغيل التحليل التكتيكي'}</span>
            </button>
          </div>
        </form>

        <div className="border-t border-[var(--border-subtle)] pt-3 space-y-2">
          <span className="block text-xs font-medium text-[var(--text-muted)]">أسئلة سريعة مقترحة:</span>
          <div className="flex flex-wrap gap-2">
            {activeModeMeta.starters.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setQuestion(s);
                  void submitAnalysis(undefined, s);
                }}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)] text-right"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Error State */}
      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-[var(--bg-surface)] p-4 text-xs text-rose-700 dark:text-rose-400">
          {error}
        </div>
      )}

      {/* Structured AI Output */}
      {result && (
        <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-5 text-xs">
          <div className="border-b border-[var(--border-subtle)] pb-4">
            <span className="text-[11px] font-semibold text-[var(--accent-primary)]">
              تقرير المستشار الذكي — {activeModeMeta.label}
            </span>
            <h2 className="mt-1 text-lg font-bold text-[var(--text-primary)]">{result.headline}</h2>
            <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed">{result.executiveSummary}</p>
          </div>

          {result.matchedCitizens && result.matchedCitizens.length > 0 && (
            <div className="space-y-2.5 rounded-xl border border-[var(--accent-primary)]/30 bg-[var(--bg-elevated)] p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-1.5 text-xs font-bold text-[var(--accent-primary)]">
                  <Award className="h-4 w-4" />
                  <span>اللاعبون المطابقون مباشرة من WarEra API</span>
                </h3>
                <span className="text-[11px] text-[var(--text-muted)]">اضغط لفتح البطاقة وتوليد الصورة PNG</span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {result.matchedCitizens.map((p) => {
                  const ev = evaluatePlayerTitles(p);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onInspectCitizen?.(p)}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 text-right space-y-2 hover:border-[var(--accent-primary)] transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-[var(--text-primary)] truncate">
                          {countryCodeToFlag(p.countryCode)} <bdi dir="ltr">{p.username}</bdi>
                        </span>
                        <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${ev.badgeClass}`}>
                          {ev.rarityLabelAr} ({ev.titles.length})
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-num text-[var(--text-secondary)]">
                        <span>Lv.{p.level}</span>
                        <span>·</span>
                        <span>أسبوعي: {formatCompactNumber(p.weeklyDamage)}</span>
                        <span>·</span>
                        <span>توتل: {formatCompactNumber(p.totalDamage)}</span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {ev.titles.map((t) => (
                          <span
                            key={t.id}
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${ev.badgeClass}`}
                          >
                            {t.labelAr}
                          </span>
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {result.answerToQuestion && (
            <div className="rounded-lg border border-[var(--accent-primary)]/30 bg-[var(--accent-soft)] p-4">
              <h3 className="font-bold text-[var(--accent-primary)]">إجابة مباشرة على سؤالك</h3>
              <p className="mt-1.5 text-[var(--text-primary)] leading-relaxed">{result.answerToQuestion}</p>
            </div>
          )}

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <div className="space-y-2">
              <h3 className="font-bold text-emerald-700 dark:text-emerald-400">خطة العمل المقترحة</h3>
              <ul className="space-y-1.5 list-disc pr-4 text-[var(--text-secondary)] leading-relaxed">
                {result.actionPlan.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <h3 className="font-bold text-[var(--accent-primary)]">المؤشرات والأهداف</h3>
              <ul className="space-y-1.5 list-disc pr-4 text-[var(--text-secondary)] leading-relaxed">
                {result.keyMetricsOrTargets.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <h3 className="font-bold text-rose-700 dark:text-rose-400">المخاطر والتحذيرات</h3>
              <ul className="space-y-1.5 list-disc pr-4 text-[var(--text-secondary)] leading-relaxed">
                {result.risksAndWarnings.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
