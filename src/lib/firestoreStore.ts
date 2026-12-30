import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import type { CitizenSnapshot, CustomRoleRule, GrowthSnapshotPoint } from '../types/warera';

export const ADMIN_EMAIL = 'alhyawykazm5@gmail.com';

export interface SavedPlayerStatDoc {
  playerId: string;
  username: string;
  countryCode?: string;
  muName?: string;
  avatarUrl?: string;
  level?: number;
  weeklyDamage?: number;
  totalDamage?: number;
  wealth?: number;
  searchCount: number;
  lastSearchedAt?: unknown;
}

export interface GlobalSearchMetrics {
  totalSearches: number;
  uniquePlayersCount: number;
}

export function isSignedInVerifiedAdmin(): boolean {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  return (user.email || '').toLowerCase() === ADMIN_EMAIL.toLowerCase();
}

function sanitizeId(raw: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
  return cleaned || 'unknown';
}

export async function fetchGlobalSearchMetrics(): Promise<GlobalSearchMetrics | null> {
  const path = 'app_metrics';
  try {
    const snap = await getDoc(doc(db, path, 'global'));
    if (!snap.exists()) return { totalSearches: 0, uniquePlayersCount: 0 };
    const data = snap.data() as Partial<GlobalSearchMetrics>;
    return {
      totalSearches: Number(data.totalSearches ?? 0),
      uniquePlayersCount: Number(data.uniquePlayersCount ?? 0),
    };
  } catch (err) {
    console.warn('Could not read app_metrics/global:', err);
    return null;
  }
}

export async function fetchTopSearchedPlayers(max = 12): Promise<SavedPlayerStatDoc[]> {
  const path = 'player_stats';
  try {
    const q = query(
      collection(db, path),
      where('searchCount', '>=', 1),
      orderBy('searchCount', 'desc'),
      limit(max)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as SavedPlayerStatDoc);
  } catch (err) {
    console.warn('Could not list player_stats:', err);
    return [];
  }
}

export async function recordPlayerSearchInFirestore(citizen: CitizenSnapshot): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;

  const pid = sanitizeId(citizen.id || citizen.username);
  const playerRef = doc(db, 'player_stats', pid);
  const globalRef = doc(db, 'app_metrics', 'global');

  try {
    const [existingPlayer, existingGlobal] = await Promise.all([
      getDoc(playerRef),
      getDoc(globalRef),
    ]);

    const isNewPlayer = !existingPlayer.exists();
    const batch = writeBatch(db);

    const payload = {
      playerId: pid,
      username: String(citizen.username || pid).slice(0, 80),
      countryCode: String(citizen.countryCode || 'xx').slice(0, 10),
      muName: String(citizen.muName || '').slice(0, 100),
      avatarUrl: String(citizen.avatarUrl || '').slice(0, 300),
      level: Math.max(0, Math.min(500, Number(citizen.level || 0))),
      weeklyDamage: Math.max(0, Number(citizen.weeklyDamage || 0)),
      totalDamage: Math.max(0, Number(citizen.totalDamage || 0)),
      wealth: Math.max(0, Number(citizen.wealth || 0)),
      searchCount: isNewPlayer ? 1 : increment(1),
      lastSearchedAt: serverTimestamp(),
    };

    if (isNewPlayer) {
      batch.set(playerRef, payload);
    } else {
      batch.update(playerRef, payload);
    }

    if (!existingGlobal.exists()) {
      batch.set(globalRef, {
        totalSearches: 1,
        uniquePlayersCount: isNewPlayer ? 1 : 1,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(globalRef, {
        totalSearches: increment(1),
        uniquePlayersCount: isNewPlayer ? increment(1) : existingGlobal.data().uniquePlayersCount ?? 1,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `player_stats/${pid}`);
  }
}

export async function fetchCustomRolesFromFirestore(): Promise<CustomRoleRule[]> {
  const path = 'custom_roles';
  try {
    const q = query(collection(db, path), where('active', '==', true), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: String(data.roleId || d.id),
        labelAr: String(data.labelAr || ''),
        descriptionAr: String(data.descriptionAr || ''),
        category: (data.category as CustomRoleRule['category']) || 'special',
        colorHex: String(data.colorHex || '#06b6d4'),
        targetUsername: data.targetUsername ? String(data.targetUsername) : undefined,
        minLevel: typeof data.minLevel === 'number' ? data.minLevel : undefined,
        maxWeeklyDamage: typeof data.maxWeeklyDamage === 'number' ? data.maxWeeklyDamage : undefined,
        minWealth: typeof data.minWealth === 'number' ? data.minWealth : undefined,
        active: Boolean(data.active),
        source: 'firestore',
      };
    });
  } catch (err) {
    console.warn('Could not read custom_roles:', err);
    return [];
  }
}

export async function saveCustomRoleInFirestore(role: CustomRoleRule): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('يجب تسجيل الدخول بحساب المشرف لحفظ الرولات في قاعدة البيانات.');
  }
  const rid = sanitizeId(role.id);
  const path = `custom_roles/${rid}`;
  try {
    const docData: Record<string, unknown> = {
      roleId: rid,
      labelAr: role.labelAr.trim().slice(0, 80),
      descriptionAr: (role.descriptionAr || '').trim().slice(0, 240),
      category: role.category,
      colorHex: /^#[0-9a-fA-F]{3,8}$/.test(role.colorHex || '') ? role.colorHex : '#06b6d4',
      active: true,
      createdBy: user.uid,
      createdAt: serverTimestamp(),
    };
    if (role.targetUsername?.trim()) docData.targetUsername = role.targetUsername.trim().slice(0, 80);
    if (typeof role.minLevel === 'number' && role.minLevel >= 0) docData.minLevel = role.minLevel;
    if (typeof role.maxWeeklyDamage === 'number' && role.maxWeeklyDamage >= 0) docData.maxWeeklyDamage = role.maxWeeklyDamage;
    if (typeof role.minWealth === 'number' && role.minWealth >= 0) docData.minWealth = role.minWealth;
    await setDoc(doc(db, 'custom_roles', rid), docData);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteCustomRoleInFirestore(roleId: string): Promise<void> {
  const rid = sanitizeId(roleId);
  try {
    await deleteDoc(doc(db, 'custom_roles', rid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `custom_roles/${rid}`);
  }
}

export async function saveHistorySnapshotToFirestore(point: GrowthSnapshotPoint): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const dateKey = new Date().toISOString().slice(0, 10);
  const sid = sanitizeId(`${point.entityType}_${point.entityId}_${dateKey}`);
  try {
    await setDoc(doc(db, 'history_snapshots', sid), {
      snapshotId: sid,
      entityType: point.entityType,
      entityId: sanitizeId(point.entityId),
      entityName: point.entityName.slice(0, 100),
      weeklyDamage: Math.max(0, Number(point.weeklyDamage || 0)),
      totalDamage: Math.max(0, Number(point.totalDamage || 0)),
      wealth: Math.max(0, Number(point.wealth || 0)),
      recordedBy: user.uid,
      recordedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Skipped history snapshot save:', err);
  }
}

export async function fetchHistorySnapshotsForGrowth(entityType: 'country' | 'player' | 'alliance'): Promise<GrowthSnapshotPoint[]> {
  try {
    const q = query(
      collection(db, 'history_snapshots'),
      where('entityType', '==', entityType),
      limit(200)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      const rawTime = data.recordedAt as { toDate?: () => Date } | undefined;
      return {
        entityType,
        entityId: String(data.entityId || ''),
        entityName: String(data.entityName || ''),
        weeklyDamage: Number(data.weeklyDamage || 0),
        totalDamage: Number(data.totalDamage || 0),
        wealth: Number(data.wealth || 0),
        recordedAt: rawTime?.toDate ? rawTime.toDate().toISOString() : new Date().toISOString(),
      };
    });
  } catch (err) {
    console.warn('Could not read history_snapshots:', err);
    return [];
  }
}

export async function saveCitizensDirectoryToFirestore(citizens: CitizenSnapshot[]): Promise<number> {
  if (!isSignedInVerifiedAdmin() || citizens.length === 0) return 0;
  let saved = 0;
  const CHUNK_SIZE = 350; // Stay safely under Firestore's 500-op batch limit

  for (let i = 0; i < citizens.length; i += CHUNK_SIZE) {
    const chunk = citizens.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    let ops = 0;

    for (const c of chunk) {
      const rawId = c.id || '';
      if (!rawId || rawId.startsWith('demo-')) continue;
      const cid = sanitizeId(rawId);
      const playstyle =
        c.playstyle === 'war' || c.playstyle === 'eco' || c.playstyle === 'looter' || c.playstyle === 'hybrid'
          ? c.playstyle
          : 'war';

      const docData: Record<string, unknown> = {
        citizenId: cid,
        username: String(c.username || cid).slice(0, 80),
        countryId: String(c.countryId || '').slice(0, 64),
        countryName: String(c.countryName || '').slice(0, 80),
        countryCode: String(c.countryCode || 'xx').slice(0, 10),
        muId: String(c.muId || '').slice(0, 64),
        muName: String(c.muName || '').slice(0, 100),
        avatarUrl: String(c.avatarUrl || '').slice(0, 300),
        level: Math.max(0, Math.min(500, Number(c.level || 0))),
        weeklyDamage: Math.max(0, Number(c.weeklyDamage || 0)),
        totalDamage: Math.max(0, Number(c.totalDamage || 0)),
        wealth: Math.max(0, Number(c.wealth || 0)),
        playstyle,
        isPilled: Boolean(c.isPilled),
        hasDebuff: Boolean(c.hasDebuff),
        isPillReady: Boolean(c.isPillReady),
        lastConnectionAt: String(c.lastConnectionAt || '').slice(0, 48),
        updatedAt: serverTimestamp(),
      };

      batch.set(doc(db, 'citizens_directory', cid), docData, { merge: true });
      ops++;
    }

    if (ops > 0) {
      try {
        await batch.commit();
        saved += ops;
      } catch (err) {
        console.warn('Could not save citizens_directory batch:', err);
      }
    }
  }

  return saved;
}

export async function fetchCitizensDirectoryFromFirestore(): Promise<CitizenSnapshot[]> {
  try {
    const q = query(collection(db, 'citizens_directory'), where('level', '>=', 0));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      const weeklyDamage = Number(data.weeklyDamage || 0);
      const playstyle = (data.playstyle as CitizenSnapshot['playstyle']) || 'war';
      return {
        id: String(data.citizenId || d.id),
        username: String(data.username || d.id),
        countryId: String(data.countryId || ''),
        countryName: String(data.countryName || 'غير معروف'),
        countryCode: String(data.countryCode || 'xx'),
        muId: data.muId ? String(data.muId) : undefined,
        muName: data.muName ? String(data.muName) : undefined,
        avatarUrl: data.avatarUrl ? String(data.avatarUrl) : undefined,
        level: Number(data.level || 0),
        weeklyDamage,
        totalDamage: Number(data.totalDamage || 0),
        estimatedDailyDamage: Math.round(weeklyDamage / 7),
        wealth: Number(data.wealth || 0),
        playstyle,
        isPilled: Boolean(data.isPilled),
        hasDebuff: Boolean(data.hasDebuff),
        isPillReady: Boolean(data.isPillReady),
        buffsPercent: data.isPilled ? 60 : 0,
        debuffsPercent: data.hasDebuff ? 20 : 0,
        hungerCurrent: 0,
        hungerMax: 4,
        healthCurrent: 0,
        healthMax: 100,
        energyCurrent: 0,
        energyMax: 100,
        skills: {},
        lastConnectionAt: data.lastConnectionAt ? String(data.lastConnectionAt) : undefined,
        source: 'live',
      };
    });
  } catch (err) {
    console.warn('Could not read citizens_directory:', err);
    return [];
  }
}

