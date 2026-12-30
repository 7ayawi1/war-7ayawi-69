import { Check, Database, Lock, LogIn, LogOut, Plus, Search, ShieldCheck, Trash2, Unlock, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import {
  ADMIN_EMAIL,
  deleteCustomRoleInFirestore,
  fetchTopSearchedPlayers,
  saveCustomRoleInFirestore,
  type SavedPlayerStatDoc,
} from '../lib/firestoreStore';
import { getWarEraRequestHeaders } from '../lib/wareraApiKey';
import { countryCodeToFlag } from '../lib/formatters';
import type { CitizenSnapshot, CustomRoleRule } from '../types/warera';
import { EntityAvatar } from './EntityAvatar';

interface RoleManagerModalProps {
  open: boolean;
  onClose: () => void;
  firebaseUser: User | null;
  totalSavedSearches: number;
  uniqueSearchedPlayers: number;
  customRoles: CustomRoleRule[];
  adminToken: string | null;
  onAdminTokenChange: (token: string | null) => void;
  onRolesUpdated: () => void;
}

export function RoleManagerModal({
  open,
  onClose,
  firebaseUser,
  totalSavedSearches,
  uniqueSearchedPlayers,
  customRoles,
  adminToken,
  onAdminTokenChange,
  onRolesUpdated,
}: RoleManagerModalProps) {
  const [authStatus, setAuthStatus] = useState<{ envConfigured: boolean; claimed: boolean; needsSetup: boolean } | null>(null);
  const [codeInput, setCodeInput] = useState('');
  const [authMsg, setAuthMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Single-player search & filter picker (roles ONLY assign to 1 chosen player!)
  const [playerQuery, setPlayerQuery] = useState('');
  const [searchingPlayer, setSearchingPlayer] = useState(false);
  const [searchResults, setSearchResults] = useState<CitizenSnapshot[]>([]);
  const [selectedPlayer, setSelectedPlayer] = useState<{
    username: string;
    avatarUrl?: string;
    level?: number;
    countryCode?: string;
    countryName?: string;
    muName?: string;
  } | null>(null);

  const [labelAr, setLabelAr] = useState('');
  const [descriptionAr, setDescriptionAr] = useState('');
  const [category, setCategory] = useState<CustomRoleRule['category']>('special');
  const [colorHex, setColorHex] = useState('#06b6d4');
  const [formMsg, setFormMsg] = useState<string | null>(null);
  const [topSearched, setTopSearched] = useState<SavedPlayerStatDoc[]>([]);
  const [filterRolePlayer, setFilterRolePlayer] = useState('');

  const isFirebaseAdmin = Boolean(
    firebaseUser?.emailVerified && (firebaseUser.email || '').toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );
  const isUnlocked = Boolean(adminToken || isFirebaseAdmin);

  useEffect(() => {
    if (!open) return;
    fetch('/api/roles/auth/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setAuthStatus(d);
      })
      .catch(() => {});
    fetchTopSearchedPlayers(12)
      .then(setTopSearched)
      .catch(() => {});
  }, [open]);

  if (!open) return null;

  const handleGoogleSignIn = async () => {
    setAuthMsg(null);
    setBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      setAuthMsg('تم تسجيل الدخول بنجاح.');
    } catch {
      setAuthMsg('تعذر تسجيل الدخول عبر Google.');
    } finally {
      setBusy(false);
    }
  };

  const handleCodeSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const code = codeInput.trim();
    if (!code) return;
    setAuthMsg(null);
    setBusy(true);
    try {
      const endpoint = authStatus?.needsSetup ? '/api/roles/auth/claim' : '/api/roles/auth/verify';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthMsg(data.error || 'فشل التحقق من الكود.');
      } else {
        onAdminTokenChange(data.token);
        setCodeInput('');
        setAuthStatus({ envConfigured: false, claimed: true, needsSetup: false });
        setAuthMsg('تم تفعيل صلاحية إدارة الرولات بنجاح!');
      }
    } catch {
      setAuthMsg('حدث خطأ أثناء الاتصال بالخادم.');
    } finally {
      setBusy(false);
    }
  };

  const handleSearchPlayers = async () => {
    const q = playerQuery.trim();
    if (!q) return;
    setSearchingPlayer(true);
    setFormMsg(null);
    setSearchResults([]);
    try {
      const res = await fetch(`/api/warera/lookup-user?q=${encodeURIComponent(q)}`, {
        headers: getWarEraRequestHeaders(),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'لم يتم العثور على لاعب بهذا الاسم.');
      const matches: CitizenSnapshot[] = Array.isArray(data.matches) && data.matches.length > 0
        ? data.matches
        : data.citizen
          ? [data.citizen]
          : [];
      setSearchResults(matches);
      if (matches.length === 1) {
        const c = matches[0];
        setSelectedPlayer({
          username: c.username,
          avatarUrl: c.avatarUrl,
          level: c.level,
          countryCode: c.countryCode,
          countryName: c.countryName,
          muName: c.muName,
        });
      }
      if (matches.length === 0) {
        setFormMsg('لم يتم العثور على لاعب مطابق — جرّب الاسم الدقيق أو الـ ID.');
      }
    } catch (err) {
      setFormMsg((err as Error).message || 'تعذر البحث عن اللاعب.');
    } finally {
      setSearchingPlayer(false);
    }
  };

  const handleAddRole = async (e: FormEvent) => {
    e.preventDefault();
    setFormMsg(null);
    if (!selectedPlayer?.username) {
      setFormMsg('ابحث واختر لاعباً واحداً محدداً أولاً لإسناد الرول إليه.');
      return;
    }
    const cleanLabel = labelAr.trim();
    if (!cleanLabel) {
      setFormMsg('يرجى كتابة اسم الرول.');
      return;
    }

    // Prevent duplicate exact role on the same player!
    const alreadyExists = customRoles.some(
      (r) =>
        (r.targetUsername || '').trim().toLowerCase() === selectedPlayer.username.trim().toLowerCase() &&
        r.labelAr.trim().toLowerCase() === cleanLabel.toLowerCase()
    );
    if (alreadyExists) {
      setFormMsg(`الرول "${cleanLabel}" مضاف بالفعل للاعب ${selectedPlayer.username}.`);
      return;
    }

    setBusy(true);
    try {
      const rolePayload: CustomRoleRule = {
        id: `role_${Date.now()}`,
        labelAr: cleanLabel,
        descriptionAr: descriptionAr.trim() || `رول خاص باللاعب ${selectedPlayer.username}`,
        category,
        colorHex,
        targetUsername: selectedPlayer.username.trim(),
        active: true,
      };

      let saved = false;
      if (isFirebaseAdmin) {
        await saveCustomRoleInFirestore(rolePayload);
        saved = true;
      }
      if (adminToken) {
        const res = await fetch('/api/roles', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify(rolePayload),
        });
        if (res.ok) saved = true;
        else if (!saved) {
          const data = await res.json();
          throw new Error(data.error || 'تعذر حفظ الرول.');
        }
      }

      if (saved) {
        setLabelAr('');
        setDescriptionAr('');
        setFormMsg(`تم إضافة الرول "${cleanLabel}" للاعب ${selectedPlayer.username} فقط بنجاح!`);
        onRolesUpdated();
      }
    } catch (err) {
      setFormMsg((err as Error).message || 'فشل إضافة الرول.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteRole = async (role: CustomRoleRule) => {
    setFormMsg(null);
    setBusy(true);
    try {
      if (role.source === 'firestore' && isFirebaseAdmin) {
        await deleteCustomRoleInFirestore(role.id);
      } else if (role.source === 'server' && adminToken) {
        await fetch(`/api/roles/${encodeURIComponent(role.id)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${adminToken}` },
        });
      }
      onRolesUpdated();
      setFormMsg('تم حذف الرول بنجاح.');
    } catch {
      setFormMsg('تعذر حذف هذا الرول — تأكد من نوع الصلاحية.');
    } finally {
      setBusy(false);
    }
  };

  const filteredRoles = filterRolePlayer.trim()
    ? customRoles.filter((r) => {
        const q = filterRolePlayer.trim().toLowerCase();
        return (
          (r.targetUsername || '').toLowerCase().includes(q) ||
          r.labelAr.toLowerCase().includes(q)
        );
      })
    : customRoles;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="إدارة الرولات وقاعدة البيانات"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 space-y-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-[var(--text-primary)]">
              <ShieldCheck className="h-5 w-5 text-[var(--accent-primary)]" />
              إدارة الرولات (لاعب واحد فقط)، كود الصلاحية، وقاعدة البيانات
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              تُضاف الرولات المخصصة لشخص واحد محدد يتم اختياره عبر البحث والترشيح — لمنع تطبيقها على الجميع بالخطأ.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* DB Saved Search Metrics */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
            <span className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
              <Database className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              إجمالي البحث المحفوظ
            </span>
            <span className="mt-1 block font-mono-num text-2xl font-extrabold text-[var(--text-primary)]">
              {totalSavedSearches}
            </span>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
            <span className="block text-[11px] text-[var(--text-muted)]">لاعبون محفوظون في السجل</span>
            <span className="mt-1 block font-mono-num text-2xl font-extrabold text-[var(--accent-primary)]">
              {uniqueSearchedPlayers}
            </span>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
            <span className="block text-[11px] text-[var(--text-muted)]">الرولات المخصصة النشطة</span>
            <span className="mt-1 block font-mono-num text-2xl font-extrabold text-[var(--text-primary)]">
              {customRoles.length}
            </span>
          </div>
        </div>

        {/* Auth / Permission Code Gate */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
              {isUnlocked ? (
                <Unlock className="h-4 w-4 text-emerald-400" />
              ) : (
                <Lock className="h-4 w-4 text-amber-400" />
              )}
              <span>{isUnlocked ? 'الصلاحية مفعلة — يمكنك إضافة وحذف رولات اللاعبين' : 'تفعيل صلاحية إدارة الرولات'}</span>
            </div>

            {firebaseUser ? (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-[var(--text-secondary)]" dir="ltr">{firebaseUser.email}</span>
                <button
                  type="button"
                  onClick={() => void signOut(auth)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2 py-1 text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <LogOut className="h-3 w-3" /> خروج
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void handleGoogleSignIn()}
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-primary)] bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:opacity-90"
              >
                <LogIn className="h-3.5 w-3.5" />
                دخول Google (لحفظ البحث والمشرف)
              </button>
            )}
          </div>

          {!adminToken && (
            <form onSubmit={handleCodeSubmit} className="flex flex-wrap items-center gap-2 pt-1">
              <input
                type="password"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder={
                  authStatus?.needsSetup
                    ? 'إعداد أول تشغيل: اختر كود صلاحية خاص (4+ أحرف)...'
                    : 'أدخل كود الصلاحية لفتح إضافة/حذف الرولات...'
                }
                className="flex-1 min-w-[200px] rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
              <button
                type="submit"
                disabled={busy || !codeInput.trim()}
                className="rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-bold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
              >
                {authStatus?.needsSetup ? 'تعيين الكود وتفعيل' : 'تفعيل الكود'}
              </button>
            </form>
          )}
          {authMsg && <p className="text-xs text-[var(--accent-primary)]">{authMsg}</p>}
        </div>

        {/* Single-Player Role Assignment with Search & Filter Picker */}
        {isUnlocked && (
          <form onSubmit={handleAddRole} className="rounded-xl border border-[var(--accent-primary)]/40 bg-[var(--bg-elevated)] p-4 space-y-4">
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-[var(--text-primary)]">
              <Plus className="h-4 w-4 text-[var(--accent-primary)]" />
              إسناد رول مخصص للاعب واحد عبر البحث والترشيح
            </h3>

            {/* Step 1: Search & pick player */}
            <div className="space-y-2">
              <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                1. ابحث عن اللاعب المطلوب (أو اختر من الأكثر بحثاً أدناه)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={playerQuery}
                  onChange={(e) => setPlayerQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void handleSearchPlayers();
                    }
                  }}
                  placeholder="ابحث باسم اللاعب أو ID (مثل General-Aladeen أو 7ayawi)..."
                  className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
                />
                <button
                  type="button"
                  onClick={() => void handleSearchPlayers()}
                  disabled={searchingPlayer || !playerQuery.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-bold text-[var(--accent-fg)] disabled:opacity-50"
                >
                  <Search className="h-3.5 w-3.5" />
                  {searchingPlayer ? 'جارٍ...' : 'بحث'}
                </button>
              </div>

              {/* Search candidates */}
              {searchResults.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {searchResults.map((c) => {
                    const isPicked = selectedPlayer?.username.toLowerCase() === c.username.toLowerCase();
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() =>
                          setSelectedPlayer({
                            username: c.username,
                            avatarUrl: c.avatarUrl,
                            level: c.level,
                            countryCode: c.countryCode,
                            countryName: c.countryName,
                            muName: c.muName,
                          })
                        }
                        className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs transition-all ${
                          isPicked
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] font-bold text-[var(--text-primary)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]'
                        }`}
                      >
                        <EntityAvatar src={c.avatarUrl} name={c.username} size="xs" />
                        <bdi dir="ltr">{c.username}</bdi>
                        <span className="font-mono-num text-[10px] text-[var(--text-muted)]">
                          {countryCodeToFlag(c.countryCode)} Lv.{c.level}
                        </span>
                        {isPicked && <Check className="h-3.5 w-3.5 text-emerald-400" />}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Quick pick from Top Searched in DB */}
              {topSearched.length > 0 && (
                <div className="pt-1">
                  <span className="block mb-1.5 text-[10px] text-[var(--text-muted)]">اختيار سريع من سجل البحث:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {topSearched.map((p) => (
                      <button
                        key={p.playerId}
                        type="button"
                        onClick={() =>
                          setSelectedPlayer({
                            username: p.username,
                            avatarUrl: p.avatarUrl,
                            countryCode: p.countryCode,
                          })
                        }
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] ${
                          selectedPlayer?.username.toLowerCase() === p.username.toLowerCase()
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]'
                        }`}
                      >
                        <EntityAvatar src={p.avatarUrl} name={p.username} size="xs" />
                        <bdi dir="ltr">{p.username}</bdi>
                        <span className="font-mono-num text-[10px] text-[var(--text-muted)]">{p.searchCount}×</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Selected single player confirmation */}
              {selectedPlayer && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <EntityAvatar src={selectedPlayer.avatarUrl} name={selectedPlayer.username} size="sm" />
                    <div className="min-w-0">
                      <span className="block font-bold text-[var(--text-primary)]">
                        اللاعب المختار: <bdi dir="ltr">{selectedPlayer.username}</bdi>
                      </span>
                      <span className="block text-[10px] text-[var(--text-muted)]">
                        سيُطبّق الرول على هذا اللاعب وحده فقط
                        {selectedPlayer.level ? ` · Lv.${selectedPlayer.level}` : ''}
                        {selectedPlayer.muName ? ` · ${selectedPlayer.muName}` : ''}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedPlayer(null)}
                    className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    aria-label="إلغاء اختيار اللاعب"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Step 2: Role Details */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 border-t border-[var(--border-subtle)] pt-3">
              <input
                type="text"
                value={labelAr}
                onChange={(e) => setLabelAr(e.target.value)}
                placeholder="2. اسم الرول (مثال: لوتي / داعم الخزينة / قائد جبهة)"
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
                required
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CustomRoleRule['category'])}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
              >
                <option value="special">خاص / استثنائي</option>
                <option value="wealth">تصنيف الثروة</option>
                <option value="damage">الدمج الأسبوعي</option>
                <option value="level">المستوى</option>
                <option value="coalition">التحالف</option>
              </select>
              <div className="flex items-center gap-2 sm:col-span-2">
                <input
                  type="color"
                  value={colorHex}
                  onChange={(e) => setColorHex(e.target.value)}
                  className="h-9 w-12 cursor-pointer rounded border border-[var(--border-subtle)] bg-transparent"
                  aria-label="لون الرول"
                />
                <input
                  type="text"
                  value={descriptionAr}
                  onChange={(e) => setDescriptionAr(e.target.value)}
                  placeholder="وصف مختصر للرول (اختياري)"
                  className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
                />
                <button
                  type="submit"
                  disabled={busy || !selectedPlayer}
                  className="rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-bold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-50 whitespace-nowrap"
                >
                  إضافة للاعب فقط
                </button>
              </div>
            </div>
            {formMsg && <p className="text-xs font-semibold text-[var(--accent-primary)]">{formMsg}</p>}
          </form>
        )}

        {/* Active Custom Roles List with filter */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-bold text-[var(--text-primary)]">
              الرولات المخصصة المضافة ({filteredRoles.length})
            </h3>
            {customRoles.length > 0 && (
              <input
                type="search"
                value={filterRolePlayer}
                onChange={(e) => setFilterRolePlayer(e.target.value)}
                placeholder="ترشيح بالاسم أو الرول..."
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] text-[var(--text-primary)]"
              />
            )}
          </div>
          {filteredRoles.length === 0 ? (
            <p className="rounded-lg border border-dashed border-[var(--border-subtle)] p-4 text-center text-xs text-[var(--text-muted)]">
              لا توجد رولات مخصصة مطابقة — الرولات التلقائية (124+) مفعلة مع الاستثناءات الخاصة بـ 7ayawi وoverseer وkhaleesi.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {filteredRoles.map((r) => (
                <div
                  key={`${r.source}_${r.id}`}
                  className="flex items-start justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: r.colorHex }}
                      />
                      <span className="font-bold text-[var(--text-primary)] truncate">{r.labelAr}</span>
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)]">{r.descriptionAr}</p>
                    <p className="font-mono-num text-[10px] text-[var(--text-secondary)]">
                      {r.targetUsername ? `مخصص للاعب: ${r.targetUsername}` : 'قاعدة عامة سابقة'}
                    </p>
                  </div>
                  {isUnlocked && (
                    <button
                      type="button"
                      onClick={() => void handleDeleteRole(r)}
                      aria-label={`حذف ${r.labelAr}`}
                      className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/15 shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
