import { BarChart3, Briefcase, Gem, RefreshCw, TrendingDown, TrendingUp } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  calculateCaseLuckAndEv,
  calculateCompanyEconomics,
  calculateCraftVsBuy,
  calculateMarketSpread,
} from '../lib/communityToolsMath';
import { formatCompactNumber, formatExactNumber, formatTimeArabic } from '../lib/formatters';
import type { MarketIntelligencePayload, MarketOrderbookItem, OverviewPayload } from '../types/warera';
import { GameItemIcon } from './WarEraIcons';

interface EconomyMarketSectionProps {
  overview: OverviewPayload;
}

const inputCls =
  'w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono-num text-sm text-[var(--text-primary)]';
const cardCls =
  'rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4';

export function EconomyMarketSection({ overview }: EconomyMarketSectionProps) {
  const [market, setMarket] = useState<MarketIntelligencePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [catFilter, setCatFilter] = useState<'all' | MarketOrderbookItem['category']>('all');

  // Market Spread & Arbitrage
  const [selectedItemCode, setSelectedItemCode] = useState<string>('heavyAmmo');
  const [highestBuy, setHighestBuy] = useState(3.15);
  const [lowestSell, setLowestSell] = useState(3.22);
  const [mktTax, setMktTax] = useState(overview.iraq.marketTax || 5);
  const [bulkQty, setBulkQty] = useState(500);

  // Craft vs Buy (Live-linked!)
  const [rawCost, setRawCost] = useState(1.2);
  const [laborCost, setLaborCost] = useState(0.5);
  const [itemMarketPrice, setItemMarketPrice] = useState(3.17);

  // Case EV & Luck (Live-linked!)
  const [casesOpened, setCasesOpened] = useState(50);
  const [rareDrops, setRareDrops] = useState(7);
  const [officialRarePct, setOfficialRarePct] = useState(12);
  const [rareVal, setRareVal] = useState(95);
  const [commonVal, setCommonVal] = useState(7);
  const [casePrice, setCasePrice] = useState(26.9);

  // Company Economics & Hammer ROI
  const [resourceCode, setResourceCode] = useState<'iron' | 'steel' | 'oil' | 'wood' | 'grain' | 'fish'>('steel');
  const [companiesOwned, setCompaniesOwned] = useState(3);
  const [workersPerComp, setWorkersPerComp] = useState(2);
  const [outputPerWorker, setOutputPerWorker] = useState(12);
  const [depositPct, setDepositPct] = useState(30);
  const [sellPrice, setSellPrice] = useState(1.99);
  const [wagePerWorker, setWagePerWorker] = useState(14);
  const [hammerLvl, setHammerLvl] = useState(2);

  const loadMarket = useCallback(async (force = false) => {
    if (force) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const res = await fetch(force ? '/api/warera/market?refresh=1' : '/api/warera/market');
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
      const payload = json as MarketIntelligencePayload;
      setMarket(payload);
      setMktTax(payload.marketTaxPct);

      // Sync calculators cleanly with live prices on initial load or forced sync
      const firstAmmo = payload.items.find((i) => i.itemCode === 'heavyAmmo') ?? payload.items[0];
      if (firstAmmo) {
        setHighestBuy(firstAmmo.highestBuy);
        setLowestSell(firstAmmo.lowestSell);
        setItemMarketPrice(firstAmmo.livePrice);
      }
      if (payload.prices.case2) setCasePrice(Number(payload.prices.case2.toFixed(2)));
      if (payload.prices.steel) setSellPrice(Number(payload.prices.steel.toFixed(3)));
      if (payload.prices.iron && payload.prices.coal) {
        setRawCost(Number((payload.prices.iron * 2).toFixed(2)));
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadMarket(false);
  }, [loadMarket]);

  function applyMarketItemToCalculators(item: MarketOrderbookItem) {
    setSelectedItemCode(item.itemCode);
    setHighestBuy(item.highestBuy);
    setLowestSell(item.lowestSell);
    if (item.category === 'case') {
      // الصناديق لا تُصنع داخل اللعبة — تُربط بحاسبة فتح الصناديق فقط
      setCasePrice(item.livePrice);
    } else {
      setItemMarketPrice(item.livePrice);
    }
    if (['iron', 'steel', 'oil', 'wood', 'grain', 'fish'].includes(item.itemCode)) {
      setResourceCode(item.itemCode as typeof resourceCode);
      setSellPrice(item.livePrice);
    }
  }

  function applyResourceIcon(code: typeof resourceCode) {
    setResourceCode(code);
    const liveP = market?.prices?.[code];
    if (typeof liveP === 'number' && liveP > 0) {
      setSellPrice(Number(liveP.toFixed(3)));
    }
  }

  const visibleItems = useMemo(() => {
    if (!market) return [];
    if (catFilter === 'all') return market.items;
    return market.items.filter((i) => i.category === catFilter);
  }, [market, catFilter]);

  const selectedMarketItem = market?.items.find((i) => i.itemCode === selectedItemCode);

  const spread = useMemo(
    () => calculateMarketSpread(highestBuy, lowestSell, mktTax, bulkQty),
    [highestBuy, lowestSell, mktTax, bulkQty]
  );
  const craftDecision = useMemo(
    () => calculateCraftVsBuy(rawCost, laborCost, itemMarketPrice, mktTax),
    [rawCost, laborCost, itemMarketPrice, mktTax]
  );
  const luckEv = useMemo(
    () => calculateCaseLuckAndEv(casesOpened, rareDrops, officialRarePct, rareVal, commonVal, casePrice),
    [casesOpened, rareDrops, officialRarePct, rareVal, commonVal, casePrice]
  );
  const companyEco = useMemo(
    () =>
      calculateCompanyEconomics({
        companiesOwned,
        workersPerCompany: workersPerComp,
        baseOutputPerWorker: outputPerWorker,
        depositBonusPct: depositPct,
        unitSellPrice: sellPrice,
        wagePerWorker,
        marketTaxPct: mktTax,
        hammerUpgradeLevel: hammerLvl,
      }),
    [companiesOwned, workersPerComp, outputPerWorker, depositPct, sellPrice, wagePerWorker, mktTax, hammerLvl]
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-[var(--text-primary)]">
              السوق الحي، دفتر الأوامر، الاقتصاد والتصنيع
            </h1>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              أسعار WarEra المباشرة (<span className="font-mono-num">itemTrading + tradingOrder</span>) مع الفارق السعري (Spread)، ربحية الشركات، وحاسبة التصنيع والصناديق.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {market && (
              <span className="font-mono-num text-xs text-[var(--text-muted)]">
                آخر تحديث: {formatTimeArabic(market.fetchedAt)} · ضريبة سوق العراق: {market.marketTaxPct}%
              </span>
            )}
            <button
              type="button"
              onClick={() => void loadMarket(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-bold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60 whitespace-nowrap"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>تحديث أسعار السوق</span>
            </button>
          </div>
        </div>
      </section>

      {/* Live Orderbook & Spread Table (P1) */}
      <section className={cardCls}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-[var(--accent-primary)]" />
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                دفتر الأوامر الحي والفارق السعري (Orderbook Spread &amp; Price Delta)
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                اضغط على أي سلعة لتعبئة حاسبات المضاربة والتصنيع تلقائياً بأسعارها الحقيقية الآن.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1 text-xs">
            {([
              { id: 'all', label: 'الكل' },
              { id: 'combat', label: 'ذخيرة' },
              { id: 'food', label: 'طعام' },
              { id: 'pill', label: 'كبسولات' },
              { id: 'case', label: 'صناديق' },
              { id: 'resource', label: 'موارد' },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCatFilter(tab.id)}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors whitespace-nowrap ${
                  catFilter === tab.id
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-fg)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {loading && !market ? (
          <div className="py-10 text-center text-sm text-[var(--text-muted)]">جارٍ سحب أسعار السوق ودفتر الأوامر...</div>
        ) : error && !market ? (
          <div className="py-8 text-center text-sm text-rose-600 dark:text-rose-400">{error}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                <tr>
                  <th className="py-2.5 px-3 font-medium">السلعة</th>
                  <th className="py-2.5 px-3 font-medium">متوسط السوق</th>
                  <th className="py-2.5 px-3 font-medium">أعلى شراء (Bid)</th>
                  <th className="py-2.5 px-3 font-medium">أقل بيع (Ask)</th>
                  <th className="py-2.5 px-3 font-medium">الفارق (Spread)</th>
                  <th className="py-2.5 px-3 font-medium">عمق الأوامر</th>
                  <th className="py-2.5 px-3 font-medium">تغيّر الجلسة</th>
                  <th className="py-2.5 px-3 font-medium">استخدام</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {visibleItems.map((item) => {
                  const isSelected = item.itemCode === selectedItemCode;
                  return (
                    <tr
                      key={item.itemCode}
                      className={isSelected ? 'bg-[var(--accent-soft)]/50' : 'hover:bg-[var(--bg-elevated)]'}
                    >
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
                          <GameItemIcon code={item.itemCode as any} alt={item.labelAr} size="sm" />
                          <span>{item.labelAr}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-mono-num font-bold text-[var(--text-primary)]">
                        {item.livePrice}
                      </td>
                      <td className="py-2.5 px-3 font-mono-num text-emerald-700 dark:text-emerald-400">
                        {item.highestBuy}
                      </td>
                      <td className="py-2.5 px-3 font-mono-num text-amber-700 dark:text-amber-400">
                        {item.lowestSell}
                      </td>
                      <td className="py-2.5 px-3 font-mono-num">
                        {item.spread} ({item.spreadPct}%)
                      </td>
                      <td className="py-2.5 px-3 font-mono-num text-[var(--text-secondary)]">
                        شراء {formatCompactNumber(item.buyDepthQty)} / بيع {formatCompactNumber(item.sellDepthQty)}
                      </td>
                      <td className="py-2.5 px-3 font-mono-num">
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            item.priceDeltaSessionPct > 0
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : item.priceDeltaSessionPct < 0
                                ? 'text-rose-700 dark:text-rose-400'
                                : 'text-[var(--text-muted)]'
                          }`}
                        >
                          {item.priceDeltaSessionPct > 0 && <TrendingUp className="h-3 w-3" />}
                          {item.priceDeltaSessionPct < 0 && <TrendingDown className="h-3 w-3" />}
                          {item.priceDeltaSessionPct >= 0 ? '+' : ''}
                          {item.priceDeltaSessionPct}%
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <button
                          type="button"
                          onClick={() => applyMarketItemToCalculators(item)}
                          className="rounded-md border border-[var(--border-subtle)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-soft)] whitespace-nowrap"
                        >
                          تعبئة الحاسبات
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Spread Arbitrage + Craft vs Buy */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className={cardCls}>
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <div className="flex items-center gap-3">
              <GameItemIcon code={(selectedMarketItem?.itemCode ?? 'heavyAmmo') as any} alt="سلعة" size="md" />
              <div>
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  حاسبة المضاربة والشراء الجماعي للتحالف ({selectedMarketItem?.labelAr ?? selectedItemCode})
                </h2>
                <p className="text-xs text-[var(--text-muted)]">احسب التوفير بين أمر الشراء والشراء الفوري عند تجهيز جبهة.</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <label className="space-y-1 text-xs"><span className="text-[var(--text-muted)]">أعلى شراء</span><input type="number" step={0.05} value={highestBuy} onChange={(e) => setHighestBuy(Number(e.target.value))} className={inputCls} /></label>
            <label className="space-y-1 text-xs"><span className="text-[var(--text-muted)]">أقل بيع</span><input type="number" step={0.05} value={lowestSell} onChange={(e) => setLowestSell(Number(e.target.value))} className={inputCls} /></label>
            <label className="space-y-1 text-xs"><span className="text-[var(--text-muted)]">الضريبة (%)</span><input type="number" step={0.5} value={mktTax} onChange={(e) => setMktTax(Number(e.target.value))} className={inputCls} /></label>
            <label className="space-y-1 text-xs"><span className="text-[var(--text-muted)]">كمية التحالف</span><input type="number" min={1} value={bulkQty} onChange={(e) => setBulkQty(Number(e.target.value))} className={inputCls} /></label>
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-[var(--border-subtle)] pt-3">
            <div className="rounded-lg bg-[var(--bg-elevated)] p-3"><span className="block text-[11px] text-[var(--text-muted)]">الفارق (Spread)</span><span className="font-mono-num text-lg font-bold">{spread.spread} ({spread.spreadPct}%)</span></div>
            <div className="rounded-lg bg-[var(--bg-elevated)] p-3"><span className="block text-[11px] text-[var(--text-muted)]">صافي ربح Flip / وحدة</span><span className={`font-mono-num text-lg font-bold ${spread.isFlipProfitable ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>{spread.flipProfitPerUnit}</span></div>
            <div className="rounded-lg bg-[var(--bg-elevated)] p-3"><span className="block text-[11px] text-[var(--text-muted)]">كلفة الشراء الفوري</span><span className="font-mono-num text-lg font-bold">{formatCompactNumber(spread.bulkTotalCost)}</span></div>
            <div className="rounded-lg bg-[var(--bg-elevated)] p-3"><span className="block text-[11px] text-[var(--text-muted)]">التوفير بأوامر الشراء</span><span className="font-mono-num text-lg font-bold text-emerald-700 dark:text-emerald-400">{formatCompactNumber(spread.bulkSaveVsInstant)}</span></div>
          </div>
        </section>

        <section className={cardCls}>
          <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] pb-3">
            <GameItemIcon code="heavyAmmo" tier={3} alt="تصنيع الذخيرة والمعدات" size="md" />
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">جدوى تصنيع الذخيرة والسلع مقابل الشراء</h2>
              <p className="text-xs text-[var(--text-muted)]">
                مقارنة كلفة الخام + الأجر بسعر البيع الصافي بعد ضريبة {mktTax}%.{' '}
                <strong className="text-amber-400">(تنبيه: الصناديق لا تُصنع)</strong>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="space-y-1 text-xs"><span className="text-[var(--text-muted)]">كلفة الخامات</span><input type="number" step={0.1} value={rawCost} onChange={(e) => setRawCost(Number(e.target.value))} className={inputCls} /></label>
            <label className="space-y-1 text-xs"><span className="text-[var(--text-muted)]">كلفة العمل والطاقة</span><input type="number" step={0.1} value={laborCost} onChange={(e) => setLaborCost(Number(e.target.value))} className={inputCls} /></label>
            <label className="space-y-1 text-xs"><span className="text-[var(--text-muted)]">سعر السوق الحالي</span><input type="number" step={0.05} value={itemMarketPrice} onChange={(e) => setItemMarketPrice(Number(e.target.value))} className={inputCls} /></label>
          </div>

          <div className="grid grid-cols-3 gap-3 border-t border-[var(--border-subtle)] pt-3">
            <div className="rounded-lg bg-[var(--bg-elevated)] p-3"><span className="block text-[11px] text-[var(--text-muted)]">كلفة الصنع</span><span className="font-mono-num text-lg font-bold">{craftDecision.totalCraftCost}</span></div>
            <div className="rounded-lg bg-[var(--bg-elevated)] p-3"><span className="block text-[11px] text-[var(--text-muted)]">صافي البيع</span><span className="font-mono-num text-lg font-bold">{craftDecision.sellProceeds}</span></div>
            <div className="rounded-lg bg-[var(--bg-elevated)] p-3"><span className="block text-[11px] text-[var(--text-muted)]">الربح الصافي</span><span className={`font-mono-num text-lg font-bold ${craftDecision.craftProfit >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>{craftDecision.craftProfit}</span></div>
          </div>
          <p className="rounded-lg bg-[var(--bg-elevated)] p-3 text-xs font-semibold text-[var(--text-primary)]">{craftDecision.recommendationAr}</p>
        </section>
      </div>

      {/* Company Economics + Case EV & Luck */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className={cardCls}>
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <div className="flex items-center gap-3">
              <GameItemIcon code={resourceCode} alt={resourceCode} size="md" />
              <div>
                <h2 className="text-base font-bold text-[var(--text-primary)]">ربحية الشركات والعمال وأولوية المطارق</h2>
                <p className="text-xs text-[var(--text-muted)]">اضغط على أي مورد لجلب سعره الفعلي في السوق الآن.</p>
              </div>
            </div>
            <Briefcase className="h-5 w-5 text-[var(--text-muted)]" />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {([
              { id: 'iron', label: 'حديد' },
              { id: 'steel', label: 'فولاذ' },
              { id: 'oil', label: 'نفط' },
              { id: 'wood', label: 'خشب' },
              { id: 'grain', label: 'حبوب' },
              { id: 'fish', label: 'سمك' },
            ] as const).map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => applyResourceIcon(r.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                  resourceCode === r.id
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
                }`}
              >
                <GameItemIcon code={r.id} alt={r.label} size="sm" />
                <span>{r.label}</span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <label className="space-y-1 text-xs"><span className="text-[var(--text-muted)]">الشركات</span><input type="number" min={1} value={companiesOwned} onChange={(e) => setCompaniesOwned(Number(e.target.value))} className={inputCls} /></label>
            <label className="space-y-1 text-xs"><span className="text-[var(--text-muted)]">عمال / شركة</span><input type="number" min={1} value={workersPerComp} onChange={(e) => setWorkersPerComp(Number(e.target.value))} className={inputCls} /></label>
            <label className="space-y-1 text-xs"><span className="text-[var(--text-muted)]">إنتاج / عامل</span><input type="number" value={outputPerWorker} onChange={(e) => setOutputPerWorker(Number(e.target.value))} className={inputCls} /></label>
            <label className="space-y-1 text-xs"><span className="text-[var(--text-muted)]">الرواسب (%)</span><input type="number" value={depositPct} onChange={(e) => setDepositPct(Number(e.target.value))} className={inputCls} /></label>
            <label className="space-y-1 text-xs"><span className="text-[var(--text-muted)]">سعر البيع</span><input type="number" step={0.1} value={sellPrice} onChange={(e) => setSellPrice(Number(e.target.value))} className={inputCls} /></label>
            <label className="space-y-1 text-xs"><span className="text-[var(--text-muted)]">أجر العامل</span><input type="number" value={wagePerWorker} onChange={(e) => setWagePerWorker(Number(e.target.value))} className={inputCls} /></label>
            <label className="space-y-1 text-xs sm:col-span-3"><span className="text-[var(--text-muted)]">مستوى المطرقة (+5%/مستوى)</span><input type="number" min={0} max={20} value={hammerLvl} onChange={(e) => setHammerLvl(Number(e.target.value))} className={inputCls} /></label>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 border-t border-[var(--border-subtle)] pt-3">
            <div className="rounded-lg bg-[var(--bg-elevated)] p-3"><span className="block text-[11px] text-[var(--text-muted)]">الإنتاج اليومي</span><span className="font-mono-num text-lg font-bold">{companyEco.dailyUnits}</span></div>
            <div className="rounded-lg bg-[var(--bg-elevated)] p-3"><span className="block text-[11px] text-[var(--text-muted)]">الربح الصافي</span><span className={`font-mono-num text-lg font-bold ${companyEco.netDailyProfit >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>{companyEco.netDailyProfit}</span></div>
            <div className="rounded-lg bg-[var(--bg-elevated)] p-3"><span className="block text-[11px] text-[var(--text-muted)]">ربح / عامل</span><span className="font-mono-num text-lg font-bold">{companyEco.profitPerWorker}</span></div>
            <div className="rounded-lg bg-[var(--bg-elevated)] p-3"><span className="block text-[11px] text-[var(--text-muted)]">عائد المطرقة</span><span className="font-mono-num text-lg font-bold text-sky-700 dark:text-sky-400">+{companyEco.hammerNextLevelDailyGain}</span></div>
          </div>
        </section>

        <section className={cardCls}>
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <div className="flex items-center gap-3">
              <GameItemIcon code="case2" tier={4} alt="صندوق" size="md" />
              <div>
                <h2 className="text-base font-bold text-[var(--text-primary)]">فاحص الحظ والقيمة المتوقعة للصناديق (Case EV)</h2>
                <p className="text-xs text-[var(--text-muted)]">مرتبط بسعر صندوق السوق الحي ({formatExactNumber(Math.round(casePrice * 100) / 100)} عملة).</p>
              </div>
            </div>
            <Gem className="h-5 w-5 text-[var(--text-muted)]" />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <label className="space-y-1 text-xs"><span className="text-[var(--text-muted)]">صناديق مفتوحة</span><input type="number" min={1} value={casesOpened} onChange={(e) => setCasesOpened(Number(e.target.value))} className={inputCls} /></label>
            <label className="space-y-1 text-xs"><span className="text-[var(--text-muted)]">جوائز نادرة</span><input type="number" min={0} value={rareDrops} onChange={(e) => setRareDrops(Number(e.target.value))} className={inputCls} /></label>
            <label className="space-y-1 text-xs"><span className="text-[var(--text-muted)]">النسبة الرسمية (%)</span><input type="number" step={0.5} value={officialRarePct} onChange={(e) => setOfficialRarePct(Number(e.target.value))} className={inputCls} /></label>
            <label className="space-y-1 text-xs"><span className="text-[var(--text-muted)]">قيمة النادرة</span><input type="number" value={rareVal} onChange={(e) => setRareVal(Number(e.target.value))} className={inputCls} /></label>
            <label className="space-y-1 text-xs"><span className="text-[var(--text-muted)]">قيمة العادية</span><input type="number" value={commonVal} onChange={(e) => setCommonVal(Number(e.target.value))} className={inputCls} /></label>
            <label className="space-y-1 text-xs"><span className="text-[var(--text-muted)]">سعر الصندوق</span><input type="number" step={0.1} value={casePrice} onChange={(e) => setCasePrice(Number(e.target.value))} className={inputCls} /></label>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 border-t border-[var(--border-subtle)] pt-3">
            <div className="rounded-lg bg-[var(--bg-elevated)] p-3"><span className="block text-[11px] text-[var(--text-muted)]">مئين حظك</span><span className="font-mono-num text-lg font-bold text-amber-700 dark:text-amber-400">{luckEv.luckPercentile}%</span></div>
            <div className="rounded-lg bg-[var(--bg-elevated)] p-3"><span className="block text-[11px] text-[var(--text-muted)]">المتوقع رسمياً</span><span className="font-mono-num text-lg font-bold">{luckEv.expectedRare}</span></div>
            <div className="rounded-lg bg-[var(--bg-elevated)] p-3"><span className="block text-[11px] text-[var(--text-muted)]">EV / صندوق</span><span className="font-mono-num text-lg font-bold">{luckEv.expectedValuePerCase}</span></div>
            <div className="rounded-lg bg-[var(--bg-elevated)] p-3"><span className="block text-[11px] text-[var(--text-muted)]">صافي EV / صندوق</span><span className={`font-mono-num text-lg font-bold ${luckEv.isPositiveEv ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>{luckEv.netEvPerCase >= 0 ? '+' : ''}{luckEv.netEvPerCase}</span></div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 border-t border-[var(--border-subtle)] pt-3 text-xs">
            <div className="rounded-lg bg-[var(--bg-elevated)] p-3">
              <span className="block text-[11px] text-[var(--text-muted)]">كلفة فتح {casesOpened} صندوق</span>
              <span className="font-mono-num text-base font-bold text-[var(--text-primary)]">{formatCompactNumber(luckEv.totalCost)}</span>
            </div>
            <div className="rounded-lg bg-[var(--bg-elevated)] p-3">
              <span className="block text-[11px] text-[var(--text-muted)]">الربح/الخسارة التقريبي</span>
              <span className={`font-mono-num text-base font-bold ${luckEv.expectedNetProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {luckEv.expectedNetProfit >= 0 ? '+' : ''}{formatCompactNumber(luckEv.expectedNetProfit)}
              </span>
            </div>
            <div className="rounded-lg bg-[var(--bg-elevated)] p-3">
              <span className="block text-[11px] text-[var(--text-muted)]">احتمال الربح / الخسارة</span>
              <span className="font-mono-num text-sm font-bold text-emerald-400">{luckEv.winProbabilityPct}%</span>
              <span className="mx-1 text-[var(--text-muted)]">/</span>
              <span className="font-mono-num text-sm font-bold text-rose-400">{luckEv.lossProbabilityPct}%</span>
            </div>
            <div className="rounded-lg bg-[var(--bg-elevated)] p-3">
              <span className="block text-[11px] text-[var(--text-muted)]">التعادل عند (نادرة)</span>
              <span className="font-mono-num text-base font-bold text-amber-400">{luckEv.breakEvenRareDrops} جائزة</span>
            </div>
          </div>
          <p className="rounded-lg bg-[var(--bg-elevated)] px-3 py-2 text-[11px] text-[var(--text-secondary)]">
            نطاق الربح/الخسارة المتوقع لفتح <strong className="font-mono-num">{casesOpened}</strong> صندوق (بهامش ±10%):{' '}
            <strong className="font-mono-num text-[var(--accent-primary)]">
              {luckEv.rangeMin10Pct >= 0 ? '+' : ''}{luckEv.rangeMin10Pct} إلى {luckEv.rangeMax10Pct >= 0 ? '+' : ''}{luckEv.rangeMax10Pct} عملة
            </strong>
            . ملاحظة: الصناديق غير قابلة للتصنيع داخل اللعبة.
          </p>
        </section>
      </div>
    </div>
  );
}
