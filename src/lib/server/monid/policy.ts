import { FREE_ENDPOINT_ALLOWLIST } from './constants';
import type { EndpointPriceCheck } from './types';

/**
 * Free-only policy gate. A call is allowed only when:
 *  - the path is on the hard allowlist, AND
 *  - the live price is known and exactly zero.
 * Missing/ambiguous/non-zero prices are blocked (fail-closed).
 */
export function isAllowlistedPath(path: string): boolean {
	return FREE_ENDPOINT_ALLOWLIST.has(path);
}

export function evaluateEndpoint(path: string, livePrice: number | null): EndpointPriceCheck {
	const checkedAt = new Date().toISOString();
	const allowlisted = isAllowlistedPath(path);
	if (!allowlisted) {
		return {
			path,
			isAllowlisted: false,
			price: livePrice,
			isFree: false,
			checkedAt,
			reason: 'NOT_ALLOWLISTED'
		};
	}
	if (livePrice === null) {
		return {
			path,
			isAllowlisted: true,
			price: null,
			isFree: false,
			checkedAt,
			reason: 'PRICE_UNKNOWN'
		};
	}
	if (livePrice !== 0) {
		return {
			path,
			isAllowlisted: true,
			price: livePrice,
			isFree: false,
			checkedAt,
			reason: 'NON_ZERO_PRICE'
		};
	}
	return {
		path,
		isAllowlisted: true,
		price: 0,
		isFree: true,
		checkedAt
	};
}

export function assertFreeEndpoint(path: string, livePrice: number | null): void {
	const check = evaluateEndpoint(path, livePrice);
	if (!check.isFree) {
		throw new Error(`FREE_TIER_BLOCKED: ${path} (${check.reason ?? 'blocked'})`);
	}
}