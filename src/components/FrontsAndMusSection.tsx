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
        <div className="rounded-xl border border-slate-800 bg-[#111827] p-6">
          <h1 className="text-lg font-bold text-slate-100">فاحص الوحدة العسكرية (MU Readiness Scanner)</h1>
          <p className="mt-1 text-xs text-slate-400">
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
              className="flex-1 rounded-lg border border-slate-700 bg-[#0B1117] px-3 py-2 font-mono-num text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={muLoading}
              className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-60 whitespace-nowrap"
            >
              {muLoading ? 'جارٍ الفحص...' : 'فحص الوحدة'}
            </button>
          </form>

          {muError && <p className="mt-3 text-xs text-rose-400">{muError}</p>}

          {muResult && (
            <div className="mt-5 space-y-4 border-t border-slate-800 pt-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-100">
                    {countryCodeToFlag(muResult.mu.countryCode)} {muResult.mu.name}
                  </h2>
                  <p className="text-xs text-slate-400">
                    {muResult.mu.countryName} · المستوى {muResult.mu.level} · تم فحص {muResult.scannedCount} من أصل{' '}
                    {muResult.totalMembersInMu} عضو
                  </p>
                </div>
                <div className="font-mono-num text-xs text-amber-400">
                  دمج أسبوعي: {formatCompactNumber(muResult.mu.weeklyDamage)}
                </div>
              </div>

              {muResult.mu.pillStats && muResult.mu.roleBreakdown && (
                <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                  <div className="rounded-lg border border-slate-800 bg-[#0B1117] p-2.5">
                    <span className="text-slate-400">مكبسل</span>
                    <div className="mt-0.5 font-mono-num text-sm font-bold text-emerald-400">
                      {muResult.mu.pillStats.pilledCount}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-[#0B1117] p-2.5">
                    <span className="text-slate-400">تأثير سلبي</span>
                    <div className="mt-0.5 font-mono-num text-sm font-bold text-rose-400">
                      {muResult.mu.pillStats.debuffedCount}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-[#0B1117] p-2.5">
                    <span className="text-slate-400">مستعد يكبسل</span>
                    <div className="mt-0.5 font-mono-num text-sm font-bold text-amber-400">
                      {muResult.mu.pillStats.readyToPillCount}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-[#0B1117] p-2.5">
                    <span className="text-slate-400">حربي / ايكو / لوتر</span>
                    <div className="mt-0.5 font-mono-num text-sm font-bold text-slate-200">
                      {muResult.mu.roleBreakdown.war} / {muResult.mu.roleBreakdown.eco} /{' '}
                      {muResult.mu.roleBreakdown.looter}
                    </div>
                  </div>
                </div>
              )}

              {muResult.members.length > 0 && (
                <div className="max-h-56 overflow-y-auto rounded-lg border border-slate-800">
                  <table className="w-full text-right text-xs">
                    <thead className="sticky top-0 bg-[#0F172A] text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="px-3 py-2 font-medium">العضو</th>
                        <th className="px-2 py-2 font-medium">النمط</th>
                        <th className="px-2 py-2 font-medium">الحالة</th>
                        <th className="px-2 py-2 font-medium">الأسبوعي</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {muResult.members.map((m) => (
                        <tr key={m.id} className="hover:bg-slate-800/40">
                          <td className="px-3 py-2 text-slate-200">{m.username}</td>
                          <td className="px-2 py-2 text-slate-300">{getPlaystyleLabelAr(m.playstyle)}</td>
                          <td className="px-2 py-2">
                            {m.isPilled ? (
                              <span className="text-emerald-400">مكبسل</span>
                            ) : m.hasDebuff ? (
                              <span className="text-rose-400">تأثير سلبي</span>
                            ) : m.isPillReady ? (
                              <span className="text-amber-400">مستعد</span>
                            ) : (
                              <span className="text-slate-500">غير جاهز</span>
                            )}
                          </td>
                          <td className="px-2 py-2 font-mono-num text-slate-300">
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
        <div className="rounded-xl border border-slate-800 bg-[#111827] p-6">
          <h2 className="text-lg font-bold text-slate-100">فاحص المواطن المباشر (Citizen Live Lookup)</h2>
          <p className="mt-1 text-xs text-slate-400">
            أدخل معرف أي لاعب في WarEra لفحص مهاراته الفعلية، الكبسولة، التأثير السلبي، واستيراد مستواه إلى حاسبة البناء.
          </p>

          <form onSubmit={scanCitizen} className="mt-4 flex gap-2">
            <label htmlFor="citizen-id-input" className="sr-only">
              معرف اللاعب
            </label>
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
              <input
                id="citizen-id-input"
                type="text"
                value={userQuery}
                onChange={(e) => setUserQuery(e.target.value)}
                placeholder="معرف اللاعب مثل: 697f03c891974c7d1db20076"
                className="w-full rounded-lg border border-slate-700 bg-[#0B1117] py-2 pr-9 pl-3 font-mono-num text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={userLoading}
              className="rounded-lg bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-white disabled:opacity-60 whitespace-nowrap"
            >
              {userLoading ? 'جارٍ البحث...' : 'فحص اللاعب'}
            </button>
          </form>

          {userError && <p className="mt-3 text-xs text-rose-400">{userError}</p>}

          {userResult ? (
            <div className="mt-5 space-y-4 border-t border-slate-800 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-slate-100">
                    {countryCodeToFlag(userResult.countryCode)} {userResult.username}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {userResult.countryName} · المستوى {userResult.level} · النمط:{' '}
                    {getPlaystyleLabelAr(userResult.playstyle)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenBuilderForCitizen(userResult)}
                  className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-400 hover:bg-amber-500/20"
                >
                  استيراد إلى حاسبة البناء
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                <div>
                  <span className="text-slate-400">الدمج الأسبوعي</span>
                  <div className="mt-0.5 font-mono-num font-bold text-slate-100">
                    {formatCompactNumber(userResult.weeklyDamage)}
                  </div>
                </div>
                <div>
                  <span className="text-slate-400">الدمج اليومي</span>
                  <div className="mt-0.5 font-mono-num font-bold text-amber-400">
                    {formatCompactNumber(userResult.estimatedDailyDamage)}
                  </div>
                </div>
                <div>
                  <span className="text-slate-400">التوتل</span>
                  <div className="mt-0.5 font-mono-num font-bold text-slate-200">
                    {formatCompactNumber(userResult.totalDamage)}
                  </div>
                </div>
                <div>
                  <span className="text-slate-400">حالة الكبسولة</span>
                  <div className="mt-0.5 font-semibold">
                    {userResult.isPilled ? (
                      <span className="text-emerald-400">مكبسل (+{userResult.buffsPercent}%)</span>
                    ) : userResult.hasDebuff ? (
                      <span className="text-rose-400">تأثير سلبي ({userResult.debuffsPercent}%)</span>
                    ) : userResult.isPillReady ? (
                      <span className="text-amber-400">مستعد يكبسل</span>
                    ) : (
                      <span className="text-slate-400">شريط منخفض</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-5 border-t border-slate-800 pt-4 text-xs text-slate-400">
              تلميح: يمكنك تجربة فحص اللاعب العراقي النشط{' '}
              <button
                type="button"
                onClick={() => setUserQuery('697f03c891974c7d1db20076')}
                className="font-mono-num text-amber-400 underline underline-offset-2"
              >
                697f03c891974c7d1db20076
              </button>{' '}
              أو لصق أي معرف مستخدم من ملفه في WarEra.
            </div>
          )}
        </div>
      </section>

      {/* Active Fronts */}
      <section className="rounded-xl border border-slate-800 bg-[#111827] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-100">
              الجبهات والمعارك النشطة ({visibleFronts.length})
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              متابعة فورية للمعارك الجارية الآن في WarEra مع تمييز جبهات العراق والتحالف والحلفاء.
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#0B1117] p-1">
            <button
              type="button"
              onClick={() => setFrontFilter('coalition')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                frontFilter === 'coalition' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              العراق والتحالف والحلفاء
            </button>
            <button
              type="button"
              onClick={() => setFrontFilter('all')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                frontFilter === 'all' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              كل الجبهات النشطة ({activeFronts.length})
            </button>
          </div>
        </div>

        {visibleFronts.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-400">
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
                  className="rounded-lg border border-slate-800 bg-[#0B1117] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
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
                    <div className="text-slate-100">
                      {countryCodeToFlag(front.attackerCode)} {front.attackerName}
                    </div>
                    <span className="text-xs text-slate-500">ضد</span>
                    <div className="text-slate-100">
                      {countryCodeToFlag(front.defenderCode)} {front.defenderName}
                    </div>
                  </div>

                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800 flex">
                    <div className="bg-amber-500 h-full" style={{ width: `${atkPct}%` }} />
                    <div className="bg-sky-500 h-full flex-1" />
                  </div>

                  <div className="flex items-center justify-between font-mono-num text-xs text-slate-300">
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
      <section className="rounded-xl border border-slate-800 bg-[#111827] p-6">
        <h2 className="text-lg font-bold text-slate-100">الوحدات العسكرية الأعلى نشاطاً (أسبوعياً)</h2>
        <p className="mt-1 text-xs text-slate-400">
          انقر على "فحص الوحدة" لأي وحدة عسكرية لمعاينة حالة الكبسولات وتوزيع الأنماط لأعضائها.
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="border-b border-slate-800 text-slate-400">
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
            <tbody className="divide-y divide-slate-800/70">
              {topMus.slice(0, 15).map((mu, idx) => (
                <tr key={mu.id} className="hover:bg-slate-800/40">
                  <td className="py-2.5 px-3 font-mono-num text-slate-400">{mu.rank || idx + 1}</td>
                  <td className="py-2.5 px-3 font-semibold text-slate-100">{mu.name}</td>
                  <td className="py-2.5 px-3 text-slate-300">
                    {countryCodeToFlag(mu.countryCode)} {mu.countryName}
                  </td>
                  <td className="py-2.5 px-3 font-mono-num text-slate-300">{mu.memberCount || '—'}</td>
                  <td className="py-2.5 px-3 font-mono-num text-amber-400">
                    {formatCompactNumber(mu.estimatedDailyDamage)}
                  </td>
                  <td className="py-2.5 px-3 font-mono-num text-slate-200">
                    {formatCompactNumber(mu.weeklyDamage)}
                  </td>
                  <td className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => void scanMu(mu.id)}
                      className="text-amber-400 hover:text-amber-300 underline underline-offset-2 whitespace-nowrap"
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
