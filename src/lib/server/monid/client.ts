import { MONID_API_KEY } from '$app/env/private';
import { MONID_BASE_URL, MONID_MCP_URL, MONID_FREE_PROVIDER, platformForPath } from './constants';
import { assertFreeEndpoint, evaluateEndpoint } from './policy';
import { cacheGet, cacheSet, cacheKey } from './cache';
import { checkQuota, consumeQuota, getQuotaSnapshot } from './quota';
import type { EndpointPriceCheck, MonidCallAudit, QuotaSnapshot } from './types';

export type MonidClientConfig = {
	apiKey?: string;
	baseUrl?: string;
};

export type MonidTransportResult = {
	ok: boolean;
	status: number;
	data: unknown;
	durationMs: number;
	error?: string;
};

function getEnvApiKey(_platform?: unknown): string | undefined {
	if (typeof MONID_API_KEY === 'string' && MONID_API_KEY.trim()) return MONID_API_KEY.trim();
	const pe = (globalThis as unknown as { process?: { env?: Record<string, string | undefined> } }).process?.env;
	const p = pe?.MONID_API_KEY;
	if (typeof p === 'string' && p.trim()) return p.trim();
	return undefined;
}

export class MonidClient {
	private apiKey: string | undefined;
	private baseUrl: string;

	constructor(config: MonidClientConfig = {}) {
		this.apiKey = config.apiKey;
		this.baseUrl = config.baseUrl || MONID_BASE_URL;
	}

	setApiKey(key: string | undefined): void {
		this.apiKey = key?.trim() || undefined;
	}

	isConfigured(): boolean {
		return Boolean(this.apiKey && this.apiKey.length > 0);
	}

	private resolveApiKey(platform?: unknown): string | undefined {
		return this.apiKey || getEnvApiKey(platform);
	}

	private authHeaders(apiKey: string): Record<string, string> {
		return {
			Authorization: `Bearer ${apiKey}`,
			'Content-Type': 'application/json',
			Accept: 'application/json'
		};
	}

	async discover(query: string, platform?: unknown): Promise<MonidTransportResult> {
		const apiKey = this.resolveApiKey(platform);
		if (!apiKey) return notConfigured();
		const q = query.trim().slice(0, 200);
		const cacheK = cacheKey(['discover', q]);
		const cached = cacheGet<MonidTransportResult>(cacheK);
		if (cached) return cached;
		const quota = checkQuota(false);
		if (!quota.allowed) return quotaBlocked(quota);
		const start = Date.now();
		let result: MonidTransportResult;
		try {
			const res = await fetch(`${this.baseUrl}/v1/discover`, {
				method: 'POST',
				headers: this.authHeaders(apiKey),
				body: JSON.stringify({ query: q }),
				signal: AbortSignal.timeout(20000)
			});
			const text = await res.text();
			let data: unknown = null;
			try {
				data = text ? JSON.parse(text) : null;
			} catch {
				data = { raw: text.slice(0, 4000) };
			}
			result = { ok: res.ok, status: res.status, data, durationMs: Date.now() - start };
			if (res.ok) consumeQuota(false);
		} catch (err) {
			result = { ok: false, status: 0, data: null, durationMs: Date.now() - start, error: err instanceof Error ? err.message : String(err) };
		}
		cacheSet(cacheK, result, 5 * 60 * 1000);
		return result;
	}

	async inspect(endpointOrTool: string, platform?: unknown): Promise<MonidTransportResult & { price: number | null; priceCheck: EndpointPriceCheck }> {
		const apiKey = this.resolveApiKey(platform);
		if (!apiKey) {
			const pc = evaluateEndpoint(endpointOrTool, null);
			return { ...notConfigured(), price: null, priceCheck: pc };
		}
		const cacheK = cacheKey(['inspect', endpointOrTool]);
		const cached = cacheGet<MonidTransportResult & { price: number | null; priceCheck: EndpointPriceCheck }>(cacheK);
		if (cached) return cached;
		const quota = checkQuota(false);
		if (!quota.allowed) {
			const pc = evaluateEndpoint(endpointOrTool, null);
			return { ...quotaBlocked(quota), price: null, priceCheck: pc };
		}
		const start = Date.now();
		let data: unknown = null;
		let status = 0;
		let ok = false;
		let error: string | undefined;
		let price: number | null = null;
		try {
			const res = await fetch(`${this.baseUrl}/v1/inspect`, {
				method: 'POST',
				headers: this.authHeaders(apiKey),
				body: JSON.stringify({ provider: MONID_FREE_PROVIDER, endpoint: endpointOrTool }),
				signal: AbortSignal.timeout(20000)
			});
			status = res.status;
			ok = res.ok;
			const text = await res.text();
			try {
				data = text ? JSON.parse(text) : null;
			} catch {
				data = { raw: text.slice(0, 4000) };
			}
			price = extractPrice(data);
			if (res.ok) consumeQuota(false);
		} catch (err) {
			error = err instanceof Error ? err.message : String(err);
		}
		const priceCheck = evaluateEndpoint(endpointOrTool, price);
		const result = { ok, status, data, durationMs: Date.now() - start, error, price, priceCheck };
		cacheSet(cacheK, result, 10 * 60 * 1000);
		return result;
	}

	async run(path: string, input: Record<string, unknown>, platform?: unknown): Promise<MonidTransportResult & { priceCheck: EndpointPriceCheck }> {
		// Free-only gate: inspect first to validate live price.
		const inspected = await this.inspect(path, platform);
		const priceCheck = inspected.priceCheck;
		if (!priceCheck.isFree) {
			return {
				ok: false,
				status: 403,
				data: null,
				durationMs: 0,
				error: `FREE_TIER_BLOCKED: ${path} (${priceCheck.reason})`,
				priceCheck
			};
		}
		// Even if inspect failed to give a price, block.
		try {
			assertFreeEndpoint(path, inspected.price);
		} catch (e) {
			return { ok: false, status: 403, data: null, durationMs: 0, error: String(e), priceCheck };
		}

		const apiKey = this.resolveApiKey(platform);
		if (!apiKey) return { ...notConfigured(), priceCheck };

		const quota = checkQuota(true);
		if (!quota.allowed) return { ...quotaBlocked(quota), priceCheck };

		const start = Date.now();
		let result: MonidTransportResult;
		try {
			const res = await fetch(`${this.baseUrl}/v1/run`, {
				method: 'POST',
				headers: this.authHeaders(apiKey),
				body: JSON.stringify({ provider: MONID_FREE_PROVIDER, endpoint: path, input: { body: input } }),
				signal: AbortSignal.timeout(30000)
			});
			const text = await res.text();
			let data: unknown = null;
			try {
				data = text ? JSON.parse(text) : null;
			} catch {
				data = { raw: text.slice(0, 4000) };
			}
			result = { ok: res.ok, status: res.status, data, durationMs: Date.now() - start };
			if (res.ok) consumeQuota(true);
			if (res.status === 429) {
				// defer; do not retry here
			}
		} catch (err) {
			result = { ok: false, status: 0, data: null, durationMs: Date.now() - start, error: err instanceof Error ? err.message : String(err) };
		}
		return { ...result, priceCheck };
	}

	health(platform?: unknown): { configured: boolean; quota: QuotaSnapshot } {
		return { configured: this.isConfigured() || Boolean(getEnvApiKey(platform)), quota: getQuotaSnapshot() };
	}
}

function notConfigured(): MonidTransportResult {
	return { ok: false, status: 503, data: null, durationMs: 0, error: 'MONID_API_KEY is not configured server-side.' };
}
function quotaBlocked(q: { reason?: string; retryAfterSeconds?: number }): MonidTransportResult {
	return { ok: false, status: 429, data: null, durationMs: 0, error: `QUOTA_EXHAUSTED: ${q.reason ?? 'quota'}; retry after ${q.retryAfterSeconds ?? 0}s` };
}

function numberFromUnknown(value: unknown): number | null {
	if (typeof value === 'number' && Number.isFinite(value)) return value;
	if (typeof value === 'string') {
		const n = Number(value);
		if (Number.isFinite(n)) return n;
	}
	return null;
}

function extractPrice(data: unknown): number | null {
	const d = data as Record<string, unknown> | null;
	if (!d || typeof d !== 'object') return null;

	// Monid inspect returns { price: { type, amount: { value, currency } } }.
	const price = d.price;
	if (typeof price === 'number' && Number.isFinite(price)) return price;
	if (price && typeof price === 'object') {
		const p = price as Record<string, unknown>;
		for (const key of ['value', 'amount', 'cost', 'usd']) {
			const direct = numberFromUnknown(p[key]);
			if (direct !== null) return direct;
		}
		const amount = p.amount;
		if (amount && typeof amount === 'object') {
			const a = amount as Record<string, unknown>;
			for (const key of ['value', 'amount', 'cost', 'usd']) {
				const nested = numberFromUnknown(a[key]);
				if (nested !== null) return nested;
			}
		}
	}

	// Common flat fields.
	for (const key of ['cost', 'amount', 'price_usd', 'priceUsd']) {
		const v = numberFromUnknown(d[key]);
		if (v !== null) return v;
	}

	// nested
	if (d.pricing && typeof d.pricing === 'object') {
		return extractPrice(d.pricing);
	}
	if (d.metadata && typeof d.metadata === 'object') {
		return extractPrice(d.metadata);
	}
	return null;
}

export const monidClient = new MonidClient();
export { MONID_MCP_URL };
