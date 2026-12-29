import { GameItemIcon } from './WarEraIcons';
import { getRarityMeta } from '../lib/wareraAssets';

export function WarBlueprintSection() {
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
      phase: 'الأولوية P0 · مكتمل ومنفذ بالكامل',
      title: 'أتمتة ديسكورد وصياد المكافآت المفلتر',
      statusClass: 'text-emerald-700 dark:text-emerald-400',
      items: [
        'إرسال نداءات العمليات مباشرة عبر Discord Webhook مع عدادات تنازلية حية للكبسولة والديباف.',
        'صياد المكافآت المفلتر بالنطاق والحد الأدنى للمجمع وحالة الكبسولة.',
        'توسيع فحص الوحدات العسكرية ليغطي حتى 50 عضواً بدفعات tRPC Batch.',
      ],
    },
    {
      phase: 'الأولوية P1 · مكتمل ومنفذ بالكامل',
      title: 'سوق الأسعار الحية وجدوى التصنيع',
      statusClass: 'text-emerald-700 dark:text-emerald-400',
      items: [
        'سحب دفتر الأوامر الفعلي لقياس الفارق السعري (Spread) وعمق الشراء والبيع وتغير الجلسة.',
        'تبويب السوق والاقتصاد يربط الأسعار الحية مباشرةً بحاسبات المضاربة والشركات.',
        'حاسبة التصنيع مقابل الشراء وفتح الصناديق المربوطة بالأسعار الحقيقية.',
      ],
    },
    {
      phase: 'الأولوية P2 · مكتمل ومنفذ بالكامل',
      title: 'آلة الزمن والفحص العميق للوحدات',
      statusClass: 'text-emerald-700 dark:text-emerald-400',
      items: [
        'آلة الزمن لمتابعة تطور دمج العراق والتحالف والحروب ومقارنة 1 ضد 1 بين أي دولتين.',
        'فحص مباشر لأعضاء وحدات الدوري العراقي والإقليمي من جدول الدوري نفسه.',
        'أرشيف فواتير الحروب المنتهية وتكلفة الدمج الفعلية مقارنة بالغنيمة.',
      ],
    },
    {
      phase: 'الأولوية P3 · مكتمل ومنفذ بالكامل',
      title: 'العمل أوفلاين PWA وسجل الحكومة والأحزاب',
      statusClass: 'text-emerald-700 dark:text-emerald-400',
      items: [
        'تطبيق ويب تقدمي (PWA) قابل للتثبيت يعمل أوفلاين مع مؤشر حالة الاتصال.',
        'سجل الوزراء والضرائب وقوائم الأحزاب السياسية العراقية الحية والصحافة اليومية.',
        'بطاقة اللاعب الموحدة لمزامنة المحاكي وحاسبة البيلد والمستشار الذكي تلقائياً.',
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
