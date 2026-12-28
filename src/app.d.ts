// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		interface SessionUser {
			_id: string;
			name: string;
			email: string;
			role: string;
			org: string;
			accountType?: string;
			status?: string;
			country?: string;
			currency?: string;
			hubUserId?: string;
			hubLinkedAt?: string;
			createdAt?: string;
		}
		// interface Error {}
		interface Locals {
			user: SessionUser | null;
			sessionToken: string | null;
		}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
