import { Check, Copy, Download, GraduationCap, Landmark, Newspaper, Users } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { calculateBudgetRunway, calculateRecruitRoadmap, calculateTaxImpact } from '../lib/communityToolsMath';
import { formatCompactNumber, formatExactNumber, formatTimeArabic } from '../lib/formatters';
import type { CitizenSnapshot, OverviewPayload, PoliticsArchivePayload } from '../types/warera';
import { EntityAvatar } from './EntityAvatar';

interface PoliticsPressSectionProps {
  overview: OverviewPayload;
  onInspectCitizen?: (citizen: CitizenSnapshot) => void;
}

const inputCls =
  'w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono-num text-sm text-[var(--text-primary)]';
const cardCls =
  'rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4';

const QUIZ_QUESTIONS = [
  {
    q: 'ما هي الميزة التي يجب رفعها إلى 100% أولاً قبل شراء ذخيرة ثقيلة؟',
    options: ['الدقة (Precision)', 'المراوغة (Dodge)', 'الحجم الاقتصادي'],
    correctIdx: 0,
    why: 'كل نسبة دقة أقل من 100% تعني ضربات ضائعة تخسر فيها الذخيرة والطعام دون ضرر.',
  },
  {
    q: 'كم تدوم الكبسولة (Pill) وكم يدوم التأثير السلبي بعدها؟',
    options: ['4 ساعات + 4 ساعات', '8 ساعات +60% يتبعها 15.5 ساعة -20%', '12 ساعة بدون تأثير سلبي'],
    correctIdx: 1,
    why: 'لذلك يُمنع حرق الذخيرة الثقيلة أثناء فترة التأثير السلبي الـ 15.5 ساعة.',
  },
  {
    q: 'متى يبدأ قانون تناقص الفائدة (Soft-Cap) للدرع؟',
    options: ['بعد 20%', 'بعد 50%', 'لا يوجد تناقص'],
    correctIdx: 1,
    why: 'فوق 50% درع، كل نقطة إضافية تعطي 45% فقط من قيمتها الفعلية.',
  },
];

export function PoliticsPressSection({ overview, onInspectCitizen }: PoliticsPressSectionProps) {
  const [archive, setArchive] = useState<PoliticsArchivePayload | null>(null);
  const [loadingArchive, setLoadingArchive] = useState(true);

  // Tax & Treasury Calculators
  const [citizenIncome, setCitizenIncome] = useState(800);
  const [proposedTax, setProposedTax] = useState(Math.min(30, (overview.iraq.incomeTax || 10) + 5));
  const [treasuryAmt, setTreasuryAmt] = useState(Math.max(50_000, Math.round(overview.iraq.wealth || 120_000)));
  const [dailyWarSpend, setDailyWarSpend] = useState(18_000);
  const [dailyTaxIncome, setDailyTaxIncome] = useState(11_500);

  // Daily Press
  const [reportType, setReportType] = useState<'daily' | 'recruit' | 'muPromo'>('daily');
  const [copiedReport, setCopiedReport] = useState(false);

  // Recruits Academy (< Lv.20)
  const [recLevel, setRecLevel] = useState(8);
  const [recHits, setRecHits] = useState(25);
  const [recWorks, setRecWorks] = useState(12);
  const [answers, setAnswers] = useState<Record<number, number>>({});

  useEffect(() => {
    let cancelled = false;
    setLoadingArchive(true);
    fetch('/api/warera/politics-archive')
      .then((r) => (r.ok ? r.json() : null))
      .then((json: PoliticsArchivePayload | null) => {
        if (!cancelled && json) setArchive(json);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingArchive(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const taxImpact = useMemo(
    () => calculateTaxImpact(citizenIncome, overview.iraq.incomeTax || 10, proposedTax, Math.max(100, overview.iraq.activePopulation)),
    [citizenIncome, overview.iraq.incomeTax, proposedTax, overview.iraq.activePopulation]
  );
  const runway = useMemo(
    () => calculateBudgetRunway(treasuryAmt, dailyWarSpend, dailyTaxIncome),
    [treasuryAmt, dailyWarSpend, dailyTaxIncome]
  );
  const roadmap = useMemo(() => calculateRecruitRoadmap(recLevel, recHits, recWorks), [recLevel, recHits, recWorks]);
  const quizScore = QUIZ_QUESTIONS.reduce((s, q, idx) => s + (answers[idx] === q.correctIdx ? 1 : 0), 0);

  const generatedReport = useMemo(() => {
    if (reportType === 'recruit') {
      return `🇮🇶 **دعوة انضمام إلى صفوف العراق وتحالف ${overview.alliance.name}**\nالعراق حالياً في المرتبة #${overview.iraq.weeklyRank} عالمياً بإجمالي ${formatCompactNumber(overview.iraq.totalDamage)} دمج و${formatExactNumber(overview.iraq.activePopulation)} مواطناً نشطاً.\nنرحب باللاعبين الجدد (< Lv.20) والمقاتلين ذوي الخبرة في وحداتنا العسكرية.`;
    }
    if (reportType === 'muPromo') {
      return `🏆 **تحديث دوري الوحدات العسكرية العراقية — ${new Date().toLocaleDateString('ar-IQ')}**\nالتركيز هذا الأسبوع على رفع وحداتنا الإقليمية للدرجة الأعلى عبر تنسيق النقل الذكي ودعم مقرات HQ.\nإجمالي الدمج الأسبوعي للعراق: ${formatCompactNumber(overview.iraq.weeklyDamage)} | حروب نشطة: ${overview.iraq.activeWarsCount}.`;
    }
    const topLoot = overview.lootOpportunities?.[0];
    return `# 📰 النشرة الحربية اليومية — العراق وتحالف ${overview.alliance.name}\n- **ترتيب العراق العالمي:** #${overview.iraq.weeklyRank} (دمج أسبوعي: ${formatCompactNumber(overview.iraq.weeklyDamage)} · يومي تقديري: ${formatCompactNumber(overview.iraq.estimatedDailyDamage)})\n- **ترتيب ${overview.alliance.name}:** #${overview.alliance.weeklyRank} (دمج أسبوعي: ${formatCompactNumber(overview.alliance.weeklyDamage)} · ${overview.alliance.memberCount} دولة)\n- **جاهزية الكبسولات:** مكبسل ${overview.iraqPillStats.pilledCount} | مستعد ${overview.iraqPillStats.readyToPillCount} | تأثير سلبي ${overview.iraqPillStats.debuffedCount}\n- **الحروب المفتوحة:** ${overview.iraq.activeWarsCount} | **ضريبة الدخل:** ${overview.iraq.incomeTax}%\n${topLoot ? `- **أبرز فرصة غنيمة:** ${topLoot.attackerName} ضد ${topLoot.defenderName} (${topLoot.sideName}: ${formatCompactNumber(topLoot.moneyPool)} عملة)\n` : ''}\n> أُعدّت النشرة تلقائياً من البيانات الحية عبر منصة War 7ayawi.`;
  }, [reportType, overview]);

  const gov = archive?.iraqGovernment ?? overview.iraqGovernment;

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <h1 className="text-xl font-bold text-[var(--text-primary)]">
          الحكومة، الأحزاب، الضرائب، الصحافة وأكاديمية المجندين
        </h1>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          تشكيلة الحكومة العراقية والأحزاب السياسية الحية، محاكي الضرائب وميزانية الحرب، محرر الجريدة اليومية، ومسار التخرج للمجندين الجدد.
        </p>
      </section>

      {/* P3: Government Roster, Parties & History Timeline */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className={cardCls}>
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <div className="flex items-center gap-2">
              <Landmark className="h-5 w-5 text-[var(--accent-primary)]" />
              <h2 className="text-base font-bold text-[var(--text-primary)]">حكومة العراق وسجل الضرائب</h2>
            </div>
            <span className="font-mono-num text-xs text-[var(--text-muted)]">
              دخل: {overview.iraq.incomeTax}% · سوق: {overview.iraq.marketTax}%
            </span>
          </div>

          {gov ? (
            <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 md:grid-cols-3">
              {[
                ...(gov.president ? [gov.president] : []),
                ...(gov.vicePresident ? [gov.vicePresident] : []),
                ...gov.ministers,
              ].map((leader) => (
                <button
                  key={`${leader.id}-${leader.roleAr}`}
                  type="button"
                  onClick={() =>
                    onInspectCitizen?.({
                      id: leader.id,
                      username: leader.username,
                      countryId: overview.iraq.id,
                      countryName: overview.iraq.nameAr,
                      countryCode: overview.iraq.code,
                      level: leader.level || 1,
                      weeklyDamage: leader.weeklyDamage || 0,
                      totalDamage: 0,
                      estimatedDailyDamage: Math.round((leader.weeklyDamage || 0) / 7),
                      wealth: leader.wealth || 0,
                      playstyle: 'war',
                      isPilled: false,
                      hasDebuff: false,
                      isPillReady: false,
                      buffsPercent: 0,
                      debuffsPercent: 0,
                      hungerCurrent: 0,
                      hungerMax: 4,
                      healthCurrent: 0,
                      healthMax: 100,
                      energyCurrent: 0,
                      energyMax: 100,
                      avatarUrl: leader.avatarUrl,
                      skills: {},
                      source: 'live',
                    })
                  }
                  className="flex items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-right hover:border-[var(--accent-primary)] transition-colors"
                >
                  <EntityAvatar src={leader.avatarUrl} name={leader.username} size="md" />
                  <div className="min-w-0">
                    <span className="block text-[10px] font-semibold text-[var(--accent-primary)] truncate">
                      {leader.roleAr}
                    </span>
                    <bdi dir="ltr" className="block font-bold text-[var(--text-primary)] truncate">
                      {leader.username}
                    </bdi>
                    {leader.level ? (
                      <span className="block font-mono-num text-[10px] text-[var(--text-muted)]">Lv.{leader.level}</span>
                    ) : null}
                  </div>
                </button>
              ))}
              <div className="flex flex-col justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                <span className="block text-[11px] text-[var(--text-muted)]">أعضاء البرلمان</span>
                <span className="font-mono-num text-lg font-extrabold text-[var(--text-primary)]">{gov.congressCount}</span>
              </div>
            </div>
          ) : (
            <p className="text-xs text-[var(--text-muted)]">تعذر جلب تفاصيل الوزراء الحالية.</p>
          )}

          {archive && archive.timeline.length > 0 && (
            <div className="border-t border-[var(--border-subtle)] pt-3 space-y-2">
              <h3 className="text-xs font-bold text-[var(--text-primary)]">سجل اللقطات الحكومية والضريبية المرصود</h3>
              <div className="max-h-36 overflow-y-auto space-y-1.5 text-xs">
                {archive.timeline.slice().reverse().map((pt) => (
                  <div key={pt.timestamp} className="flex items-center justify-between rounded-md bg-[var(--bg-elevated)] px-3 py-1.5">
                    <span className="text-[var(--text-secondary)]">الرئيس: <strong dir="ltr">{pt.presidentName}</strong> ({pt.ministersCount} وزير)</span>
                    <span className="font-mono-num text-[var(--text-muted)]">دخل {pt.incomeTax}% · سوق {pt.marketTax}% · {formatTimeArabic(pt.timestamp)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className={cardCls}>
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-[var(--accent-primary)]" />
              <h2 className="text-base font-bold text-[var(--text-primary)]">الأحزاب السياسية العراقية الحية</h2>
            </div>
            {archive && <span className="font-mono-num text-xs text-[var(--text-muted)]">{archive.parties.length} حزب</span>}
          </div>

          {loadingArchive && !archive ? (
            <p className="py-8 text-center text-xs text-[var(--text-muted)]">جارٍ جلب قوائم الأحزاب العراقية...</p>
          ) : !archive || archive.parties.length === 0 ? (
            <p className="py-6 text-xs text-[var(--text-muted)]">لا توجد أحزاب مرصودة حالياً.</p>
          ) : (
            <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
              {archive.parties.map((party) => (
                <div key={party.id} className="flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs">
                  <EntityAvatar src={party.avatarUrl} name={party.name} size="md" shape="square" />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[var(--text-primary)] truncate">{party.name}</span>
                      <span className="font-mono-num text-[11px] text-emerald-700 dark:text-emerald-400 shrink-0">
                        {party.membersCount} عضو {party.seatsCount > 0 ? `· ${party.seatsCount} مقعد` : ''}
                      </span>
                    </div>
                    {party.description && (
                      <p className="text-[11px] text-[var(--text-muted)] line-clamp-2">{party.description}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Tax Impact + Treasury Runway */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className={cardCls}>
          <h2 className="text-base font-bold text-[var(--text-primary)] border-b border-[var(--border-subtle)] pb-3">
            محاكي ضريبة الدخل وأثرها على المواطن والخزينة
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1 text-xs"><span className="text-[var(--text-muted)]">الدخل الأسبوعي للمواطن</span><input type="number" value={citizenIncome} onChange={(e) => setCitizenIncome(Number(e.target.value))} className={inputCls} /></label>
            <label className="space-y-1 text-xs"><span className="text-[var(--text-muted)]">الضريبة المقترحة (%)</span><input type="number" min={0} max={50} value={proposedTax} onChange={(e) => setProposedTax(Number(e.target.value))} className={inputCls} /></label>
          </div>
          <div className="grid grid-cols-2 gap-3 border-t border-[var(--border-subtle)] pt-3">
            <div className="rounded-lg bg-[var(--bg-elevated)] p-3"><span className="block text-[11px] text-[var(--text-muted)]">تغيّر صافي المواطن / أسبوع</span><span className={`font-mono-num text-xl font-bold ${taxImpact.citizenDelta >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>{taxImpact.citizenDelta >= 0 ? '+' : ''}{taxImpact.citizenDelta}</span></div>
            <div className="rounded-lg bg-[var(--bg-elevated)] p-3"><span className="block text-[11px] text-[var(--text-muted)]">تغيّر خزينة العراق / أسبوع</span><span className={`font-mono-num text-xl font-bold ${taxImpact.treasuryDeltaWeekly >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>{taxImpact.treasuryDeltaWeekly >= 0 ? '+' : ''}{formatCompactNumber(taxImpact.treasuryDeltaWeekly)}</span></div>
          </div>
        </section>

        <section className={cardCls}>
          <h2 className="text-base font-bold text-[var(--text-primary)] border-b border-[var(--border-subtle)] pb-3">
            حاسبة استدامة ميزانية الحرب (Treasury Runway)
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="space-y-1 text-xs"><span className="text-[var(--text-muted)]">رصيد الخزينة</span><input type="number" value={treasuryAmt} onChange={(e) => setTreasuryAmt(Number(e.target.value))} className={inputCls} /></label>
            <label className="space-y-1 text-xs"><span className="text-[var(--text-muted)]">الإنفاق الحربي / يوم</span><input type="number" value={dailyWarSpend} onChange={(e) => setDailyWarSpend(Number(e.target.value))} className={inputCls} /></label>
            <label className="space-y-1 text-xs"><span className="text-[var(--text-muted)]">إيراد الضرائب / يوم</span><input type="number" value={dailyTaxIncome} onChange={(e) => setDailyTaxIncome(Number(e.target.value))} className={inputCls} /></label>
          </div>
          <div className="grid grid-cols-2 gap-3 border-t border-[var(--border-subtle)] pt-3">
            <div className="rounded-lg bg-[var(--bg-elevated)] p-3"><span className="block text-[11px] text-[var(--text-muted)]">صافي الحرق اليومي</span><span className="font-mono-num text-xl font-bold">{formatCompactNumber(runway.netDailyBurn)}</span></div>
            <div className="rounded-lg bg-[var(--bg-elevated)] p-3"><span className="block text-[11px] text-[var(--text-muted)]">أيام الصمود</span><span className={`font-mono-num text-xl font-bold ${runway.sustainable ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>{runway.sustainable ? 'مستدام ∞' : `${runway.runwayDays} يوم`}</span></div>
          </div>
        </section>
      </div>

      {/* Daily Press Editor */}
      <section className={cardCls}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-2">
            <Newspaper className="h-5 w-5 text-[var(--accent-primary)]" />
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">محرر الجريدة اليومية وتقارير العراق التلقائية</h2>
              <p className="text-xs text-[var(--text-muted)]">يُكتب مباشرةً من بيانات العراق وتحالف {overview.alliance.name} للنسخ في WarEra أو ديسكورد.</p>
            </div>
          </div>
          <div className="flex gap-1.5 text-xs">
            {([
              { id: 'daily', label: 'تقرير الحرب اليومي' },
              { id: 'recruit', label: 'إعلان تجنيد' },
              { id: 'muPromo', label: 'نشرة دوري الوحدات' },
            ] as const).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setReportType(t.id)}
                className={`rounded-lg border px-3 py-1.5 font-semibold ${
                  reportType === t.id
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-fg)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
        <textarea
          readOnly
          value={generatedReport}
          rows={7}
          className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-xs leading-relaxed text-[var(--text-primary)]"
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(generatedReport).catch(() => {});
              setCopiedReport(true);
              setTimeout(() => setCopiedReport(false), 1800);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-bold text-[var(--accent-fg)]"
          >
            {copiedReport ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            <span>{copiedReport ? 'تم النسخ!' : 'نسخ التقرير'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const blob = new Blob([generatedReport], { type: 'text/markdown;charset=utf-8' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `war7ayawi-${reportType}.md`;
              a.click();
              URL.revokeObjectURL(url);
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)]"
          >
            <Download className="h-4 w-4" />
            <span>تحميل Markdown</span>
          </button>
        </div>
      </section>

      {/* Recruits Academy (< Lv.20) */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className={cardCls}>
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">حاسبة التخرج إلى المستوى 20 للمجندين الجدد</h2>
              <p className="text-xs text-[var(--text-muted)]">اللاعبون قيد التطوير دون Lv.20 في العينة: <span className="font-mono-num font-bold">{overview.levelingUnder20Count ?? 0}</span>.</p>
            </div>
            <GraduationCap className="h-5 w-5 text-[var(--text-muted)]" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <label className="space-y-1 text-xs"><span className="text-[var(--text-muted)]">المستوى</span><input type="number" min={1} max={20} value={recLevel} onChange={(e) => setRecLevel(Number(e.target.value))} className={inputCls} /></label>
            <label className="space-y-1 text-xs"><span className="text-[var(--text-muted)]">ضربات / يوم</span><input type="number" min={0} value={recHits} onChange={(e) => setRecHits(Number(e.target.value))} className={inputCls} /></label>
            <label className="space-y-1 text-xs"><span className="text-[var(--text-muted)]">عمل / يوم</span><input type="number" min={0} value={recWorks} onChange={(e) => setRecWorks(Number(e.target.value))} className={inputCls} /></label>
          </div>
          <div className="grid grid-cols-3 gap-3 border-t border-[var(--border-subtle)] pt-3">
            <div className="rounded-lg bg-[var(--bg-elevated)] p-3"><span className="block text-[11px] text-[var(--text-muted)]">مستويات متبقية</span><span className="font-mono-num text-xl font-bold">{roadmap.levelsRemaining}</span></div>
            <div className="rounded-lg bg-[var(--bg-elevated)] p-3"><span className="block text-[11px] text-[var(--text-muted)]">الخبرة اليومية</span><span className="font-mono-num text-xl font-bold">{formatExactNumber(roadmap.dailyXpGain)}</span></div>
            <div className="rounded-lg bg-[var(--bg-elevated)] p-3"><span className="block text-[11px] text-[var(--text-muted)]">الأيام المتوقعة</span><span className="font-mono-num text-xl font-bold text-emerald-700 dark:text-emerald-400">{roadmap.daysToLv20} يوم</span></div>
          </div>
        </section>

        <section className={cardCls}>
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <h2 className="text-base font-bold text-[var(--text-primary)]">اختبار الجاهزية القتالية للمجند</h2>
            <span className="font-mono-num text-xs font-bold text-emerald-700 dark:text-emerald-400">{quizScore} / {QUIZ_QUESTIONS.length}</span>
          </div>
          <div className="space-y-2.5">
            {QUIZ_QUESTIONS.map((q, qi) => (
              <div key={q.q} className="rounded-lg bg-[var(--bg-elevated)] p-3 space-y-2 text-xs">
                <p className="font-semibold text-[var(--text-primary)]">{qi + 1}. {q.q}</p>
                <div className="flex flex-wrap gap-1.5">
                  {q.options.map((opt, oi) => {
                    const picked = answers[qi] === oi;
                    const isRight = oi === q.correctIdx;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setAnswers((prev) => ({ ...prev, [qi]: oi }))}
                        className={`rounded-md border px-2.5 py-1 font-medium ${
                          picked
                            ? isRight
                              ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                              : 'border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-400'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {answers[qi] !== undefined && <p className="text-[11px] text-[var(--text-muted)]">{q.why}</p>}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
