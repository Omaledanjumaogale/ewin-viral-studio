export const theme = $state({ light: false });

function applyTheme(light: boolean) {
	if (typeof document === 'undefined') return;
	document.documentElement.classList.toggle('light', light);
	document.documentElement.classList.remove('dark');
	const meta = document.querySelector('meta[name="theme-color"]');
	if (meta) meta.setAttribute('content', light ? '#F2F8F4' : '#07110C');
}

export function initTheme() {
	if (typeof window === 'undefined') return;
	try {
		const saved = localStorage.getItem('lightMode');
		const light = saved === 'true' || (saved === null && localStorage.getItem('darkMode') === 'true');
		theme.light = light;
		applyTheme(light);
	} catch {
		// storage may be blocked; keep the default theme
	}
}

export function toggleTheme() {
	theme.light = !theme.light;
	applyTheme(theme.light);
	try {
		localStorage.setItem('lightMode', theme.light ? 'true' : 'false');
		localStorage.removeItem('darkMode');
	} catch {
		// storage may be blocked; the theme still changes for this visit
	}
}
