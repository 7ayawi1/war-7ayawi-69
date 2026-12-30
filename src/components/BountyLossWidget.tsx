import { AlertTriangle, CheckCircle2, Coins } from 'lucide-react';
import { useMemo, useState } from 'react';
import { calculateBountyContract } from '../lib/warCalculationsV2';
import { formatCompactNumber } from '../lib/formatters';

interface BountyLossWidgetProps {
  defaultCostPer1k?: number;
}

export function BountyLossWidget({ defaultCostPer1k = 1.85 }: BountyLossWidgetProps) {
  const [bountyPer1k, setBountyPer1k] = useState<number>(1.6);
  const [maxLossPer1k, setMaxLossPer1k] = useState<number>(0.45);
  const [costPer1kDamage, setCostPer1kDamage] = useState<number>(defaultCostPer1k);
  const [expectedLootPer1k, setExpectedLootPer1k] = useState<number>(0.25);
  const [contractDamageTarget, setContractDamageTarget] = useState<number>(2_000_000);

  const result = useMemo(
    () =>
      calculateBountyContract({
        bountyPer1k,
        maxLossPer1k,
        contractDamageTarget,
        costPer1kDamage,
        expectedLootPer1k,
      }),
    [bountyPer1k, maxLossPer1k, contractDamageTarget, costPer1kDamage, expectedLootPer1k]
  );

  return (
    <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-extrabold text-[var(--text-primary)]">
            <Coins className="h-5 w-5 text-[var(--accent-primary)]" />
            حاسبة حد الخسارة لكل 1000 دمج وقيمة الباونتي / العقد
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            حدّد أقصى خسارة مقبولة لكل 1K دمج ومبلغ العقد ليعطيك قرار التنفيذ أو الإيقاف الفوري.
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
            result.withinLossLimit
              ? result.netPer1k >= 0
                ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-400'
                : 'border-amber-500/60 bg-amber-500/15 text-amber-300'
              : 'border-rose-500/60 bg-rose-500/15 text-rose-400'
          }`}
        >
          {result.withinLossLimit ? (
            <CheckCircle2 className="h-3.5 w-3.5" />
          ) : (
            <AlertTriangle className="h-3.5 w-3.5" />
          )}
          {result.verdictAr}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-5">
        <label className="space-y-1">
          <span className="text-[var(--text-muted)]">الباونتي لكل 1K</span>
          <input
            type="number"
            step="0.05"
            min={0}
            value={bountyPer1k}
            onChange={(e) => setBountyPer1k(Math.max(0, Number(e.target.value) || 0))}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono-num text-[var(--text-primary)]"
          />
        </label>

        <label className="space-y-1">
          <span className="text-[var(--text-muted)]">حد الخسارة لكل 1K</span>
          <input
            type="number"
            step="0.05"
            min={0}
            value={maxLossPer1k}
            onChange={(e) => setMaxLossPer1k(Math.max(0, Number(e.target.value) || 0))}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono-num text-[var(--text-primary)]"
          />
        </label>

        <label className="space-y-1">
          <span className="text-[var(--text-muted)]">تكلفتك لكل 1K</span>
          <input
            type="number"
            step="0.05"
            min={0}
            value={costPer1kDamage}
            onChange={(e) => setCostPer1kDamage(Math.max(0, Number(e.target.value) || 0))}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono-num text-[var(--text-primary)]"
          />
        </label>

        <label className="space-y-1">
          <span className="text-[var(--text-muted)]">لوت متوقع لكل 1K</span>
          <input
            type="number"
            step="0.05"
            min={0}
            value={expectedLootPer1k}
            onChange={(e) => setExpectedLootPer1k(Math.max(0, Number(e.target.value) || 0))}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono-num text-[var(--text-primary)]"
          />
        </label>

        <label className="col-span-2 sm:col-span-1 space-y-1">
          <span className="text-[var(--text-muted)]">كمية العقد (دمج)</span>
          <input
            type="number"
            step="100000"
            min={0}
            value={contractDamageTarget}
            onChange={(e) => setContractDamageTarget(Math.max(0, Number(e.target.value) || 0))}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono-num text-[var(--text-primary)]"
          />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
          <span className="block text-[11px] text-[var(--text-muted)]">صافي لكل 1K دمج</span>
          <span
            className={`font-mono-num text-lg font-extrabold ${
              result.netPer1k >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {result.netPer1k >= 0 ? '+' : ''}
            {result.netPer1k.toFixed(2)}
          </span>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
          <span className="block text-[11px] text-[var(--text-muted)]">باونتي نقطة التعادل</span>
          <span className="font-mono-num text-lg font-extrabold text-[var(--accent-primary)]">
            {result.breakEvenBountyPer1k.toFixed(2)}
          </span>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
          <span className="block text-[11px] text-[var(--text-muted)]">قيمة العقد الإجمالية</span>
          <span className="font-mono-num text-lg font-extrabold text-[var(--text-primary)]">
            {formatCompactNumber(result.totalRevenue)}
          </span>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
          <span className="block text-[11px] text-[var(--text-muted)]">صافي العقد الكلي</span>
          <span
            className={`font-mono-num text-lg font-extrabold ${
              result.totalNet >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {result.totalNet >= 0 ? '+' : ''}
            {formatCompactNumber(result.totalNet)}
          </span>
        </div>
      </div>
    </section>
  );
}
