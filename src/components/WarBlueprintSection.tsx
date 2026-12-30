import { useMemo, useState } from 'react';
import type { OverviewPayload } from '../types/warera';
import { PriorityToolsOperationsHub } from './PriorityToolsOperationsHub';
import { GameItemIcon } from './WarEraIcons';
import { getRarityMeta } from '../lib/wareraAssets';

interface RefinedProposal {
  id: string;
  rank: string;
  priority: 'P0' | 'P1' | 'P2';
  priorityLabel: string;
  badgeClass: string;
  expectedPhase: string;
  category: string;
  title: string;
  objective: string;
  uiLook: string;
  fieldBenefit: string;
  techMechanism: string;
}

const REFINED_TOP_10_PROPOSALS: RefinedProposal[] = [
  {
    id: 'prop-02',
    rank: '02',
    priority: 'P0',
    priorityLabel: 'معتمد ومُنفّذ (لكل 1M)',
    badgeClass: 'border-emerald-500/40 bg-emerald-500/20 text-emerald-300',
    expectedPhase: 'جاهز الآن',
    category: 'القتال والتمويل',
    title: 'صياد العقود والباونتي الذكي (لكل مليون دمج · 1M)',
    objective: 'مقارنة عقود الجبهات المفتوحة مع تكلفتك وحد الخسارة المقبول لكل 1,000,000 دمج (بدلاً من 1K) لضمان ربحية كل عقد.',
    uiLook: 'قائمة فورية تحسب الصافي ونقطة التعادل لكل 1M وقرار واضح (مقبول / أوقف الضرب).',
    fieldBenefit: 'منع المقاتلين من الضرب في عقود خاسرة مالياً وحساب الأرقام بالمليون كما يتداولها اللاعبون فعلياً.',
    techMechanism: 'دالة calculateBountyContract لكل مليون دمج (1M) مربوطة مباشرةً بالجبهات الحية في الواجهة.',
  },
  {
    id: 'prop-04',
    rank: '04',
    priority: 'P1',
    priorityLabel: 'معتمد ومُنفّذ',
    badgeClass: 'border-emerald-500/40 bg-emerald-500/20 text-emerald-300',
    expectedPhase: 'جاهز الآن',
    category: 'المجتمع والديسكورد',
    title: 'تصدير كروت اللاعبين والمبارزات (PNG) وإرسال Discord Webhook الحقيقي',
    objective: 'توليد صور PNG جاهزة للمشاركة من بطاقة اللاعب ومن حلبة 1vs1 مع إرسال فعلي إلى قناة Discord.',
    uiLook: 'أزرار تحميل PNG وإرسال مباشر إلى Discord داخل نافذة اللاعب وحلبة المبارزة ومركز الأدوات.',
    fieldBenefit: 'تشجيع التنافس ومشاركة الإنجازات والألقاب بضغطة زر بدون لقطات شاشة يدوية.',
    techMechanism: 'Canvas 2D لتوليد PNG محلياً في المتصفح + مسار /api/warera/discord-notify الفعلي.',
  },
  {
    id: 'prop-05',
    rank: '05',
    priority: 'P1',
    priorityLabel: 'معتمد ومُنفّذ',
    badgeClass: 'border-emerald-500/40 bg-emerald-500/20 text-emerald-300',
    expectedPhase: 'جاهز الآن',
    category: 'البيانات والأرشيف التاريخي',
    title: 'الأرشيف اليومي وسجلات النمو الحقيقية 7 / 30 / 90 يوماً',
    objective: 'حفظ لقطات يومية فعلية للعراق والتحالف في Firestore ورسم منحنى النمو الحقيقي بدون أرقام وهمية.',
    uiLook: 'أزرار 7 / 30 / 90 يوماً مع مؤشر النمو المئوي الفعلي وزر حفظ لقطة اليوم.',
    fieldBenefit: 'رصد التقدم الحقيقي عبر الزمن ومعرفة صعود أو هبوط الدمج والثروة بدقة.',
    techMechanism: 'مجموعة history_snapshots في Firestore مع استرجاع وحفظ فوري.',
  },
];

export function WarBlueprintSection({ overview }: { overview?: OverviewPayload } = {}) {
  const [selectedPriority, setSelectedPriority] = useState<'all' | 'P0' | 'P1' | 'P2'>('all');

  const filteredProposals = useMemo(() => {
    if (selectedPriority === 'all') return REFINED_TOP_10_PROPOSALS;
    return REFINED_TOP_10_PROPOSALS.filter((p) => p.priority === selectedPriority);
  }, [selectedPriority]);
  const apiPipelineSteps = [
    {
      step: '01. حل حد الطلبات (tRPC Batch 25/1)',
      endpoint: 'api2.warera.io/trpc?batch=1 (100 req/60s)',
      purpose:
        'تجميع 25 فحص حساب في طلب HTTP واحد بدلاً من 50 طلباً متفرقاً، ما يرفع القدرة الفعلية إلى مئات الحسابات في الدقيقة دون حظر HTTP 429.',
    },
    {
      step: '02. خريطة العراق وتحالف P.A.S.T.A.',
      endpoint: 'country.getAllCountries + alliance.getManyPaginated',
      purpose:
        'ربط العراق بدول تحالف P.A.S.T.A. الـ 18 والـ 31 دولة حليفة مع الموارد الاستراتيجية ومقارنة الجيران والمئينيات.',
    },
    {
      step: '03. المسح المستمر للحربيين والايكو',
      endpoint: '/api/warera/coalition-roles (كل 16 ثانية)',
      purpose:
        'مسح متدرج بالخلفية يعزل أقل من Lv.20 ويحدّث أعداد الحربيين والايكو واللوتر والهجين لكل دولة في التحالف باستمرار.',
    },
    {
      step: '04. تكامل الأقسام المتخصصة والذكاء',
      endpoint: 'الاقتصاد + السياسة + المحاكي + Gemini AI',
      purpose:
        'توزيع جميع الحاسبات الحربية والاقتصادية داخل تبويباتها المباشرة مع السوق الحي ودعم أوفلاين PWA والمستشار التكتيكي.',
    },
  ];

  const roadmapPhases = [
    {
      phase: 'P0 · أولوية قصوى (الإطلاق غداً)',
      title: 'استقرار الخادم السحابي وقاعدة البيانات والبحث',
      statusClass: 'text-emerald-400',
      items: [
        'الشكل: شريط تبويبات علوي أفقي + بحث سريع موحّد في الهيدر مع عداد البحث المحفوظ.',
        'الفائدة: وصول فوري من الهاتف والحاسوب لأي لاعب أو وحدة مع حفظ سجل البحث سحابياً في Firestore.',
        'الشكل: لوحة إدارة الرولات وكود الصلاحية لإضافة وحذف رولات ديناميكية (بما فيها الثروة وخامل Lv.24+ أقل من 10M).',
      ],
    },
    {
      phase: 'P1 · أولوية عالية (قبل الافتتاح بساعات)',
      title: 'البروكسي الإقليمي والمبارزات والصور الكاملة',
      statusClass: 'text-cyan-400',
      items: [
        'الشكل: تبويب لبنان · عمان · الإمارات ببطاقات الحاكمين وصورهم الحقيقية وموارد النفط والورق.',
        'الفائدة: رؤية لحظية لمن يسيطر على كل دولة، رانكها، أعضائها، ووحداتها القتالية القابلة للفتح.',
        'الشكل: حلبة 1vs1 + صور اللاعبين والحكومة والوحدات والمعدات في جميع الجداول والبطاقات.',
      ],
    },
    {
      phase: 'P2 · أولوية متوسطة (بعد الإطلاق 48 ساعة)',
      title: 'أتمتة السجلات التاريخية 7 / 30 / 90 يوماً',
      statusClass: 'text-amber-400',
      items: [
        'الشكل: رسوم بيانية يومية تلقائية تحفظ لقطات الدمج والثروة عبر Cron يومي في Firestore.',
        'الفائدة: استبدال التقديرات الحالية بفروقات تاريخية حقيقية 100% بعد أول 7 أيام من الإطلاق.',
        'الشكل: تنبيهات تلقائية عند نزول سعر عتاد ملحمي أو تجاوز حد الخسارة لكل 1000 دمج.',
      ],
    },
    {
      phase: 'P3 · تطوير مستمر (الأسبوع القادم)',
      title: 'دوري العقود والباونتي الذكي والعمل الجماعي',
      statusClass: 'text-purple-400',
      items: [
        'الشكل: غرفة تنسيق أوامر الهجوم (Drops) بربط مباشر مع بوت ديسكورد وتوقيت الكبسولات.',
        'الفائدة: مضاعفة عائد الباونتي وتفادي الخسائر عبر ربط حد الخسارة لكل 1K مع الجبهات الحية.',
        'الشكل: ملفات مقارنة محفوظة للوحدات العراقية (United Iraqi Force · DiMeo · storm division).',
      ],
    },
  ];

  const warGuidePhases = [
    {
      title: 'أولاً: بروتوكول الكبسولة الذهبية (Pills 8h + 15.5h)',
      bullets: [
        'الكبسولة تعطي +60% هجوم لمدة 8 ساعات، يليها تأثير سلبي (Debuff) لمدة 15.5 ساعة وتستهلك من شريط الجوع.',
        'لا تكبسل إلا إذا كان لديك طعام كافٍ (ستيك أو سمك مطبوخ) وذخيرة متناسبة مع سلاحك، وكانت الجبهة حاسمة بأمر الدولة أو الـ MU (+10% لكل منهما).',
        'راقب مؤشر "مستعد يكبسل" في غرفة القيادة لتنسيق هجمة جماعية (Drop) مع أعضاء وحدتك في نفس الساعة.',
      ],
    },
    {
      title: 'ثانياً: نسب السيت المثالية (الأسلحة والدروع)',
      bullets: [
        'الهدف الأول في كل سيت حربي: الوصول إلى دقة 100% (Precision) عبر دمج المهارة مع القفازات (Gloves)، لأن أي ضربة مخطئة تفقد نصف ضررها.',
        'وازن الخوذة (Crit Damage) مع سلاح عالي الحرجة (بندقية / قناص / دبابة / طائرة) لتضخيم متوسط الضربة الحرج.',
        'لا تكدّس درع الصدر والبنطال فوق 50% فقط؛ بسبب الـ Soft-Cap في WarEra، يصبح دمج الدرع مع حذاء المراوغة (Boots / Dodge) أوفر في تقليل خسارة الصحة والعتاد.',
      ],
    },
    {
      title: 'ثالثاً: خطة النمو (Eco ← Hybrid ← War / Looter)',
      bullets: [
        'المستويات 1–20: ركز على الشركات (Companies) والإدارة (Management) والإنتاجية لتأسيس دخل يومي يغطي أسعار الطعام والذخيرة.',
        'المستويات 21–40: انتقل للبناء الهجين أو الحربي عبر ميزة إعادة توزيع المهارات المجانية (Free Reset) عند إعلان الحروب الكبرى.',
        'بناء اللوتر (Looter): ارفع Loot Chance مع الصحة والطاقة لزيادة عدد الضربات اليومية، حيث ترتبط الصناديق بعدد الهجمات وإجمالي الضرر.',
      ],
    },
  ];

  const ratioTable = [
    {
      role: 'مقاتل حربي خالص (Pure War)',
      weaponCode: 'sniper' as const,
      tier: 4,
      attackCrit: '65%',
      survival: '25% (صحة + جوع + درع)',
      ecoLoot: '10% (غنائم أو شركات أساسية)',
      set: 'قناص/دبابة + ذخيرة متوسطة/ثقيلة + قفازات ملحمي',
    },
    {
      role: 'صياد غنائم (Looter)',
      weaponCode: 'rifle' as const,
      tier: 3,
      attackCrit: '35%',
      survival: '35% (طاقة + صحة + مراوغة)',
      ecoLoot: '30% (فرصة غنائم Lv.7-10)',
      set: 'بندقية + ذخيرة خفيفة + حذاء ملحمي + خبز اقتصادي',
    },
    {
      role: 'اقتصادي ممول (Eco Tycoon)',
      weaponCode: 'gun' as const,
      tier: 2,
      attackCrit: '10%',
      survival: '20% (طاقة للإنتاج)',
      ecoLoot: '70% (شركات + إدارة + إنتاج)',
      set: 'تركيز أدوات الإنتاج النادرة والأسطورية + مورد 30%',
    },
    {
      role: 'هجين تحالف (Alliance Hybrid)',
      weaponCode: 'rifle' as const,
      tier: 3,
      attackCrit: '45%',
      survival: '20% (جوع للكبسولة)',
      ecoLoot: '35% (تغطية 3–4 شركات)',
      set: 'بندقية نادر + قفازات نادر + ذخيرة خفيفة وقت الأوامر',
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-bold text-[var(--text-primary)]">
          المخطط المتكامل، خريطة تطور المشروع، ودليل تنفيذ الحروب
        </h1>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          بنية استيراد البيانات المباشرة، مراحل تطور War 7ayawi، ودليل القتال والسيت والمفتاح المعتمد للأسلحة والدروع.
        </p>
      </div>

      {/* 1. Data Pipeline Blueprint */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
        <h2 className="text-base font-bold text-[var(--text-primary)]">
          1. مخطط استيراد البيانات وبنية المراقبة المباشرة
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {apiPipelineSteps.map((item) => (
            <div
              key={item.step}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-2"
            >
              <div className="text-xs font-bold text-[var(--accent-primary)]">{item.step}</div>
              <div className="font-mono-num text-[11px] text-[var(--text-muted)] break-all">
                {item.endpoint}
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{item.purpose}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 2. Project Evolution Roadmap */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
        <h2 className="text-base font-bold text-[var(--text-primary)]">
          2. خريطة تطور مشروع War 7ayawi (Project Roadmap)
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {roadmapPhases.map((stage) => (
            <div
              key={stage.title}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-2.5"
            >
              <div className={`text-xs font-bold ${stage.statusClass}`}>{stage.phase}</div>
              <h3 className="text-sm font-bold text-[var(--text-primary)]">{stage.title}</h3>
              <ul className="space-y-1.5 text-xs text-[var(--text-secondary)] list-disc pr-4 leading-relaxed">
                {stage.items.map((pt) => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* 2.1 Refined Top 10 Development Proposals (خطة التطوير المستقبلية المنقحة) */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-[var(--text-primary)]">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent-primary)] text-xs font-black text-[var(--accent-fg)]">
                10
              </span>
              خطة التطوير المستقبلية: أفضل 10 اقتراحات منقحة ومطورة حسب الأولوية
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              تنقيح شامل لأقوى 10 أفكار تطويرية مصنفة حسب الأولوية القصوى (P0 و P1 و P2) مع توضيح الهدف، الشكل، الفائدة، وآلية العمل.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1 text-xs">
            {(
              [
                { id: 'all', label: 'المعتمدة والمُنفذة (3)' },
                { id: 'P0', label: 'الباونتي لكل 1M (1)' },
                { id: 'P1', label: 'Discord والأرشيف (2)' },
              ] as const
            ).map((filter) => (
              <button
                key={filter.id}
                type="button"
                onClick={() => setSelectedPriority(filter.id)}
                className={`rounded-lg px-3 py-1.5 font-bold transition-all whitespace-nowrap ${
                  selectedPriority === filter.id
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-fg)] shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        {/* Live Approved Tools Hub (#2 per 1M, #4 Real Discord, #5 Real Firestore Snapshots) */}
        <PriorityToolsOperationsHub overview={overview} />

        {/* Approved Proposals Summary Grid */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {filteredProposals.map((item) => (
            <div
              key={item.id}
              className={`rounded-xl border p-5 space-y-3.5 transition-all ${
                item.priority === 'P0'
                  ? 'border-emerald-500/40 bg-emerald-500/5'
                  : item.priority === 'P1'
                    ? 'border-cyan-500/40 bg-cyan-500/5'
                    : 'border-amber-500/40 bg-amber-500/5'
              }`}
            >
              <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)]/70 pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--bg-elevated)] font-mono-num text-xs font-extrabold text-[var(--accent-primary)]">
                    #{item.rank}
                  </span>
                  <span className="text-xs font-bold text-[var(--text-primary)]">{item.category}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-md border px-2 py-0.5 text-[10px] font-extrabold ${item.badgeClass}`}
                  >
                    {item.priorityLabel}
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)] font-mono-num">
                    {item.expectedPhase}
                  </span>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-extrabold text-[var(--text-primary)] leading-snug">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs text-[var(--text-secondary)] leading-relaxed">
                  <strong className="text-[var(--accent-primary)]">🎯 الهدف: </strong>
                  {item.objective}
                </p>
              </div>

              <div className="space-y-2 rounded-lg bg-[var(--bg-surface)]/80 p-3 text-xs leading-relaxed border border-[var(--border-subtle)]/60">
                <div>
                  <span className="font-bold text-[var(--text-primary)]">🖥️ الشكل في الواجهة (UI/UX): </span>
                  <span className="text-[var(--text-secondary)]">{item.uiLook}</span>
                </div>
                <div>
                  <span className="font-bold text-emerald-400">⚔️ الفائدة الميدانية: </span>
                  <span className="text-[var(--text-secondary)]">{item.fieldBenefit}</span>
                </div>
                <div>
                  <span className="font-bold text-sky-400">⚙️ آلية العمل والـ API: </span>
                  <span className="text-[var(--text-secondary)]">{item.techMechanism}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. War Execution & Field Guide */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {warGuidePhases.map((phase) => (
          <div
            key={phase.title}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-3"
          >
            <h2 className="text-sm font-bold text-[var(--accent-primary)]">{phase.title}</h2>
            <ul className="space-y-2.5 text-xs text-[var(--text-secondary)] leading-relaxed list-disc pr-4">
              {phase.bullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      {/* 4. Optimal Skill & Equipment Ratios Matrix with Game Icons */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
        <h2 className="text-base font-bold text-[var(--text-primary)]">
          4. مصفوفة توزيع النسب والسيت الموصى به حسب الدور في التحالف
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
              <tr>
                <th className="py-2.5 px-3 font-medium">الدور القتالي / الاقتصادي</th>
                <th className="py-2.5 px-3 font-medium">مفتاح السلاح</th>
                <th className="py-2.5 px-3 font-medium">نسبة الهجوم والحرجة</th>
                <th className="py-2.5 px-3 font-medium">نسبة البقاء والجوع</th>
                <th className="py-2.5 px-3 font-medium">نسبة الاقتصاد / الغنائم</th>
                <th className="py-2.5 px-3 font-medium">السيت والسلاح المقترح</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {ratioTable.map((row) => {
                const rarity = getRarityMeta(row.tier);
                return (
                  <tr key={row.role}>
                    <td className="py-3 px-3 font-semibold text-[var(--text-primary)]">{row.role}</td>
                    <td className="py-3 px-3">
                      <GameItemIcon
                        code={row.weaponCode}
                        tier={row.tier}
                        alt={row.role}
                        size="sm"
                        showRarityLabel
                      />
                    </td>
                    <td className={`py-3 px-3 font-mono-num font-semibold ${rarity.textClass}`}>
                      {row.attackCrit}
                    </td>
                    <td className="py-3 px-3 text-[var(--text-secondary)]">{row.survival}</td>
                    <td className="py-3 px-3 text-[var(--text-secondary)]">{row.ecoLoot}</td>
                    <td className="py-3 px-3 text-[var(--text-secondary)]">{row.set}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
