import { Shield, Users, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { CitizenSnapshot, CustomRoleRule, MuSummary } from '../types/warera';
import { countryCodeToFlag, formatCompactNumber } from '../lib/formatters';
import { getPlaystyleLabelAr, getTierLabelAr } from '../lib/countryNamesAr';
import { evaluatePlayerTitles } from '../lib/playerTitles';
import { getWarEraRequestHeaders } from '../lib/wareraApiKey';
import { EntityAvatar } from './EntityAvatar';

interface MuRosterModalProps {
  muId: string | null;
  muPreview?: MuSummary | null;
  customRoles?: CustomRoleRule[];
  onClose: () => void;
  onInspectCitizen: (citizen: CitizenSnapshot) => void;
}

interface LookupMuResponse {
  mu: MuSummary;
  members: CitizenSnapshot[];
  totalMembersInMu: number;
  scannedCount: number;
}

export function MuRosterModal({
  muId,
  muPreview,
  customRoles = [],
  onClose,
  onInspectCitizen,
}: MuRosterModalProps) {
  const [data, setData] = useState<LookupMuResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!muId) {
      setData(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetch(`/api/warera/lookup-mu?id=${encodeURIComponent(muId)}`, {
      headers: getWarEraRequestHeaders(),
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as LookupMuResponse;
      })
      .then((json) => {
        if (!cancelled) setData(json);
      })
      .catch(() => {
        if (!cancelled) setError('تعذر جلب قائمة أعضاء هذه الوحدة العسكرية حالياً.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [muId]);

  if (!muId) return null;

  const displayMu = data?.mu ?? muPreview;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="أعضاء الوحدة العسكرية"
      onClick={onClose}
    >
      <div
        className="max-h-[88vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 space-y-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <div className="flex items-center gap-3 min-w-0">
            <EntityAvatar
              src={displayMu?.avatarUrl}
              name={displayMu?.name || 'MU'}
              size="lg"
              shape="square"
            />
            <div className="min-w-0">
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-[var(--text-primary)] truncate">
                <Shield className="h-4 w-4 text-[var(--accent-primary)] shrink-0" />
                <bdi dir="ltr">{displayMu?.name || 'وحدة عسكرية'}</bdi>
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                {displayMu?.countryCode ? `${countryCodeToFlag(displayMu.countryCode)} ${displayMu.countryName}` : ''}{' '}
                {displayMu?.rank ? `· المركز #${displayMu.rank}` : ''}{' '}
                {displayMu?.tier ? `· ${getTierLabelAr(displayMu.tier)}` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Summary KPIs */}
        {displayMu && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
              <span className="block text-[11px] text-[var(--text-muted)]">الأعضاء</span>
              <span className="font-mono-num text-lg font-bold text-[var(--text-primary)]">
                {data?.totalMembersInMu ?? displayMu.memberCount}
              </span>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
              <span className="block text-[11px] text-[var(--text-muted)]">الدمج الأسبوعي</span>
              <span className="font-mono-num text-lg font-bold text-[var(--accent-primary)]">
                {formatCompactNumber(displayMu.weeklyDamage)}
              </span>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
              <span className="block text-[11px] text-[var(--text-muted)]">التوتل الكلي</span>
              <span className="font-mono-num text-lg font-bold text-[var(--text-primary)]">
                {formatCompactNumber(displayMu.totalDamage)}
              </span>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
              <span className="block text-[11px] text-[var(--text-muted)]">الثروة</span>
              <span className="font-mono-num text-lg font-bold text-amber-400">
                {displayMu.wealth ? formatCompactNumber(displayMu.wealth) : '—'}
              </span>
            </div>
          </div>
        )}

        {/* Members List */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-[var(--text-primary)]">
              <Users className="h-4 w-4 text-[var(--accent-primary)]" />
              اللاعبون وتصنيفهم داخل الوحدة ({data?.scannedCount ?? 0})
            </h3>
            <span className="text-[11px] text-[var(--text-muted)]">اضغط على أي لاعب لعرض بطاقته وألقابه</span>
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs text-[var(--text-muted)]">جارٍ سحب قائمة أعضاء الوحدة مع صورهم وألقابهم...</div>
          ) : error ? (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-center text-xs text-rose-400">
              {error}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
              <table className="w-full text-right text-xs">
                <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]">
                  <tr>
                    <th className="px-3 py-2.5 font-medium">#</th>
                    <th className="px-3 py-2.5 font-medium">اللاعب</th>
                    <th className="px-3 py-2.5 font-medium">المستوى</th>
                    <th className="px-3 py-2.5 font-medium">النمط</th>
                    <th className="px-3 py-2.5 font-medium">الأسبوعي</th>
                    <th className="px-3 py-2.5 font-medium">الثروة</th>
                    <th className="px-3 py-2.5 font-medium">الندرة وأبرز الألقاب</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {(data?.members ?? []).map((m, idx) => {
                    const ev = evaluatePlayerTitles(m, customRoles);
                    return (
                      <tr
                        key={m.id}
                        className="cursor-pointer hover:bg-[var(--bg-elevated)] transition-colors"
                        onClick={() => onInspectCitizen(m)}
                      >
                        <td className="px-3 py-2.5 font-mono-num text-[var(--text-muted)]">#{idx + 1}</td>
                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-2">
                            <EntityAvatar src={m.avatarUrl} name={m.username} size="sm" />
                            <bdi dir="ltr" className="font-bold text-[var(--text-primary)] hover:text-[var(--accent-primary)]">
                              {m.username}
                            </bdi>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 font-mono-num text-[var(--text-secondary)]">Lv.{m.level}</td>
                        <td className="px-3 py-2.5 text-[var(--text-secondary)]">{getPlaystyleLabelAr(m.playstyle)}</td>
                        <td className="px-3 py-2.5 font-mono-num font-bold text-[var(--accent-primary)]">
                          {formatCompactNumber(m.weeklyDamage)}
                        </td>
                        <td className="px-3 py-2.5 font-mono-num text-amber-400">
                          {m.wealth ? formatCompactNumber(m.wealth) : '—'}
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex flex-wrap items-center gap-1">
                            <span className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${ev.badgeClass}`}>
                              {ev.rarityLabelAr}
                            </span>
                            {ev.titles.slice(0, 2).map((t) => (
                              <span
                                key={t.id}
                                className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)]"
                              >
                                {t.labelAr}
                              </span>
                            ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
