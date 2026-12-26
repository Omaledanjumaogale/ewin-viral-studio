// Public Convex deployment URL. VITE_CONVEX_URL can override it at build time.
// The fallback keeps the production build working when the build environment
// does not define VITE_CONVEX_URL.
export const DEFAULT_CONVEX_URL = 'https://clear-frog-565.eu-west-1.convex.cloud';

export const CONVEX_URL =
	(import.meta.env.VITE_CONVEX_URL as string | undefined)?.trim() || DEFAULT_CONVEX_URL;
