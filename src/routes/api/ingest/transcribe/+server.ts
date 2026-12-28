import { json } from '@sveltejs/kit';
import { IngestError, transcribeToResult } from '#lib/server/ingest';
import { getAiBinding } from '#lib/server/ai';

const MAX_UPLOAD_BYTES = 24 * 1024 * 1024;

export async function POST({ request, locals, platform }: { request: Request; locals: App.Locals; platform?: unknown }) {
	if (!locals.user) {
		return json({ ok: false, error: 'Sign in to transcribe uploaded media.' }, { status: 401 });
	}
	const length = Number(request.headers.get('content-length') || 0);
	if (length > MAX_UPLOAD_BYTES + 1_000_000) {
		return json({ ok: false, error: 'The audio file is too large. Keep uploads under 24 MB (about 12 minutes of 16 kHz mono WAV).' }, { status: 413 });
	}
	try {
		const contentType = request.headers.get('content-type') || '';
		let bytes: Uint8Array;
		let mime = 'audio/wav';
		let fileName = 'upload.wav';
		let title: string | undefined;
		let language: string | undefined;
		let durationSec: number | undefined;

		if (contentType.includes('multipart/form-data')) {
			const form = await request.formData();
			const file = form.get('file');
			if (!(file instanceof Blob)) {
				return json({ ok: false, error: 'Attach an audio file in the file field.' }, { status: 400 });
			}
			bytes = new Uint8Array(await file.arrayBuffer());
			mime = file.type || String(form.get('mime') || 'audio/wav');
			fileName = String(form.get('fileName') || (file instanceof File ? file.name : '') || 'upload.wav').slice(0, 180);
			title = String(form.get('title') || '').trim() || undefined;
			language = String(form.get('language') || '').trim() || undefined;
			const duration = Number(form.get('durationSec') || 0);
			if (Number.isFinite(duration) && duration > 0) durationSec = duration;
		} else if (contentType.includes('application/json')) {
			const body = (await request.json()) as { base64?: string; mime?: string; fileName?: string; title?: string; language?: string; durationSec?: number };
			if (!body?.base64) return json({ ok: false, error: 'Send a base64 audio field or multipart file upload.' }, { status: 400 });
			const binary = atob(body.base64);
			bytes = new Uint8Array(binary.length);
			for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
			mime = body.mime || 'audio/wav';
			fileName = (body.fileName || 'upload.wav').slice(0, 180);
			title = body.title?.trim() || undefined;
			language = body.language?.trim() || undefined;
			durationSec = Number.isFinite(Number(body.durationSec)) && Number(body.durationSec) > 0 ? Number(body.durationSec) : undefined;
		} else {
			bytes = new Uint8Array(await request.arrayBuffer());
			mime = contentType || 'audio/wav';
			const decodeHeader = (name: string) => {
				const raw = request.headers.get(name);
				if (!raw) return undefined;
				try {
					return decodeURIComponent(raw);
				} catch {
					return raw;
				}
			};
			fileName = (decodeHeader('x-file-name') || 'upload.wav').slice(0, 180);
			title = decodeHeader('x-title')?.trim() || undefined;
			language = decodeHeader('x-language')?.trim() || undefined;
			const headerDuration = Number(decodeHeader('x-duration') || 0);
			if (Number.isFinite(headerDuration) && headerDuration > 0) durationSec = headerDuration;
		}

		if (!bytes.byteLength) return json({ ok: false, error: 'The audio file is empty.' }, { status: 400 });
		if (bytes.byteLength > MAX_UPLOAD_BYTES) {
			return json({ ok: false, error: 'The audio file is too large. Keep uploads under 24 MB.' }, { status: 413 });
		}
		const result = await transcribeToResult(getAiBinding(platform), bytes, mime, {
			title,
			fileName,
			language,
			durationSec
		});
		return json(result);
	} catch (err) {
		const status = err instanceof IngestError ? err.status : 500;
		const message = err instanceof Error ? err.message : 'Transcription failed.';
		return json({ ok: false, error: message }, { status });
	}
}
