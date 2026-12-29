import { useMemo, useState } from 'react';
import { Database } from 'lucide-react';
import type { CitizenSnapshot, CountrySummary, MuSummary } from '../types/warera';
import { calculateApiRateBudget } from '../lib/communityToolsMath';
import { getPlaystyleLabelAr, getTierLabelAr } from '../lib/countryNamesAr';
import { countryCodeToFlag, formatCompactNumber } from '../lib/formatters';

interface RankingsSectionProps {
  topWeeklyCitizens: CitizenSnapshot[];
  topTotalCitizens: CitizenSnapshot[];
  topWeeklyMus: MuSummary[];
  topTotalMus: MuSummary[];
  countries: CountrySummary[];
  onOpenBuilderForCitizen: (citizen: CitizenSnapshot) => void;
  onInspectCitizen?: (citizen: CitizenSnapshot) => void;
}

type RankingBoard = 'citizensWeekly' | 'citizensTotal' | 'musWeekly' | 'musTotal' | 'countriesWeekly';

export function RankingsSection({
  topWeeklyCitizens,
  topTotalCitizens,
  topWeeklyMus,
  topTotalMus,
  countries,
  onOpenBuilderForCitizen,
  onInspectCitizen,
}: RankingsSectionProps) {
  const [board, setBoard] = useState<RankingBoard>('citizensWeekly');
  const [coalitionOnly, setCoalitionOnly] = useState(false);

  const [apiUsers, setApiUsers] = useState(16);
  const [apiMus, setApiMus] = useState(12);
  const [apiRefreshSec, setApiRefreshSec] = useState(180);
  const rateBudget = useMemo(
    () => calculateApiRateBudget(apiUsers, apiMus, apiRefreshSec, 100),
    [apiUsers, apiMus, apiRefreshSec]
  );

  const coalitionIds = new Set(
    countries.filter((c) => c.isIraq || c.isInIraqAlliance || c.isIraqAlly).map((c) => c.id)
  );

  const filteredWeeklyCitizens = coalitionOnly
    ? topWeeklyCitizens.filter((c) => coalitionIds.has(c.countryId))
    : topWeeklyCitizens;

  const filteredTotalCitizens = coalitionOnly
    ? topTotalCitizens.filter((c) => coalitionIds.has(c.countryId))
    : topTotalCitizens;

  const filteredWeeklyMus = coalitionOnly
    ? topWeeklyMus.filter((m) => coalitionIds.has(m.countryId))
    : topWeeklyMus;

  const filteredTotalMus = coalitionOnly
    ? topTotalMus.filter((m) => coalitionIds.has(m.countryId))
    : topTotalMus;

  const filteredCountries = (coalitionOnly
    ? countries.filter((c) => coalitionIds.has(c.id))
    : countries
  ).slice(0, 30);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[var(--text-primary)]">تصنيفات أفضل الدمج (الأسبوعي والتوتل)</h1>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            تصنيفات المواطنين، الوحدات العسكرية، والدول — مع إمكانية حصر التصنيف في العراق والتحالف والحلفاء.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCoalitionOnly((v) => !v)}
          className={`rounded-lg border px-4 py-2 text-xs font-semibold transition-colors ${
            coalitionOnly
              ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-fg)]'
              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]'
          }`}
        >
          {coalitionOnly ? 'معروض: العراق والتحالف فقط' : 'تصفية: العراق والتحالف والحلفاء'}
        </button>
      </div>

      {/* Board Selector */}
      <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5">
        {[
          { id: 'citizensWeekly' as const, label: 'أفضل المواطنين (أسبوعي)' },
          { id: 'citizensTotal' as const, label: 'توتل المواطنين' },
          { id: 'musWeekly' as const, label: 'أفضل الوحدات (أسبوعي)' },
          { id: 'musTotal' as const, label: 'توتل الوحدات' },
          { id: 'countriesWeekly' as const, label: 'أفضل الدول (أسبوعي ويوماً)' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setBoard(tab.id)}
            className={`rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
              board === tab.id
                ? 'bg-[var(--accent-primary)] text-[var(--accent-fg)] font-semibold'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Table Output */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
        {(board === 'citizensWeekly' || board === 'citizensTotal') && (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]">
                <tr>
                  <th className="px-4 py-3 font-medium">المركز</th>
                  <th className="px-3 py-3 font-medium">المقاتل</th>
                  <th className="px-3 py-3 font-medium">الدولة</th>
                  <th className="px-3 py-3 font-medium">النمط</th>
                  <th className="px-3 py-3 font-medium">
                    {board === 'citizensWeekly' ? 'الدمج الأسبوعي' : 'التوتل الكلي'}
                  </th>
                  <th className="px-3 py-3 font-medium">الدمج اليومي التقديري</th>
                  <th className="px-3 py-3 font-medium">تحليل البيلد</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {(board === 'citizensWeekly' ? filteredWeeklyCitizens : filteredTotalCitizens).length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-[var(--text-muted)]">
                      لا توجد نتائج ضمن أعلى التصنيف العالمي لهذا النطاق حالياً.
                    </td>
                  </tr>
                ) : (
                  (board === 'citizensWeekly' ? filteredWeeklyCitizens : filteredTotalCitizens).map((c, idx) => (
                    <tr key={c.id} className="hover:bg-[var(--bg-elevated)]">
                      <td className="px-4 py-3 font-mono-num text-[var(--text-muted)]">#{idx + 1}</td>
                      <td className="px-3 py-3 font-semibold text-[var(--text-primary)]">
                        {onInspectCitizen ? (
                          <button
                            type="button"
                            onClick={() => onInspectCitizen(c)}
                            className="text-right hover:text-[var(--accent-primary)] hover:underline underline-offset-2"
                          >
                            <bdi dir="ltr">{c.username}</bdi>
                          </button>
                        ) : (
                          <bdi dir="ltr">{c.username}</bdi>
                        )}
                        {c.level > 0 && (
                          <span className="mr-2 font-mono-num text-[11px] font-normal text-[var(--text-muted)]">
                            مستوى {c.level}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-[var(--text-secondary)]">
                        {countryCodeToFlag(c.countryCode)} {c.countryName}
                      </td>
                      <td className="px-3 py-3 text-[var(--text-secondary)]">{getPlaystyleLabelAr(c.playstyle)}</td>
                      <td className="px-3 py-3 font-mono-num font-bold text-[var(--accent-primary)]">
                        {formatCompactNumber(
                          board === 'citizensWeekly' ? c.weeklyDamage : c.totalDamage
                        )}
                      </td>
                      <td className="px-3 py-3 font-mono-num text-[var(--text-secondary)]">
                        {formatCompactNumber(
                          board === 'citizensWeekly'
                            ? c.estimatedDailyDamage
                            : Math.round(c.weeklyDamage / 7)
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <button
                          type="button"
                          onClick={() => onOpenBuilderForCitizen(c)}
                          className="text-[var(--accent-primary)] hover:text-[var(--accent-hover)] underline underline-offset-2"
                        >
                          فتح بالحاسبة
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {(board === 'musWeekly' || board === 'musTotal') && (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]">
                <tr>
                  <th className="px-4 py-3 font-medium">المركز</th>
                  <th className="px-3 py-3 font-medium">الوحدة العسكرية</th>
                  <th className="px-3 py-3 font-medium">الدولة</th>
                  <th className="px-3 py-3 font-medium">الأعضاء</th>
                  <th className="px-3 py-3 font-medium">
                    {board === 'musWeekly' ? 'الدمج الأسبوعي' : 'التوتل الكلي'}
                  </th>
                  <th className="px-3 py-3 font-medium">الرتبة / الفئة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {(board === 'musWeekly' ? filteredWeeklyMus : filteredTotalMus).length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-[var(--text-muted)]">
                      لا توجد وحدات ضمن أعلى 20 في التصنيف لهذا النطاق.
                    </td>
                  </tr>
                ) : (
                  (board === 'musWeekly' ? filteredWeeklyMus : filteredTotalMus).map((mu, idx) => (
                    <tr key={mu.id} className="hover:bg-[var(--bg-elevated)]">
                      <td className="px-4 py-3 font-mono-num text-[var(--text-muted)]">#{mu.rank || idx + 1}</td>
                      <td className="px-3 py-3 font-semibold text-[var(--text-primary)]">{mu.name}</td>
                      <td className="px-3 py-3 text-[var(--text-secondary)]">
                        {countryCodeToFlag(mu.countryCode)} {mu.countryName}
                      </td>
                      <td className="px-3 py-3 font-mono-num text-[var(--text-secondary)]">{mu.memberCount || '—'}</td>
                      <td className="px-3 py-3 font-mono-num font-bold text-[var(--accent-primary)]">
                        {formatCompactNumber(
                          board === 'musWeekly' ? mu.weeklyDamage : mu.totalDamage
                        )}
                      </td>
                      <td className="px-3 py-3 text-[var(--text-secondary)]">{getTierLabelAr(mu.tier)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {board === 'countriesWeekly' && (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]">
                <tr>
                  <th className="px-4 py-3 font-medium">المركز</th>
                  <th className="px-3 py-3 font-medium">الدولة</th>
                  <th className="px-3 py-3 font-medium">الدمج اليومي</th>
                  <th className="px-3 py-3 font-medium">الدمج الأسبوعي</th>
                  <th className="px-3 py-3 font-medium">التوتل</th>
                  <th className="px-3 py-3 font-medium">التصنيف</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filteredCountries.map((c, idx) => (
                  <tr key={c.id} className="hover:bg-[var(--bg-elevated)]">
                    <td className="px-4 py-3 font-mono-num text-[var(--text-muted)]">#{c.weeklyRank || idx + 1}</td>
                    <td className="px-3 py-3 font-semibold text-[var(--text-primary)]">
                      {countryCodeToFlag(c.code)} {c.nameAr}
                    </td>
                    <td className="px-3 py-3 font-mono-num font-bold text-[var(--accent-primary)]">
                      {formatCompactNumber(c.estimatedDailyDamage)}
                    </td>
                    <td className="px-3 py-3 font-mono-num text-[var(--text-primary)]">
                      {formatCompactNumber(c.weeklyDamage)}
                    </td>
                    <td className="px-3 py-3 font-mono-num text-[var(--text-secondary)]">
                      {formatCompactNumber(c.totalDamage)}
                    </td>
                    <td className="px-3 py-3 text-[var(--text-secondary)]">{getTierLabelAr(c.weeklyTier)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Merged WarEra API Rate-Limit Budget Planner */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              حاسبة ميزانية طلبات WarEra API وتجميع tRPC Batch (حد 100 طلب/دقيقة)
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              تخطط لفترة التحديث الآمنة لمراقبة اللاعبين والوحدات دون حظر HTTP 429.
            </p>
          </div>
          <Database className="h-5 w-5 text-[var(--text-muted)] shrink-0" />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
          <label className="space-y-1">
            <span className="text-[var(--text-muted)]">لاعبون مراقبون</span>
            <input type="number" min={0} value={apiUsers} onChange={(e) => setApiUsers(Number(e.target.value))} className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono-num" />
          </label>
          <label className="space-y-1">
            <span className="text-[var(--text-muted)]">وحدات مراقبة</span>
            <input type="number" min={0} value={apiMus} onChange={(e) => setApiMus(Number(e.target.value))} className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono-num" />
          </label>
          <label className="space-y-1">
            <span className="text-[var(--text-muted)]">فاصل التحديث (ثانية)</span>
            <input type="number" min={10} value={apiRefreshSec} onChange={(e) => setApiRefreshSec(Number(e.target.value))} className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono-num" />
          </label>
        </div>
        <div className="grid grid-cols-3 gap-3 text-xs border-t border-[var(--border-subtle)] pt-3">
          <div className="rounded-lg bg-[var(--bg-elevated)] p-3"><span className="block text-[11px] text-[var(--text-muted)]">طلبات / دورة</span><span className="font-mono-num text-lg font-bold">{rateBudget.callsPerCycle}</span></div>
          <div className="rounded-lg bg-[var(--bg-elevated)] p-3"><span className="block text-[11px] text-[var(--text-muted)]">معدل / دقيقة</span><span className={`font-mono-num text-lg font-bold ${rateBudget.isSafe ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>{rateBudget.reqPerMinute}</span></div>
          <div className="rounded-lg bg-[var(--bg-elevated)] p-3"><span className="block text-[11px] text-[var(--text-muted)]">أدنى فاصل آمن</span><span className="font-mono-num text-lg font-bold">{rateBudget.safeMinIntervalSec} ث</span></div>
        </div>
        <p className={`text-xs font-semibold ${rateBudget.isSafe ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
          {rateBudget.isSafe
            ? `آمن (${rateBudget.utilizationPct}% من الحد الأقصى) — لن تتعرض لحظر HTTP 429.`
            : `خطر حظر 429 (${rateBudget.utilizationPct}% من الحد) — ارفع فاصل التحديث إلى ${rateBudget.safeMinIntervalSec} ثانية على الأقل.`}
        </p>
      </section>
    </div>
  );
}
