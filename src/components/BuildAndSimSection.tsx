import { useEffect, useMemo, useState } from 'react';
import type {
  BuildInput,
  CitizenSnapshot,
  PillIntensity,
  PlaystyleMode,
  SkillKey,
  UnifiedPlayerProfile,
} from '../types/warera';
import { calculateRespecPayback } from '../lib/communityToolsMath';
import {
  ALL_SKILL_KEYS,
  MAX_MASTERY_PER_SKILL,
  SKILL_DEFINITIONS,
  calculateBuildMetrics,
  combineSkillAndMasteryLevels,
  createEmptySkillLevels,
  getAvailableMasteryPointsForLevel,
  getAvailableSkillPointsForLevel,
  getMasteryStepCost,
  getMasteryTotalCost,
  getSkillStatValue,
  getSkillTotalCost,
  getTotalSpentMasteryPoints,
  getTotalSpentSkillPoints,
  optimizeBuild,
} from '../lib/wareraMath';
import { formatCompactNumber, formatExactNumber } from '../lib/formatters';
import { GameItemIcon, SkillIcon } from './WarEraIcons';
import { EquipmentTierRecommender } from './EquipmentTierRecommender';

interface BuildAndSimSectionProps {
  importedCitizen: CitizenSnapshot | null;
  unifiedProfile?: UnifiedPlayerProfile;
  onClearImported: () => void;
}

type ToolSubView = 'optimizer' | 'companyRoi';

interface AiBuildAdvice {
  recommendedPathTitle: string;
  skillDistributionSummary: string;
  recommendedEquipmentSet: {
    weapon: string;
    helmet: string;
    chestAndPants: string;
    boots: string;
    gloves: string;
    ammoAndFood: string;
    pillStrategy: string;
  };
  ratioTargets: string[];
  warGuideSteps: string[];
  tradeoffsAndWarnings: string[];
}

export function BuildAndSimSection({
  importedCitizen,
  unifiedProfile,
  onClearImported,
}: BuildAndSimSectionProps) {
  const [subView, setSubView] = useState<ToolSubView>('optimizer');

  // Smart Build Optimizer State (seeded from Unified Profile)
  const [level, setLevel] = useState<number>(unifiedProfile?.level ?? 30);
  const [bonusSkillPoints, setBonusSkillPoints] = useState<number>(0);
  const [companiesOwned, setCompaniesOwned] = useState<number>(unifiedProfile?.companiesOwned ?? 2);
  const [workersCount, setWorkersCount] = useState<number>(unifiedProfile?.workersCount ?? 2);
  const [playstyle, setPlaystyle] = useState<PlaystyleMode>(unifiedProfile?.playstyle ?? 'war');
  const [pillUsage, setPillUsage] = useState<PillIntensity>('standard');
  const [depositBonusPercent, setDepositBonusPercent] = useState<number>(30);
  const [weaponPower, setWeaponPower] = useState<number>(90);
  const [ammoBonusPercent, setAmmoBonusPercent] = useState<number>(10);
  const [budgetTier, setBudgetTier] = useState<'low' | 'medium' | 'high'>('medium');

  // Respec Payback & 100% Precision Gap Checker
  const [resetCost, setResetCost] = useState(1200);
  const [curDailyProfit, setCurDailyProfit] = useState(140);
  const [projDailyProfit, setProjDailyProfit] = useState(245);
  const [curPrecision, setCurPrecision] = useState(78);

  // Comparison & Custom Build State
  const [compareTarget, setCompareTarget] = useState<'alternative' | 'custom'>('alternative');
  const [customSkills, setCustomSkills] = useState<Record<SkillKey, number>>(() =>
    createEmptySkillLevels()
  );
  const [customMasterySkills, setCustomMasterySkills] = useState<Record<SkillKey, number>>(() =>
    createEmptySkillLevels()
  );

  // Gemini AI Tactical Advisor State
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiAdvice, setAiAdvice] = useState<AiBuildAdvice | null>(null);

  // Company ROI Calculator State
  const [roiCompanies, setRoiCompanies] = useState<number>(4);
  const [roiWorkersPerCompany, setRoiWorkersPerCompany] = useState<number>(3);
  const [roiWorkerWage, setRoiWorkerWage] = useState<number>(14);
  const [roiUnitMarketPrice, setRoiUnitMarketPrice] = useState<number>(0.42);
  const [roiDepositBonus, setRoiDepositBonus] = useState<number>(30);
  const [roiManagementLevel, setRoiManagementLevel] = useState<number>(5);

  useEffect(() => {
    if (!unifiedProfile || importedCitizen) return;
    setLevel(Math.max(1, unifiedProfile.level || 30));
    setPlaystyle(unifiedProfile.playstyle || 'war');
    setCompaniesOwned(unifiedProfile.companiesOwned ?? 2);
    setWorkersCount(unifiedProfile.workersCount ?? 2);
  }, [unifiedProfile, importedCitizen]);

  useEffect(() => {
    if (!importedCitizen) return;
    setLevel(Math.max(1, importedCitizen.level || 30));
    setPlaystyle(importedCitizen.playstyle || 'war');
    const filled = createEmptySkillLevels();
    const filledMastery = createEmptySkillLevels();
    for (const key of ALL_SKILL_KEYS) {
      const val = importedCitizen.skills[key];
      if (typeof val === 'number') {
        filled[key] = Math.min(10, Math.max(0, Math.floor(val)));
        filledMastery[key] = Math.min(MAX_MASTERY_PER_SKILL, Math.max(0, Math.floor(val) - 10));
      }
    }
    setCustomSkills(filled);
    setCustomMasterySkills(filledMastery);
    setCompareTarget('custom');
    setSubView('optimizer');
  }, [importedCitizen]);

  const buildInput: BuildInput = useMemo(
    () => ({
      level,
      bonusSkillPoints,
      companiesOwned,
      workersCount,
      playstyle,
      pillUsage,
      depositBonusPercent,
      weaponPower,
      ammoBonusPercent,
    }),
    [
      level,
      bonusSkillPoints,
      companiesOwned,
      workersCount,
      playstyle,
      pillUsage,
      depositBonusPercent,
      weaponPower,
      ammoBonusPercent,
    ]
  );

  const optimizerResult = useMemo(() => optimizeBuild(buildInput), [buildInput]);

  const totalBudget = getAvailableSkillPointsForLevel(level, bonusSkillPoints);
  const totalMasteryBudget = getAvailableMasteryPointsForLevel(level);
  const customSpent = getTotalSpentSkillPoints(customSkills);
  const customSpentMastery = getTotalSpentMasteryPoints(customMasterySkills);
  const customEffectiveSkills = useMemo(
    () => combineSkillAndMasteryLevels(customSkills, customMasterySkills),
    [customSkills, customMasterySkills]
  );
  const customMetrics = useMemo(
    () => calculateBuildMetrics(customEffectiveSkills, buildInput),
    [customEffectiveSkills, buildInput]
  );

  const comparisonBuild =
    compareTarget === 'alternative'
      ? optimizerResult.alternative
      : {
          nameAr: 'بناء مخصص (تعديل يدوي)',
          playstyle: 'hybrid' as const,
          skills: customSkills,
          masterySkills: customMasterySkills,
          spentPoints: customSpent,
          totalPoints: totalBudget,
          remainingPoints: totalBudget - customSpent,
          spentMasteryPoints: customSpentMastery,
          totalMasteryPoints: totalMasteryBudget,
          remainingMasteryPoints: totalMasteryBudget - customSpentMastery,
          metrics: customMetrics,
        };

  function copyRecommendedToCustom() {
    setCustomSkills({ ...optimizerResult.recommended.skills });
    setCustomMasterySkills({ ...optimizerResult.recommended.masterySkills });
    setCompareTarget('custom');
  }

  function updateCustomSkill(key: SkillKey, nextVal: number) {
    const clamped = Math.max(0, Math.min(10, nextVal));
    setCustomSkills((prev) => ({ ...prev, [key]: clamped }));
  }

  function updateCustomMasterySkill(key: SkillKey, nextVal: number) {
    const clamped = Math.max(0, Math.min(MAX_MASTERY_PER_SKILL, nextVal));
    setCustomMasterySkills((prev) => ({ ...prev, [key]: clamped }));
  }

  async function requestAiRecommendation() {
    setAiLoading(true);
    setAiError(null);
    try {
      const effectiveRecommended = combineSkillAndMasteryLevels(
        optimizerResult.recommended.skills,
        optimizerResult.recommended.masterySkills
      );
      const res = await fetch('/api/ai/recommend-build', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          level,
          companiesOwned,
          workersCount,
          playstyle,
          pillUsage,
          budgetTier,
          recommendedSkills: effectiveRecommended,
          masterySkills: optimizerResult.recommended.masterySkills,
          totalSkillPoints: totalBudget,
          totalMasteryPoints: totalMasteryBudget,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAiError(json.error || 'تعذر الحصول على توصية الذكاء الاصطناعي.');
      } else {
        setAiAdvice(json.recommendation as AiBuildAdvice);
      }
    } catch {
      setAiError('تعذر الاتصال بالخادم لتوليد توصية الذكاء الاصطناعي.');
    } finally {
      setAiLoading(false);
    }
  }

  // Company ROI math
  const roiResult = useMemo(() => {
    const totalWorkers = roiCompanies * roiWorkersPerCompany;
    const depositMult = 1 + roiDepositBonus / 100;
    const mgmtBonus = 1 + roiManagementLevel * 0.04;
    const dailyPP = Math.round(
      totalWorkers * 72 * depositMult * mgmtBonus + roiCompanies * 85 * depositMult
    );
    const grossRevenue = Number((dailyPP * roiUnitMarketPrice).toFixed(2));
    const totalWages = Number((totalWorkers * roiWorkerWage).toFixed(2));
    const netProfit = Number((grossRevenue - totalWages).toFixed(2));
    const breakEvenPrice = dailyPP > 0 ? Number((totalWages / dailyPP).toFixed(3)) : 0;
    return { totalWorkers, dailyPP, grossRevenue, totalWages, netProfit, breakEvenPrice };
  }, [
    roiCompanies,
    roiWorkersPerCompany,
    roiWorkerWage,
    roiUnitMarketPrice,
    roiDepositBonus,
    roiManagementLevel,
  ]);

  return (
    <div className="space-y-6">
      {/* Header & Sub-tool Switcher */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[var(--text-primary)]">
            حاسبة البيلد الذكية والمستشار التكتيكي
          </h1>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            توزيع نقاط المهارات تلقائياً مع مقارنة البدائل، واستشارة الذكاء الاصطناعي لأفضل سيت سلاح ودروع وكبسولة.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
          {[
            { id: 'optimizer' as const, label: 'حاسبة البيلد والذكاء الاصطناعي' },
            { id: 'companyRoi' as const, label: 'حاسبة الشركات والعمال' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubView(item.id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                subView === item.id
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {importedCitizen && subView === 'optimizer' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] px-4 py-3 text-xs">
          <div>
            <span className="font-semibold text-[var(--accent-primary)]">
              تم استيراد بيانات المواطن المباشرة:{' '}
            </span>
            <span className="text-[var(--text-primary)]">{importedCitizen.username}</span>
            <span className="mx-2 text-[var(--text-muted)]">·</span>
            <span className="text-[var(--text-secondary)]">
              المستوى {importedCitizen.level} (تم تحميل مهاراته في البناء المخصص للمقارنة)
            </span>
          </div>
          <button
            type="button"
            onClick={onClearImported}
            className="text-[var(--accent-primary)] underline underline-offset-2"
          >
            إلغاء الاستيراد
          </button>
        </div>
      )}

      {subView === 'optimizer' && (
        <div className="space-y-6">
          {/* Inputs Grid */}
          <section
            aria-labelledby="optimizer-inputs-heading"
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
          >
            <h2 id="optimizer-inputs-heading" className="text-base font-bold text-[var(--text-primary)]">
              1. مدخلات اللاعب والموارد
            </h2>

            <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label htmlFor="opt-level" className="block text-xs font-medium text-[var(--text-secondary)]">
                  مستوى اللاعب (Level):{' '}
                  <span className="font-mono-num text-[var(--accent-primary)]">{level}</span>
                </label>
                <input
                  id="opt-level"
                  type="range"
                  min={1}
                  max={70}
                  value={Math.min(70, level)}
                  onChange={(e) => setLevel(Number(e.target.value))}
                  className="mt-2 w-full accent-[var(--accent-primary)]"
                />
                <div className="mt-1 flex flex-wrap items-center justify-between gap-1 font-mono-num text-[11px] text-[var(--text-muted)]">
                  <span>1</span>
                  <span className="text-[var(--text-secondary)]">
                    SP: <strong className="text-[var(--accent-primary)]">{totalBudget}</strong> / 200
                    {totalMasteryBudget > 0 ? (
                      <>
                        {' · '}
                        <strong className="text-violet-400">★ {totalMasteryBudget} MP</strong>
                      </>
                    ) : (
                      ' · ماستر بعد Lv.50'
                    )}
                  </span>
                  <span>70</span>
                </div>
              </div>

              <div>
                <label htmlFor="opt-companies" className="block text-xs font-medium text-[var(--text-secondary)]">
                  عدد الشركات المملوكة
                </label>
                <input
                  id="opt-companies"
                  type="number"
                  min={0}
                  max={12}
                  value={companiesOwned}
                  onChange={(e) => setCompaniesOwned(Math.max(0, Math.min(12, Number(e.target.value))))}
                  className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono-num text-sm text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label htmlFor="opt-workers" className="block text-xs font-medium text-[var(--text-secondary)]">
                  عدد العمال الحاليين
                </label>
                <input
                  id="opt-workers"
                  type="number"
                  min={0}
                  max={25}
                  value={workersCount}
                  onChange={(e) => setWorkersCount(Math.max(0, Math.min(25, Number(e.target.value))))}
                  className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono-num text-sm text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label htmlFor="opt-bonus-sp" className="block text-xs font-medium text-[var(--text-secondary)]">
                  نقاط مهارات إضافية
                </label>
                <input
                  id="opt-bonus-sp"
                  type="number"
                  min={0}
                  max={200}
                  value={bonusSkillPoints}
                  onChange={(e) => setBonusSkillPoints(Math.max(0, Math.min(200, Number(e.target.value))))}
                  className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono-num text-sm text-[var(--text-primary)]"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-4">
                <span className="block text-xs font-medium text-[var(--text-secondary)]">نمط اللعب المطلوب</span>
                <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    { id: 'war' as const, label: 'حربي (War)', skill: 'attack' as SkillKey },
                    { id: 'eco' as const, label: 'ايكو (Eco)', skill: 'companies' as SkillKey },
                    { id: 'looter' as const, label: 'لوتر (Looter)', skill: 'lootChance' as SkillKey },
                    { id: 'hybrid' as const, label: 'هجين متوازن', skill: 'precision' as SkillKey },
                  ].map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setPlaystyle(mode.id)}
                      className={`inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                        playstyle === mode.id
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-fg)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                      }`}
                    >
                      <span
                        className={`inline-flex h-5 w-5 items-center justify-center rounded ${
                          playstyle === mode.id ? 'bg-slate-950/75' : ''
                        }`}
                      >
                        <SkillIcon skill={mode.skill} alt={mode.label} size={15} />
                      </span>
                      <span>{mode.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="opt-pill" className="block text-xs font-medium text-[var(--text-secondary)]">
                  استخدام الكبسولات (Pills)
                </label>
                <select
                  id="opt-pill"
                  value={pillUsage}
                  onChange={(e) => setPillUsage(e.target.value as PillIntensity)}
                  className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)]"
                >
                  <option value="none">بدون كبسولات</option>
                  <option value="standard">قياسي (وقت الحسم)</option>
                  <option value="heavy">مكثف (دفع مستمر)</option>
                </select>
              </div>

              <div>
                <label htmlFor="opt-deposit" className="block text-xs font-medium text-[var(--text-secondary)]">
                  مكافأة المورد / الإيداع (%)
                </label>
                <select
                  id="opt-deposit"
                  value={depositBonusPercent}
                  onChange={(e) => setDepositBonusPercent(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono-num text-xs text-[var(--text-primary)]"
                >
                  <option value={0}>0% (بدون إيداع)</option>
                  <option value={30}>30% (منطقة بمورد مناسب)</option>
                </select>
              </div>

              <div>
                <label htmlFor="opt-weapon" className="block text-xs font-medium text-[var(--text-secondary)]">
                  قوة السلاح المقدرة
                </label>
                <input
                  id="opt-weapon"
                  type="number"
                  min={0}
                  max={400}
                  value={weaponPower}
                  onChange={(e) => setWeaponPower(Math.max(0, Math.min(400, Number(e.target.value))))}
                  className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono-num text-sm text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label htmlFor="opt-ammo" className="block text-xs font-medium text-[var(--text-secondary)]">
                  مكافأة الذخيرة (%)
                </label>
                <select
                  id="opt-ammo"
                  value={ammoBonusPercent}
                  onChange={(e) => setAmmoBonusPercent(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono-num text-xs text-[var(--text-primary)]"
                >
                  <option value={0}>0% (بدون ذخيرة)</option>
                  <option value={10}>10% (ذخيرة خفيفة)</option>
                  <option value={20}>20% (ذخيرة متوسطة)</option>
                  <option value={40}>40% (ذخيرة ثقيلة)</option>
                </select>
              </div>
            </div>
          </section>

          {/* Tiered Equipment Set Recommender with Real Market Prices & PNG Icons */}
          <EquipmentTierRecommender />

          {/* AI Tactical Advisor Card */}
          <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
              <div>
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  2. المستشار التكتيكي بالذكاء الاصطناعي (ترشيح أفضل سيت سلاح ودروع ونسب)
                </h2>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  يحلل وضعك وميزانيتك ليرشح لك السلاح والدرع والقفازات والحذاء والذخيرة وبروتوكول الكبسولات المناسب.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <select
                  aria-label="ميزانية العتاد"
                  value={budgetTier}
                  onChange={(e) => setBudgetTier(e.target.value as 'low' | 'medium' | 'high')}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)]"
                >
                  <option value="low">ميزانية اقتصادية (عادي – غير شائع)</option>
                  <option value="medium">ميزانية متوسطة (نادر – ملحمي)</option>
                  <option value="high">ميزانية مفتوحة (أسطوري – خرافي)</option>
                </select>

                <button
                  type="button"
                  onClick={() => void requestAiRecommendation()}
                  disabled={aiLoading}
                  className="rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60 whitespace-nowrap"
                >
                  {aiLoading ? 'جارٍ تحليل الخطة...' : 'ترشيح أفضل سيت وخطة بالذكاء'}
                </button>
              </div>
            </div>

            {aiError && <p className="text-xs text-rose-700 dark:text-rose-400">{aiError}</p>}

            {aiAdvice && (
              <div className="space-y-4 pt-2 text-xs">
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
                  <h3 className="text-sm font-bold text-[var(--accent-primary)]">
                    {aiAdvice.recommendedPathTitle}
                  </h3>
                  <p className="mt-1.5 text-[var(--text-secondary)] leading-relaxed">
                    {aiAdvice.skillDistributionSummary}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {[
                    { label: 'السلاح المرشح', val: aiAdvice.recommendedEquipmentSet.weapon },
                    { label: 'الخوذة (Crit Dmg)', val: aiAdvice.recommendedEquipmentSet.helmet },
                    { label: 'الصدر والبنطال (Armor)', val: aiAdvice.recommendedEquipmentSet.chestAndPants },
                    { label: 'القفازات (Precision)', val: aiAdvice.recommendedEquipmentSet.gloves },
                    { label: 'الحذاء (Dodge)', val: aiAdvice.recommendedEquipmentSet.boots },
                    { label: 'الذخيرة والطعام والكبسولة', val: `${aiAdvice.recommendedEquipmentSet.ammoAndFood} · ${aiAdvice.recommendedEquipmentSet.pillStrategy}` },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5"
                    >
                      <div className="font-semibold text-[var(--accent-primary)]">{item.label}</div>
                      <p className="mt-1 text-[var(--text-secondary)] leading-relaxed">{item.val}</p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div>
                    <h4 className="font-semibold text-[var(--text-primary)]">النسب المستهدفة</h4>
                    <ul className="mt-1.5 space-y-1 text-[var(--text-secondary)] list-disc pr-4">
                      {aiAdvice.ratioTargets.map((r) => (
                        <li key={r}>{r}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-semibold text-emerald-700 dark:text-emerald-400">خطوات التنفيذ والكايد</h4>
                    <ul className="mt-1.5 space-y-1 text-[var(--text-secondary)] list-disc pr-4">
                      {aiAdvice.warGuideSteps.map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-semibold text-rose-700 dark:text-rose-400">تحذيرات وتنازلات</h4>
                    <ul className="mt-1.5 space-y-1 text-[var(--text-secondary)] list-disc pr-4">
                      {aiAdvice.tradeoffsAndWarnings.map((w) => (
                        <li key={w}>{w}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Recommended Output + Reasons / Pros / Tradeoffs */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <section className="xl:col-span-7 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border-subtle)] pb-4">
                <div>
                  <p className="text-xs font-medium text-[var(--accent-primary)]">التوصية الرياضية الفورية</p>
                  <h2 className="text-lg font-bold text-[var(--text-primary)]">
                    {optimizerResult.recommended.nameAr}
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-3 font-mono-num text-xs text-[var(--text-secondary)]">
                  <span>
                    SP:{' '}
                    <span className="font-bold text-[var(--accent-primary)]">
                      {optimizerResult.recommended.spentPoints}
                    </span>{' '}
                    / {optimizerResult.recommended.totalPoints} (متبقي{' '}
                    {optimizerResult.recommended.remainingPoints})
                  </span>
                  {optimizerResult.recommended.totalMasteryPoints > 0 && (
                    <span className="rounded-md border border-violet-500/35 bg-violet-500/10 px-2 py-0.5 text-violet-300">
                      ★ MP:{' '}
                      <strong className="text-violet-200">
                        {optimizerResult.recommended.spentMasteryPoints}
                      </strong>{' '}
                      / {optimizerResult.recommended.totalMasteryPoints} (متبقي{' '}
                      {optimizerResult.recommended.remainingMasteryPoints})
                    </span>
                  )}
                </div>
              </div>

              {/* Estimated Ranges */}
              <div className="grid grid-cols-2 gap-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 sm:grid-cols-4 text-xs">
                <div>
                  <span className="text-[var(--text-muted)]">نطاق الدمج اليومي</span>
                  <div className="mt-1 font-mono-num font-bold text-[var(--accent-primary)]">
                    {formatCompactNumber(optimizerResult.recommended.metrics.dailyDamageMin)} –{' '}
                    {formatCompactNumber(optimizerResult.recommended.metrics.dailyDamageMax)}
                  </div>
                </div>
                <div>
                  <span className="text-[var(--text-muted)]">نطاق الضربة الواحدة</span>
                  <div className="mt-1 font-mono-num font-bold text-[var(--text-primary)]">
                    {formatExactNumber(optimizerResult.recommended.metrics.damagePerHitMin)} –{' '}
                    {formatExactNumber(optimizerResult.recommended.metrics.damagePerHitMax)}
                  </div>
                </div>
                <div>
                  <span className="text-[var(--text-muted)]">الإنتاج اليومي (PP)</span>
                  <div className="mt-1 font-mono-num font-bold text-emerald-700 dark:text-emerald-400">
                    {formatExactNumber(optimizerResult.recommended.metrics.dailyProductionMin)} –{' '}
                    {formatExactNumber(optimizerResult.recommended.metrics.dailyProductionMax)}
                  </div>
                </div>
                <div>
                  <span className="text-[var(--text-muted)]">الغنائم والكبسولات</span>
                  <div className="mt-1 font-mono-num font-bold text-[var(--text-primary)]">
                    {optimizerResult.recommended.metrics.lootChancePercent}% ·{' '}
                    {optimizerResult.recommended.metrics.pillCyclesPerDay} دورة/يوم
                  </div>
                </div>
              </div>

              {/* Skill Allocation Hairline Matrix */}
              <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
                {ALL_SKILL_KEYS.map((key) => {
                  const def = SKILL_DEFINITIONS[key];
                  const lvl = optimizerResult.recommended.skills[key];
                  const masteryLvl = optimizerResult.recommended.masterySkills[key] ?? 0;
                  const val = getSkillStatValue(key, lvl + masteryLvl);
                  const cost = getSkillTotalCost(lvl);
                  const masteryCost = getMasteryTotalCost(masteryLvl);
                  return (
                    <div
                      key={key}
                      className="flex items-center justify-between py-2.5 text-xs border-b border-[var(--border-subtle)]"
                    >
                      <div className="flex items-center gap-2.5">
                        <SkillIcon skill={key} alt={def.labelAr} size={18} />
                        <div>
                          <div className="font-medium text-[var(--text-primary)]">{def.labelAr}</div>
                          <div className="font-mono-num text-[11px] text-[var(--text-muted)]">
                            <bdi dir="ltr">{val} {def.unit}</bdi>
                            <span className="mx-1">·</span>
                            <bdi>{cost} SP</bdi>
                            {masteryLvl > 0 && (
                              <span className="text-violet-400"> + {masteryCost} MP</span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 font-mono-num text-sm font-bold">
                        <span
                          className={
                            lvl > 0 ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'
                          }
                        >
                          Lv.{lvl}
                        </span>
                        {masteryLvl > 0 && (
                          <span className="rounded bg-violet-500/20 px-1.5 py-0.5 text-[11px] font-bold text-violet-300 border border-violet-500/35">
                            ★+{masteryLvl}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Why, Pros, Tradeoffs */}
              <div className="grid grid-cols-1 gap-4 border-t border-[var(--border-subtle)] pt-4 md:grid-cols-3 text-xs">
                <div>
                  <h3 className="font-semibold text-[var(--text-primary)]">سبب التوصية</h3>
                  <ul className="mt-2 space-y-1.5 text-[var(--text-secondary)] leading-relaxed list-disc pr-4">
                    {optimizerResult.recommended.reasons.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="font-semibold text-emerald-700 dark:text-emerald-400">المزايا المتوقعة</h3>
                  <ul className="mt-2 space-y-1.5 text-[var(--text-secondary)] leading-relaxed list-disc pr-4">
                    {optimizerResult.recommended.pros.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="font-semibold text-rose-700 dark:text-rose-400">التنازلات المتوقعة</h3>
                  <ul className="mt-2 space-y-1.5 text-[var(--text-secondary)] leading-relaxed list-disc pr-4">
                    {optimizerResult.recommended.tradeoffs.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>

            {/* Alternative & Custom Comparison */}
            <section className="xl:col-span-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-4">
                <h2 className="text-base font-bold text-[var(--text-primary)]">مقارنة البدائل والبناء المخصص</h2>
                <div className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1">
                  <button
                    type="button"
                    onClick={() => setCompareTarget('alternative')}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      compareTarget === 'alternative'
                        ? 'bg-[var(--accent-primary)] text-[var(--accent-fg)]'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    البديل المقترح
                  </button>
                  <button
                    type="button"
                    onClick={() => setCompareTarget('custom')}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      compareTarget === 'custom'
                        ? 'bg-[var(--accent-primary)] text-[var(--accent-fg)]'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    بناء مخصص
                  </button>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--text-primary)]">{comparisonBuild.nameAr}</span>
                  <div className="flex items-center gap-2 font-mono-num font-semibold">
                    <span
                      className={
                        comparisonBuild.remainingPoints < 0 ? 'text-rose-700 dark:text-rose-400' : 'text-[var(--text-muted)]'
                      }
                    >
                      {comparisonBuild.spentPoints} / {comparisonBuild.totalPoints} SP
                    </span>
                    {(comparisonBuild.totalMasteryPoints > 0 || comparisonBuild.spentMasteryPoints > 0) && (
                      <span
                        className={
                          comparisonBuild.remainingMasteryPoints < 0
                            ? 'text-rose-700 dark:text-rose-400'
                            : 'text-violet-400'
                        }
                      >
                        · ★ {comparisonBuild.spentMasteryPoints} / {comparisonBuild.totalMasteryPoints} MP
                      </span>
                    )}
                  </div>
                </div>

                {compareTarget === 'custom' && (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={copyRecommendedToCustom}
                      className="text-[var(--accent-primary)] underline underline-offset-2"
                    >
                      نسخ التوصية للبناء المخصص وتعديلها
                    </button>
                    {(comparisonBuild.remainingPoints < 0 || comparisonBuild.remainingMasteryPoints < 0) && (
                      <span className="text-rose-700 dark:text-rose-400">
                        {comparisonBuild.remainingMasteryPoints < 0
                          ? 'تجاوزت ميزانية نقاط الماستر (MP)!'
                          : 'تجاوزت ميزانية النقاط الأساسية (SP)!'}
                      </span>
                    )}
                  </div>
                )}

                <table className="w-full text-right text-xs border-t border-[var(--border-subtle)]">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                      <th className="py-2 font-medium">المؤشر التقديري</th>
                      <th className="py-2 font-medium">الموصى به</th>
                      <th className="py-2 font-medium">المقارن</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)] font-mono-num">
                    <tr>
                      <td className="py-2 font-sans text-[var(--text-secondary)]">نطاق الدمج اليومي</td>
                      <td className="py-2 text-[var(--accent-primary)]">
                        {formatCompactNumber(optimizerResult.recommended.metrics.dailyDamageMax)}
                      </td>
                      <td className="py-2 text-[var(--text-primary)]">
                        {formatCompactNumber(comparisonBuild.metrics.dailyDamageMax)}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 font-sans text-[var(--text-secondary)]">الإنتاج اليومي (PP)</td>
                      <td className="py-2 text-emerald-700 dark:text-emerald-400">
                        {formatExactNumber(optimizerResult.recommended.metrics.dailyProductionMax)}
                      </td>
                      <td className="py-2 text-[var(--text-primary)]">
                        {formatExactNumber(comparisonBuild.metrics.dailyProductionMax)}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 font-sans text-[var(--text-secondary)]">الحد الأقصى للشركات</td>
                      <td className="py-2 text-[var(--text-primary)]">
                        {optimizerResult.recommended.metrics.maxCompanies}
                      </td>
                      <td className="py-2 text-[var(--text-primary)]">
                        {comparisonBuild.metrics.maxCompanies}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 font-sans text-[var(--text-secondary)]">الحد الأقصى للعمال</td>
                      <td className="py-2 text-[var(--text-primary)]">
                        {optimizerResult.recommended.metrics.maxManagedWorkers}
                      </td>
                      <td className="py-2 text-[var(--text-primary)]">
                        {comparisonBuild.metrics.maxManagedWorkers}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 font-sans text-[var(--text-secondary)]">فرصة الغنائم</td>
                      <td className="py-2 text-[var(--text-primary)]">
                        {optimizerResult.recommended.metrics.lootChancePercent}%
                      </td>
                      <td className="py-2 text-[var(--text-primary)]">
                        {comparisonBuild.metrics.lootChancePercent}%
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {compareTarget === 'custom' ? (
                <div className="max-h-80 overflow-y-auto space-y-2 border-t border-[var(--border-subtle)] pt-3">
                  <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)] pb-1">
                    <span>المهارة</span>
                    <div className="flex items-center gap-4">
                      <span>الأساسي (0–10)</span>
                      <span className="text-violet-400">★ الماستر (1,2,4,8 MP)</span>
                    </div>
                  </div>
                  {ALL_SKILL_KEYS.map((key) => {
                    const def = SKILL_DEFINITIONS[key];
                    const lvl = customSkills[key];
                    const mLvl = customMasterySkills[key];
                    const nextStepCost = getMasteryStepCost(mLvl);
                    return (
                      <div key={key} className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-[var(--text-secondary)] truncate">{def.labelAr}</span>
                        <div className="flex items-center gap-2.5 shrink-0">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              aria-label={`إنقاص ${def.labelAr}`}
                              onClick={() => updateCustomSkill(key, lvl - 1)}
                              className="h-6 w-6 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                            >
                              -
                            </button>
                            <span className="w-6 text-center font-mono-num font-bold text-[var(--text-primary)]">
                              {lvl}
                            </span>
                            <button
                              type="button"
                              aria-label={`زيادة ${def.labelAr}`}
                              onClick={() => updateCustomSkill(key, lvl + 1)}
                              className="h-6 w-6 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                            >
                              +
                            </button>
                          </div>

                          <div
                            className="flex items-center gap-1 rounded border border-violet-500/30 bg-violet-500/10 px-1 py-0.5"
                            title={
                              mLvl < MAX_MASTERY_PER_SKILL
                                ? `الترقية التالية للماستر تكلف ${nextStepCost} MP`
                                : 'الحد الأقصى للماستر'
                            }
                          >
                            <button
                              type="button"
                              aria-label={`إنقاص ماستر ${def.labelAr}`}
                              onClick={() => updateCustomMasterySkill(key, mLvl - 1)}
                              className="h-5 w-5 rounded bg-[var(--bg-elevated)] text-violet-300"
                            >
                              -
                            </button>
                            <span className="w-8 text-center font-mono-num text-[11px] font-bold text-violet-300">
                              ★{mLvl}
                            </span>
                            <button
                              type="button"
                              aria-label={`زيادة ماستر ${def.labelAr}`}
                              onClick={() => updateCustomMasterySkill(key, mLvl + 1)}
                              className="h-5 w-5 rounded bg-[var(--bg-elevated)] text-violet-300"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="border-t border-[var(--border-subtle)] pt-3 text-xs space-y-2">
                  <p className="font-semibold text-[var(--text-primary)]">توزيع البديل المقترح:</p>
                  <div className="grid grid-cols-2 gap-2">
                    {ALL_SKILL_KEYS.filter(
                      (k) =>
                        optimizerResult.alternative.skills[k] > 0 ||
                        (optimizerResult.alternative.masterySkills[k] ?? 0) > 0
                    ).map((k) => {
                      const reg = optimizerResult.alternative.skills[k];
                      const mast = optimizerResult.alternative.masterySkills[k] ?? 0;
                      return (
                        <div key={k} className="flex justify-between text-[var(--text-secondary)]">
                          <span className="truncate">{SKILL_DEFINITIONS[k].labelAr.split('(')[0]}</span>
                          <span className="font-mono-num text-[var(--accent-primary)]">
                            Lv.{reg}
                            {mast > 0 ? <span className="text-violet-400"> ★+{mast}</span> : null}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Respec Payback & 100% Precision Gap Checker */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
              <div className="border-b border-[var(--border-subtle)] pb-3">
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  حاسبة جدوى إعادة توزيع المهارات (Skill Reset Payback)
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  كم يوماً تحتاج لاسترداد تكلفة تغيير البيلد من حربي لايكو أو العكس؟
                </p>
              </div>
              <div className="grid grid-cols-3 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="text-[var(--text-muted)]">تكلفة الريسيت</span>
                  <input type="number" value={resetCost} onChange={(e) => setResetCost(Number(e.target.value))} className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono-num" />
                </label>
                <label className="space-y-1">
                  <span className="text-[var(--text-muted)]">الربح اليومي الحالي</span>
                  <input type="number" value={curDailyProfit} onChange={(e) => setCurDailyProfit(Number(e.target.value))} className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono-num" />
                </label>
                <label className="space-y-1">
                  <span className="text-[var(--text-muted)]">الربح المتوقع</span>
                  <input type="number" value={projDailyProfit} onChange={(e) => setProjDailyProfit(Number(e.target.value))} className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono-num" />
                </label>
              </div>
              {(() => {
                const respec = calculateRespecPayback(resetCost, curDailyProfit, projDailyProfit);
                return (
                  <div className="space-y-2 text-xs">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-lg bg-[var(--bg-elevated)] p-3">
                        <span className="block text-[11px] text-[var(--text-muted)]">الفارق اليومي</span>
                        <span className={`font-mono-num text-lg font-bold ${respec.dailyGain > 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
                          {respec.dailyGain >= 0 ? '+' : ''}{respec.dailyGain}
                        </span>
                      </div>
                      <div className="rounded-lg bg-[var(--bg-elevated)] p-3">
                        <span className="block text-[11px] text-[var(--text-muted)]">أيام الاسترداد</span>
                        <span className="font-mono-num text-lg font-bold">
                          {respec.paybackDays !== null ? `${respec.paybackDays} يوم` : 'غير مجدٍ'}
                        </span>
                      </div>
                    </div>
                    <p className={`font-semibold ${respec.worthIt ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
                      {respec.worthIt
                        ? 'مناسب للتنفيذ — تسترد التكلفة خلال أقل من 3 أسابيع.'
                        : 'تريّث — فترة الاسترداد طويلة أو لا يوجد فرق ربح موجب.'}
                    </p>
                  </div>
                );
              })()}
            </section>

            <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
              <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] pb-3">
                <GameItemIcon code="gloves" tier={4} alt="قفازات" size="md" />
                <div>
                  <h2 className="text-base font-bold text-[var(--text-primary)]">
                    فحص فجوة الدقة الضائعة (100% Precision Gap)
                  </h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    قبل رفع الهجوم أو شراء ذخيرة ثقيلة، سدّ فجوة الدقة إلى 100%.
                  </p>
                </div>
              </div>
              <label className="block space-y-1.5 text-xs">
                <span className="flex justify-between text-[var(--text-muted)]">
                  <span>دقتك الحالية مع القفازات</span>
                  <span className="font-mono-num font-bold text-[var(--text-primary)]">{curPrecision}%</span>
                </span>
                <input
                  type="range"
                  min={30}
                  max={100}
                  value={curPrecision}
                  onChange={(e) => setCurPrecision(Number(e.target.value))}
                  className="w-full accent-[var(--accent-primary)]"
                />
              </label>
              <div className="rounded-lg bg-[var(--bg-elevated)] p-4 text-xs space-y-1">
                <div className="font-semibold text-[var(--text-primary)]">
                  الفجوة المتبقية للوصول إلى 100%:{' '}
                  <span className="font-mono-num text-amber-700 dark:text-amber-400">{Math.max(0, 100 - curPrecision)}%</span>
                </div>
                <p className="text-[var(--text-secondary)]">
                  تفقد حالياً <span className="font-mono-num font-bold">{Math.max(0, 100 - curPrecision)}</span> ضربة من أصل كل 100 ضربة.
                  {100 - curPrecision > 0
                    ? ' وجّه ترقيتك التالية نحو القفازات أو مهارة Precision.'
                    : ' ممتاز! دقتك 100%، انتقل للخوذة (Crit Damage) والهجوم.'}
                </p>
              </div>
            </section>
          </div>

          {/* Calculation Rules & Assumptions Transparency Box */}
          <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 text-xs">
            <h3 className="font-semibold text-[var(--text-primary)]">
              قواعد الحساب والافتراضات التقديرية (شفافية النموذج)
            </h3>
            <ul className="mt-2 space-y-1 text-[var(--text-muted)] list-disc pr-4">
              {optimizerResult.assumptions.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </section>
        </div>
      )}

      {subView === 'companyRoi' && (
        <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-6">
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              حاسبة أرباح الشركات والعمال (Company & Workforce ROI)
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              احسب صافي الربح اليومي ونقطة التعادل للأجور بناءً على عدد الشركات والعمال ومكافأة المورد.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 text-xs">
            <div>
              <label htmlFor="roi-comp" className="block text-[var(--text-secondary)]">عدد الشركات</label>
              <input
                id="roi-comp"
                type="number"
                min={1}
                max={12}
                value={roiCompanies}
                onChange={(e) => setRoiCompanies(Math.max(1, Number(e.target.value)))}
                className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono-num text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label htmlFor="roi-workers" className="block text-[var(--text-secondary)]">عدد العمال بكل شركة</label>
              <input
                id="roi-workers"
                type="number"
                min={0}
                max={12}
                value={roiWorkersPerCompany}
                onChange={(e) => setRoiWorkersPerCompany(Math.max(0, Number(e.target.value)))}
                className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono-num text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label htmlFor="roi-wage" className="block text-[var(--text-secondary)]">أجر العامل اليومي</label>
              <input
                id="roi-wage"
                type="number"
                step="0.5"
                value={roiWorkerWage}
                onChange={(e) => setRoiWorkerWage(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono-num text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label htmlFor="roi-price" className="block text-[var(--text-secondary)]">سعر وحدة الإنتاج بالسوق</label>
              <input
                id="roi-price"
                type="number"
                step="0.01"
                value={roiUnitMarketPrice}
                onChange={(e) => setRoiUnitMarketPrice(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono-num text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label htmlFor="roi-dep" className="block text-[var(--text-secondary)]">مكافأة المورد (%)</label>
              <select
                id="roi-dep"
                value={roiDepositBonus}
                onChange={(e) => setRoiDepositBonus(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono-num text-[var(--text-primary)]"
              >
                <option value={0}>0%</option>
                <option value={30}>30%</option>
              </select>
            </div>
            <div>
              <label htmlFor="roi-mgmt" className="block text-[var(--text-secondary)]">مستوى مهارة الإدارة</label>
              <input
                id="roi-mgmt"
                type="number"
                min={0}
                max={10}
                value={roiManagementLevel}
                onChange={(e) => setRoiManagementLevel(Math.max(0, Math.min(10, Number(e.target.value))))}
                className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono-num text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 sm:grid-cols-4 text-xs">
            <div>
              <span className="text-[var(--text-muted)]">إجمالي الإنتاج اليومي (PP)</span>
              <div className="mt-1 font-mono-num text-lg font-bold text-[var(--text-primary)]">
                {formatExactNumber(roiResult.dailyPP)}
              </div>
              <div className="font-mono-num text-[11px] text-[var(--text-muted)]">
                إجمالي العمال: {roiResult.totalWorkers}
              </div>
            </div>
            <div>
              <span className="text-[var(--text-muted)]">إيراد السوق التقديري</span>
              <div className="mt-1 font-mono-num text-lg font-bold text-emerald-700 dark:text-emerald-400">
                {roiResult.grossRevenue} عملة
              </div>
            </div>
            <div>
              <span className="text-[var(--text-muted)]">تكلفة أجور العمال</span>
              <div className="mt-1 font-mono-num text-lg font-bold text-rose-700 dark:text-rose-400">
                {roiResult.totalWages} عملة
              </div>
            </div>
            <div>
              <span className="text-[var(--text-muted)]">صافي الربح اليومي التقديري</span>
              <div
                className={`mt-1 font-mono-num text-lg font-bold ${
                  roiResult.netProfit >= 0 ? 'text-[var(--accent-primary)]' : 'text-rose-700 dark:text-rose-400'
                }`}
              >
                {roiResult.netProfit} عملة
              </div>
              <div className="font-mono-num text-[11px] text-[var(--text-muted)]">
                سعر التعادل: {roiResult.breakEvenPrice} / PP
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
