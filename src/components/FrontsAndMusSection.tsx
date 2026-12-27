import { Search } from 'lucide-react';
import { useState } from 'react';
import type { BattleFront, CitizenSnapshot, MuSummary } from '../types/warera';
import { getPlaystyleLabelAr } from '../lib/countryNamesAr';
import { countryCodeToFlag, formatCompactNumber, formatExactNumber } from '../lib/formatters';

interface FrontsAndMusSectionProps {
  activeFronts: BattleFront[];
  topMus: MuSummary[];
  onOpenBuilderForCitizen: (citizen: CitizenSnapshot) => void;
}

interface MuLookupResult {
  mu: MuSummary;
  members: CitizenSnapshot[];
  totalMembersInMu: number;
  scannedCount: number;
  fetchedAt: string;
}

export function FrontsAndMusSection({
  activeFronts,
  topMus,
  onOpenBuilderForCitizen,
}: FrontsAndMusSectionProps) {
  const [frontFilter, setFrontFilter] = useState<'coalition' | 'all'>('coalition');

  const [muQuery, setMuQuery] = useState('');
  const [muLoading, setMuLoading] = useState(false);
  const [muError, setMuError] = useState<string | null>(null);
  const [muResult, setMuResult] = useState<MuLookupResult | null>(null);

  const [userQuery, setUserQuery] = useState('');
  const [userLoading, setUserLoading] = useState(false);
  const [userError, setUserError] = useState<string | null>(null);
  const [userResult, setUserResult] = useState<CitizenSnapshot | null>(null);

  const visibleFronts = activeFronts.filter((f) =>
    frontFilter === 'coalition' ? f.involvesIraq || f.involvesAlliance || f.involvesAlly : true
  );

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
      const res = await fetch(`/api/warera/lookup-mu?id=${encodeURIComponent(id)}`);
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

  async function scanCitizen(e: React.FormEvent) {
    e.preventDefault();
    const id = userQuery.trim();
    if (!id) {
      setUserError('يرجى إدخال معرف اللاعب (User ID).');
      return;
    }
    setUserLoading(true);
    setUserError(null);
    try {
      const res = await fetch(`/api/warera/lookup-user?q=${encodeURIComponent(id)}`);
      const json = await res.json();
      if (!res.ok) {
        setUserError(json.error || 'تعذر العثور على اللاعب.');
        setUserResult(null);
      } else {
        setUserResult(json.citizen);
      }
    } catch {
      setUserError('حدث خطأ أثناء الاتصال بالخادم لفحص اللاعب.');
    } finally {
      setUserLoading(false);
    }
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
                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5">
                    <span className="text-[var(--text-muted)]">مكبسل</span>
                    <div className="mt-0.5 font-mono-num text-sm font-bold text-emerald-700 dark:text-emerald-400">
                      {muResult.mu.pillStats.pilledCount}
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
                          <td className="px-3 py-2 text-[var(--text-primary)]">{m.username}</td>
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
            أدخل معرف أي لاعب في WarEra لفحص مهاراته الفعلية، الكبسولة، التأثير السلبي، واستيراد مستواه إلى حاسبة البناء.
          </p>

          <form onSubmit={scanCitizen} className="mt-4 flex gap-2">
            <label htmlFor="citizen-id-input" className="sr-only">
              معرف اللاعب
            </label>
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                id="citizen-id-input"
                type="text"
                value={userQuery}
                onChange={(e) => setUserQuery(e.target.value)}
                placeholder="معرف اللاعب مثل: 697f03c891974c7d1db20076"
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
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-[var(--text-primary)]">
                    {countryCodeToFlag(userResult.countryCode)} {userResult.username}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    {userResult.countryName} · المستوى {userResult.level} · النمط:{' '}
                    {getPlaystyleLabelAr(userResult.playstyle)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenBuilderForCitizen(userResult)}
                  className="rounded-lg border border-[var(--accent-primary)] bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:opacity-90"
                >
                  استيراد إلى حاسبة البناء
                </button>
              </div>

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
            </div>
          ) : (
            <div className="mt-5 border-t border-[var(--border-subtle)] pt-4 text-xs text-[var(--text-muted)]">
              تلميح: يمكنك تجربة فحص اللاعب العراقي النشط{' '}
              <button
                type="button"
                onClick={() => setUserQuery('697f03c891974c7d1db20076')}
                className="font-mono-num text-[var(--accent-primary)] underline underline-offset-2"
              >
                697f03c891974c7d1db20076
              </button>{' '}
              أو لصق أي معرف مستخدم من ملفه في WarEra.
            </div>
          )}
        </div>
      </section>

      {/* Active Fronts */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              الجبهات والمعارك النشطة ({visibleFronts.length})
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              متابعة فورية للمعارك الجارية الآن في WarEra مع تمييز جبهات العراق والتحالف والحلفاء.
            </p>
          </div>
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
                  <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                    <span>نوع الجبهة: {front.type === 'resistance' ? 'مقاومة' : 'غزو نظامي'}</span>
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
              {topMus.slice(0, 15).map((mu, idx) => (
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
