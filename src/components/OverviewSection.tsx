import { useState } from 'react';
import type { CitizenSnapshot, OverviewPayload } from '../types/warera';
import type { NavTab } from './WorkspaceShell';
import { getPlaystyleLabelAr, getTierLabelAr } from '../lib/countryNamesAr';
import { countryCodeToFlag, formatCompactNumber, formatExactNumber } from '../lib/formatters';

interface OverviewSectionProps {
  data: OverviewPayload;
  onInspectCountry: (countryId: string) => void;
  onOpenBuilderForCitizen: (citizen: CitizenSnapshot) => void;
  onNavigateTab: (tab: NavTab) => void;
}

export function OverviewSection({
  data,
  onInspectCountry,
  onOpenBuilderForCitizen,
  onNavigateTab,
}: OverviewSectionProps) {
  const [readinessScope, setReadinessScope] = useState<'iraq' | 'alliance'>('iraq');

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
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-right hover:border-[var(--accent-primary)]"
        >
          <div className="text-xs font-semibold text-[var(--accent-primary)]">محاكي السيت والضرر</div>
          <div className="mt-1 text-sm font-bold text-[var(--text-primary)]">حساب الدمج الفعلي والسلاح والدروع</div>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            محاكاة دقيقة للعتاد والذخيرة والطعام والكبسولة وحدود Soft-Cap.
          </p>
        </button>
        <button
          type="button"
          onClick={() => onNavigateTab('builder')}
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-right hover:border-[var(--accent-primary)]"
        >
          <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">حاسبة البيلد + الذكاء</div>
          <div className="mt-1 text-sm font-bold text-[var(--text-primary)]">ترشيح توزيع المهارات والأدوات بالذكاء</div>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            توصية تلقائية حسب المستوى والشركات والعمال مع خبير AI تكتيكي.
          </p>
        </button>
        <button
          type="button"
          onClick={() => onNavigateTab('blueprint')}
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-right hover:border-[var(--accent-primary)]"
        >
          <div className="text-xs font-semibold text-sky-700 dark:text-sky-400">المخطط ودليل الحروب</div>
          <div className="mt-1 text-sm font-bold text-[var(--text-primary)]">مخطط البنية + دورة الكبسولات + النسب</div>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            خطة استيراد البيانات من WarEra API وجدول السيت الموصى به لكل نمط.
          </p>
        </button>
      </section>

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
            <h3 className="text-sm font-semibold text-[var(--text-secondary)]">حالة الكبسولات (Pills) والاستعداد الميداني</h3>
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
            <h3 className="text-sm font-semibold text-[var(--text-secondary)]">تصنيف اللاعبين (حربي / ايكو / لوتر / هجين)</h3>
            <div className="space-y-3">
              {[
                {
                  label: 'حربي (War — هجوم وحرجة ودقة)',
                  count: activeRoleStats.war,
                  color: 'bg-rose-500',
                  textColor: 'text-rose-700 dark:text-rose-400',
                },
                {
                  label: 'ايكو (Eco — شركات وإدارة وإنتاج)',
                  count: activeRoleStats.eco,
                  color: 'bg-emerald-500',
                  textColor: 'text-emerald-700 dark:text-emerald-400',
                },
                {
                  label: 'لوتر (Looter — غنائم وصناديق)',
                  count: activeRoleStats.looter,
                  color: 'bg-amber-500',
                  textColor: 'text-amber-700 dark:text-amber-400',
                },
                {
                  label: 'هجين / متوازن (Hybrid)',
                  count: activeRoleStats.hybrid,
                  color: 'bg-sky-500',
                  textColor: 'text-sky-700 dark:text-sky-400',
                },
              ].map((row) => {
                const pct = Math.round((row.count / roleTotal) * 100);
                return (
                  <div key={row.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[var(--text-secondary)]">{row.label}</span>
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
                        <div className="font-medium text-[var(--text-primary)]">{citizen.username}</div>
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
