import {
  Award,
  BarChart3,
  Compass,
  Crosshair,
  Download,
  Flag,
  KeyRound,
  Landmark,
  LayoutDashboard,
  Menu,
  RefreshCw,
  Shield,
  Sliders,
  Sparkles,
  Trophy,
  WifiOff,
  X,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useOnlineStatus, usePWAInstall } from '../lib/usePWA';

export type NavTab =
  | 'overview'
  | 'countries'
  | 'fronts'
  | 'leagues'
  | 'rankings'
  | 'economy'
  | 'politics'
  | 'combatSim'
  | 'builder'
  | 'advisor'
  | 'blueprint';

export type AppTheme = 'obsidian' | 'emerald' | 'light';

interface WorkspaceShellProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  theme: AppTheme;
  onChangeTheme: (theme: AppTheme) => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  onOpenApiKeyModal?: () => void;
  isApiBoosted?: boolean;
  children: ReactNode;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'غرفة القيادة', icon: LayoutDashboard },
  { id: 'countries', label: 'الدول والتحالف', icon: Flag },
  { id: 'fronts', label: 'المراقب والجبهات', icon: Shield },
  { id: 'leagues', label: 'دوري الوحدات والنقل', icon: Award },
  { id: 'rankings', label: 'التصنيفات', icon: Trophy },
  { id: 'economy', label: 'السوق والاقتصاد والتصنيع', icon: BarChart3 },
  { id: 'politics', label: 'الحكومة والصحافة والأكاديمية', icon: Landmark },
  { id: 'combatSim', label: 'محاكي القتال والسيت', icon: Crosshair },
  { id: 'builder', label: 'حاسبة البيلد والذكاء', icon: Sliders },
  { id: 'advisor', label: 'المستشار الذكي', icon: Sparkles },
  { id: 'blueprint', label: 'المخطط ودليل الحروب', icon: Compass },
];

const THEME_OPTIONS: Array<{ id: AppTheme; label: string }> = [
  { id: 'obsidian', label: 'ليلي' },
  { id: 'emerald', label: 'عراقي كول' },
  { id: 'light', label: 'نهاري' },
];

export function WorkspaceShell({
  activeTab,
  onSelectTab,
  theme,
  onChangeTheme,
  onRefresh,
  isRefreshing,
  onOpenApiKeyModal,
  isApiBoosted,
  children,
}: WorkspaceShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const isOnline = useOnlineStatus();

  const activeNav = NAV_ITEMS.find((item) => item.id === activeTab) ?? NAV_ITEMS[0];

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        {/* Brand */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
          <a
            href="#overview"
            onClick={(e) => {
              e.preventDefault();
              onSelectTab('overview');
              if (isMobile) setMobileMenuOpen(false);
            }}
            className="text-lg font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap"
          >
            War 7ayawi
          </a>
          {isMobile && (
            <button
              type="button"
              aria-label="إغلاق القائمة"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-lg p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav aria-label="التنقل الرئيسي" className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  if (isMobile) setMobileMenuOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors text-right whitespace-nowrap ${
                  active
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-fg)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--accent-soft)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Theme Switcher inside Sidebar Footer */}
      <div className="space-y-2 border-t border-[var(--border-subtle)] pt-4">
        <span className="block text-xs font-medium text-[var(--text-muted)]">ثيم الواجهة</span>
        <div className="grid grid-cols-3 gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1">
          {THEME_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeTheme(opt.id)}
              className={`rounded-md py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                theme === opt.id
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-72 shrink-0 border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] sticky top-0 h-screen overflow-y-auto">
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-72 max-w-[85vw] bg-[var(--bg-surface)] border-l border-[var(--border-subtle)] h-full overflow-y-auto">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Workspace Top Bar */}
        <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-sm">
          {theme === 'emerald' && (
            <div
              aria-hidden="true"
              className="h-0.5 w-full bg-gradient-to-l from-red-600 via-slate-100 to-emerald-500"
            />
          )}
          <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                aria-label="فتح القائمة"
                aria-expanded={mobileMenuOpen}
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="text-sm text-[var(--text-muted)] truncate">
                <span>War 7ayawi</span>
                <span className="mx-2" aria-hidden="true">/</span>
                <span className="font-semibold text-[var(--text-primary)]">{activeNav.label}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {isInstallable && !isInstalled && (
                <button
                  type="button"
                  onClick={() => void install()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-primary)] bg-[var(--accent-soft)] px-3 py-2 text-xs font-semibold text-[var(--accent-primary)] hover:opacity-90 whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>تثبيت التطبيق</span>
                </button>
              )}
              {!isInstallable && !isInstalled && isIOS && (
                <span className="hidden md:inline-block rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[11px] text-[var(--text-muted)]">
                  Safari ← مشاركة ← إضافة للشاشة الرئيسية
                </span>
              )}
              {onOpenApiKeyModal && (
                <button
                  type="button"
                  onClick={onOpenApiKeyModal}
                  aria-label="إعدادات مفتاح WarEra API"
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    isApiBoosted
                      ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">{isApiBoosted ? 'API معزز' : 'مفتاح API'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onRefresh}
                disabled={isRefreshing}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>{isRefreshing ? 'جارٍ التحديث...' : 'تحديث البيانات'}</span>
              </button>
            </div>
          </div>

          {!isOnline && (
            <div className="border-t border-amber-500/40 bg-amber-500/10 px-4 py-1.5 text-center text-xs text-amber-800 dark:text-amber-300 flex items-center justify-center gap-2">
              <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>أنت في وضع عدم الاتصال (Offline) — تعمل الحاسبات وبيانات الكاش المحلية بدون انقطاع.</span>
            </div>
          )}
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>

        <footer className="border-t border-[var(--border-subtle)] py-4 text-center text-xs text-[var(--text-muted)]">
          War 7ayawi — منصة تحليلات مجتمع WarEra العربية · جميع التقديرات والحسابات تُعرض بشفافية مصدر واضحة
        </footer>
      </div>
    </div>
  );
}
