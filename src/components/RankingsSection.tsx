import { useState } from 'react';
import type { CitizenSnapshot, CountrySummary, MuSummary } from '../types/warera';
import { getPlaystyleLabelAr, getTierLabelAr } from '../lib/countryNamesAr';
import { countryCodeToFlag, formatCompactNumber } from '../lib/formatters';

interface RankingsSectionProps {
  topWeeklyCitizens: CitizenSnapshot[];
  topTotalCitizens: CitizenSnapshot[];
  topWeeklyMus: MuSummary[];
  topTotalMus: MuSummary[];
  countries: CountrySummary[];
  onOpenBuilderForCitizen: (citizen: CitizenSnapshot) => void;
}

type RankingBoard = 'citizensWeekly' | 'citizensTotal' | 'musWeekly' | 'musTotal' | 'countriesWeekly';

export function RankingsSection({
  topWeeklyCitizens,
  topTotalCitizens,
  topWeeklyMus,
  topTotalMus,
  countries,
  onOpenBuilderForCitizen,
}: RankingsSectionProps) {
  const [board, setBoard] = useState<RankingBoard>('citizensWeekly');
  const [coalitionOnly, setCoalitionOnly] = useState(false);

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
                        {c.username}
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
    </div>
  );
}
