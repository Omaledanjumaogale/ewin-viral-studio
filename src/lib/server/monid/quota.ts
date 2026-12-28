import { INTERNAL_DAILY_LIMIT, INTERNAL_HOURLY_LIMIT, INTERNAL_TOTAL_DAILY_LIMIT } from './constants';
import type { QuotaSnapshot } from './types';

// In-process counters. For multi-worker deployments these should be backed by a
// shared store (KV/Redis/Convex). This keeps the integration functional and
// fail-closed on a single isolate; document the limitation in the health report.
let hourlyUsed = 0;
let dailyUsed = 0;
let totalDailyUsed = 0;
let hourBucket = currentHourBucket();
let dayBucket = currentDayBucket();

function currentHourBucket(): string {
	const d = new Date();
	return `${d.getUTCFullYear()}-${d.getUTCMonth()}-${d.getUTCDate()}-${d.getUTCHours()}`;
}
function currentDayBucket(): string {
	const d = new Date();
	return `${d.getUTCFullYear()}-${d.getUTCMonth()}-${d.getUTCDate()}`;
}
function nextHourBoundary(): string {
	const d = new Date();
	d.setUTCMinutes(0, 0, 0);
	d.setUTCHours(d.getUTCHours() + 1);
	return d.toISOString();
}
function nextMidnightUtc(): string {
	const d = new Date();
	d.setUTCHours(24, 0, 0, 0);
	return d.toISOString();
}

function rollover(): void {
	const hb = currentHourBucket();
	if (hb !== hourBucket) {
		hourBucket = hb;
		hourlyUsed = 0;
	}
	const db = currentDayBucket();
	if (db !== dayBucket) {
		dayBucket = db;
		dailyUsed = 0;
		totalDailyUsed = 0;
	}
}

export function getQuotaSnapshot(): QuotaSnapshot {
	rollover();
	return {
		hourlyUsed,
		hourlyLimit: INTERNAL_HOURLY_LIMIT,
		dailyUsed,
		dailyLimit: INTERNAL_DAILY_LIMIT,
		resetAtUtc: nextMidnightUtc(),
		hourResetAt: nextHourBoundary()
	};
}

export type QuotaCheckResult = { allowed: boolean; reason?: string; retryAfterSeconds?: number };

export function checkQuota(social: boolean): QuotaCheckResult {
	rollover();
	if (hourlyUsed >= INTERNAL_HOURLY_LIMIT) {
		return { allowed: false, reason: 'HOURLY_QUOTA_EXHAUSTED', retryAfterSeconds: secondsUntil(nextHourBoundary()) };
	}
	if (social && dailyUsed >= INTERNAL_DAILY_LIMIT) {
		return { allowed: false, reason: 'DAILY_SOCIAL_QUOTA_EXHAUSTED', retryAfterSeconds: secondsUntil(nextMidnightUtc()) };
	}
	if (totalDailyUsed >= INTERNAL_TOTAL_DAILY_LIMIT) {
		return { allowed: false, reason: 'DAILY_TOTAL_QUOTA_EXHAUSTED', retryAfterSeconds: secondsUntil(nextMidnightUtc()) };
	}
	return { allowed: true };
}

function secondsUntil(iso: string): number {
	return Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 1000));
}

export function consumeQuota(social: boolean): void {
	rollover();
	hourlyUsed += 1;
	totalDailyUsed += 1;
	if (social) dailyUsed += 1;
}

export function resetQuotaForTests(): void {
	hourlyUsed = 0;
	dailyUsed = 0;
	totalDailyUsed = 0;
	hourBucket = currentHourBucket();
	dayBucket = currentDayBucket();
}