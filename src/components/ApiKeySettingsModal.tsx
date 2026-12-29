import { CheckCircle2, KeyRound, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { loadUserWarEraApiKey, saveUserWarEraApiKey } from '../lib/wareraApiKey';

interface ApiKeySettingsModalProps {
  open: boolean;
  onClose: () => void;
  hasServerApiKey?: boolean;
  onKeyChanged: () => void;
}

export function ApiKeySettingsModal({
  open,
  onClose,
  hasServerApiKey,
  onKeyChanged,
}: ApiKeySettingsModalProps) {
  const [value, setValue] = useState(() => (typeof window !== 'undefined' ? loadUserWarEraApiKey() : ''));
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  if (!open) return null;

  const hasLocalKey = Boolean(loadUserWarEraApiKey());

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    saveUserWarEraApiKey(value);
    setSavedMsg('تم حفظ المفتاح محلياً في متصفحك وسيُستخدم تلقائياً لرفع حد البحث.');
    onKeyChanged();
  }

  function handleClear() {
    saveUserWarEraApiKey('');
    setValue('');
    setSavedMsg('تم مسح المفتاح الشخصي من هذا المتصفح.');
    onKeyChanged();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="إعدادات مفتاح WarEra API"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-2.5">
            <KeyRound className="h-5 w-5 text-[var(--accent-primary)] shrink-0" />
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">مفتاح WarEra API الشخصي</h2>
              <p className="text-xs text-[var(--text-muted)]">
                يرفع حدود البحث والفحص الجماعي ويفعّل مزايا البطاقة المتقدمة.
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="إغلاق إعدادات المفتاح"
            onClick={onClose}
            className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-[var(--text-muted)]">حالة مفتاح الخادم (Vercel / Secrets):</span>
            <span className={`font-bold ${hasServerApiKey ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
              {hasServerApiKey ? 'مفعّل' : 'غير مضبوط'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[var(--text-muted)]">حالة مفتاحك الشخصي في المتصفح:</span>
            <span className={`font-bold ${hasLocalKey ? 'text-emerald-600 dark:text-emerald-400' : 'text-[var(--text-secondary)]'}`}>
              {hasLocalKey ? 'محفوظ ونشط' : 'غير محفوظ'}
            </span>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-3 text-xs">
          <label className="block space-y-1.5">
            <span className="font-semibold text-[var(--text-secondary)]">
              أدخل مفتاح WarEra API الخاص بك (اختياري)
            </span>
            <input
              type="password"
              autoComplete="off"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="ألصق المفتاح هنا (يُحفظ في جهازك فقط)"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2.5 font-mono-num text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </label>
          <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
            خصوصية كاملة: لا يُخزن مفتاحك على أي قاعدة بيانات ولا يُطبع في السجلات؛ يُرسل فقط مع طلبك المباشر عبر ترويسة مشفرة نحو واجهة WarEra.
          </p>

          {savedMsg && (
            <p className="flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{savedMsg}</span>
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            {hasLocalKey ? (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 px-3 py-2 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>مسح المفتاح</span>
              </button>
            ) : (
              <span />
            )}

            <button
              type="submit"
              className="rounded-lg bg-[var(--accent-primary)] px-5 py-2 font-bold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
            >
              حفظ وتفعيل المفتاح
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
