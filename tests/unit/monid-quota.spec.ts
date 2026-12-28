import { test, expect } from '@playwright/test';

import { INTERNAL_HOURLY_LIMIT, INTERNAL_DAILY_LIMIT, INTERNAL_TOTAL_DAILY_LIMIT } from '../../src/lib/server/monid/constants.ts';
import { checkQuota, consumeQuota, getQuotaSnapshot, resetQuotaForTests } from '../../src/lib/server/monid/quota.ts';

const RealDate = Date;

function freezeDate(iso: string): void {
	const fixed = new RealDate(iso).getTime();
	class FrozenDate extends RealDate {
		constructor(...args: unknown[]) {
			if (args.length === 0) super(fixed);
			else super(...(args as [never]));
		}
		static now(): number {
			return fixed;
		}
	}
	(global as { Date: DateConstructor }).Date = FrozenDate as unknown as DateConstructor;
}

function restoreDate(): void {
	(global as { Date: DateConstructor }).Date = RealDate;
}

function nextHourIso(iso: string): string {
	const date = new RealDate(iso);
	date.setUTCHours(date.getUTCHours() + 1, 0, 0, 0);
	return date.toISOString();
}

test.beforeEach(() => {
	restoreDate();
	resetQuotaForTests();
});

test.afterEach(() => {
	restoreDate();
	resetQuotaForTests();
});

test('quota starts empty with configured limits', () => {
	const snapshot = getQuotaSnapshot();
	expect(snapshot.hourlyUsed).toBe(0);
	expect(snapshot.dailyUsed).toBe(0);
	expect(snapshot.hourlyLimit).toBe(INTERNAL_HOURLY_LIMIT);
	expect(snapshot.dailyLimit).toBe(INTERNAL_DAILY_LIMIT);
	expect(snapshot.resetAtUtc.endsWith('Z')).toBe(true);
	expect(snapshot.hourResetAt.endsWith('Z')).toBe(true);
});

test('consumeQuota increments hourly, social daily and total counters', () => {
	expect(checkQuota(true).allowed).toBe(true);
	consumeQuota(true);
	const snapshot = getQuotaSnapshot();
	expect(snapshot.hourlyUsed).toBe(1);
	expect(snapshot.dailyUsed).toBe(1);
});

test('non-social consumption does not increment social daily counter', () => {
	consumeQuota(false);
	const snapshot = getQuotaSnapshot();
	expect(snapshot.hourlyUsed).toBe(1);
	expect(snapshot.dailyUsed).toBe(0);
});

test('hourly quota blocks after the configured limit', () => {
	for (let i = 0; i < INTERNAL_HOURLY_LIMIT; i += 1) consumeQuota(false);
	const result = checkQuota(false);
	expect(result.allowed).toBe(false);
	expect(result.reason).toBe('HOURLY_QUOTA_EXHAUSTED');
	expect(typeof result.retryAfterSeconds).toBe('number');
});

test('resetQuotaForTests clears all counters', () => {
	consumeQuota(true);
	resetQuotaForTests();
	const snapshot = getQuotaSnapshot();
	expect(snapshot.hourlyUsed).toBe(0);
	expect(snapshot.dailyUsed).toBe(0);
});

test('social daily quota blocks after the configured limit', () => {
	let current = '2026-01-01T00:00:00.000Z';
	let consumedSocial = 0;
	while (consumedSocial < INTERNAL_DAILY_LIMIT) {
		freezeDate(current);
		const batch = Math.min(INTERNAL_HOURLY_LIMIT, INTERNAL_DAILY_LIMIT - consumedSocial);
		for (let i = 0; i < batch; i += 1) {
			consumeQuota(true);
			consumedSocial += 1;
		}
		current = nextHourIso(current);
	}
	freezeDate(current);
	const result = checkQuota(true);
	expect(result.allowed).toBe(false);
	expect(result.reason).toBe('DAILY_SOCIAL_QUOTA_EXHAUSTED');
});

test('total daily quota blocks after the configured limit', () => {
	let current = '2026-01-01T00:00:00.000Z';
	let consumedTotal = 0;
	while (consumedTotal < INTERNAL_TOTAL_DAILY_LIMIT) {
		freezeDate(current);
		const batch = Math.min(INTERNAL_HOURLY_LIMIT, INTERNAL_TOTAL_DAILY_LIMIT - consumedTotal);
		for (let i = 0; i < batch; i += 1) {
			consumeQuota(false);
			consumedTotal += 1;
		}
		current = nextHourIso(current);
	}
	freezeDate(current);
	const result = checkQuota(false);
	expect(result.allowed).toBe(false);
	expect(result.reason).toBe('DAILY_TOTAL_QUOTA_EXHAUSTED');
});
