import { useEffect, useMemo, useState } from 'react';
import type {
  BuildInput,
  CitizenSnapshot,
  PillIntensity,
  PlaystyleMode,
  SkillKey,
} from '../types/warera';
import {
  ALL_SKILL_KEYS,
  SKILL_DEFINITIONS,
  calculateBuildMetrics,
  createEmptySkillLevels,
  getAvailableSkillPointsForLevel,
  getSkillStatValue,
  getSkillTotalCost,
  getTotalSpentSkillPoints,
  optimizeBuild,
} from '../lib/wareraMath';
import { formatCompactNumber, formatExactNumber } from '../lib/formatters';

interface BuildAndSimSectionProps {
  importedCitizen: CitizenSnapshot | null;
  onClearImported: () => void;
}

type ToolSubView = 'optimizer' | 'combatSim' | 'companyRoi';

export function BuildAndSimSection({
  importedCitizen,
  onClearImported,
}: BuildAndSimSectionProps) {
  const [subView, setSubView] = useState<ToolSubView>('optimizer');

  // Smart Build Optimizer State
  const [level, setLevel] = useState<number>(30);
  const [bonusSkillPoints, setBonusSkillPoints] = useState<number>(0);
  const [companiesOwned, setCompaniesOwned] = useState<number>(2);
  const [workersCount, setWorkersCount] = useState<number>(2);
  const [playstyle, setPlaystyle] = useState<PlaystyleMode>('war');
  const [pillUsage, setPillUsage] = useState<PillIntensity>('standard');
  const [depositBonusPercent, setDepositBonusPercent] = useState<number>(30);
  const [weaponPower, setWeaponPower] = useState<number>(90);
  const [ammoBonusPercent, setAmmoBonusPercent] = useState<number>(10);

  // Comparison & Custom Build State
  const [compareTarget, setCompareTarget] = useState<'alternative' | 'custom'>('alternative');
  const [customSkills, setCustomSkills] = useState<Record<SkillKey, number>>(() =>
    createEmptySkillLevels()
  );

  // Combat & Pill Simulator State
  const [simBaseAttack, setSimBaseAttack] = useState<number>(325);
  const [simWeaponAttack, setSimWeaponAttack] = useState<number>(150);
  const [simAmmoBonus, setSimAmmoBonus] = useState<number>(20);
  const [simPillBoost, setSimPillBoost] = useState<number>(25);
  const [simCritChance, setSimCritChance] = useState<number>(45);
  const [simCritDamage, setSimCritDamage] = useState<number>(220);
  const [simPrecision, setSimPrecision] = useState<number>(85);
  const [simHungerPool, setSimHungerPool] = useState<number>(9);
  const [simFoodPrice, setSimFoodPrice] = useState<number>(2.5);
  const [simPillPrice, setSimPillPrice] = useState<number>(18);

  // Company ROI Calculator State
  const [roiCompanies, setRoiCompanies] = useState<number>(4);
  const [roiWorkersPerCompany, setRoiWorkersPerCompany] = useState<number>(3);
  const [roiWorkerWage, setRoiWorkerWage] = useState<number>(14);
  const [roiUnitMarketPrice, setRoiUnitMarketPrice] = useState<number>(0.42);
  const [roiDepositBonus, setRoiDepositBonus] = useState<number>(30);
  const [roiManagementLevel, setRoiManagementLevel] = useState<number>(5);

  useEffect(() => {
    if (!importedCitizen) return;
    setLevel(Math.max(1, importedCitizen.level || 30));
    setPlaystyle(importedCitizen.playstyle || 'war');
    const filled = createEmptySkillLevels();
    for (const key of ALL_SKILL_KEYS) {
      if (typeof importedCitizen.skills[key] === 'number') {
        filled[key] = importedCitizen.skills[key]!;
      }
    }
    setCustomSkills(filled);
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
  const customSpent = getTotalSpentSkillPoints(customSkills);
  const customMetrics = useMemo(
    () => calculateBuildMetrics(customSkills, buildInput),
    [customSkills, buildInput]
  );

  const comparisonBuild =
    compareTarget === 'alternative'
      ? optimizerResult.alternative
      : {
          nameAr: 'بناء مخصص (تعديل يدوي)',
          playstyle: 'hybrid' as const,
          skills: customSkills,
          spentPoints: customSpent,
          totalPoints: totalBudget,
          remainingPoints: totalBudget - customSpent,
          metrics: customMetrics,
        };

  function copyRecommendedToCustom() {
    setCustomSkills({ ...optimizerResult.recommended.skills });
    setCompareTarget('custom');
  }

  function updateCustomSkill(key: SkillKey, nextVal: number) {
    const clamped = Math.max(0, Math.min(10, nextVal));
    setCustomSkills((prev) => ({ ...prev, [key]: clamped }));
  }

  // Combat simulator math
  const simResult = useMemo(() => {
    const effectiveAttack = simBaseAttack + simWeaponAttack;
    const mult = (1 + simAmmoBonus / 100) * (1 + simPillBoost / 100);
    const critFactor = 1 - simCritChance / 100 + (simCritChance / 100) * (1 + simCritDamage / 100);
    const precisionFactor = Math.min(100, simPrecision) / 100;
    const avgHit = Math.round(effectiveAttack * mult * critFactor * precisionFactor);
    const minHit = Math.round(effectiveAttack * mult * precisionFactor * 0.9);
    const maxHit = Math.round(effectiveAttack * mult * (1 + simCritDamage / 100));
    const pillCycles = Math.max(1, Math.floor((simHungerPool * 1.5) / 2));
    const hitsPerCycle = 18;
    const totalDailyHits = pillCycles * hitsPerCycle;
    const dailyDmgLow = minHit * totalDailyHits;
    const dailyDmgHigh = Math.round(avgHit * totalDailyHits * 1.15);
    const dailyCost = Number((pillCycles * simPillPrice + simHungerPool * 1.2 * simFoodPrice).toFixed(1));
    return { avgHit, minHit, maxHit, pillCycles, totalDailyHits, dailyDmgLow, dailyDmgHigh, dailyCost };
  }, [
    simBaseAttack,
    simWeaponAttack,
    simAmmoBonus,
    simPillBoost,
    simCritChance,
    simCritDamage,
    simPrecision,
    simHungerPool,
    simFoodPrice,
    simPillPrice,
  ]);

  // Company ROI math
  const roiResult = useMemo(() => {
    const totalWorkers = roiCompanies * roiWorkersPerCompany;
    const depositMult = 1 + roiDepositBonus / 100;
    const mgmtBonus = 1 + roiManagementLevel * 0.04;
    const dailyPP = Math.round(totalWorkers * 72 * depositMult * mgmtBonus + roiCompanies * 85 * depositMult);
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
          <h1 className="text-xl font-bold text-slate-100">حاسبة البناء الذكية وأدوات المحاكاة</h1>
          <p className="mt-1 text-xs text-slate-400">
            تعمل الحسابات مباشرة في المتصفح دون اشتراط تسجيل دخول، وتعرض نطاقات تقديرية استرشادية.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-800 bg-[#111827] p-1">
          {[
            { id: 'optimizer' as const, label: 'حاسبة البناء الذكية' },
            { id: 'combatSim' as const, label: 'محاكي المعركة والكبسولة' },
            { id: 'companyRoi' as const, label: 'حاسبة الشركات والعمال' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubView(item.id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                subView === item.id ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {importedCitizen && subView === 'optimizer' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs">
          <div>
            <span className="font-semibold text-amber-300">تم استيراد بيانات المواطن المباشرة: </span>
            <span className="text-slate-100">{importedCitizen.username}</span>
            <span className="mx-2 text-slate-400">·</span>
            <span className="text-slate-300">المستوى {importedCitizen.level} (يمكنك مقارنة بنائه في "بناء مخصص")</span>
          </div>
          <button
            type="button"
            onClick={onClearImported}
            className="text-amber-300 hover:text-amber-200 underline underline-offset-2"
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
            className="rounded-xl border border-slate-800 bg-[#111827] p-6"
          >
            <h2 id="optimizer-inputs-heading" className="text-base font-bold text-slate-100">
              1. مدخلات اللاعب والموارد
            </h2>

            <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label htmlFor="opt-level" className="block text-xs font-medium text-slate-300">
                  مستوى اللاعب (Level):{' '}
                  <span className="font-mono-num text-amber-400">{level}</span>
                </label>
                <input
                  id="opt-level"
                  type="range"
                  min={1}
                  max={100}
                  value={level}
                  onChange={(e) => setLevel(Number(e.target.value))}
                  className="mt-2 w-full accent-amber-500"
                />
                <div className="mt-1 flex justify-between font-mono-num text-[11px] text-slate-500">
                  <span>1</span>
                  <span>المتاح: {totalBudget} نقطة</span>
                  <span>100</span>
                </div>
              </div>

              <div>
                <label htmlFor="opt-companies" className="block text-xs font-medium text-slate-300">
                  عدد الشركات المملوكة
                </label>
                <input
                  id="opt-companies"
                  type="number"
                  min={0}
                  max={12}
                  value={companiesOwned}
                  onChange={(e) => setCompaniesOwned(Math.max(0, Math.min(12, Number(e.target.value))))}
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0B1117] px-3 py-2 font-mono-num text-sm text-slate-100 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="opt-workers" className="block text-xs font-medium text-slate-300">
                  عدد العمال الحاليين
                </label>
                <input
                  id="opt-workers"
                  type="number"
                  min={0}
                  max={25}
                  value={workersCount}
                  onChange={(e) => setWorkersCount(Math.max(0, Math.min(25, Number(e.target.value))))}
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0B1117] px-3 py-2 font-mono-num text-sm text-slate-100 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="opt-bonus-sp" className="block text-xs font-medium text-slate-300">
                  نقاط مهارات إضافية (إنجازات/سابق)
                </label>
                <input
                  id="opt-bonus-sp"
                  type="number"
                  min={0}
                  max={200}
                  value={bonusSkillPoints}
                  onChange={(e) => setBonusSkillPoints(Math.max(0, Math.min(200, Number(e.target.value))))}
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0B1117] px-3 py-2 font-mono-num text-sm text-slate-100 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-4">
                <span className="block text-xs font-medium text-slate-300">نمط اللعب المطلوب</span>
                <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    { id: 'war' as const, label: 'حربي (War)' },
                    { id: 'eco' as const, label: 'ايكو (Eco)' },
                    { id: 'looter' as const, label: 'لوتر (Looter)' },
                    { id: 'hybrid' as const, label: 'هجين متوازن' },
                  ].map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setPlaystyle(mode.id)}
                      className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                        playstyle === mode.id
                          ? 'border-amber-500 bg-amber-500 text-slate-950'
                          : 'border-slate-700 bg-[#0B1117] text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="opt-pill" className="block text-xs font-medium text-slate-300">
                  استخدام الكبسولات (Pills)
                </label>
                <select
                  id="opt-pill"
                  value={pillUsage}
                  onChange={(e) => setPillUsage(e.target.value as PillIntensity)}
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0B1117] px-3 py-2 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
                >
                  <option value="none">بدون كبسولات</option>
                  <option value="standard">قياسي (وقت الحسم)</option>
                  <option value="heavy">مكثف (دفع مستمر)</option>
                </select>
              </div>

              <div>
                <label htmlFor="opt-deposit" className="block text-xs font-medium text-slate-300">
                  مكافأة المورد / الإيداع (%)
                </label>
                <select
                  id="opt-deposit"
                  value={depositBonusPercent}
                  onChange={(e) => setDepositBonusPercent(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0B1117] px-3 py-2 font-mono-num text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
                >
                  <option value={0}>0% (بدون إيداع)</option>
                  <option value={30}>30% (منطقة بمورد مناسب)</option>
                </select>
              </div>

              <div>
                <label htmlFor="opt-weapon" className="block text-xs font-medium text-slate-300">
                  قوة السلاح المقدرة
                </label>
                <input
                  id="opt-weapon"
                  type="number"
                  min={0}
                  max={400}
                  value={weaponPower}
                  onChange={(e) => setWeaponPower(Math.max(0, Math.min(400, Number(e.target.value))))}
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0B1117] px-3 py-2 font-mono-num text-sm text-slate-100 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="opt-ammo" className="block text-xs font-medium text-slate-300">
                  مكافأة الذخيرة (%)
                </label>
                <select
                  id="opt-ammo"
                  value={ammoBonusPercent}
                  onChange={(e) => setAmmoBonusPercent(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0B1117] px-3 py-2 font-mono-num text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
                >
                  <option value={0}>0% (بدون ذخيرة)</option>
                  <option value={10}>10% (ذخيرة خفيفة)</option>
                  <option value={20}>20% (ذخيرة متوسطة)</option>
                  <option value={40}>40% (ذخيرة ثقيلة)</option>
                </select>
              </div>
            </div>
          </section>

          {/* Recommended Output + Reasons / Pros / Tradeoffs */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* Recommended Skills & Rationale */}
            <section className="xl:col-span-7 rounded-xl border border-slate-800 bg-[#111827] p-6 space-y-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-800 pb-4">
                <div>
                  <p className="text-xs font-medium text-amber-400">التوصية التلقائية الفورية</p>
                  <h2 className="text-lg font-bold text-slate-100">{optimizerResult.recommended.nameAr}</h2>
                </div>
                <div className="font-mono-num text-xs text-slate-300">
                  المستخدم: <span className="font-bold text-amber-400">{optimizerResult.recommended.spentPoints}</span> /{' '}
                  {optimizerResult.recommended.totalPoints} نقطة (متبقي {optimizerResult.recommended.remainingPoints})
                </div>
              </div>

              {/* Estimated Ranges */}
              <div className="grid grid-cols-2 gap-4 rounded-lg border border-slate-800 bg-[#0B1117] p-4 sm:grid-cols-4 text-xs">
                <div>
                  <span className="text-slate-400">نطاق الدمج اليومي التقديري</span>
                  <div className="mt-1 font-mono-num font-bold text-amber-400">
                    {formatCompactNumber(optimizerResult.recommended.metrics.dailyDamageMin)} –{' '}
                    {formatCompactNumber(optimizerResult.recommended.metrics.dailyDamageMax)}
                  </div>
                </div>
                <div>
                  <span className="text-slate-400">نطاق الضربة الواحدة</span>
                  <div className="mt-1 font-mono-num font-bold text-slate-100">
                    {formatExactNumber(optimizerResult.recommended.metrics.damagePerHitMin)} –{' '}
                    {formatExactNumber(optimizerResult.recommended.metrics.damagePerHitMax)}
                  </div>
                </div>
                <div>
                  <span className="text-slate-400">نطاق الإنتاج اليومي (PP)</span>
                  <div className="mt-1 font-mono-num font-bold text-emerald-400">
                    {formatExactNumber(optimizerResult.recommended.metrics.dailyProductionMin)} –{' '}
                    {formatExactNumber(optimizerResult.recommended.metrics.dailyProductionMax)}
                  </div>
                </div>
                <div>
                  <span className="text-slate-400">الغنائم ودورات الكبسولة</span>
                  <div className="mt-1 font-mono-num font-bold text-slate-200">
                    {optimizerResult.recommended.metrics.lootChancePercent}% ·{' '}
                    {optimizerResult.recommended.metrics.pillCyclesPerDay} دورة/يوم
                  </div>
                </div>
              </div>

              {/* Skill Allocation Hairline Matrix */}
              <div className="grid grid-cols-1 gap-x-8 divide-y divide-slate-800/70 sm:grid-cols-2">
                {ALL_SKILL_KEYS.map((key) => {
                  const def = SKILL_DEFINITIONS[key];
                  const lvl = optimizerResult.recommended.skills[key];
                  const val = getSkillStatValue(key, lvl);
                  const cost = getSkillTotalCost(lvl);
                  return (
                    <div
                      key={key}
                      className="flex items-center justify-between py-2.5 text-xs border-b border-slate-800/70"
                    >
                      <div>
                        <div className="font-medium text-slate-200">{def.labelAr}</div>
                        <div className="font-mono-num text-[11px] text-slate-500">
                          {val} {def.unit} · {cost} نقطة
                        </div>
                      </div>
                      <div className={`font-mono-num text-sm font-bold ${lvl > 0 ? 'text-amber-400' : 'text-slate-500'}`}>
                        Lv.{lvl}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Why, Pros, Tradeoffs */}
              <div className="grid grid-cols-1 gap-4 border-t border-slate-800 pt-4 md:grid-cols-3 text-xs">
                <div>
                  <h3 className="font-semibold text-slate-100">سبب التوصية</h3>
                  <ul className="mt-2 space-y-1.5 text-slate-300 leading-relaxed list-disc pr-4">
                    {optimizerResult.recommended.reasons.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="font-semibold text-emerald-400">المزايا المتوقعة</h3>
                  <ul className="mt-2 space-y-1.5 text-slate-300 leading-relaxed list-disc pr-4">
                    {optimizerResult.recommended.pros.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="font-semibold text-rose-400">التنازلات المتوقعة</h3>
                  <ul className="mt-2 space-y-1.5 text-slate-300 leading-relaxed list-disc pr-4">
                    {optimizerResult.recommended.tradeoffs.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>

            {/* Alternative & Custom Comparison */}
            <section className="xl:col-span-5 rounded-xl border border-slate-800 bg-[#111827] p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-4">
                <h2 className="text-base font-bold text-slate-100">مقارنة البدائل والبناء المخصص</h2>
                <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#0B1117] p-1">
                  <button
                    type="button"
                    onClick={() => setCompareTarget('alternative')}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      compareTarget === 'alternative'
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    البديل المقترح
                  </button>
                  <button
                    type="button"
                    onClick={() => setCompareTarget('custom')}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      compareTarget === 'custom'
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    بناء مخصص
                  </button>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-200">{comparisonBuild.nameAr}</span>
                  <span
                    className={`font-mono-num font-semibold ${
                      comparisonBuild.remainingPoints < 0 ? 'text-rose-400' : 'text-slate-400'
                    }`}
                  >
                    {comparisonBuild.spentPoints} / {comparisonBuild.totalPoints} نقطة
                  </span>
                </div>

                {compareTarget === 'custom' && (
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={copyRecommendedToCustom}
                      className="text-amber-400 hover:text-amber-300 underline underline-offset-2"
                    >
                      نسخ التوصية للبناء المخصص وتعديلها
                    </button>
                    {comparisonBuild.remainingPoints < 0 && (
                      <span className="text-rose-400">تجاوزت ميزانية النقاط المتاحة!</span>
                    )}
                  </div>
                )}

                {/* Comparison Metrics Table */}
                <table className="w-full text-right text-xs border-t border-slate-800">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400">
                      <th className="py-2 font-medium">المؤشر التقديري</th>
                      <th className="py-2 font-medium">الموصى به</th>
                      <th className="py-2 font-medium">المقارن</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 font-mono-num">
                    <tr>
                      <td className="py-2 font-sans text-slate-300">نطاق الدمج اليومي</td>
                      <td className="py-2 text-amber-400">
                        {formatCompactNumber(optimizerResult.recommended.metrics.dailyDamageMax)}
                      </td>
                      <td className="py-2 text-slate-200">
                        {formatCompactNumber(comparisonBuild.metrics.dailyDamageMax)}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 font-sans text-slate-300">الإنتاج اليومي (PP)</td>
                      <td className="py-2 text-emerald-400">
                        {formatExactNumber(optimizerResult.recommended.metrics.dailyProductionMax)}
                      </td>
                      <td className="py-2 text-slate-200">
                        {formatExactNumber(comparisonBuild.metrics.dailyProductionMax)}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 font-sans text-slate-300">الحد الأقصى للشركات</td>
                      <td className="py-2 text-slate-200">
                        {optimizerResult.recommended.metrics.maxCompanies}
                      </td>
                      <td className="py-2 text-slate-200">
                        {comparisonBuild.metrics.maxCompanies}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 font-sans text-slate-300">الحد الأقصى للعمال</td>
                      <td className="py-2 text-slate-200">
                        {optimizerResult.recommended.metrics.maxManagedWorkers}
                      </td>
                      <td className="py-2 text-slate-200">
                        {comparisonBuild.metrics.maxManagedWorkers}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 font-sans text-slate-300">فرصة الغنائم</td>
                      <td className="py-2 text-slate-200">
                        {optimizerResult.recommended.metrics.lootChancePercent}%
                      </td>
                      <td className="py-2 text-slate-200">
                        {comparisonBuild.metrics.lootChancePercent}%
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {compareTarget === 'custom' ? (
                <div className="max-h-72 overflow-y-auto space-y-2 border-t border-slate-800 pt-3">
                  {ALL_SKILL_KEYS.map((key) => {
                    const def = SKILL_DEFINITIONS[key];
                    const lvl = customSkills[key];
                    return (
                      <div
                        key={key}
                        className="flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="text-slate-300 truncate">{def.labelAr}</span>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            aria-label={`إنقاص ${def.labelAr}`}
                            onClick={() => updateCustomSkill(key, lvl - 1)}
                            className="h-7 w-7 rounded border border-slate-700 bg-[#0B1117] text-slate-200 hover:border-slate-500"
                          >
                            -
                          </button>
                          <span className="w-8 text-center font-mono-num font-bold text-slate-100">
                            {lvl}
                          </span>
                          <button
                            type="button"
                            aria-label={`زيادة ${def.labelAr}`}
                            onClick={() => updateCustomSkill(key, lvl + 1)}
                            className="h-7 w-7 rounded border border-slate-700 bg-[#0B1117] text-slate-200 hover:border-slate-500"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="border-t border-slate-800 pt-3 text-xs space-y-2">
                  <p className="font-semibold text-slate-200">توزيع البديل المقترح:</p>
                  <div className="grid grid-cols-2 gap-2">
                    {ALL_SKILL_KEYS.filter((k) => optimizerResult.alternative.skills[k] > 0).map((k) => (
                      <div key={k} className="flex justify-between text-slate-300">
                        <span className="truncate">{SKILL_DEFINITIONS[k].labelAr.split('(')[0]}</span>
                        <span className="font-mono-num text-amber-400">
                          Lv.{optimizerResult.alternative.skills[k]}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Calculation Rules & Assumptions Transparency Box (PDF Requirement) */}
          <section className="rounded-xl border border-slate-800 bg-[#0F172A] p-5 text-xs">
            <h3 className="font-semibold text-slate-200">قواعد الحساب والافتراضات التقديرية (شفافية النموذج)</h3>
            <ul className="mt-2 space-y-1 text-slate-400 list-disc pr-4">
              {optimizerResult.assumptions.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </section>
        </div>
      )}

      {subView === 'combatSim' && (
        <section className="rounded-xl border border-slate-800 bg-[#111827] p-6 space-y-6">
          <div>
            <h2 className="text-lg font-bold text-slate-100">محاكي المعركة والكبسولة (Combat & Pill Simulator)</h2>
            <p className="mt-1 text-xs text-slate-400">
              احسب الضرر المتوقع للضربة الواحدة والدمج اليومي وتكلفة الطعام والكبسولات بناءً على عتادك الحالي.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5 text-xs">
            <div>
              <label htmlFor="sim-base" className="block text-slate-300">هجوم المهارة (Attack)</label>
              <input
                id="sim-base"
                type="number"
                value={simBaseAttack}
                onChange={(e) => setSimBaseAttack(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#0B1117] px-3 py-2 font-mono-num text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="sim-weapon" className="block text-slate-300">قوة السلاح</label>
              <input
                id="sim-weapon"
                type="number"
                value={simWeaponAttack}
                onChange={(e) => setSimWeaponAttack(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#0B1117] px-3 py-2 font-mono-num text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="sim-ammo" className="block text-slate-300">بونص الذخيرة (%)</label>
              <input
                id="sim-ammo"
                type="number"
                value={simAmmoBonus}
                onChange={(e) => setSimAmmoBonus(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#0B1117] px-3 py-2 font-mono-num text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="sim-pill" className="block text-slate-300">بونص الكبسولة (%)</label>
              <input
                id="sim-pill"
                type="number"
                value={simPillBoost}
                onChange={(e) => setSimPillBoost(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#0B1117] px-3 py-2 font-mono-num text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="sim-crit-c" className="block text-slate-300">نسبة الحرجة (%)</label>
              <input
                id="sim-crit-c"
                type="number"
                value={simCritChance}
                onChange={(e) => setSimCritChance(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#0B1117] px-3 py-2 font-mono-num text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="sim-crit-d" className="block text-slate-300">ضرر الحرجة (%)</label>
              <input
                id="sim-crit-d"
                type="number"
                value={simCritDamage}
                onChange={(e) => setSimCritDamage(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#0B1117] px-3 py-2 font-mono-num text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="sim-prec" className="block text-slate-300">الدقة (%)</label>
              <input
                id="sim-prec"
                type="number"
                value={simPrecision}
                onChange={(e) => setSimPrecision(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#0B1117] px-3 py-2 font-mono-num text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="sim-hunger" className="block text-slate-300">سعة الجوع</label>
              <input
                id="sim-hunger"
                type="number"
                value={simHungerPool}
                onChange={(e) => setSimHungerPool(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#0B1117] px-3 py-2 font-mono-num text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="sim-food-p" className="block text-slate-300">سعر الطعام التقديري</label>
              <input
                id="sim-food-p"
                type="number"
                step="0.5"
                value={simFoodPrice}
                onChange={(e) => setSimFoodPrice(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#0B1117] px-3 py-2 font-mono-num text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="sim-pill-p" className="block text-slate-300">سعر الكبسولة التقديري</label>
              <input
                id="sim-pill-p"
                type="number"
                step="1"
                value={simPillPrice}
                onChange={(e) => setSimPillPrice(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#0B1117] px-3 py-2 font-mono-num text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 rounded-xl border border-slate-800 bg-[#0B1117] p-5 sm:grid-cols-4 text-xs">
            <div>
              <span className="text-slate-400">متوسط الضربة الواحدة</span>
              <div className="mt-1 font-mono-num text-lg font-bold text-amber-400">
                {formatExactNumber(simResult.avgHit)}
              </div>
              <div className="font-mono-num text-[11px] text-slate-500">
                أدنى {formatExactNumber(simResult.minHit)} · أقصى حرجة {formatExactNumber(simResult.maxHit)}
              </div>
            </div>
            <div>
              <span className="text-slate-400">نطاق الدمج اليومي التقديري</span>
              <div className="mt-1 font-mono-num text-lg font-bold text-slate-100">
                {formatCompactNumber(simResult.dailyDmgLow)} – {formatCompactNumber(simResult.dailyDmgHigh)}
              </div>
            </div>
            <div>
              <span className="text-slate-400">الضربات / دورات الكبسولة</span>
              <div className="mt-1 font-mono-num text-lg font-bold text-emerald-400">
                {simResult.totalDailyHits} ضربة ({simResult.pillCycles} كبسولة)
              </div>
            </div>
            <div>
              <span className="text-slate-400">التكلفة اليومية التقديرية</span>
              <div className="mt-1 font-mono-num text-lg font-bold text-rose-400">
                {simResult.dailyCost} عملة
              </div>
            </div>
          </div>
        </section>
      )}

      {subView === 'companyRoi' && (
        <section className="rounded-xl border border-slate-800 bg-[#111827] p-6 space-y-6">
          <div>
            <h2 className="text-lg font-bold text-slate-100">حاسبة أرباح الشركات والعمال (Company & Workforce ROI)</h2>
            <p className="mt-1 text-xs text-slate-400">
              احسب صافي الربح اليومي ونقطة التعادل للأجور بناءً على عدد الشركات والعمال ومكافأة المورد.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 text-xs">
            <div>
              <label htmlFor="roi-comp" className="block text-slate-300">عدد الشركات</label>
              <input
                id="roi-comp"
                type="number"
                min={1}
                max={12}
                value={roiCompanies}
                onChange={(e) => setRoiCompanies(Math.max(1, Number(e.target.value)))}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#0B1117] px-3 py-2 font-mono-num text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="roi-workers" className="block text-slate-300">عدد العمال بكل شركة</label>
              <input
                id="roi-workers"
                type="number"
                min={0}
                max={12}
                value={roiWorkersPerCompany}
                onChange={(e) => setRoiWorkersPerCompany(Math.max(0, Number(e.target.value)))}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#0B1117] px-3 py-2 font-mono-num text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="roi-wage" className="block text-slate-300">أجر العامل اليومي</label>
              <input
                id="roi-wage"
                type="number"
                step="0.5"
                value={roiWorkerWage}
                onChange={(e) => setRoiWorkerWage(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#0B1117] px-3 py-2 font-mono-num text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="roi-price" className="block text-slate-300">سعر وحدة الإنتاج بالسوق</label>
              <input
                id="roi-price"
                type="number"
                step="0.01"
                value={roiUnitMarketPrice}
                onChange={(e) => setRoiUnitMarketPrice(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#0B1117] px-3 py-2 font-mono-num text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="roi-dep" className="block text-slate-300">مكافأة المورد (%)</label>
              <select
                id="roi-dep"
                value={roiDepositBonus}
                onChange={(e) => setRoiDepositBonus(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#0B1117] px-3 py-2 font-mono-num text-slate-100"
              >
                <option value={0}>0%</option>
                <option value={30}>30%</option>
              </select>
            </div>
            <div>
              <label htmlFor="roi-mgmt" className="block text-slate-300">مستوى مهارة الإدارة</label>
              <input
                id="roi-mgmt"
                type="number"
                min={0}
                max={10}
                value={roiManagementLevel}
                onChange={(e) => setRoiManagementLevel(Math.max(0, Math.min(10, Number(e.target.value))))}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#0B1117] px-3 py-2 font-mono-num text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 rounded-xl border border-slate-800 bg-[#0B1117] p-5 sm:grid-cols-4 text-xs">
            <div>
              <span className="text-slate-400">إجمالي الإنتاج اليومي (PP)</span>
              <div className="mt-1 font-mono-num text-lg font-bold text-slate-100">
                {formatExactNumber(roiResult.dailyPP)}
              </div>
              <div className="font-mono-num text-[11px] text-slate-500">
                إجمالي العمال: {roiResult.totalWorkers}
              </div>
            </div>
            <div>
              <span className="text-slate-400">إيراد السوق التقديري</span>
              <div className="mt-1 font-mono-num text-lg font-bold text-emerald-400">
                {roiResult.grossRevenue} عملة
              </div>
            </div>
            <div>
              <span className="text-slate-400">تكلفة أجور العمال</span>
              <div className="mt-1 font-mono-num text-lg font-bold text-rose-400">
                {roiResult.totalWages} عملة
              </div>
            </div>
            <div>
              <span className="text-slate-400">صافي الربح اليومي التقديري</span>
              <div
                className={`mt-1 font-mono-num text-lg font-bold ${
                  roiResult.netProfit >= 0 ? 'text-amber-400' : 'text-rose-400'
                }`}
              >
                {roiResult.netProfit} عملة
              </div>
              <div className="font-mono-num text-[11px] text-slate-500">
                سعر التعادل: {roiResult.breakEvenPrice} / PP
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
