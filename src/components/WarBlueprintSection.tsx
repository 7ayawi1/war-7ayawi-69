export function WarBlueprintSection() {
  const apiPipelineSteps = [
    {
      step: '01. بروتوكول tRPC و Gateway',
      endpoint: 'WarEraProjects/TRPC + majimawrks/warera-fetch',
      purpose:
        'استدعاء إجراءات api2.warera.io/trpc بنمط مجمّع (Batching) مع تخزين مؤقت 90 ثانية وتوثيق wareraapi.readthedocs.io ومراقبة حالة الخادم عبر gateway.warerastats.io و warera.tools/tools/status.',
    },
    {
      step: '02. خريطة العراق وتحالف P.A.S.T.A.',
      endpoint: 'country.getAllCountries + alliance.getManyPaginated',
      purpose:
        'ربط العراق (683ddd2c24b5a2e114af15c3) بدول تحالف P.A.S.T.A. الـ 18 والـ 31 دولة حليفة وحساب الدمج اليومي والأسبوعي والتوتل ودمج المواطن الواحد.',
    },
    {
      step: '03. الجبهات، الوحدات، والكبسولات',
      endpoint: 'battle.getBattles + mu.getById + user.getUserSkills',
      purpose:
        'رصد الجبهات المفتوحة، فحص أعضاء الوحدات (مثل DiMeo) لقراءة buffsPercent (+60% مكبسل)، debuffsPercent (15.5س)، واستعداد الجوع/الطاقة وتصنيف حربي/ايكو/لوتر.',
    },
    {
      step: '04. المحاكي والذكاء التكتيكي',
      endpoint: 'combatSim.ts + wareraMath.ts + Gemini AI',
      purpose:
        'تطبيق معادلات warera.tools/sim و optiluz و toolagen لحساب نقاط المهارة المثلثية، حدود Soft-Cap للدرع والمراوغة، تكلفة كل 10K دمج، وترشيح Gemini AI.',
    },
  ];

  const roadmapPhases = [
    {
      phase: 'المرحلة 1 · مكتمل',
      title: 'النواة الوطنية ومراقبة التحالف',
      statusClass: 'text-emerald-700 dark:text-emerald-400',
      items: [
        'لوحة العراق وتحالف P.A.S.T.A. والحلفاء مع الفلترة حسب النطاق والترتيب.',
        'تحليل الكبسولات (Pills) والآثار السلبية والجاهزية وتوزيع الأنماط.',
        'تصنيفات الأسبوعي والتوتل وفاحص الوحدات العسكرية (MUs) والمواطنين.',
      ],
    },
    {
      phase: 'المرحلة 2 · مكتمل',
      title: 'محاكي السيت وحاسبة الذكاء',
      statusClass: 'text-emerald-700 dark:text-emerald-400',
      items: [
        'محاكي القتال والسيت الكامل (أسلحة، خوذة، دروع، قفازات، حذاء، ذخيرة، طعام، كبسولة).',
        'حاسبة البيلد الذكية + مقارنة البدائل والبيلد المخصص + حاسبة عائد الشركات ROI.',
        'مستشار Gemini AI التكتيكي وثيم عراقي كول مع دعم الوضع الليلي والنهاري.',
      ],
    },
    {
      phase: 'المرحلة 3 · التطوير القادم',
      title: 'استخبارات السوق والحظ والبطاقات',
      statusClass: 'text-amber-700 dark:text-amber-400',
      items: [
        'مؤشر تذبذب أسعار السوق والأرباح مستوحى من warerastats.io و spywarera و warera.tools/intel.',
        'محاكي فتح الصناديق واحتمالات الحظ والربح الصافي (مستوحى من war-era-luck و ocegik).',
        'أرشيف مقتنيات المجتمع وبطاقات اللعبة (tcg.warera.wiki و arcana.warera.wiki).',
      ],
    },
    {
      phase: 'المرحلة 4 · التوسع المتقدم',
      title: 'غرفة عمليات التحالف والتنبيهات',
      statusClass: 'text-sky-700 dark:text-sky-400',
      items: [
        'مراقبة حالة البوابة وزمن الاستجابة الحي (warera.tools/status + gateway.warerastats.io).',
        'جدولة تنبيهات انتهاء التأثير السلبي (15.5س) لتنسيق موجات Drop جماعية للوحدات.',
        'تصدير تقارير أسبوعية جاهزة لقادة العراق والتحالف بصيغ قابلة للمشاركة.',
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
        'وازن الخوذة (Crit Damage) مع سلاح عالي الحرجة (Rifle / Sniper / Tank / Jet) لتضخيم متوسط الضربة الحرج.',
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
    { role: 'مقاتل حربي خالص (Pure War)', attackCrit: '65%', survival: '25% (صحة + جوع + درع)', ecoLoot: '10% (غنائم أو شركات أساسية)', set: 'Sniper/Tank + ذخيرة متوسطة/ثقيلة + قفازات T4' },
    { role: 'صياد غنائم (Looter)', attackCrit: '35%', survival: '35% (طاقة + صحة + مراوغة)', ecoLoot: '30% (Loot Chance Lv.7-10)', set: 'Rifle + ذخيرة خفيفة + حذاء T4 + طعام اقتصادي' },
    { role: 'اقتصادي ممول (Eco Tycoon)', attackCrit: '10%', survival: '20% (طاقة للإنتاج)', ecoLoot: '70% (شركات + إدارة + إنتاج)', set: 'أدوات إنتاج T3-T5 + منطقة بمورد 30%' },
    { role: 'هجين تحالف (Alliance Hybrid)', attackCrit: '45%', survival: '20% (جوع للكبسولة)', ecoLoot: '35% (تغطية 3–4 شركات)', set: 'Rifle + قفازات T3 + ذخيرة خفيفة وقت الأوامر' },
  ];

  const ecosystemGroups = [
    {
      category: 'مراجع الـ API والبنية البرمجية',
      links: [
        { name: 'WarEraProjects / TRPC', url: 'https://github.com/WarEraProjects/TRPC', role: 'تعريف أنواع واستدعاءات tRPC الرسمية' },
        { name: 'majimawrks / warera-fetch', url: 'https://github.com/majimawrks/warera-fetch', role: 'نمط جلب وتجميع بيانات اللعبة بكفاءة' },
        { name: 'WarEra API ReadTheDocs', url: 'https://wareraapi.readthedocs.io/', role: 'توثيق المسارات والبيانات والأنظمة' },
        { name: 'majimawrks API Docs', url: 'https://majimawrks.github.io/warera-api-docs/', role: 'دليل المطورين السريع لنقاط النهاية' },
        { name: 'Gateway WarEraStats', url: 'https://gateway.warerastats.io/', role: 'بوابة تجميع وحالة تدفق الإحصاءات' },
        { name: 'WarEra Tools Status', url: 'https://warera.tools/tools/status', role: 'مراقبة توفر الخدمات وزمن الاستجابة' },
      ],
    },
    {
      category: 'محاكاة القتال، البناء، والاقتصاد',
      links: [
        { name: 'sim.warera.app / combat', url: 'https://sim.warera.app/combat', role: 'محاكي السيت والدروع والكبسولات المرجعي' },
        { name: 'warera.tools / sim', url: 'https://warera.tools/tools/sim', role: 'حاسبة الضرر والجولات وتكلفة الضربة' },
        { name: 'warera.tools / optiluz', url: 'https://warera.tools/tools/optiluz', role: 'تحسين توزيع نقاط المهارات' },
        { name: 'warera.tools / toolagen', url: 'https://warera.tools/tools/toolagen', role: 'توليد وتخطيط مسار الشركات والأدوات' },
        { name: 'war-era-luck', url: 'https://war-era-luck.vercel.app/', role: 'تحليل احتمالات الحظ والغنائم والصناديق' },
        { name: 'warera.tools / ocegik', url: 'https://warera.tools/tools/ocegik', role: 'أدوات حساب متقدمة للعتاد والعوائد' },
      ],
    },
    {
      category: 'الاستخبارات، الإحصاءات، والموسوعات',
      links: [
        { name: 'warerastats.io', url: 'https://warerastats.io/', role: 'إحصاءات شاملة للدول والتحالفات والحروب' },
        { name: 'spywarera.com', url: 'https://spywarera.com/', role: 'مراقبة اللاعبين والوحدات والتحركات' },
        { name: 'warera.tools / intel', url: 'https://warera.tools/tools/intel', role: 'استخبارات الجبهات والنشاط الميداني' },
        { name: 'warera-explorer', url: 'https://crommvardek.github.io/warera-explorer/', role: 'مستكشف الخرائط والمناطق والموارد' },
        { name: 'warera.unikhorne.dev', url: 'https://warera.unikhorne.dev/', role: 'أدوات تحليل ومتابعة بيانات اللاعبين' },
        { name: 'wareraplus.vercel.app', url: 'https://wareraplus.vercel.app/', role: 'لوحة إضافات ومتابعة يومية سريعة' },
        { name: 'arcana.warera.wiki', url: 'https://arcana.warera.wiki/', role: 'موسوعة آركانا للقواعد والمعادلات' },
        { name: 'toolbox.warera.wiki', url: 'https://toolbox.warera.wiki/', role: 'دليل الأدوات المساعدة والمجتمع' },
        { name: 'tcg.warera.wiki', url: 'https://tcg.warera.wiki/', role: 'أرشيف بطاقات ومقتنيات المجتمع' },
        { name: 'warera.de', url: 'https://warera.de/', role: 'بوابة إحصاءات ومجتمع WarEra' },
      ],
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-bold text-[var(--text-primary)]">
          المخطط المتكامل، خريطة تطور المشروع، ومنظومة WarEra (Blueprint & Roadmap)
        </h1>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          بنية استيراد البيانات عبر tRPC، مراحل تطور War 7ayawi القادمة، ودليل القتال والسيت المبني على أهم أدوات مجتمع WarEra.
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

      {/* 4. Optimal Skill & Equipment Ratios Matrix */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
        <h2 className="text-base font-bold text-[var(--text-primary)]">
          4. مصفوفة توزيع النسب والسيت الموصى به حسب الدور في التحالف
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
              <tr>
                <th className="py-2.5 px-3 font-medium">الدور القتالي / الاقتصادي</th>
                <th className="py-2.5 px-3 font-medium">نسبة الهجوم والحرجة</th>
                <th className="py-2.5 px-3 font-medium">نسبة البقاء والجوع</th>
                <th className="py-2.5 px-3 font-medium">نسبة الاقتصاد / الغنائم</th>
                <th className="py-2.5 px-3 font-medium">السيت والسلاح المقترح</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {ratioTable.map((row) => (
                <tr key={row.role}>
                  <td className="py-3 px-3 font-semibold text-[var(--text-primary)]">{row.role}</td>
                  <td className="py-3 px-3 font-mono-num text-[var(--accent-primary)]">{row.attackCrit}</td>
                  <td className="py-3 px-3 text-[var(--text-secondary)]">{row.survival}</td>
                  <td className="py-3 px-3 text-[var(--text-secondary)]">{row.ecoLoot}</td>
                  <td className="py-3 px-3 text-[var(--text-secondary)]">{row.set}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 5. Community Ecosystem & Reference Matrix */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-5">
        <div>
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            5. خريطة أدوات ومصادر مجتمع WarEra المعتمدة
          </h2>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            المستودعات والمحاكيات ومواقع الاستخبارات التي استلهمت منها خطط War 7ayawi وتطويره المستقبلي.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {ecosystemGroups.map((group) => (
            <div
              key={group.category}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-3"
            >
              <h3 className="text-xs font-bold text-[var(--accent-primary)] border-b border-[var(--border-subtle)] pb-2">
                {group.category}
              </h3>
              <ul className="space-y-2.5 text-xs">
                {group.links.map((item) => (
                  <li key={item.url} className="space-y-0.5">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono-num font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)] underline underline-offset-2"
                    >
                      {item.name}
                    </a>
                    <div className="text-[11px] text-[var(--text-muted)]">{item.role}</div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
