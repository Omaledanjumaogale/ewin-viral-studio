import { test, expect } from '@playwright/test';

import { FREE_ENDPOINT_ALLOWLIST } from '../../src/lib/server/monid/constants.ts';
import { isAllowlistedPath, evaluateEndpoint, assertFreeEndpoint } from '../../src/lib/server/monid/policy.ts';

test('free endpoint allowlist has the expected size', () => {
	expect(FREE_ENDPOINT_ALLOWLIST.size).toBe(17);
});

test('isAllowlistedPath accepts every allowlisted path', () => {
	for (const path of FREE_ENDPOINT_ALLOWLIST) {
		expect(isAllowlistedPath(path), path).toBe(true);
	}
});

test('isAllowlistedPath rejects unknown and malformed paths', () => {
	const rejected = ['', '/free/tiktok/search/', '/FREE/tiktok/search', '/free/tiktok/search?x=1', '/paid/tiktok/search', '/free/instagram/search', '/free/tiktok/unknown'];
	for (const path of rejected) {
		expect(isAllowlistedPath(path), path).toBe(false);
	}
});

test('evaluateEndpoint blocks non-allowlisted paths even at zero price', () => {
	const result = evaluateEndpoint('/not/allowed', 0);
	expect(result.isAllowlisted).toBe(false);
	expect(result.isFree).toBe(false);
	expect(result.reason).toBe('NOT_ALLOWLISTED');
});

test('evaluateEndpoint blocks unknown prices', () => {
	const result = evaluateEndpoint('/free/tiktok/search', null);
	expect(result.isAllowlisted).toBe(true);
	expect(result.isFree).toBe(false);
	expect(result.reason).toBe('PRICE_UNKNOWN');
	expect(result.price).toBeNull();
});

test('evaluateEndpoint blocks non-zero prices', () => {
	const result = evaluateEndpoint('/free/tiktok/search', 0.001);
	expect(result.isAllowlisted).toBe(true);
	expect(result.isFree).toBe(false);
	expect(result.reason).toBe('NON_ZERO_PRICE');
	expect(result.price).toBe(0.001);
});

test('evaluateEndpoint allows only an allowlisted path with exact zero price', () => {
	for (const path of FREE_ENDPOINT_ALLOWLIST) {
		const result = evaluateEndpoint(path, 0);
		expect(result.isAllowlisted, path).toBe(true);
		expect(result.isFree, path).toBe(true);
		expect(result.price, path).toBe(0);
		expect(result.reason, path).toBeUndefined();
	}
});

test('assertFreeEndpoint throws for blocked endpoints and not for free endpoints', () => {
	expect(() => assertFreeEndpoint('/free/tiktok/search', null)).toThrow(/FREE_TIER_BLOCKED/);
	expect(() => assertFreeEndpoint('/free/tiktok/search', 1)).toThrow(/FREE_TIER_BLOCKED/);
	expect(() => assertFreeEndpoint('/unknown', 0)).toThrow(/FREE_TIER_BLOCKED/);
	expect(() => assertFreeEndpoint('/free/tiktok/search', 0)).not.toThrow();
});
