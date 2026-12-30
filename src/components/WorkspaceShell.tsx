import {
  Award,
  BarChart3,
  Compass,
  Crosshair,
  Download,
  Flag,
  Globe2,
  KeyRound,
  Landmark,
  LayoutDashboard,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  Sliders,
  Sparkles,
  Swords,
  Trophy,
  WifiOff,
} from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { useOnlineStatus, usePWAInstall } from '../lib/usePWA';

export type NavTab =
  | 'overview'
  | 'proxies'
  | 'countries'
  | 'fronts'
  | 'leagues'
  | 'rankings'
  | 'duel'
  | 'economy'
  | 'politics'
  | 'combatSim'
  | 'builder'
  | 'advisor'
  | 'blueprint';

export type AppTheme = 'steel' | 'royal' | 'daylight';

interface WorkspaceShellProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  theme: AppTheme;
  onChangeTheme: (theme: AppTheme) => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  onOpenApiKeyModal?: () => void;
  onOpenRoleManagerModal?: () => void;
  isApiBoosted?: boolean;
  totalSavedSearches?: number;
  onQuickSearchPlayer: (query: string) => void;
  isQuickSearching?: boolean;
  children: ReactNode;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'الرئيسية', icon: LayoutDashboard },
  { id: 'proxies', label: 'لبنان · عمان · الإمارات', icon: Globe2 },
  { id: 'rankings', label: 'التصنيفات والثروة', icon: Trophy },
  { id: 'leagues', label: 'دوري الوحدات', icon: Award },
  { id: 'duel', label: 'مبارزة 1vs1', icon: Swords },
  { id: 'fronts', label: 'الجبهات والفاحص', icon: Shield },
  { id: 'countries', label: 'الدول والتحالف', icon: Flag },
  { id: 'politics', label: 'الحكومة والأحزاب', icon: Landmark },
  { id: 'economy', label: 'السوق والتصنيع', icon: BarChart3 },
  { id: 'combatSim', label: 'القتال والباونتي', icon: Crosshair },
  { id: 'builder', label: 'البيلد والمعدات', icon: Sliders },
  { id: 'advisor', label: 'المستشار الذكي', icon: Sparkles },
  { id: 'blueprint', label: 'خطة الإطلاق', icon: Compass },
];

const THEME_OPTIONS: Array<{ id: AppTheme; label: string }> = [
  { id: 'steel', label: 'فولاذ' },
  { id: 'royal', label: 'ملكي' },
  { id: 'daylight', label: 'نهاري' },
];

export function WorkspaceShell({
  activeTab,
  onSelectTab,
  theme,
  onChangeTheme,
  onRefresh,
  isRefreshing,
  onOpenApiKeyModal,
  onOpenRoleManagerModal,
  isApiBoosted,
  totalSavedSearches = 0,
  onQuickSearchPlayer,
  isQuickSearching = false,
  children,
}: WorkspaceShellProps) {
  const [searchInput, setSearchInput] = useState('');
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const isOnline = useOnlineStatus();

  const handleSubmitSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = searchInput.trim();
    if (!q) return;
    onQuickSearchPlayer(q);
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col">
      {/* Unified Sticky Top Header + Horizontal Tabs + Quick Search */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-md">
        {/* Subtle Accent Top Line */}
        <div
          aria-hidden="true"
          className="h-0.5 w-full bg-gradient-to-l from-[var(--accent-secondary)] via-[var(--accent-primary)] to-transparent"
        />

        {/* Row 1: Brand + Global Quick Search + Action Buttons */}
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
          {/* Brand */}
          <div className="flex items-center gap-3 shrink-0">
            <a
              href="#overview"
              onClick={(e) => {
                e.preventDefault();
                onSelectTab('overview');
              }}
              className="flex items-center gap-2 text-base font-extrabold tracking-tight text-[var(--text-primary)] whitespace-nowrap"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-primary)] text-[var(--accent-fg)] font-black text-sm">
                W7
              </span>
              <span>War 7ayawi</span>
            </a>
            {totalSavedSearches > 0 && (
              <span
                className="hidden sm:inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-0.5 font-mono-num text-[11px] text-[var(--text-secondary)]"
                title="عدد عمليات البحث المحفوظة"
              >
                <Search className="h-3 w-3 text-[var(--accent-primary)]" />
                {totalSavedSearches} بحث محفوظ
              </span>
            )}
          </div>

          {/* Global Quick Search Bar directly in header */}
          <form
            onSubmit={handleSubmitSearch}
            className="order-3 w-full sm:order-2 sm:w-auto sm:flex-1 sm:max-w-md flex items-center gap-1.5"
          >
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="ابحث باسم لاعب أو ID (مثل 7ayawi، Overseer)..."
                aria-label="بحث سريع عن لاعب"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-1.5 pr-9 pl-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={isQuickSearching || !searchInput.trim()}
              className="rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-bold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {isQuickSearching ? 'جارٍ...' : 'بحث'}
            </button>
          </form>

          {/* Compact Utility Controls */}
          <div className="order-2 sm:order-3 flex items-center gap-1.5 shrink-0">
            {/* Theme Switcher */}
            <div
              className="hidden md:flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5"
              role="group"
              aria-label="تبديل الثيم"
            >
              {THEME_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeTheme(opt.id)}
                  className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    theme === opt.id
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-fg)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {isInstallable && !isInstalled && (
              <button
                type="button"
                onClick={() => void install()}
                title="تثبيت التطبيق"
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--accent-primary)] bg-[var(--accent-soft)] px-2.5 text-[11px] font-semibold text-[var(--accent-primary)] hover:opacity-90 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden xl:inline">تثبيت</span>
              </button>
            )}
            {!isInstallable && !isInstalled && isIOS && (
              <span className="hidden xl:inline-block rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-[10px] text-[var(--text-muted)]">
                Safari ← للشاشة الرئيسية
              </span>
            )}

            {onOpenRoleManagerModal && (
              <button
                type="button"
                onClick={onOpenRoleManagerModal}
                aria-label="إدارة الرولات وكود الصلاحية"
                title="إدارة الرولات وكود الصلاحية وقاعدة البيانات"
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-[11px] font-semibold text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)] whitespace-nowrap"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                <span className="hidden sm:inline">الرولات</span>
              </button>
            )}

            {onOpenApiKeyModal && (
              <button
                type="button"
                onClick={onOpenApiKeyModal}
                aria-label="إعدادات مفتاح WarEra API"
                className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  isApiBoosted
                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{isApiBoosted ? 'API+' : 'API'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              aria-label="تحديث البيانات"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 text-[11px] font-bold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span className="hidden sm:inline">{isRefreshing ? 'جارٍ...' : 'تحديث'}</span>
            </button>
          </div>
        </div>

        {/* Row 2: Horizontal Top Tabs Bar (desktop & mobile) */}
        <nav
          aria-label="التنقل الرئيسي"
          className="border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/80"
        >
          <div className="mx-auto flex max-w-[1440px] items-center gap-1 overflow-x-auto no-scrollbar px-3 py-1.5 sm:px-4 lg:justify-between lg:gap-0.5 lg:px-4">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-all whitespace-nowrap ${
                    active
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-fg)] shadow-sm'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--accent-soft)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
            {/* Mobile compact theme cycle */}
            <div className="md:hidden mr-auto flex shrink-0 items-center gap-1 border-r border-[var(--border-subtle)] pr-2">
              {THEME_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeTheme(opt.id)}
                  className={`rounded-md px-2 py-1 text-[10px] font-semibold whitespace-nowrap ${
                    theme === opt.id
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-fg)]'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </nav>

        {!isOnline && (
          <div className="border-t border-amber-500/40 bg-amber-500/10 px-4 py-1.5 text-center text-xs text-amber-800 dark:text-amber-300 flex items-center justify-center gap-2">
            <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>أنت في وضع عدم الاتصال (Offline) — تعمل الحاسبات وبيانات الكاش المحلية بدون انقطاع.</span>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 sm:px-6 lg:px-8">
        {children}
      </main>

      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] py-4 text-center text-xs text-[var(--text-muted)]">
        War 7ayawi — منصة تحليلات العراق والتحالف العربية · مدعومة بقاعدة بيانات سحابية وبيانات WarEra الحية
      </footer>
    </div>
  );
}
