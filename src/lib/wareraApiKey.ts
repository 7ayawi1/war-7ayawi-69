const WARERA_KEY_STORAGE = 'war7ayawi_user_warera_api_key_v1';

export function loadUserWarEraApiKey(): string {
  try {
    return window.localStorage.getItem(WARERA_KEY_STORAGE)?.trim() ?? '';
  } catch {
    return '';
  }
}

export function saveUserWarEraApiKey(key: string): void {
  try {
    const cleaned = key.trim();
    if (!cleaned) {
      window.localStorage.removeItem(WARERA_KEY_STORAGE);
    } else {
      window.localStorage.setItem(WARERA_KEY_STORAGE, cleaned);
    }
  } catch {
    // ignore storage errors
  }
}

export function getWarEraRequestHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const key = typeof window !== 'undefined' ? loadUserWarEraApiKey() : '';
  if (!key) return { ...extra };
  return {
    ...extra,
    'X-WarEra-Api-Key': key,
  };
}
