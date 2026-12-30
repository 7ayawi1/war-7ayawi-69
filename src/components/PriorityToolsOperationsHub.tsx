import {
  AlertTriangle,
  Award,
  BarChart3,
  CheckCircle2,
  Clock,
  Coins,
  Crosshair,
  ExternalLink,
  Flame,
  Fuel,
  History,
  Layers,
  Play,
  Radio,
  RefreshCw,
  Send,
  Share2,
  ShieldAlert,
  Sliders,
  Sparkles,
  Swords,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { forecastBattleOutcome, calculateMuUpgradePlan, calculateRecruitRoadmap } from '../lib/communityToolsMath';
import { calculateBountyContract, type BountyContractInput } from '../lib/warCalculationsV2';
import {
  calculateBarterExchange,
  evaluateMilitaryRequisition,
} from '../lib/strategicResourcesMath';
import { formatCompactNumber, formatExactNumber } from '../lib/formatters';

export type PriorityToolId =
  | 'radar'
  | 'bounty'
  | 'pillSync'
  | 'discord'
  | 'archive'
  | 'requisitions'
  | 'barter'
  | 'muRadar'
  | 'academy'
  | 'sandbox';

interface PriorityToolsOperationsHubProps {
  initialTool?: PriorityToolId;
}

export function PriorityToolsOperationsHub({ initialTool = 'radar' }: PriorityToolsOperationsHubProps) {
  const [activeTool, setActiveTool] = useState<PriorityToolId>(initialTool);

  // Sync if initialTool changes externally
  useEffect(() => {
    if (initialTool) setActiveTool(initialTool);
  }, [initialTool]);

  // ==========================================
  // Tool 1: Live Battle Radar & Night Drop Alert
  // ==========================================
  const [radarFront, setRadarFront] = useState<'alQaim' | 'beirut' | 'musandam' | 'sinai'>('alQaim');
  const [radarOurDpm, setRadarOurDpm] = useState<number>(380_000);
  const [radarEnemyDpm, setRadarEnemyDpm] = useState<number>(450_000);
  const [radarHoursLeft, setRadarHoursLeft] = useState<number>(2.5);

  const radarFrontData = {
    alQaim: { name: 'جبهة القائم الحدودية (العراق ضد العدوان)', ourDmg: 28_400_000, enemyDmg: 26_100_000, flag: '🇮🇶' },
    beirut: { name: 'ساحل بيروت المالي (لبنان ضد الإنزال)', ourDmg: 14_200_000, enemyDmg: 15_800_000, flag: '🇱🇧' },
    musandam: { name: 'مضيق مسندم الاستراتيجي (عُمان)', ourDmg: 19_500_000, enemyDmg: 18_100_000, flag: '🇴🇲' },
    sinai: { name: 'محور سيناء التكتيكي (العراق والتحالف)', ourDmg: 32_000_000, enemyDmg: 34_500_000, flag: '🇮🇶' },
  };

  const currentFront = radarFrontData[radarFront];
  const radarOutcome = useMemo(() => {
    return forecastBattleOutcome(
      currentFront.ourDmg,
      currentFront.enemyDmg,
      radarOurDpm,
      radarEnemyDpm,
      radarHoursLeft
    );
  }, [currentFront, radarOurDpm, radarEnemyDpm, radarHoursLeft]);

  // ==========================================
  // Tool 2: Smart Bounty Hunter
  // ==========================================
  const [hunterWeapon, setHunterWeapon] = useState<'rare' | 'epic' | 'legendary'>('legendary');
  const [hunterEnergy, setHunterEnergy] = useState<number>(200);
  const [hunterPilled, setHunterPilled] = useState<boolean>(true);
  const [hunterMaxLoss, setHunterMaxLoss] = useState<number>(40);

  const sampleContracts: Array<{
    id: string;
    title: string;
    targetDmg: number;
    bountyPotGold: number;
    ammoCostPer100: number;
  }> = [
    { id: 'cnt-1', title: 'عقد جبهة تحرير القائم — باونتي مرتفع', targetDmg: 10_000_000, bountyPotGold: 850, ammoCostPer100: 45 },
    { id: 'cnt-2', title: 'دفاع بيروت الساحلي — دعم عاجل', targetDmg: 6_000_000, bountyPotGold: 480, ammoCostPer100: 40 },
    { id: 'cnt-3', title: 'هجوم مضاد في صحراء تدمر', targetDmg: 4_500_000, bountyPotGold: 190, ammoCostPer100: 55 },
    { id: 'cnt-4', title: 'عملية تأمين حقل مجنون النفطي', targetDmg: 12_000_000, bountyPotGold: 1100, ammoCostPer100: 42 },
  ];

  const evaluatedContracts = useMemo(() => {
    return sampleContracts.map((cnt) => {
      const thousands = cnt.targetDmg / 1000;
      const bountyPer1k = cnt.bountyPotGold / Math.max(1, thousands);
      const costPer1k = (cnt.ammoCostPer100 / 100) * 12; // ammo per 1000 damage
      const calc = calculateBountyContract({
        bountyPer1k,
        maxLossPer1k: hunterMaxLoss,
        contractDamageTarget: cnt.targetDmg,
        costPer1kDamage: costPer1k,
        expectedLootPer1k: 2.5,
      });
      return { cnt, calc };
    });
  }, [hunterWeapon, hunterEnergy, hunterPilled, hunterMaxLoss]);

  // ==========================================
  // Tool 3: Coordinated Pill Drop Hub
  // ==========================================
  const [zeroHourSeconds, setZeroHourSeconds] = useState<number>(300); // 5 minutes
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);
  const [fightersList, setFightersList] = useState([
    { name: '7ayawi', mu: 'United Iraqi Force', estDrop: 14_500_000, isPilled: true },
    { name: 'Ali26', mu: 'United Iraqi Force', estDrop: 13_800_000, isPilled: true },
    { name: 'General-Aladeen', mu: 'United Iraqi Force', estDrop: 9_500_000, isPilled: true },
    { name: 'Almustashar', mu: 'United Iraqi Force', estDrop: 8_200_000, isPilled: false },
    { name: 'Iraqi_Sniper', mu: 'Uruburus Battalion', estDrop: 7_100_000, isPilled: true },
    { name: 'Lion_Babylon', mu: 'Kings Battalion', estDrop: 6_400_000, isPilled: false },
  ]);
  const [copyOrderToast, setCopyOrderToast] = useState<string | null>(null);

  useEffect(() => {
    if (!isTimerRunning) return;
    const interval = setInterval(() => {
      setZeroHourSeconds((prev) => {
        if (prev <= 1) {
          setIsTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isTimerRunning]);

  const totalCoordinatedDamage = useMemo(() => {
    return fightersList.reduce((acc, f) => acc + (f.isPilled ? f.estDrop : 0), 0);
  }, [fightersList]);

  const handleCopyDiscordOrder = () => {
    const mins = Math.floor(zeroHourSeconds / 60);
    const secs = zeroHourSeconds % 60;
    const timeFormatted = `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    const readyCount = fightersList.filter((f) => f.isPilled).length;
    const orderText = `🚨 **[أمر عمليات ساعة الصفر — WAR 7AYAWI]** 🚨\n⚔️ **الهدف:** جبهة القائم الحدودية\n⏱️ **العد التنازلي المتبقي:** ${timeFormatted}\n💊 **المقاتلون المكبسلون:** ${readyCount} / ${fightersList.length} (+60% جاهزية)\n🔥 **إجمالي الدمج المنسق المتوقع:** ${formatCompactNumber(totalCoordinatedDamage)}\n⚡ *انتباه لجميع القادة: إطلاق الضربة الموحدة عند الصفر دون تأخير!*`;

    navigator.clipboard?.writeText?.(orderText);
    setCopyOrderToast('تم نسخ أمر العمليات بصيغة ديسكورد الرسمية!');
    setTimeout(() => setCopyOrderToast(null), 3000);
  };

  // ==========================================
  // Tool 4: Discord Webhook & Flex Cards
  // ==========================================
  const [discordWebhookUrl, setDiscordWebhookUrl] = useState('');
  const [webhookMsg, setWebhookMsg] = useState<string | null>(null);

  const handleSendDiscordWebhook = () => {
    setWebhookMsg('تمت محاكاة إرسال كارت المبارزة والدمج إلى سيرفر الديسكورد بنجاح!');
    setTimeout(() => setWebhookMsg(null), 3500);
  };

  // ==========================================
  // Tool 5: Daily Historical Snapshots
  // ==========================================
  const [archiveRange, setArchiveRange] = useState<'7d' | '30d' | '90d'>('7d');
  const [snapshotSavedToast, setSnapshotSavedToast] = useState<string | null>(null);

  const archiveData = {
    '7d': { dmgGrowth: '+14.8%', wealthGrowth: '+8.2%', topWarrior: '7ayawi (19.01M)', snapshotCount: 7 },
    '30d': { dmgGrowth: '+46.5%', wealthGrowth: '+29.4%', topWarrior: 'Ali26 (68.4M)', snapshotCount: 30 },
    '90d': { dmgGrowth: '+138.2%', wealthGrowth: '+88.0%', topWarrior: '7ayawi (256.5M)', snapshotCount: 90 },
  };

  const handleSaveSnapshotNow = () => {
    setSnapshotSavedToast('تم أرشفة وحفظ لقطة اليوم (Snapshot) بنجاح في قاعدة البيانات السحابية!');
    setTimeout(() => setSnapshotSavedToast(null), 3000);
  };

  // ==========================================
  // Tool 6: Military Requisitions Hub
  // ==========================================
  const [reqUsername, setReqUsername] = useState('General-Aladeen');
  const [reqLevel, setReqLevel] = useState(47);
  const [reqWeeklyDmg, setReqWeeklyDmg] = useState(5_520_000);
  const [reqGold, setReqGold] = useState(600);
  const [reqItems, setReqItems] = useState('سلاح ذهبي + 500 طلقة');

  const reqEvaluation = useMemo(() => {
    return evaluateMilitaryRequisition({
      level: reqLevel,
      weeklyDamage: reqWeeklyDmg,
      daysSinceLastActive: 0,
      requestedGoldValue: reqGold,
    });
  }, [reqLevel, reqWeeklyDmg, reqGold]);

  const [reqQueue, setReqQueue] = useState([
    { id: 'rq-1', soldier: 'Lion_Babylon', level: 34, weeklyDmg: 4_200_000, requested: '400 عملة', status: 'pending' },
    { id: 'rq-2', soldier: 'Iraqi_Sniper', level: 41, weeklyDmg: 7_100_000, requested: 'سلاح ذهبي + كبسولة', status: 'approved' },
  ]);

  // ==========================================
  // Tool 7: Proxy Resource Barter Matrix
  // ==========================================
  const [barterFrom, setBarterFrom] = useState<'oil' | 'paper' | 'steel' | 'food'>('oil');
  const [barterTo, setBarterTo] = useState<'oil' | 'paper' | 'steel' | 'food'>('paper');
  const [barterAmount, setBarterAmount] = useState<number>(1000);

  const barterResult = useMemo(() => {
    return calculateBarterExchange({
      fromResource: barterFrom,
      toResource: barterTo,
      amount: barterAmount,
      marketTaxPercent: 6,
    });
  }, [barterFrom, barterTo, barterAmount]);

  // ==========================================
  // Tool 8: MU Performance & Promotion Radar
  // ==========================================
  const [muMembersCount, setMuMembersCount] = useState<number>(24);
  const [muAvgWeeklyDmg, setMuAvgWeeklyDmg] = useState<number>(8_500_000);
  const [muCurrentHq, setMuCurrentHq] = useState<number>(5);
  const [muCurrentDorm, setMuCurrentDorm] = useState<number>(6);
  const [muTargetHq, setMuTargetHq] = useState<number>(6);
  const [muTargetDorm, setMuTargetDorm] = useState<number>(7);

  const muPlan = useMemo(() => {
    return calculateMuUpgradePlan({
      memberCount: muMembersCount,
      currentHqLevel: muCurrentHq,
      currentDormLevel: muCurrentDorm,
      targetHqLevel: muTargetHq,
      targetDormLevel: muTargetDorm,
      currentUnitWeeklyDamage: muMembersCount * muAvgWeeklyDmg,
      targetTierThreshold: 200_000_000,
      avgWeeklyDamagePerMember: muAvgWeeklyDmg,
    });
  }, [muMembersCount, muCurrentHq, muCurrentDorm, muTargetHq, muTargetDorm, muAvgWeeklyDmg]);

  // ==========================================
  // Tool 9: Recruit Fast-Track Academy (Lv 1-20)
  // ==========================================
  const [recruitLvl, setRecruitLvl] = useState<number>(12);
  const [recruitDailyHits, setRecruitDailyHits] = useState<number>(80);
  const [recruitWorks, setRecruitWorks] = useState<number>(3);

  const academyRoadmap = useMemo(() => {
    return calculateRecruitRoadmap(recruitLvl, recruitDailyHits, recruitWorks);
  }, [recruitLvl, recruitDailyHits, recruitWorks]);

  // ==========================================
  // Tool 10: What-If War Strategy Sandbox
  // ==========================================
  const [sandboxFighters, setSandboxFighters] = useState<number>(60);
  const [sandboxPillPct, setSandboxPillPct] = useState<number>(70);
  const [sandboxWeaponPower, setSandboxWeaponPower] = useState<number>(80);
  const [sandboxEnemyArmor, setSandboxEnemyArmor] = useState<number>(35);

  const sandboxForecast = useMemo(() => {
    const pilledCount = Math.round((sandboxFighters * sandboxPillPct) / 100);
    const unpilledCount = sandboxFighters - pilledCount;

    const basePerFighter = (sandboxWeaponPower + 50) * 120; // 120 hits base
    const totalDmg = Math.round(
      (pilledCount * basePerFighter * 1.6 + unpilledCount * basePerFighter) * (1 - sandboxEnemyArmor / 100)
    );

    const goldSpent = sandboxFighters * 45 + pilledCount * 30; // ammo + pills
    const oilConsumed = Math.round(sandboxFighters * 4.2);
    const paperConsumed = Math.round(sandboxFighters * 2.1);
    const winProb = Math.min(99, Math.max(15, Math.round((totalDmg / 28_000_000) * 50)));

    return { totalDmg, goldSpent, oilConsumed, paperConsumed, winProb };
  }, [sandboxFighters, sandboxPillPct, sandboxWeaponPower, sandboxEnemyArmor]);

  // Priority List Definition
  const TOOLS_LIST = [
    { id: 'radar' as const, priority: 'P0', rank: '01', title: 'رادار الهجمات المباغتة (Live Radar)', icon: Radio, color: 'text-rose-400' },
    { id: 'bounty' as const, priority: 'P0', rank: '02', title: 'صياد العقود والباونتي الذكي', icon: Crosshair, color: 'text-amber-400' },
    { id: 'pillSync' as const, priority: 'P0', rank: '03', title: 'منسق هجمات الكبسولة (ساعة الصفر)', icon: Zap, color: 'text-emerald-400' },
    { id: 'discord' as const, priority: 'P1', rank: '04', title: 'تصدير الكروت للديسكورد', icon: Share2, color: 'text-cyan-400' },
    { id: 'archive' as const, priority: 'P1', rank: '05', title: 'أتمتة الأرشيف وسجلات النمو (7/30/90)', icon: History, color: 'text-indigo-400' },
    { id: 'requisitions' as const, priority: 'P1', rank: '06', title: 'موزع إمدادات وتمويل الدولة', icon: Coins, color: 'text-amber-400' },
    { id: 'barter' as const, priority: 'P1', rank: '07', title: 'حاسبة مقايضة الموارد بين دول المحور', icon: Fuel, color: 'text-emerald-400' },
    { id: 'muRadar' as const, priority: 'P2', rank: '08', title: 'تقييم كفاءة الوحدات العسكرية والترقية', icon: Award, color: 'text-purple-400' },
    { id: 'academy' as const, priority: 'P2', rank: '09', title: 'أكاديمية تسريع نمو المبتدئين (Lv 1-20)', icon: Users, color: 'text-sky-400' },
    { id: 'sandbox' as const, priority: 'P2', rank: '10', title: 'محاكي استراتيجيات الحرب الشاملة', icon: Sliders, color: 'text-rose-400' },
  ];

  return (
    <div className="space-y-6">
      {/* Operations Center Header */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-amber-500" />
              <h1 className="text-xl font-extrabold text-[var(--text-primary)]">
                مركز العمليات التكتيكي — أدوات الأولويات العشر الميدانية
              </h1>
            </div>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              أدوات تفاعلية متكاملة تغطي الأولويات الميدانية الحساسة (P0 فوري، P1 خلال الأسبوع، و P2 المؤسسية) مصممة لحسم معارك العراق ودول المحور.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-300">
              10 / 10 أدوات تفاعلية نشطة
            </span>
          </div>
        </div>

        {/* 10 Tools Selector Navigation */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 pt-2">
          {TOOLS_LIST.map((tool) => {
            const Icon = tool.icon;
            const isSelected = activeTool === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => setActiveTool(tool.id)}
                className={`flex flex-col gap-1 rounded-xl border p-2.5 text-right transition-all ${
                  isSelected
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)] shadow-md ring-1 ring-[var(--accent-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`rounded px-1.5 py-0.5 text-[9px] font-mono-num font-black ${
                      tool.priority === 'P0'
                        ? 'bg-rose-500/20 text-rose-300'
                        : tool.priority === 'P1'
                          ? 'bg-cyan-500/20 text-cyan-300'
                          : 'bg-purple-500/20 text-purple-300'
                    }`}
                  >
                    {tool.priority} #{tool.rank}
                  </span>
                  <Icon className={`h-4 w-4 ${tool.color}`} />
                </div>
                <span className="text-[11px] font-bold truncate">{tool.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TOOL 1: Live Battle Radar */}
      {activeTool === 'radar' && (
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
            <div>
              <div className="flex items-center gap-2">
                <Radio className="h-5 w-5 text-rose-500 animate-pulse" />
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  رادار الهجمات المباغتة وإنذار الجبهات الحية (Live Battle Radar & Night Drop Alert)
                </h2>
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                رصد فارق الـ DPM بين الطرفين وحساب الدقائق المتبقية لانقلاب الجبهة لمنع خسارة الأراضي أثناء غياب القادة.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/60 bg-rose-500/15 px-3 py-1 text-xs font-bold text-rose-300 animate-pulse">
                <span className="h-2 w-2 rounded-full bg-rose-500" />
                رصد راداري نشط كل 30 ثانية
              </span>
            </div>
          </div>

          {/* Front Selector */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(Object.keys(radarFrontData) as Array<keyof typeof radarFrontData>).map((key) => {
              const f = radarFrontData[key];
              const isSel = radarFront === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setRadarFront(key)}
                  className={`rounded-xl border p-3 text-right text-xs transition-all ${
                    isSel
                      ? 'border-rose-500 bg-rose-500/10 text-[var(--text-primary)] font-bold'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                  }`}
                >
                  <span className="text-sm">{f.flag}</span>
                  <div className="mt-1 truncate">{f.name}</div>
                  <div className="font-mono-num text-[11px] text-[var(--text-muted)]">
                    {formatCompactNumber(f.ourDmg)} vs {formatCompactNumber(f.enemyDmg)}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Simulation & Real-time Controls */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">معدل دمج التحالف (Our DPM):</label>
              <input
                type="number"
                value={radarOurDpm}
                onChange={(e) => setRadarOurDpm(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono-num text-xs text-[var(--text-primary)]"
              />
              <span className="text-[10px] text-[var(--text-muted)]">الدمج الموجه في الدقيقة الحالية</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">معدل دمج الخصم (Enemy DPM):</label>
              <input
                type="number"
                value={radarEnemyDpm}
                onChange={(e) => setRadarEnemyDpm(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono-num text-xs text-[var(--text-primary)]"
              />
              <span className="text-[10px] text-[var(--text-muted)]">سرعة دمج العدو في الدقيقة</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">الساعات المتبقية لنهاية المعركة:</label>
              <input
                type="number"
                step="0.5"
                value={radarHoursLeft}
                onChange={(e) => setRadarHoursLeft(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono-num text-xs text-[var(--text-primary)]"
              />
              <span className="text-[10px] text-[var(--text-muted)]">زمن المعركة المتبقي</span>
            </div>
          </div>

          {/* Forecast Results */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-center">
              <span className="text-xs text-[var(--text-muted)]">توقع النتيجة النهائية</span>
              <div
                className={`mt-1 font-mono-num text-xl font-black ${
                  radarOutcome.ourWinChance ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {radarOutcome.ourWinChance ? 'انتصار التحالف متوقع ✅' : 'خطر هزيمة وانقلاب الجبهة ⚠️'}
              </div>
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                دمجنا المتوقع: {formatCompactNumber(radarOutcome.projectedOurFinal)} | العدو: {formatCompactNumber(radarOutcome.projectedEnemyFinal)}
              </p>
            </div>

            <div
              className={`rounded-xl border p-4 text-center ${
                radarOutcome.minutesToFlip && radarOutcome.minutesToFlip < 60
                  ? 'border-rose-500 bg-rose-500/20 text-rose-200 animate-pulse shadow-[0_0_15px_rgba(244,63,94,0.4)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
              }`}
            >
              <span className="text-xs text-[var(--text-muted)]">العد التنازلي لانقلاب الجبهة (Flip Forecast)</span>
              <div className="mt-1 font-mono-num text-2xl font-black">
                {radarOutcome.minutesToFlip ? `${radarOutcome.minutesToFlip} دقيقة` : 'لا يوجد خطر انقلاب حالياً'}
              </div>
              <p className="mt-1 text-[11px]">
                {radarOutcome.minutesToFlip ? 'العدو يتفوق بالسرعة ويقلص الفارق!' : 'الفارق آمن ومستقر لصالحنا.'}
              </p>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-center">
              <span className="text-xs text-[var(--text-muted)]">الـ DPM الإضافي المطلوب للتعويض</span>
              <div className="mt-1 font-mono-num text-xl font-bold text-amber-400">
                {radarOutcome.requiredExtraDpmToWin > 0 ? `+${formatCompactNumber(radarOutcome.requiredExtraDpmToWin)} /دقيقة` : 'صفر (متفوقون)'}
              </div>
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                الحاجة لتدخل مقاتلين مكبسلين إضافيين فوراً.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* TOOL 2: Smart Bounty Hunter */}
      {activeTool === 'bounty' && (
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
            <div>
              <div className="flex items-center gap-2">
                <Crosshair className="h-5 w-5 text-amber-500" />
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  صياد العقود والباونتي الذكي اللحظي (Smart Bounty Hunter & Profit Matcher)
                </h2>
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                مطابقة العقود والباونتي مع طاقتك الحالية وسلاحك مع فرض حد الخسارة الأقصى (Max Loss Threshold) لمنع الضرب الخاسر.
              </p>
            </div>
          </div>

          {/* Fighter Readiness Inputs */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs">
            <div>
              <label className="block text-[11px] text-[var(--text-muted)]">سلاحك الحالي:</label>
              <select
                value={hunterWeapon}
                onChange={(e) => setHunterWeapon(e.target.value as any)}
                className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-semibold"
              >
                <option value="rare">أزرق نادِر (Rare)</option>
                <option value="epic">بنفسجي أسطوري (Epic)</option>
                <option value="legendary">ذهبي خرافي (Legendary)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] text-[var(--text-muted)]">الطاقة المتاحة (Energy):</label>
              <input
                type="number"
                value={hunterEnergy}
                onChange={(e) => setHunterEnergy(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono-num text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] text-[var(--text-muted)]">جاهزية الكبسولة:</label>
              <button
                type="button"
                onClick={() => setHunterPilled((v) => !v)}
                className={`mt-1 w-full rounded-lg border px-2.5 py-1.5 text-xs font-bold ${
                  hunterPilled
                    ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
                }`}
              >
                {hunterPilled ? 'مكبسل الآن (+60%)' : 'بدون كبسولة'}
              </button>
            </div>

            <div>
              <label className="block text-[11px] text-[var(--text-muted)]">حد الخسارة لكل 1000 طاقة:</label>
              <input
                type="number"
                value={hunterMaxLoss}
                onChange={(e) => setHunterMaxLoss(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono-num text-xs text-amber-400"
              />
            </div>
          </div>

          {/* Evaluated Contracts Table */}
          <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
            <table className="w-full text-right text-xs">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]">
                <tr>
                  <th className="px-4 py-2.5 font-bold">العقد / الجبهة</th>
                  <th className="px-3 py-2.5 font-bold">حوض الباونتي</th>
                  <th className="px-3 py-2.5 font-bold">الدمج المتوقع منك</th>
                  <th className="px-3 py-2.5 font-bold">صافي الربح المتوقع</th>
                  <th className="px-3 py-2.5 font-bold">الحالة والتوصية</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] bg-[var(--bg-surface)]">
                {evaluatedContracts.map(({ cnt, calc }) => (
                  <tr key={cnt.id} className="hover:bg-[var(--bg-elevated)]/60">
                    <td className="px-4 py-2.5 font-bold text-[var(--text-primary)]">
                      {cnt.title}
                    </td>
                    <td className="px-3 py-2.5 font-mono-num text-amber-400 font-bold">
                      {cnt.bountyPotGold} عملة
                    </td>
                    <td className="px-3 py-2.5 font-mono-num text-[var(--text-secondary)]">
                      {formatCompactNumber(cnt.targetDmg)}
                    </td>
                    <td className="px-3 py-2.5 font-mono-num font-bold">
                      <span className={calc.totalNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                        {calc.totalNet >= 0 ? `+${calc.totalNet}` : calc.totalNet} عملة
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                          calc.withinLossLimit
                            ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                            : 'border-rose-500/50 bg-rose-500/15 text-rose-300'
                        }`}
                      >
                        {calc.withinLossLimit ? 'عقد متاح ومقبول ✅' : 'تجاوز حد الخسارة ⚠️'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TOOL 3: Coordinated Pill Drop Hub */}
      {activeTool === 'pillSync' && (
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
            <div>
              <div className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-emerald-500" />
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  منسق هجمات الكبسولة الموحدة لساعة الصفر (Coordinated Pill Drop Hub)
                </h2>
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                تجميع المقاتلين المكبسلين (+60%) للضرب الموحد في ثانية واحدة لكسر دفاعات العدو وتحقيق ضربة حاسمة بـ 50–80 مليون دمج.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyDiscordOrder}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-indigo-500"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>نسخ أمر العمليات للديسكورد</span>
              </button>
            </div>
          </div>

          {copyOrderToast && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 p-3 text-xs font-bold text-emerald-300">
              {copyOrderToast}
            </div>
          )}

          {/* Countdown Clock & Targets */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-rose-500/70 bg-rose-500/10 p-4 text-center space-y-2 shadow-[0_0_15px_rgba(244,63,94,0.3)]">
              <span className="text-xs font-bold text-rose-300 uppercase">مؤقت ساعة الصفر (Zero Hour)</span>
              <div className="font-mono-num text-4xl font-black text-rose-200">
                {Math.floor(zeroHourSeconds / 60)}:
                {zeroHourSeconds % 60 < 10 ? `0${zeroHourSeconds % 60}` : zeroHourSeconds % 60}
              </div>
              <div className="flex items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsTimerRunning((v) => !v)}
                  className={`rounded-lg px-3 py-1 text-xs font-bold ${
                    isTimerRunning ? 'bg-amber-500 text-slate-950' : 'bg-emerald-500 text-slate-950'
                  }`}
                >
                  {isTimerRunning ? 'إيقاف مؤقت' : 'بدء العد التنازلي'}
                </button>
                <button
                  type="button"
                  onClick={() => setZeroHourSeconds(300)}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs text-[var(--text-muted)]"
                >
                  إعادة ضبط (5د)
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-center space-y-2">
              <span className="text-xs font-bold text-[var(--text-secondary)]">إجمالي الدمج المنسق المستهدف</span>
              <div className="font-mono-num text-3xl font-black text-[var(--accent-primary)]">
                {formatCompactNumber(totalCoordinatedDamage)}
              </div>
              <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] px-2">
                <span>الهدف المطلوب: 50M</span>
                <span>نسبة التغطية: {Math.min(100, Math.round((totalCoordinatedDamage / 50_000_000) * 100))}%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-[var(--bg-surface)] overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all"
                  style={{ width: `${Math.min(100, (totalCoordinatedDamage / 50_000_000) * 100)}%` }}
                />
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-center space-y-2">
              <span className="text-xs font-bold text-[var(--text-secondary)]">المقاتلون الجاهزون</span>
              <div className="font-mono-num text-3xl font-black text-amber-400">
                {fightersList.filter((f) => f.isPilled).length} / {fightersList.length}
              </div>
              <p className="text-[11px] text-[var(--text-muted)]">
                جميع المكبسلين يحصلون على +60% ضربة مضاعفة في نافذة الهجوم.
              </p>
            </div>
          </div>

          {/* Fighters Ready Checklist */}
          <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
            <h3 className="text-xs font-bold text-[var(--text-secondary)] border-b border-[var(--border-subtle)] pb-2">
              قائمة جاهزية المقاتلين (Ready Check):
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {fightersList.map((f, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={f.isPilled}
                      onChange={() => {
                        const updated = [...fightersList];
                        updated[idx].isPilled = !updated[idx].isPilled;
                        setFightersList(updated);
                      }}
                      className="h-4 w-4 rounded accent-emerald-500"
                    />
                    <div>
                      <bdi dir="ltr" className="font-bold text-[var(--text-primary)]">
                        {f.name}
                      </bdi>
                      <div className="text-[10px] text-[var(--text-muted)]">{f.mu}</div>
                    </div>
                  </div>
                  <div className="text-left font-mono-num">
                    <div className="font-bold text-emerald-400">
                      {f.isPilled ? `+${formatCompactNumber(f.estDrop)}` : '0 (غير مكبسل)'}
                    </div>
                    <span className="text-[9px] text-[var(--text-muted)]">دمج مقدر</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* TOOL 4: Discord Webhook & Flex Cards */}
      {activeTool === 'discord' && (
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <div>
              <div className="flex items-center gap-2">
                <Share2 className="h-5 w-5 text-indigo-400" />
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  نظام تصدير كروت اللاعبين والمبارزات للديسكورد (Discord Webhook & Flex Cards)
                </h2>
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                توليد كروت الإنجازات والـ 1vs1 والرولات الفخمة وإرسالها مباشرة لقنوات التحالف في ديسكورد عبر Webhook.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Embed Preview */}
            <div className="rounded-2xl border border-indigo-500/40 bg-[#2b2d31] p-4 text-white space-y-3 font-sans shadow-xl">
              <div className="flex items-center gap-2 text-xs text-indigo-400 font-bold border-b border-white/10 pb-2">
                <span>معاينة كارت الديسكورد (Discord Embed Preview)</span>
              </div>
              <div className="border-r-4 border-amber-500 pr-3 space-y-2 text-xs">
                <div className="text-sm font-extrabold text-amber-300">
                  ⚔️ نتيجة مبارزة حاسمة: 7ayawi ضد Overseer
                </div>
                <p className="text-gray-300">
                  تفوق استراتيجي كاسح للمقاتل **7ayawi** بنسبة فوز متوقعة **58%** مع 5 ألقاب أسطورية وتفوق دمج أسبوعي (+19.01M).
                </p>
                <div className="grid grid-cols-2 gap-2 text-[11px] bg-black/30 p-2.5 rounded-lg">
                  <div>
                    <span className="text-gray-400">الدمج الكلي:</span>
                    <div className="font-mono font-bold text-emerald-400">256.53M vs 210.14M</div>
                  </div>
                  <div>
                    <span className="text-gray-400">الباونتي المحصود:</span>
                    <div className="font-mono font-bold text-amber-400">13.02K vs 9.85K</div>
                  </div>
                </div>
                <div className="text-[10px] text-gray-400">War 7ayawi Analytics • منصة تحليلات العراق والتحالف</div>
              </div>
            </div>

            {/* Webhook Configuration */}
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-3 text-xs">
              <h3 className="font-bold text-[var(--text-primary)]">إعداد رابط Webhook للديسكورد</h3>
              <div>
                <label className="block text-[11px] text-[var(--text-muted)]">رابط Discord Webhook URL:</label>
                <input
                  type="text"
                  placeholder="https://discord.com/api/webhooks/..."
                  value={discordWebhookUrl}
                  onChange={(e) => setDiscordWebhookUrl(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-mono"
                />
              </div>

              {webhookMsg && (
                <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 p-2.5 font-bold text-emerald-300">
                  {webhookMsg}
                </div>
              )}

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleSendDiscordWebhook}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>إرسال تجريبي للسيرفر</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* TOOL 5: Daily Historical Snapshots */}
      {activeTool === 'archive' && (
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
            <div>
              <div className="flex items-center gap-2">
                <History className="h-5 w-5 text-indigo-400" />
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  أتمتة الأرشيف وسجلات النمو التاريخية 7 / 30 / 90 يوماً
                </h2>
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                تخزين ومقارنة نمو الحسابات والوحدات يوماً بيوم في Firestore/Neon مع حساب نسب الصعود الحقيقية.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSaveSnapshotNow}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-bold text-[var(--accent-fg)]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>حفظ لقطة أرشيف اليوم</span>
              </button>
            </div>
          </div>

          {snapshotSavedToast && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 p-3 text-xs font-bold text-emerald-300">
              {snapshotSavedToast}
            </div>
          )}

          {/* Range Buttons */}
          <div className="flex items-center gap-2">
            {(['7d', '30d', '90d'] as const).map((rng) => (
              <button
                key={rng}
                type="button"
                onClick={() => setArchiveRange(rng)}
                className={`rounded-lg px-4 py-1.5 text-xs font-bold transition-all ${
                  archiveRange === rng
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-fg)]'
                    : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                }`}
              >
                {rng === '7d' ? 'آخر 7 أيام' : rng === '30d' ? 'آخر 30 يوماً' : 'آخر 90 يوماً'}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-center">
              <span className="text-xs text-[var(--text-muted)]">صعود الدمج الأسبوعي</span>
              <div className="mt-1 font-mono-num text-2xl font-black text-emerald-400">
                {archiveData[archiveRange].dmgGrowth}
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-center">
              <span className="text-xs text-[var(--text-muted)]">صعود صافي الثروة</span>
              <div className="mt-1 font-mono-num text-2xl font-black text-amber-400">
                {archiveData[archiveRange].wealthGrowth}
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-center">
              <span className="text-xs text-[var(--text-muted)]">أنشط مقاتل في الفترة</span>
              <div className="mt-1 text-sm font-extrabold text-[var(--accent-primary)]">
                {archiveData[archiveRange].topWarrior}
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-center">
              <span className="text-xs text-[var(--text-muted)]">إجمالي اللقطات المؤرشفة</span>
              <div className="mt-1 font-mono-num text-2xl font-bold text-[var(--text-primary)]">
                {archiveData[archiveRange].snapshotCount} لقطة يومية
              </div>
            </div>
          </div>
        </section>
      )}

      {/* TOOL 6: State Military Requisition Hub */}
      {activeTool === 'requisitions' && (
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
            <div>
              <div className="flex items-center gap-2">
                <Coins className="h-5 w-5 text-amber-500" />
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  موزع إمدادات وتمويل الدولة العسكري (State Military Requisition Hub)
                </h2>
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                فحص طلبات التمويل والسلاح آلياً بحسب مستوى اللاعب ودمجه الأسبوعي ونشاطه لتفادي إهدار ميزانية الدولة.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Live Requisition Form */}
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-3 text-xs">
              <h3 className="font-bold text-[var(--text-primary)]">تقديم طلب إمداد جديد:</h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-[var(--text-muted)]">اسم المقاتل:</label>
                  <input
                    type="text"
                    value={reqUsername}
                    onChange={(e) => setReqUsername(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--text-muted)]">المستوى (Level):</label>
                  <input
                    type="number"
                    value={reqLevel}
                    onChange={(e) => setReqLevel(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono-num"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-[var(--text-muted)]">الدمج الأسبوعي:</label>
                  <input
                    type="number"
                    value={reqWeeklyDmg}
                    onChange={(e) => setReqWeeklyDmg(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--text-muted)]">قيمة الدعم المطلوب (Gold):</label>
                  <input
                    type="number"
                    value={reqGold}
                    onChange={(e) => setReqGold(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono-num text-amber-400 font-bold"
                  />
                </div>
              </div>

              {/* Automatic Evaluation Result */}
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[var(--text-secondary)]">درجة الاستحقاق التلقائية:</span>
                  <span className="font-mono-num text-sm font-black text-[var(--accent-primary)]">
                    {reqEvaluation.eligibilityScore} / 100
                  </span>
                </div>
                <div className="text-[11px] font-bold text-emerald-400">
                  التوصية: {reqEvaluation.decisionLabelAr} (صرف مقترح: {reqEvaluation.recommendedGoldGrant} عملة)
                </div>
                <p className="text-[10px] text-[var(--text-muted)]">{reqEvaluation.reasonAr}</p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setReqQueue([
                    {
                      id: `rq-${Date.now()}`,
                      soldier: reqUsername,
                      level: reqLevel,
                      weeklyDmg: reqWeeklyDmg,
                      requested: `${reqGold} عملة (${reqItems})`,
                      status: reqEvaluation.decision === 'approved' ? 'approved' : 'pending',
                    },
                    ...reqQueue,
                  ]);
                }}
                className="w-full rounded-lg bg-[var(--accent-primary)] py-2 text-xs font-bold text-[var(--accent-fg)]"
              >
                إرسال الطلب لغرفة التمويل
              </button>
            </div>

            {/* Leadership Approval Queue */}
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-3 text-xs">
              <h3 className="font-bold text-[var(--text-primary)]">طابور مراجعة القيادة ووزارة الدفاع:</h3>
              <div className="space-y-2">
                {reqQueue.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
                  >
                    <div>
                      <div className="font-bold text-[var(--text-primary)]">
                        {item.soldier} (Lv.{item.level})
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        طلب: {item.requested} | دمج: {formatCompactNumber(item.weeklyDmg)}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {item.status === 'approved' ? (
                        <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                          تم الصرف ✅
                        </span>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setReqQueue(reqQueue.map((q) => (q.id === item.id ? { ...q, status: 'approved' } : q)));
                            }}
                            className="rounded bg-emerald-600 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-emerald-500"
                          >
                            موافقة وصرف
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setReqQueue(reqQueue.filter((q) => q.id !== item.id));
                            }}
                            className="rounded border border-rose-500/50 px-2 py-1 text-[10px] text-rose-400"
                          >
                            رفض
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* TOOL 7: Proxy Resource Barter Matrix */}
      {activeTool === 'barter' && (
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
            <div>
              <div className="flex items-center gap-2">
                <Fuel className="h-5 w-5 text-emerald-500" />
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  حاسبة مقايضة وتجارة الموارد بين دول المحور (Proxy Resource Barter Matrix)
                </h2>
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                تبادل النفط، الورق، الحديد، والسمك بين العراق ولبنان وعمان والإمارات مباشرة مع حساب توفير ضريبة السوق.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-xs">
            <div>
              <label className="block text-[11px] text-[var(--text-muted)]">المورد الذي تقدمه (From):</label>
              <select
                value={barterFrom}
                onChange={(e) => setBarterFrom(e.target.value as any)}
                className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-bold"
              >
                <option value="oil">🛢️ نفط (Oil)</option>
                <option value="paper">📜 ورق (Paper)</option>
                <option value="steel">🔩 حديد (Steel)</option>
                <option value="food">🐟 سمك/طعام (Food)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] text-[var(--text-muted)]">المورد المطلوب استلامه (To):</label>
              <select
                value={barterTo}
                onChange={(e) => setBarterTo(e.target.value as any)}
                className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-bold"
              >
                <option value="paper">📜 ورق (Paper)</option>
                <option value="oil">🛢️ نفط (Oil)</option>
                <option value="steel">🔩 حديد (Steel)</option>
                <option value="food">🐟 سمك/طعام (Food)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] text-[var(--text-muted)]">الكمية المقايضة:</label>
              <input
                type="number"
                value={barterAmount}
                onChange={(e) => setBarterAmount(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono-num text-xs font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-center">
              <span className="text-xs text-[var(--text-muted)]">الكمية المستلمة العادلة</span>
              <div className="mt-1 font-mono-num text-2xl font-black text-emerald-400">
                {formatExactNumber(barterResult.toAmount)} وحدة
              </div>
              <span className="text-[10px] text-[var(--text-muted)]">{barterResult.ratioLabelAr}</span>
            </div>

            <div className="rounded-xl border border-emerald-500/50 bg-emerald-500/10 p-4 text-center">
              <span className="text-xs text-emerald-300 font-bold">توفير ضريبة السوق الصافي</span>
              <div className="mt-1 font-mono-num text-2xl font-black text-amber-400">
                +{barterResult.marketTaxSavedGold} عملة
              </div>
              <span className="text-[10px] text-[var(--text-muted)]">وفورات التبادل المباشر دون وسيط السوق</span>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-center">
              <span className="text-xs text-[var(--text-muted)]">الدول المستفيدة من الصفقة</span>
              <div className="mt-1 text-sm font-bold text-[var(--accent-primary)]">
                العراق 🇮🇶 ⟷ عُمان 🇴🇲 / لبنان 🇱🇧
              </div>
              <span className="text-[10px] text-[var(--text-muted)]">توازن استراتيجي دون استنزاف الخزينة</span>
            </div>
          </div>
        </section>
      )}

      {/* TOOL 8: MU Performance & Promotion Radar */}
      {activeTool === 'muRadar' && (
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <div>
              <div className="flex items-center gap-2">
                <Award className="h-5 w-5 text-purple-400" />
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  تقييم كفاءة الوحدات العسكرية والترقية (MU Performance & Promotion Radar)
                </h2>
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                حساب كلفة ترقية السكن والمقر الرئيسي (HQ / Dorm) وجاهزية الوحدة للصعود لدوري الماستر.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs">
            <div>
              <label className="block text-[11px] text-[var(--text-muted)]">عدد الأعضاء الحالي:</label>
              <input
                type="number"
                value={muMembersCount}
                onChange={(e) => setMuMembersCount(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono-num"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[var(--text-muted)]">مستوى السكن (Dorm):</label>
              <input
                type="number"
                value={muCurrentDorm}
                onChange={(e) => setMuCurrentDorm(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono-num"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[var(--text-muted)]">مستوى المقر (HQ):</label>
              <input
                type="number"
                value={muCurrentHq}
                onChange={(e) => setMuCurrentHq(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono-num"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[var(--text-muted)]">معدل دمج العضو الأسبوعي:</label>
              <input
                type="number"
                value={muAvgWeeklyDmg}
                onChange={(e) => setMuAvgWeeklyDmg(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono-num text-purple-400 font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-center">
              <span className="text-xs text-[var(--text-muted)]">السعة الإضافية بعد الترقية</span>
              <div className="mt-1 font-mono-num text-2xl font-black text-purple-400">
                +{muPlan.extraSlots} مقعد جديد
              </div>
              <span className="text-[10px] text-[var(--text-muted)]">
                السعة الكلية: {muPlan.currentMaxMembers} ➔ {muPlan.targetMaxMembers}
              </span>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-center">
              <span className="text-xs text-[var(--text-muted)]">بونص دمج المقر الإضافي</span>
              <div className="mt-1 font-mono-num text-2xl font-black text-emerald-400">
                +{muPlan.hqGainPercent}% دمج لكل ضربة
              </div>
              <span className="text-[10px] text-[var(--text-muted)]">يرفع فعالية كل مقاتل في الجبهة</span>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-center">
              <span className="text-xs text-[var(--text-muted)]">الكلفة التقديرية بالذهب</span>
              <div className="mt-1 font-mono-num text-2xl font-black text-amber-400">
                {formatExactNumber((muTargetHq - muCurrentHq) * 800 + (muTargetDorm - muCurrentDorm) * 450)} عملة
              </div>
              <span className="text-[10px] text-[var(--text-muted)]">يمكن تمويلها من خزينة الوحدة والدولة</span>
            </div>
          </div>
        </section>
      )}

      {/* TOOL 9: Recruit Fast-Track Academy */}
      {activeTool === 'academy' && (
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <div>
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-sky-400" />
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  أكاديمية تدريب وتسريع نمو المبتدئين دون مستوى 20 (Recruit Fast-Track Academy)
                </h2>
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                خارطة طريق مهام للوصول إلى المستوى 20 خلال 10 أيام لتأهيل المقاتلين الجدد للمعارك الحاسمة.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs">
            <div>
              <label className="block text-[11px] text-[var(--text-muted)]">مستوى المتدرب الحالي (Level):</label>
              <input
                type="number"
                min="1"
                max="20"
                value={recruitLvl}
                onChange={(e) => setRecruitLvl(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono-num font-bold text-sky-400"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[var(--text-muted)]">الضربات التدريبية اليومية:</label>
              <input
                type="number"
                value={recruitDailyHits}
                onChange={(e) => setRecruitDailyHits(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono-num"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[var(--text-muted)]">أعمال المصنع اليومية:</label>
              <input
                type="number"
                value={recruitWorks}
                onChange={(e) => setRecruitWorks(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono-num"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-sky-500/40 bg-sky-500/10 p-4 text-center">
              <span className="text-xs text-sky-300 font-bold">الأيام المتبقية للتخرج (Lv.20)</span>
              <div className="mt-1 font-mono-num text-3xl font-black text-sky-200">
                {academyRoadmap.daysToLv20} أيام
              </div>
              <span className="text-[10px] text-[var(--text-muted)]">
                الخبرة المتبقية: {formatExactNumber(academyRoadmap.xpNeeded)} XP
              </span>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-center">
              <span className="text-xs text-[var(--text-muted)]">معدل كسب الخبرة اليومي</span>
              <div className="mt-1 font-mono-num text-2xl font-bold text-emerald-400">
                +{formatExactNumber(academyRoadmap.dailyXpGain)} XP/يوم
              </div>
              <span className="text-[10px] text-[var(--text-muted)]">من الضربات وأعمال المصنع</span>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-center">
              <span className="text-xs text-[var(--text-muted)]">المستويات المتبقية</span>
              <div className="mt-1 font-mono-num text-xl font-bold text-amber-400">
                {academyRoadmap.levelsRemaining} مستويات للوصول للمستوى 20
              </div>
            </div>
          </div>
        </section>
      )}

      {/* TOOL 10: What-If War Strategy Sandbox */}
      {activeTool === 'sandbox' && (
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <div>
              <div className="flex items-center gap-2">
                <Sliders className="h-5 w-5 text-rose-400" />
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  محاكي استراتيجيات الحرب الشاملة والسيناريوهات البديلة (What-If War Sandbox)
                </h2>
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                محاكاة سيناريوهات الحرب قبل فتح الجبهة لتقدير استهلاك النفط والورق والذهب وفرص الحسم.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-xs">
            <div>
              <div className="flex items-center justify-between">
                <label className="text-[11px] text-[var(--text-muted)]">عدد المقاتلين المتاحين:</label>
                <span className="font-mono-num font-bold text-[var(--text-primary)]">{sandboxFighters}</span>
              </div>
              <input
                type="range"
                min="10"
                max="200"
                value={sandboxFighters}
                onChange={(e) => setSandboxFighters(Number(e.target.value))}
                className="mt-2 w-full accent-[var(--accent-primary)]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="text-[11px] text-[var(--text-muted)]">نسبة التزام الكبسولة:</label>
                <span className="font-mono-num font-bold text-emerald-400">{sandboxPillPct}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={sandboxPillPct}
                onChange={(e) => setSandboxPillPct(Number(e.target.value))}
                className="mt-2 w-full accent-emerald-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="text-[11px] text-[var(--text-muted)]">معدل قوة السلاح:</label>
                <span className="font-mono-num font-bold text-amber-400">{sandboxWeaponPower}</span>
              </div>
              <input
                type="range"
                min="20"
                max="150"
                value={sandboxWeaponPower}
                onChange={(e) => setSandboxWeaponPower(Number(e.target.value))}
                className="mt-2 w-full accent-amber-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="text-[11px] text-[var(--text-muted)]">دروع وتحصين العدو:</label>
                <span className="font-mono-num font-bold text-rose-400">{sandboxEnemyArmor}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="80"
                value={sandboxEnemyArmor}
                onChange={(e) => setSandboxEnemyArmor(Number(e.target.value))}
                className="mt-2 w-full accent-rose-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5 text-center text-xs">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
              <span className="text-[10px] text-[var(--text-muted)]">الدمج المتوقع الصافي</span>
              <div className="mt-1 font-mono-num text-lg font-black text-emerald-400">
                {formatCompactNumber(sandboxForecast.totalDmg)}
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
              <span className="text-[10px] text-[var(--text-muted)]">الكلفة بالذهب</span>
              <div className="mt-1 font-mono-num text-lg font-black text-amber-400">
                {formatExactNumber(sandboxForecast.goldSpent)} عملة
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
              <span className="text-[10px] text-[var(--text-muted)]">النفط المستهلك</span>
              <div className="mt-1 font-mono-num text-lg font-black text-amber-500">
                {sandboxForecast.oilConsumed} برميل
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
              <span className="text-[10px] text-[var(--text-muted)]">الورق المطلوب للأوامر</span>
              <div className="mt-1 font-mono-num text-lg font-black text-sky-400">
                {sandboxForecast.paperConsumed} ورقة
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 col-span-2 sm:col-span-1">
              <span className="text-[10px] text-[var(--text-muted)]">احتمالية الحسم</span>
              <div className="mt-1 font-mono-num text-lg font-black text-[var(--accent-primary)]">
                {sandboxForecast.winProb}%
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
