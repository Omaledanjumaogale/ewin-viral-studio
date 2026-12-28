type Entry = { value: unknown; expiresAt: number };

const store = new Map<string, Entry>();

export function cacheGet<T = unknown>(key: string): T | undefined {
	const e = store.get(key);
	if (!e) return undefined;
	if (Date.now() > e.expiresAt) {
		store.delete(key);
		return undefined;
	}
	return e.value as T;
}

export function cacheSet(key: string, value: unknown, ttlMs: number): void {
	store.set(key, { value, expiresAt: Date.now() + ttlMs });
}

export function cacheKey(parts: (string | number | boolean | null | undefined)[]): string {
	return parts.map((p) => (p === null || p === undefined ? '' : String(p))).join('|');
}