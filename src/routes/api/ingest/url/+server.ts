import { json } from '@sveltejs/kit';
import { IngestError, ingestUrl } from '#lib/server/ingest';
import { getAiBinding } from '#lib/server/ai';

export async function POST({ request, locals, platform }: { request: Request; locals: App.Locals; platform?: unknown }) {
	if (!locals.user) {
		return json({ ok: false, error: 'Sign in to fetch and analyze content.' }, { status: 401 });
	}
	let payload: { url?: string; language?: string };
	try {
		payload = (await request.json()) as { url?: string; language?: string };
	} catch {
		return json({ ok: false, error: 'Send a JSON body with a url field.' }, { status: 400 });
	}
	const url = String(payload?.url ?? '').trim();
	if (!url) return json({ ok: false, error: 'Enter a content URL.' }, { status: 400 });
	try {
		const result = await ingestUrl(url, {
			ai: getAiBinding(platform),
			language: typeof payload.language === 'string' ? payload.language : undefined
		});
		return json(result);
	} catch (err) {
		const status = err instanceof IngestError ? err.status : 500;
		const message = err instanceof Error ? err.message : 'The content could not be read.';
		return json({ ok: false, error: message }, { status });
	}
}
