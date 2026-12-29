import type { CitizenSnapshot, UnifiedPlayerProfile } from '../types/warera';

const PROFILE_STORAGE_KEY = 'war7ayawi_player_profile_v2';

export const DEFAULT_UNIFIED_PROFILE: UnifiedPlayerProfile = {
  username: 'مقاتل عراقي',
  userId: '',
  level: 30,
  playstyle: 'war',
  preferredWeapon: 'sniper',
  ammoCode: 'heavyAmmo',
  foodCode: 'steak',
  hqBonusPct: 25,
  companiesOwned: 2,
  workersCount: 2,
  skills: {
    attack: 7,
    criticalChance: 7,
    criticalDamages: 6,
    precision: 6,
    health: 4,
    hunger: 5,
    armor: 3,
    dodge: 3,
    lootChance: 3,
  },
};

export function loadUnifiedProfile(): UnifiedPlayerProfile {
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return DEFAULT_UNIFIED_PROFILE;
    const parsed = JSON.parse(raw) as Partial<UnifiedPlayerProfile>;
    return {
      ...DEFAULT_UNIFIED_PROFILE,
      ...parsed,
      skills: {
        ...DEFAULT_UNIFIED_PROFILE.skills,
        ...(parsed.skills ?? {}),
      },
    };
  } catch {
    return DEFAULT_UNIFIED_PROFILE;
  }
}

export function saveUnifiedProfile(profile: UnifiedPlayerProfile): void {
  try {
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage limits
  }
}

export function citizenToUnifiedProfile(
  citizen: CitizenSnapshot,
  prev: UnifiedPlayerProfile = DEFAULT_UNIFIED_PROFILE
): UnifiedPlayerProfile {
  return {
    ...prev,
    username: citizen.username,
    userId: citizen.id,
    level: Math.max(1, citizen.level || prev.level),
    playstyle: citizen.playstyle || prev.playstyle,
    skills: {
      ...prev.skills,
      ...citizen.skills,
    },
  };
}
