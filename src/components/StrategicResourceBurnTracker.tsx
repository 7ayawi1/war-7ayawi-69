import { AlertTriangle, CheckCircle2, Flame, Fuel, History, Info, RefreshCw, RotateCcw, Save, ShieldAlert, SlidersHorizontal, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { calculateResourceBurnAndRunway, type ResourceBurnResult } from '../lib/strategicResourcesMath';
import { formatCompactNumber } from '../lib/formatters';

export interface CountryResourceProfile {
  id: string;
  countryNameAr: string;
  flag: string;
  isIraq?: boolean;
  isProxy?: boolean;
  oilStock: number;
  paperStock: number;
  allianceOilWithdrawal: number;
  alliancePaperWithdrawal: number;
  warOrdersOil: number;
  warOrdersPaper: number;
  govLawsOil: number;
  govLawsPaper: number;
  notes?: string;
}

const STORAGE_KEY = 'war7ayawi_strategic_resources_v3';

const DEFAULT_PROFILES: CountryResourceProfile[] = [
  {
    id: 'iq',
    countryNameAr: 'العراق (المركز الرئيسي)',
    flag: '🇮🇶',
    isIraq: true,
    oilStock: 4800,
    paperStock: 3200,
    allianceOilWithdrawal: 380,
    alliancePaperWithdrawal: 190,
    warOrdersOil: 220,
    warOrdersPaper: 140,
    govLawsOil: 120,
    govLawsPaper: 90,
    notes: 'المستودع المركزي لتمويل جبهات التحالف وأوامر التعبئة العامة.',
  },
  {
    id: 'lb',
    countryNameAr: 'لبنان (United)',
    flag: '🇱🇧',
    isProxy: true,
    oilStock: 1150,
    paperStock: 680,
    allianceOilWithdrawal: 140,
    alliancePaperWithdrawal: 75,
    warOrdersOil: 180,
    warOrdersPaper: 110,
    govLawsOil: 70,
    govLawsPaper: 60,
    notes: 'جبهة مواجهة مباشرة — استهلاك مرتفع للورق في أوامر الدفاع.',
  },
  {
    id: 'om',
    countryNameAr: 'عُمان (DiMeo)',
    flag: '🇴🇲',
    isProxy: true,
    oilStock: 6200,
    paperStock: 1850,
    allianceOilWithdrawal: 250,
    alliancePaperWithdrawal: 110,
    warOrdersOil: 160,
    warOrdersPaper: 90,
    govLawsOil: 90,
    govLawsPaper: 70,
    notes: 'فائض نفطي استراتيجي ممتاز — شريك رئيسي للمقايضة مع العراق.',
  },
  {
    id: 'ae',
    countryNameAr: 'الإمارات (بروكسي)',
    flag: '🇦🇪',
    isProxy: true,
    oilStock: 5400,
    paperStock: 2600,
    allianceOilWithdrawal: 210,
    alliancePaperWithdrawal: 120,
    warOrdersOil: 140,
    warOrdersPaper: 80,
    govLawsOil: 80,
    govLawsPaper: 60,
    notes: 'مركز تمويل تجاري واحتياطي ورق وقوانين متوازن.',
  },
  {
    id: 'sy',
    countryNameAr: 'سوريا (حليف الجبهة)',
    flag: '🇸🇾',
    oilStock: 680,
    paperStock: 420,
    allianceOilWithdrawal: 120,
    alliancePaperWithdrawal: 80,
    warOrdersOil: 130,
    warOrdersPaper: 70,
    govLawsOil: 40,
    govLawsPaper: 30,
    notes: 'مخزون حرج يتطلب دعماً عاجلاً بالمقايضة لمنع توقف الأوامر.',
  },
  {
    id: 'sa',
    countryNameAr: 'السعودية (حليف)',
    flag: '🇸🇦',
    oilStock: 7800,
    paperStock: 2900,
    allianceOilWithdrawal: 300,
    alliancePaperWithdrawal: 140,
    warOrdersOil: 190,
    warOrdersPaper: 100,
    govLawsOil: 110,
    govLawsPaper: 80,
    notes: 'عمق استراتيجي نفطي واحتياطي دعم عند الطوارئ.',
  },
];

interface StrategicResourceBurnTrackerProps {
  onOpenBarterModal?: () => void;
}

export function StrategicResourceBurnTracker({ onOpenBarterModal }: StrategicResourceBurnTrackerProps) {
  const [profiles, setProfiles] = useState<CountryResourceProfile[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage error
    }
    return DEFAULT_PROFILES;
  });

  const [selectedCountryId, setSelectedCountryId] = useState<string>('iq');
  const [isEditing, setIsEditing] = useState(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);

  // Edit draft state
  const [editOilStock, setEditOilStock] = useState<number>(0);
  const [editPaperStock, setEditPaperStock] = useState<number>(0);
  const [editAllianceOil, setEditAllianceOil] = useState<number>(0);
  const [editAlliancePaper, setEditAlliancePaper] = useState<number>(0);
  const [editWarOrdersOil, setEditWarOrdersOil] = useState<number>(0);
  const [editWarOrdersPaper, setEditWarOrdersPaper] = useState<number>(0);
  const [editGovLawsOil, setEditGovLawsOil] = useState<number>(0);
  const [editGovLawsPaper, setEditGovLawsPaper] = useState<number>(0);

  const activeProfile = useMemo(() => {
    return profiles.find((p) => p.id === selectedCountryId) || profiles[0];
  }, [profiles, selectedCountryId]);

  // Load active profile into editing inputs when selecting country or opening editor
  useEffect(() => {
    if (!activeProfile) return;
    setEditOilStock(activeProfile.oilStock);
    setEditPaperStock(activeProfile.paperStock);
    setEditAllianceOil(activeProfile.allianceOilWithdrawal);
    setEditAlliancePaper(activeProfile.alliancePaperWithdrawal);
    setEditWarOrdersOil(activeProfile.warOrdersOil);
    setEditWarOrdersPaper(activeProfile.warOrdersPaper);
    setEditGovLawsOil(activeProfile.govLawsOil);
    setEditGovLawsPaper(activeProfile.govLawsPaper);
  }, [activeProfile, isEditing]);

  const handleSaveCorrections = () => {
    const updated = profiles.map((p) => {
      if (p.id !== selectedCountryId) return p;
      return {
        ...p,
        oilStock: Math.max(0, editOilStock),
        paperStock: Math.max(0, editPaperStock),
        allianceOilWithdrawal: Math.max(0, editAllianceOil),
        alliancePaperWithdrawal: Math.max(0, editAlliancePaper),
        warOrdersOil: Math.max(0, editWarOrdersOil),
        warOrdersPaper: Math.max(0, editWarOrdersPaper),
        govLawsOil: Math.max(0, editGovLawsOil),
        govLawsPaper: Math.max(0, editGovLawsPaper),
      };
    });

    setProfiles(updated);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
    setIsEditing(false);
    setSaveToast(`تم تصحيح وحفظ بيانات ${activeProfile.countryNameAr} بنجاح!`);
    setTimeout(() => setSaveToast(null), 3000);
  };

  const handleResetDefaults = () => {
    setProfiles(DEFAULT_PROFILES);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setIsEditing(false);
    setSaveToast('تمت استعادة الأرقام الافتراضية الرسمية بنجاح.');
    setTimeout(() => setSaveToast(null), 3000);
  };

  // Calculations for all countries
  const countryMetrics = useMemo(() => {
    return profiles.map((p) => {
      const oil = calculateResourceBurnAndRunway({
        currentStock: p.oilStock,
        allianceWithdrawalDaily: p.allianceOilWithdrawal,
        warOrdersDaily: p.warOrdersOil,
        govLawsDaily: p.govLawsOil,
      });

      const paper = calculateResourceBurnAndRunway({
        currentStock: p.paperStock,
        allianceWithdrawalDaily: p.alliancePaperWithdrawal,
        warOrdersDaily: p.warOrdersPaper,
        govLawsDaily: p.govLawsPaper,
      });

      const hasCritical = oil.isDepletingSoon || paper.isDepletingSoon;
      const hasWarning = oil.riskLevel === 'warning' || paper.riskLevel === 'warning';

      return {
        profile: p,
        oil,
        paper,
        hasCritical,
        hasWarning,
      };
    });
  }, [profiles]);

  const activeMetrics = useMemo(() => {
    return countryMetrics.find((m) => m.profile.id === selectedCountryId) || countryMetrics[0];
  }, [countryMetrics, selectedCountryId]);

  // Overall critical count
  const criticalCount = countryMetrics.filter((m) => m.hasCritical).length;

  return (
    <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Fuel className="h-5 w-5 text-amber-500" />
            <h2 className="text-base font-extrabold text-[var(--text-primary)]">
              مصحح ومراقب مخزون النفط والورق الاستراتيجي والصرف اليومي
            </h2>
            {criticalCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/80 bg-rose-500/25 px-2.5 py-0.5 text-[11px] font-bold text-rose-200 animate-pulse shadow-[0_0_12px_rgba(244,63,94,0.6)]">
                <AlertTriangle className="h-3 w-3" />
                {criticalCount} دول على وشك النفاد!
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            رصد ومراقبة الصرف اليومي للنفط والورق حسب سحب التحالف، أوامر التعبئة، وقوانين الدولة مع تنبيهات لحظية ومؤشرات متوهجة عند خطر النفاد.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenBarterModal && (
            <button
              type="button"
              onClick={onOpenBarterModal}
              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/50 bg-cyan-500/10 px-3 py-1.5 text-xs font-bold text-cyan-300 hover:bg-cyan-500/20"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>مقايضة الموارد (بدون ضريبة سوق)</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsEditing((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
              isEditing
                ? 'border-amber-500 bg-amber-500/20 text-amber-300'
                : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>{isEditing ? 'إلغاء التعديل' : 'مصحح الأرقام الحية'}</span>
          </button>

          <button
            type="button"
            onClick={handleResetDefaults}
            title="استعادة القيم الافتراضية الأصلية"
            className="rounded-lg border border-[var(--border-subtle)] p-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-subtle)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {saveToast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 p-3 text-xs font-bold text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{saveToast}</span>
        </div>
      )}

      {/* Country Selectors */}
      <div className="flex flex-wrap items-center gap-2">
        {countryMetrics.map(({ profile, oil, paper, hasCritical, hasWarning }) => {
          const isSelected = profile.id === selectedCountryId;
          return (
            <button
              key={profile.id}
              type="button"
              onClick={() => {
                setSelectedCountryId(profile.id);
                setIsEditing(false);
              }}
              className={`relative flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition-all ${
                isSelected
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)] ring-1 ring-[var(--accent-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
              } ${hasCritical ? 'border-rose-500/70 shadow-[0_0_10px_rgba(244,63,94,0.35)]' : ''}`}
            >
              <span className="text-sm">{profile.flag}</span>
              <span>{profile.countryNameAr.split(' ')[0]}</span>
              {hasCritical ? (
                <span className="h-2 w-2 rounded-full bg-rose-500 animate-ping" />
              ) : hasWarning ? (
                <span className="h-2 w-2 rounded-full bg-amber-400" />
              ) : (
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400/80" />
              )}
            </button>
          );
        })}
      </div>

      {/* Selected Country Active Dashboard */}
      {activeMetrics && (
        <div className="space-y-4">
          {/* Critical Glowing Banner if any resource is on the verge of depletion */}
          {activeMetrics.hasCritical && (
            <div className="rounded-xl border border-rose-500 bg-rose-500/20 p-4 shadow-[0_0_20px_rgba(244,63,94,0.5)] animate-pulse space-y-1.5">
              <div className="flex items-center gap-2 text-rose-200">
                <ShieldAlert className="h-5 w-5 text-rose-400 shrink-0" />
                <span className="text-sm font-extrabold uppercase tracking-wide">
                  إنذار طوارئ: مخزون {activeMetrics.profile.countryNameAr} على وشك الانتهاء!
                </span>
                <span className="mr-auto rounded-full bg-rose-600 px-3 py-0.5 text-xs font-black text-white shadow-lg">
                  على وشك الانتهاء!
                </span>
              </div>
              <p className="text-xs text-rose-200/90 pr-7">
                بقاء المخزون الحالي أقل من 3 أيام بناءً على معدل السحب الفعلي! يتوجب على رئيس الدولة ووزير الدفاع التدخل فوراً لتخفيض سحب التحالف أو استيراد المورد عبر المقايضة.
              </p>
            </div>
          )}

          {/* Cards for Oil & Paper side by side */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Oil Monitor Card */}
            <div
              className={`rounded-2xl border p-4.5 space-y-4 bg-[var(--bg-elevated)] transition-all ${
                activeMetrics.oil.isDepletingSoon
                  ? 'border-rose-500/80 shadow-[0_0_16px_rgba(244,63,94,0.45)]'
                  : activeMetrics.oil.riskLevel === 'warning'
                    ? 'border-amber-500/60 shadow-[0_0_10px_rgba(245,158,11,0.25)]'
                    : 'border-[var(--border-subtle)]'
              }`}
            >
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/15 text-amber-400">
                    <Fuel className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">مخزون النفط (Oil)</h3>
                    <p className="text-[10px] text-[var(--text-muted)]">لوقود المعارك والضربات الثقيلة</p>
                  </div>
                </div>

                <div className="text-left">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-black ${
                      activeMetrics.oil.badgeClass
                    }`}
                  >
                    {activeMetrics.oil.isDepletingSoon ? '🔥 على وشك الانتهاء!' : activeMetrics.oil.alertLabelAr}
                  </span>
                </div>
              </div>

              {/* Stock vs Burn Metrics */}
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
                  <span className="text-[10px] text-[var(--text-muted)]">المخزون الحالي</span>
                  <div className="mt-1 font-mono-num text-base font-extrabold text-[var(--text-primary)]">
                    {formatCompactNumber(activeMetrics.profile.oilStock)}
                  </div>
                  <span className="text-[9px] text-[var(--text-muted)]">برميل نفط</span>
                </div>

                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
                  <span className="text-[10px] text-[var(--text-muted)]">الصرف اليومي</span>
                  <div className="mt-1 font-mono-num text-base font-extrabold text-amber-400">
                    -{formatCompactNumber(activeMetrics.oil.totalDailyBurn)}
                  </div>
                  <span className="text-[9px] text-[var(--text-muted)]">برميل / يوم</span>
                </div>

                <div
                  className={`rounded-xl border p-2.5 ${
                    activeMetrics.oil.isDepletingSoon
                      ? 'border-rose-500/80 bg-rose-500/20 text-rose-200'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                  }`}
                >
                  <span className="text-[10px] text-[var(--text-muted)]">الرصيد المتبقي</span>
                  <div className="mt-1 font-mono-num text-base font-black">
                    {activeMetrics.oil.runwayDays} يوم
                  </div>
                  <span className="text-[9px]">حتى نفاد الخزان</span>
                </div>
              </div>

              {/* Breakdown Table */}
              <div className="space-y-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 p-3 text-xs">
                <div className="text-[11px] font-bold text-[var(--text-secondary)] border-b border-[var(--border-subtle)]/70 pb-1">
                  تفصيل السحب اليومي للنفط:
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[var(--text-muted)]">سحب التحالف للحرب:</span>
                  <span className="font-mono-num font-bold text-amber-400">
                    {activeMetrics.profile.allianceOilWithdrawal} برميل
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[var(--text-muted)]">أوامر الحرب والتعبئة:</span>
                  <span className="font-mono-num font-bold text-amber-400">
                    {activeMetrics.profile.warOrdersOil} برميل
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[var(--text-muted)]">قوانين الدولة والوزارات:</span>
                  <span className="font-mono-num font-bold text-amber-400">
                    {activeMetrics.profile.govLawsOil} برميل
                  </span>
                </div>
              </div>
            </div>

            {/* Paper Monitor Card */}
            <div
              className={`rounded-2xl border p-4.5 space-y-4 bg-[var(--bg-elevated)] transition-all ${
                activeMetrics.paper.isDepletingSoon
                  ? 'border-rose-500/80 shadow-[0_0_16px_rgba(244,63,94,0.45)]'
                  : activeMetrics.paper.riskLevel === 'warning'
                    ? 'border-amber-500/60 shadow-[0_0_10px_rgba(245,158,11,0.25)]'
                    : 'border-[var(--border-subtle)]'
              }`}
            >
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400">
                    <Flame className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">مخزون الورق (Paper)</h3>
                    <p className="text-[10px] text-[var(--text-muted)]">لإصدار الأوامر العسكرية والقوانين والضرائب</p>
                  </div>
                </div>

                <div className="text-left">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-black ${
                      activeMetrics.paper.badgeClass
                    }`}
                  >
                    {activeMetrics.paper.isDepletingSoon ? '🔥 على وشك الانتهاء!' : activeMetrics.paper.alertLabelAr}
                  </span>
                </div>
              </div>

              {/* Stock vs Burn Metrics */}
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
                  <span className="text-[10px] text-[var(--text-muted)]">المخزون الحالي</span>
                  <div className="mt-1 font-mono-num text-base font-extrabold text-[var(--text-primary)]">
                    {formatCompactNumber(activeMetrics.profile.paperStock)}
                  </div>
                  <span className="text-[9px] text-[var(--text-muted)]">ورقة</span>
                </div>

                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
                  <span className="text-[10px] text-[var(--text-muted)]">الصرف اليومي</span>
                  <div className="mt-1 font-mono-num text-base font-extrabold text-sky-400">
                    -{formatCompactNumber(activeMetrics.paper.totalDailyBurn)}
                  </div>
                  <span className="text-[9px] text-[var(--text-muted)]">ورقة / يوم</span>
                </div>

                <div
                  className={`rounded-xl border p-2.5 ${
                    activeMetrics.paper.isDepletingSoon
                      ? 'border-rose-500/80 bg-rose-500/20 text-rose-200'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                  }`}
                >
                  <span className="text-[10px] text-[var(--text-muted)]">الرصيد المتبقي</span>
                  <div className="mt-1 font-mono-num text-base font-black">
                    {activeMetrics.paper.runwayDays} يوم
                  </div>
                  <span className="text-[9px]">حتى نفاد الورق</span>
                </div>
              </div>

              {/* Breakdown Table */}
              <div className="space-y-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 p-3 text-xs">
                <div className="text-[11px] font-bold text-[var(--text-secondary)] border-b border-[var(--border-subtle)]/70 pb-1">
                  تفصيل السحب اليومي للورق:
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[var(--text-muted)]">سحب التحالف للحرب:</span>
                  <span className="font-mono-num font-bold text-sky-400">
                    {activeMetrics.profile.alliancePaperWithdrawal} ورقة
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[var(--text-muted)]">أوامر الحرب والتعبئة:</span>
                  <span className="font-mono-num font-bold text-sky-400">
                    {activeMetrics.profile.warOrdersPaper} ورقة
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[var(--text-muted)]">قوانين الدولة والوزارات:</span>
                  <span className="font-mono-num font-bold text-sky-400">
                    {activeMetrics.profile.govLawsPaper} ورقة
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Inline Data Corrector Panel */}
          {isEditing && (
            <div className="rounded-2xl border border-amber-500/60 bg-amber-500/10 p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-amber-500/30 pb-2">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-amber-400" />
                  <h4 className="text-sm font-bold text-[var(--text-primary)]">
                    مصحح الأرقام الحية لـ {activeMetrics.profile.countryNameAr}
                  </h4>
                </div>
                <span className="text-[11px] text-[var(--text-muted)]">
                  عدّل الأرقام بناءً على شاشة الدولة الحية في WarEra للحصول على أدق معدل نفاد
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {/* Oil Inputs */}
                <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
                  <h5 className="flex items-center gap-1.5 text-xs font-bold text-amber-400">
                    <Fuel className="h-3.5 w-3.5" />
                    تعديل مخزون وسحب النفط
                  </h5>
                  <div className="space-y-2 text-xs">
                    <div>
                      <label className="block text-[11px] text-[var(--text-muted)]">المخزون الحالي (برميل):</label>
                      <input
                        type="number"
                        value={editOilStock}
                        onChange={(e) => setEditOilStock(Number(e.target.value))}
                        className="mt-0.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 font-mono-num text-xs text-[var(--text-primary)]"
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[10px] text-[var(--text-muted)]">سحب التحالف:</label>
                        <input
                          type="number"
                          value={editAllianceOil}
                          onChange={(e) => setEditAllianceOil(Number(e.target.value))}
                          className="mt-0.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 font-mono-num text-xs text-[var(--text-primary)]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-[var(--text-muted)]">أوامر الحرب:</label>
                        <input
                          type="number"
                          value={editWarOrdersOil}
                          onChange={(e) => setEditWarOrdersOil(Number(e.target.value))}
                          className="mt-0.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 font-mono-num text-xs text-[var(--text-primary)]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-[var(--text-muted)]">القوانين:</label>
                        <input
                          type="number"
                          value={editGovLawsOil}
                          onChange={(e) => setEditGovLawsOil(Number(e.target.value))}
                          className="mt-0.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 font-mono-num text-xs text-[var(--text-primary)]"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Paper Inputs */}
                <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
                  <h5 className="flex items-center gap-1.5 text-xs font-bold text-sky-400">
                    <Flame className="h-3.5 w-3.5" />
                    تعديل مخزون وسحب الورق
                  </h5>
                  <div className="space-y-2 text-xs">
                    <div>
                      <label className="block text-[11px] text-[var(--text-muted)]">المخزون الحالي (ورقة):</label>
                      <input
                        type="number"
                        value={editPaperStock}
                        onChange={(e) => setEditPaperStock(Number(e.target.value))}
                        className="mt-0.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 font-mono-num text-xs text-[var(--text-primary)]"
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[10px] text-[var(--text-muted)]">سحب التحالف:</label>
                        <input
                          type="number"
                          value={editAlliancePaper}
                          onChange={(e) => setEditAlliancePaper(Number(e.target.value))}
                          className="mt-0.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 font-mono-num text-xs text-[var(--text-primary)]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-[var(--text-muted)]">أوامر الحرب:</label>
                        <input
                          type="number"
                          value={editWarOrdersPaper}
                          onChange={(e) => setEditWarOrdersPaper(Number(e.target.value))}
                          className="mt-0.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 font-mono-num text-xs text-[var(--text-primary)]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-[var(--text-muted)]">القوانين:</label>
                        <input
                          type="number"
                          value={editGovLawsPaper}
                          onChange={(e) => setEditGovLawsPaper(Number(e.target.value))}
                          className="mt-0.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 font-mono-num text-xs text-[var(--text-primary)]"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  onClick={handleSaveCorrections}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-1.5 text-xs font-bold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>حفظ وتحديث التنبيهات</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
