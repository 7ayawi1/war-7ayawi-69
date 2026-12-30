import { AlertTriangle, CheckCircle2, Coins } from 'lucide-react';
import { useMemo, useState } from 'react';
import { calculateBountyContract } from '../lib/warCalculationsV2';
import { formatCompactNumber } from '../lib/formatters';

interface BountyLossWidgetProps {
  defaultCostPer1M?: number;
}

export function BountyLossWidget({ defaultCostPer1M = 1850 }: BountyLossWidgetProps) {
  const [bountyPer1M, setBountyPer1M] = useState<number>(1600);
  const [maxLossPer1M, setMaxLossPer1M] = useState<number>(450);
  const [costPer1MDamage, setCostPer1MDamage] = useState<number>(defaultCostPer1M);
  const [expectedLootPer1M, setExpectedLootPer1M] = useState<number>(250);
  const [contractDamageTarget, setContractDamageTarget] = useState<number>(2_000_000);

  const result = useMemo(
    () =>
      calculateBountyContract({
        bountyPer1M,
        maxLossPer1M,
        contractDamageTarget,
        costPer1MDamage,
        expectedLootPer1M,
      }),
    [bountyPer1M, maxLossPer1M, contractDamageTarget, costPer1MDamage, expectedLootPer1M]
  );

  return (
    <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-extrabold text-[var(--text-primary)]">
            <Coins className="h-5 w-5 text-[var(--accent-primary)]" />
            حاسبة حد الخسارة لكل مليون دمج (1M) وقيمة الباونتي / العقد
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            حدّد أقصى خسارة مقبولة لكل مليون دمج ومبلغ العقد ليعطيك قرار التنفيذ أو الإيقاف الفوري.
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
            result.withinLossLimit
              ? result.netPer1M >= 0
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
          <span className="text-[var(--text-muted)]">الباونتي لكل 1M</span>
          <input
            type="number"
            step="50"
            min={0}
            value={bountyPer1M}
            onChange={(e) => setBountyPer1M(Math.max(0, Number(e.target.value) || 0))}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono-num text-[var(--text-primary)]"
          />
        </label>

        <label className="space-y-1">
          <span className="text-[var(--text-muted)]">حد الخسارة لكل 1M</span>
          <input
            type="number"
            step="25"
            min={0}
            value={maxLossPer1M}
            onChange={(e) => setMaxLossPer1M(Math.max(0, Number(e.target.value) || 0))}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono-num text-[var(--text-primary)]"
          />
        </label>

        <label className="space-y-1">
          <span className="text-[var(--text-muted)]">تكلفتك لكل 1M</span>
          <input
            type="number"
            step="50"
            min={0}
            value={costPer1MDamage}
            onChange={(e) => setCostPer1MDamage(Math.max(0, Number(e.target.value) || 0))}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono-num text-[var(--text-primary)]"
          />
        </label>

        <label className="space-y-1">
          <span className="text-[var(--text-muted)]">لوت متوقع لكل 1M</span>
          <input
            type="number"
            step="25"
            min={0}
            value={expectedLootPer1M}
            onChange={(e) => setExpectedLootPer1M(Math.max(0, Number(e.target.value) || 0))}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono-num text-[var(--text-primary)]"
          />
        </label>

        <label className="col-span-2 sm:col-span-1 space-y-1">
          <span className="text-[var(--text-muted)]">كمية العقد (دمج)</span>
          <input
            type="number"
            step="500000"
            min={0}
            value={contractDamageTarget}
            onChange={(e) => setContractDamageTarget(Math.max(0, Number(e.target.value) || 0))}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono-num text-[var(--text-primary)]"
          />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
          <span className="block text-[11px] text-[var(--text-muted)]">صافي لكل 1M دمج</span>
          <span
            className={`font-mono-num text-lg font-extrabold ${
              result.netPer1M >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {result.netPer1M >= 0 ? '+' : ''}
            {result.netPer1M.toFixed(1)}
          </span>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
          <span className="block text-[11px] text-[var(--text-muted)]">باونتي التعادل (لكل 1M)</span>
          <span className="font-mono-num text-lg font-extrabold text-[var(--accent-primary)]">
            {result.breakEvenBountyPer1M.toFixed(1)}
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
