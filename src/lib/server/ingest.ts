import {
	analyzeText,
	buildHookCandidates,
	buildMarkdownNote,
	buildScript,
	buildSrt,
	buildVtt,
	clock,
	keywordsFromText,
	stripMarkup,
	transcriptTextFromSegments
} from '../analysis';
import type { HookCandidate, IngestResult, TranscribeResult, TranscriptSegment } from '../ingest-types';

/**
 * Server-side URL reader, YouTube caption extractor and Whisper transcription adapter.
 *
 * Patterns adapted from:
 * - jdepoix/youtube-transcript-api and OzzyCzech/readtube: watch page -> InnerTube player ->
 *   caption track selection (manual before auto) -> timed text parsing.
 * - JimmySadek/video-fetcher-to-markdown: archival Markdown note with YAML frontmatter,
 *   metadata table, provenance and descriptive errors.
 * - VidBee / OpenTranscribe / transcriber: audio normalisation, timestamped segments,
 *   SRT/WebVTT export and transcript editing data.
 * - readtube security model: caption download URLs are accepted only for YouTube hosts;
 *   article URLs reject private hosts and non-HTTP schemes.
 */

export type AiBinding = {
	run: (model: string, input: Record<string, unknown>) => Promise<unknown>;
};

export type IngestOptions = {
	ai?: AiBinding;
	language?: string;
	title?: string;
	durationSec?: number;
	fileName?: string;
};

export class IngestError extends Error {
	status: number;
	constructor(message: string, status = 400) {
		super(message);
		this.name = 'IngestError';
		this.status = status;
	}
}

const BROWSER_UA =
	'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const ANDROID_UA = 'com.google.android.youtube/20.10.38 (Linux; U; Android 11) gzip';
const IOS_UA = 'com.google.ios.youtube/20.10.38 (iPhone16,2; U; CPU iOS 18_1_0 like Mac OS X;)';
const FALLBACK_INNERTUBE_KEY = 'AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8';
const MAX_PAGE_BYTES = 3 * 1024 * 1024;
const MAX_MEDIA_BYTES = 24 * 1024 * 1024;
const MAX_TEXT_CHARS = 240_000;

const YOUTUBE_HOSTS = new Set([
	'youtube.com',
	'www.youtube.com',
	'm.youtube.com',
	'music.youtube.com',
	'youtu.be',
	'www.youtu.be',
	'youtube-nocookie.com',
	'www.youtube-nocookie.com'
]);

const NAMED_ENTITIES: Record<string, string> = {
	amp: '&',
	lt: '<',
	gt: '>',
	quot: '"',
	apos: "'",
	nbsp: ' ',
	ndash: '–',
	mdash: '—',
	hellip: '…',
	rsquo: '’',
	lsquo: '‘',
	rdquo: '”',
	ldquo: '“',
	copy: '©',
	reg: '®',
	trade: '™'
};

function decodeEntities(input: string) {
	return input.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]+);/gi, (match, entity: string) => {
		if (entity[0] === '#') {
			const hex = entity[1]?.toLowerCase() === 'x';
			const code = Number.parseInt(hex ? entity.slice(2) : entity.slice(1), hex ? 16 : 10);
			return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
		}
		return NAMED_ENTITIES[entity.toLowerCase()] ?? match;
	});
}

function cleanCueText(input: string) {
	return decodeEntities(input.replace(/<[^>]*>/g, ' '))
		.replace(/\[[♪♫]+\]/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();
}

function normalizeSegments(segments: TranscriptSegment[]) {
	const out: TranscriptSegment[] = [];
	for (const raw of segments) {
		const text = cleanCueText(raw.text || '');
		if (!text) continue;
		const start = Math.max(0, Number.isFinite(raw.start) ? raw.start : 0);
		const duration = Math.max(0, Number.isFinite(raw.duration) ? raw.duration : 0);
		const last = out[out.length - 1];
		if (last && last.text.toLowerCase() === text.toLowerCase()) {
			last.duration = Math.max(last.duration, start + duration - last.start);
			continue;
		}
		out.push({ start, duration, text });
	}
	return out;
}

/* ------------------------------------------------------------------ */
/* URL safety and fetch helpers                                         */
/* ------------------------------------------------------------------ */

function isPrivateHostname(hostname: string) {
	const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
	if (!host) return true;
	if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) return true;
	if (host === '::1' || host === '::' || host.startsWith('fc') || host.startsWith('fd') || host.startsWith('fe80:')) return true;
	if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
		const parts = host.split('.').map(Number);
		if (parts.some((part) => part < 0 || part > 255)) return true;
		const [a, b] = parts;
		if (a === 0 || a === 10 || a === 127 || a >= 224) return true;
		if (a === 169 && b === 254) return true;
		if (a === 172 && b >= 16 && b <= 31) return true;
		if (a === 192 && b === 168) return true;
		if (a === 100 && b >= 64 && b <= 127) return true;
	}
	return false;
}

function normalizeUrl(input: string, allowedHosts?: Set<string>) {
	let url: URL;
	try {
		url = new URL(input.trim());
	} catch {
		throw new IngestError('Enter a full URL that starts with http:// or https://.', 400);
	}
	if (!/^https?:$/.test(url.protocol)) throw new IngestError('Only http:// and https:// links are supported.', 400);
	if (url.username || url.password) throw new IngestError('Links with embedded credentials are not supported.', 400);
	if (isPrivateHostname(url.hostname)) throw new IngestError('Local and private network links are blocked for safety.', 400);
	if (allowedHosts) {
		const host = url.hostname.toLowerCase();
		const ok = [...allowedHosts].some((allowed) => host === allowed || host.endsWith(`.${allowed}`));
		if (!ok) throw new IngestError('This caption link does not point to a trusted YouTube host.', 400);
	}
	return url;
}

async function safeFetch(
	input: string,
	init: RequestInit & { timeoutMs?: number } = {},
	options: { allowedHosts?: Set<string>; timeoutMs?: number } = {}
) {
	let url = normalizeUrl(input, options.allowedHosts);
	const { timeoutMs, ...fetchInit } = init;
	for (let redirects = 0; redirects <= 5; redirects++) {
		const response = await fetch(url, {
			...fetchInit,
			redirect: 'manual',
			signal: AbortSignal.timeout(timeoutMs ?? options.timeoutMs ?? 25_000)
		});
		if ([301, 302, 303, 307, 308].includes(response.status)) {
			const location = response.headers.get('location');
			if (!location) return response;
			url = normalizeUrl(new URL(location, url).toString(), options.allowedHosts);
			continue;
		}
		return response;
	}
	throw new IngestError('The link redirected too many times.', 400);
}

async function readTextLimited(response: Response, limit = MAX_PAGE_BYTES) {
	const type = (response.headers.get('content-type') || '').toLowerCase();
	const length = Number(response.headers.get('content-length') || 0);
	if (length > limit * 2) throw new IngestError('The page is too large to read safely.', 413);
	if (!type || /text|html|xml|json|rss|atom/.test(type)) {
		const text = await response.text();
		return text.slice(0, limit);
	}
	throw new IngestError('The link did not return a readable page or document.', 415);
}

function extractBalancedJson(html: string, marker: string) {
	const markerIndex = html.indexOf(marker);
	if (markerIndex < 0) return null;
	const start = html.indexOf('{', markerIndex + marker.length);
	if (start < 0) return null;
	let depth = 0;
	let inString = false;
	let escaped = false;
	for (let i = start; i < html.length; i++) {
		const ch = html[i];
		if (inString) {
			if (escaped) escaped = false;
			else if (ch === '\\') escaped = true;
			else if (ch === '"') inString = false;
			continue;
		}
		if (ch === '"') inString = true;
		else if (ch === '{') depth++;
		else if (ch === '}') {
			depth--;
			if (depth === 0) {
				try {
					return JSON.parse(html.slice(start, i + 1)) as Record<string, unknown>;
				} catch {
					return null;
				}
			}
		}
	}
	return null;
}

/* ------------------------------------------------------------------ */
/* YouTube captions                                                     */
/* ------------------------------------------------------------------ */

export function parseYouTubeId(input: string): string | null {
	let url: URL;
	try {
		url = new URL(input);
	} catch {
		return null;
	}
	const host = url.hostname.toLowerCase();
	if (host === 'youtu.be' || host === 'www.youtu.be') {
		const id = url.pathname.split('/').filter(Boolean)[0];
		return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
	}
	if (!host.includes('youtube.com') && !host.includes('youtube-nocookie.com')) return null;
	const v = url.searchParams.get('v');
	if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
	const parts = url.pathname.split('/').filter(Boolean);
	const maybe = parts[0] === 'shorts' || parts[0] === 'live' || parts[0] === 'embed' || parts[0] === 'v' ? parts[1] : null;
	return maybe && /^[a-zA-Z0-9_-]{11}$/.test(maybe) ? maybe : null;
}

type CaptionTrack = {
	baseUrl: string;
	languageCode: string;
	name: string;
	generated: boolean;
	translatable: boolean;
};

function readPlayerResponse(player: Record<string, unknown> | null) {
	if (!player) return null;
	const details = (player.videoDetails ?? {}) as Record<string, unknown>;
	const renderer = ((player.captions as Record<string, unknown> | undefined)?.playerCaptionsTracklistRenderer ?? {}) as Record<string, unknown>;
	const rawTracks = Array.isArray(renderer.captionTracks) ? (renderer.captionTracks as Record<string, unknown>[]) : [];
	const tracks: CaptionTrack[] = rawTracks
		.map((track) => {
			const nameObj = (track.name ?? {}) as Record<string, unknown>;
			const name =
				(typeof nameObj.simpleText === 'string' && nameObj.simpleText) ||
				(Array.isArray(nameObj.runs) ? nameObj.runs.map((run) => String((run as { text?: string }).text ?? '')).join('') : '') ||
				String(track.languageCode ?? '');
			return {
				baseUrl: String(track.baseUrl ?? ''),
				languageCode: String(track.languageCode ?? ''),
				name,
				generated: track.kind === 'asr',
				translatable: Boolean(track.isTranslatable)
			};
		})
		.filter((track) => track.baseUrl.startsWith('https://'));
	const micro = ((player.microformat as Record<string, unknown> | undefined)?.playerMicroformatRenderer ?? {}) as Record<string, unknown>;
	const thumbs = ((details.thumbnail as { thumbnails?: { url?: string; width?: number }[] } | undefined)?.thumbnails ?? []).filter((item) => item.url);
	return {
		title: String(details.title ?? ''),
		author: String(details.author ?? ''),
		durationSec: Number(details.lengthSeconds ?? 0) || undefined,
		description: String(details.shortDescription ?? ''),
		keywords: Array.isArray(details.keywords) ? details.keywords.map(String) : [],
		thumbnail: thumbs.length ? thumbs[thumbs.length - 1].url : undefined,
		publishedAt: String(micro.publishDate ?? micro.uploadDate ?? '') || undefined,
		tracks
	};
}

function chooseTrack(tracks: CaptionTrack[], language?: string) {
	if (!tracks.length) return null;
	const pref = language?.trim().toLowerCase().split('-')[0];
	const lang = (track: CaptionTrack) => track.languageCode.toLowerCase();
	const matchesPref = pref ? tracks.filter((track) => lang(track).split('-')[0] === pref || lang(track) === pref) : [];
	if (pref && matchesPref.length) {
		return (
			matchesPref.find((track) => !track.generated && lang(track) === pref) ??
			matchesPref.find((track) => !track.generated) ??
			matchesPref.find((track) => track.generated && lang(track) === pref) ??
			matchesPref[0]
		);
	}
	const manual = tracks.filter((track) => !track.generated);
	if (manual.length) {
		return manual.find((track) => lang(track).split('-')[0] === 'en') ?? manual[0];
	}
	const generated = tracks.filter((track) => track.generated);
	if (generated.length) {
		return generated.find((track) => lang(track).split('-')[0] === 'en') ?? generated[0];
	}
	return tracks[0];
}

function parseJson3Cues(raw: string) {
	const data = JSON.parse(raw) as { events?: { tStartMs?: number; dDurationMs?: number; segs?: { utf8?: string }[] }[] };
	const cues: TranscriptSegment[] = [];
	for (const event of data.events ?? []) {
		const text = decodeEntities((event.segs ?? []).map((seg) => seg.utf8 ?? '').join(''));
		if (text.replace(/\s/g, '').length < 2) continue;
		cues.push({
			start: (event.tStartMs ?? 0) / 1000,
			duration: (event.dDurationMs ?? 0) / 1000,
			text
		});
	}
	return normalizeSegments(cues);
}

function parseTimedTextXml(xml: string) {
	const cues: TranscriptSegment[] = [];
	const textPattern = /<text\b[^>]*\bstart="([^"]+)"[^>]*\bdur="([^"]+)"[^>]*>([\s\S]*?)<\/text>/gi;
	let match: RegExpExecArray | null;
	while ((match = textPattern.exec(xml))) {
		cues.push({ start: Number(match[1]) || 0, duration: Number(match[2]) || 0, text: match[3] });
	}
	if (!cues.length) {
		const srv3Pattern = /<p\b[^>]*\bt="([^"]+)"[^>]*\bd="([^"]+)"[^>]*>([\s\S]*?)<\/p>/gi;
		while ((match = srv3Pattern.exec(xml))) {
			const body = match[3].replace(/<s\b[^>]*>/gi, '').replace(/<\/s>/gi, ' ');
			cues.push({ start: (Number(match[1]) || 0) / 1000, duration: (Number(match[2]) || 0) / 1000, text: body });
		}
	}
	return normalizeSegments(cues);
}

function parseTranscriptBody(body: string): TranscriptSegment[] {
	const trimmed = body.trim();
	if (!trimmed) return [];
	if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
		try {
			const parsed = JSON.parse(trimmed) as { events?: unknown[] };
			if (Array.isArray(parsed.events)) return parseJson3Cues(trimmed);
		} catch {
			// fall through to XML parser
		}
	}
	if (trimmed.startsWith('WEBVTT')) return parseVttCues(trimmed);
	if (trimmed.includes('<') && /<(text|transcript|timedtext|p)\b/i.test(trimmed)) return parseTimedTextXml(trimmed);
	return [];
}

function parseVttCues(vtt: string): TranscriptSegment[] {
	const cues: TranscriptSegment[] = [];
	const blocks = vtt.replace(/\r/g, '').split(/\n\s*\n/);
	const parseTime = (value: string) => {
		const parts = value.replace(',', '.').split(':').map(Number);
		if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
		if (parts.length === 2) return parts[0] * 60 + parts[1];
		return Number(value) || 0;
	};
	for (const block of blocks) {
		const lines = block.split('\n').map((line) => line.trim()).filter(Boolean);
		const timingIndex = lines.findIndex((line) => line.includes('-->'));
		if (timingIndex < 0) continue;
		const [startRaw, endRaw] = lines[timingIndex].split('-->').map((part) => part.trim().split(/\s+/)[0]);
		const start = parseTime(startRaw);
		const end = parseTime(endRaw);
		const text = lines
			.slice(timingIndex + 1)
			.join(' ')
			.replace(/<[^>]+>/g, ' ');
		if (text) cues.push({ start, duration: Math.max(0.1, end - start), text });
	}
	return normalizeSegments(cues);
}

async function fetchYouTubePlayers(videoId: string) {
	const watchUrl = `https://www.youtube.com/watch?v=${videoId}&hl=en&persist_hl=1`;
	const players: Record<string, unknown>[] = [];
	let apiKey = FALLBACK_INNERTUBE_KEY;
	let clientVersion = '2.20261222.00.00';
	try {
		const watchResponse = await safeFetch(watchUrl, {
			headers: {
				'User-Agent': BROWSER_UA,
				'Accept-Language': 'en-US,en;q=0.9',
				Cookie: 'CONSENT=YES+cb.20210328-17-p0.en+FX+000; SOCS=CAI'
			},
			timeoutMs: 20_000
		});
		if (watchResponse.ok) {
			const html = await watchResponse.text();
			const keyMatch = html.match(/"INNERTUBE_API_KEY":"([^"]+)"/);
			if (keyMatch) apiKey = keyMatch[1];
			const versionMatch = html.match(/"INNERTUBE_CLIENT_VERSION":"([^"]+)"/);
			if (versionMatch) clientVersion = versionMatch[1];
			const initial = extractBalancedJson(html, 'ytInitialPlayerResponse');
			if (initial) players.push(initial);
		}
	} catch {
		// watch page blocked; InnerTube clients below may still return the player response
	}

	const clients: { client: Record<string, unknown>; headers: Record<string, string> }[] = [
		{
			client: { clientName: 'ANDROID', clientVersion: '20.10.38', androidSdkVersion: 30, hl: 'en', gl: 'US' },
			headers: { 'User-Agent': ANDROID_UA, 'X-YouTube-Client-Name': '3', 'X-YouTube-Client-Version': '20.10.38' }
		},
		{
			client: {
				clientName: 'IOS',
				clientVersion: '20.10.38',
				deviceMake: 'Apple',
				deviceModel: 'iPhone16,2',
				osName: 'iPhone',
				osVersion: '18.1.0.22B83',
				hl: 'en',
				gl: 'US'
			},
			headers: { 'User-Agent': IOS_UA, 'X-YouTube-Client-Name': '5', 'X-YouTube-Client-Version': '20.10.38' }
		},
		{
			client: { clientName: 'WEB', clientVersion, hl: 'en', gl: 'US' },
			headers: { 'User-Agent': BROWSER_UA, 'X-YouTube-Client-Name': '1', 'X-YouTube-Client-Version': clientVersion }
		}
	];

	for (const entry of clients) {
		try {
			const response = await safeFetch(`https://www.youtube.com/youtubei/v1/player?key=${encodeURIComponent(apiKey)}`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					'Accept-Language': 'en-US,en;q=0.9',
					...entry.headers
				},
				body: JSON.stringify({ context: { client: entry.client }, videoId, contentCheckOk: true, racyCheckOk: true }),
				timeoutMs: 20_000
			});
			if (!response.ok) continue;
			const json = (await response.json()) as Record<string, unknown>;
			const status = (json.playabilityStatus as { status?: string } | undefined)?.status;
			if (status && status !== 'OK') continue;
			players.push(json);
			if (readPlayerResponse(json)?.tracks.length) break;
		} catch {
			// try next client
		}
	}
	return players;
}

async function fetchCaptionTrack(track: CaptionTrack, language?: string) {
	const captionUrl = normalizeUrl(track.baseUrl, YOUTUBE_HOSTS);
	const pref = language?.trim().toLowerCase().split('-')[0];
	const trackLang = track.languageCode.toLowerCase().split('-')[0];
	const useTranslation = Boolean(pref && pref !== trackLang && track.translatable);
	if (useTranslation && pref) captionUrl.searchParams.set('tlang', pref);
	captionUrl.searchParams.set('fmt', 'json3');
	const headers: Record<string, string> = {
		'User-Agent': ANDROID_UA,
		'Accept-Language': 'en-US,en;q=0.9'
	};
	let response = await safeFetch(captionUrl.toString(), { headers }, { allowedHosts: YOUTUBE_HOSTS, timeoutMs: 20_000 });
	let text = response.ok ? await response.text() : '';
	let segments = parseTranscriptBody(text);
	if (!segments.length) {
		const plain = new URL(captionUrl.toString());
		plain.searchParams.delete('fmt');
		response = await safeFetch(plain.toString(), { headers }, { allowedHosts: YOUTUBE_HOSTS, timeoutMs: 20_000 });
		if (response.ok) {
			text = await response.text();
			segments = parseTranscriptBody(text);
		}
	}
	return { segments, translated: useTranslation };
}

async function transcribeYouTubeAudio(
	ai: AiBinding | undefined,
	players: Record<string, unknown>[],
	durationSec?: number
): Promise<TranscriptSegment[]> {
	if (!ai?.run) return [];
	for (const player of players) {
		const streaming = (player.streamingData ?? {}) as { adaptiveFormats?: Record<string, unknown>[] };
		const audioFormats = (streaming.adaptiveFormats ?? [])
			.filter((format) => String(format.mimeType ?? '').startsWith('audio/') && typeof format.url === 'string')
			.sort((a, b) => Number(a.bitrate ?? 0) - Number(b.bitrate ?? 0));
		for (const format of audioFormats.slice(0, 2)) {
			const length = Number(format.contentLength ?? 0);
			if (length > MAX_MEDIA_BYTES) continue;
			try {
				const response = await safeFetch(String(format.url), {
					headers: { 'User-Agent': BROWSER_UA, Range: `bytes=0-${MAX_MEDIA_BYTES - 1}` },
					timeoutMs: 30_000
				}, { allowedHosts: new Set(['googlevideo.com']) });
				if (!response.ok) continue;
				const buffer = await response.arrayBuffer();
				if (!buffer.byteLength || buffer.byteLength > MAX_MEDIA_BYTES) continue;
				const result = await transcribeAudio(ai, new Uint8Array(buffer), String(format.mimeType ?? 'audio/mp4').split(';')[0], {
					durationSec
				});
				if (result.segments.length) return result.segments;
			} catch {
				// try next audio format
			}
		}
	}
	return [];
}

async function ingestYouTube(url: URL, videoId: string, options: IngestOptions): Promise<IngestResult> {
	const players = await fetchYouTubePlayers(videoId);
	const parsedPlayers = players.map((player) => readPlayerResponse(player)).filter((item): item is NonNullable<ReturnType<typeof readPlayerResponse>> => Boolean(item));
	const primary = parsedPlayers.find((item) => item.title) ?? parsedPlayers[0];
	let title = primary?.title || '';
	let author = primary?.author || '';
	let description = primary?.description || '';
	let durationSec = primary?.durationSec;
	let thumbnail = primary?.thumbnail;
	let publishedAt = primary?.publishedAt;
	let keywords = primary?.keywords ?? [];

	if (!title || !author) {
		try {
			const oembed = await safeFetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}&format=json`, {
				headers: { 'User-Agent': BROWSER_UA }
			});
			if (oembed.ok) {
				const data = (await oembed.json()) as { title?: string; author_name?: string; thumbnail_url?: string };
				title = title || data.title || '';
				author = author || data.author_name || '';
				thumbnail = thumbnail || data.thumbnail_url;
			}
		} catch {
			// metadata is optional
		}
	}
	if (!title) title = `YouTube video ${videoId}`;

	const trackMap = new Map<string, CaptionTrack>();
	for (const item of parsedPlayers) {
		for (const track of item.tracks) {
			const key = `${track.languageCode}|${track.generated}|${track.name}`;
			const existing = trackMap.get(key);
			// Prefer the mobile InnerTube URL: watch-page caption URLs may need a PO token.
			if (!existing || (existing.baseUrl.includes('exp=xpe') && !track.baseUrl.includes('exp=xpe'))) {
				trackMap.set(key, track);
			}
		}
	}
	const allTracks: CaptionTrack[] = [...trackMap.values()];

	const preferredLanguage = options.language?.trim();
	let selected = chooseTrack(allTracks, preferredLanguage);
	let segments: TranscriptSegment[] = [];
	let captionType = selected ? (selected.generated ? 'auto-generated' : 'manual') : 'transcript';
	let language = selected?.name || detectLanguageFallback(options.language);
	let warnings: string[] = [];

	if (selected) {
		const attempted = new Set<string>();
		const candidates: CaptionTrack[] = [selected];
		if (preferredLanguage && !allTracks.some((track) => track.languageCode.toLowerCase().startsWith(preferredLanguage.toLowerCase().split('-')[0]))) {
			// keep selected original track; translation is requested inside fetchCaptionTrack
		}
		for (const track of allTracks) {
			if (!candidates.includes(track)) candidates.push(track);
		}
		for (const track of candidates) {
			const key = `${track.languageCode}|${track.generated}`;
			if (attempted.has(key)) continue;
			attempted.add(key);
			try {
				const fetched = await fetchCaptionTrack(track, preferredLanguage);
				if (fetched.segments.length) {
					segments = fetched.segments;
					selected = track;
					captionType = track.generated ? 'auto-generated' : 'manual';
					language = track.name || track.languageCode;
					if (fetched.translated) captionType = `${captionType} (auto-translated)`;
					break;
				}
			} catch (err) {
			}
		}
		if (!segments.length) warnings.push('YouTube caption tracks were listed, but the timed text could not be read. Trying audio transcription.');
	}

	if (!segments.length) {
		const audioSegments = await transcribeYouTubeAudio(options.ai, players, durationSec);
		if (audioSegments.length) {
			segments = audioSegments;
			captionType = 'whisper';
			language = options.language || detectLanguageFallback();
			warnings.push('No public captions could be read, so the audio was transcribed with Whisper.');
		}
	}

	if (!segments.length) {
		const hint = options.ai?.run
			? 'This video has no readable public captions and audio transcription failed. Upload the video or audio file to transcribe it with Whisper.'
			: 'This video has no readable public captions. Upload the video or audio file to transcribe it with Whisper.';
		throw new IngestError(hint, 422);
	}

	const transcriptText = transcriptTextFromSegments(segments);
	const hooks = buildHookCandidates(segments, transcriptText);
	const assessment = analyzeText(transcriptText, {
		durationSec,
		language: language || undefined,
		hookCount: hooks.length
	});
	const input = {
		url: url.toString(),
		platform: 'YouTube',
		title,
		author,
		description,
		durationSec,
		language: language || assessment.language,
		captionType,
		fetchedAt: new Date().toISOString().slice(0, 10),
		segments,
		keywords: assessment.keywords.length ? assessment.keywords : keywords.slice(0, 10)
	};

	return {
		ok: true,
		url: url.toString(),
		platform: 'YouTube',
		kind: 'youtube',
		title,
		author,
		description,
		thumbnail,
		publishedAt,
		durationSec,
		language: language || assessment.language,
		captionType,
		availableLanguages: allTracks.map((track) => ({ code: track.languageCode, name: track.name, generated: track.generated })),
		segments,
		transcriptText,
		markdown: buildMarkdownNote(input),
		script: buildScript(input),
		srt: buildSrt(segments),
		vtt: buildVtt(segments),
		assessment,
		hooks,
		warnings
	};
}

function detectLanguageFallback(language?: string) {
	if (!language) return 'Unknown';
	const lower = language.toLowerCase();
	if (lower === 'en' || lower.includes('english')) return 'English';
	if (lower === 'fr' || lower.includes('french')) return 'French';
	if (lower === 'es' || lower.includes('spanish')) return 'Spanish';
	if (lower === 'pt' || lower.includes('portuguese')) return 'Portuguese';
	if (lower === 'de' || lower.includes('german')) return 'German';
	return language;
}

/* ------------------------------------------------------------------ */
/* HTML to Markdown                                                     */
/* ------------------------------------------------------------------ */

function pickMeta(html: string, keys: string[]) {
	for (const key of keys) {
		const patterns = [
			new RegExp(`<meta[^>]+(?:property|name)=["']${key}["'][^>]+content=["']([^"']*)["']`, 'i'),
			new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+(?:property|name)=["']${key}["']`, 'i')
		];
		for (const pattern of patterns) {
			const match = html.match(pattern);
			if (match?.[1]) return decodeEntities(match[1]).trim();
		}
	}
	return '';
}

function stripDangerousBlocks(html: string) {
	return html
		.replace(/<!--[\s\S]*?-->/g, ' ')
		.replace(/<(script|style|noscript|template|svg|canvas|iframe|object|embed|nav|footer|header|aside|form|select|button|dialog)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ');
}

function htmlToMarkdown(fragment: string, baseUrl: string) {
	let html = stripDangerousBlocks(fragment);
	html = html
		.replace(/<pre\b[^>]*>([\s\S]*?)<\/pre>/gi, (_m, code: string) => `\n\n\`\`\`\n${decodeEntities(code.replace(/<[^>]+>/g, ''))}\n\`\`\`\n\n`)
		.replace(/<code\b[^>]*>([\s\S]*?)<\/code>/gi, (_m, code: string) => `\`${decodeEntities(code.replace(/<[^>]+>/g, ''))}\``)
		.replace(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi, (_m, level: string, body: string) => {
			const text = decodeEntities(body.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
			return text ? `\n\n${'#'.repeat(Math.min(6, Math.max(2, Number(level) + 1)))} ${text}\n\n` : '\n\n';
		})
		.replace(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_m, href: string, body: string) => {
			const text = decodeEntities(body.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
			if (!text) return '';
			try {
				const resolved = new URL(decodeEntities(href), baseUrl).toString();
				if (!/^https?:/i.test(resolved)) return text;
				return `[${text}](${resolved})`;
			} catch {
				return text;
			}
		})
		.replace(/<img\b[^>]*src=["']([^"']+)["'][^>]*>/gi, (_m, src: string) => `\n\n![Image](${decodeEntities(src)})\n\n`)
		.replace(/<(strong|b)\b[^>]*>([\s\S]*?)<\/\1>/gi, '**$2**')
		.replace(/<(em|i)\b[^>]*>([\s\S]*?)<\/\1>/gi, '*$2*')
		.replace(/<li\b[^>]*>/gi, '\n- ')
		.replace(/<\/(li|p|div|section|article|tr|table|ul|ol|blockquote)>/gi, '\n\n')
		.replace(/<br\s*\/?>/gi, '\n')
		.replace(/<[^>]+>/g, ' ');
	html = decodeEntities(html);
	const lines = html
		.replace(/\r/g, '')
		.split('\n')
		.map((line) => line.replace(/[ \t]+/g, ' ').trim())
		.map((line) => (line.startsWith('- ') || line.startsWith('#') || line.startsWith('![') || line.startsWith('```') || line.startsWith('[') ? line : line.replace(/^[*_]+|[*_]+$/g, '')));
	const compact: string[] = [];
	for (const line of lines) {
		if (!line) {
			if (compact[compact.length - 1] !== '') compact.push('');
		} else compact.push(line);
	}
	return compact.join('\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, MAX_TEXT_CHARS);
}

function extractMainHtml(html: string) {
	const article = html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i);
	if (article?.[1] && article[1].length > 500) return article[1];
	const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
	if (main?.[1] && main[1].length > 300) return main[1];
	const body = html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i);
	return body?.[1] ?? html;
}

/* ------------------------------------------------------------------ */
/* Whisper speech-to-text                                               */
/* ------------------------------------------------------------------ */

function bytesToBase64(bytes: Uint8Array) {
	let binary = '';
	const chunk = 0x8000;
	for (let i = 0; i < bytes.length; i += chunk) {
		binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
	}
	return btoa(binary);
}

function parseSyntheticSegments(text: string, durationSec?: number) {
	const sentences = text
		.replace(/\s+/g, ' ')
		.split(/(?<=[.!?…])\s+(?=[A-Z0-9"“'‘¿¡])/)
		.map((part) => part.trim())
		.filter(Boolean);
	const pieces = sentences.length ? sentences : text.trim() ? [text.trim()] : [];
	const words = pieces.join(' ').split(/\s+/).filter(Boolean).length;
	const total = durationSec && durationSec > 1 ? durationSec : Math.max(2, (words / 150) * 60);
	const weights = pieces.map((piece) => Math.max(1, piece.split(/\s+/).length));
	const sum = weights.reduce((a, b) => a + b, 0) || 1;
	let cursor = 0;
	return pieces.map((piece, index) => {
		const dur = (weights[index] / sum) * total;
		const segment = { start: cursor, duration: dur, text: piece };
		cursor += dur;
		return segment;
	});
}

function parseWhisperResponse(response: unknown, fallbackDurationSec?: number): { segments: TranscriptSegment[]; text: string; language?: string } {
	const obj = (response ?? {}) as Record<string, unknown>;
	const language = typeof obj.language === 'string' ? obj.language : typeof (obj.result as { language?: string } | undefined)?.language === 'string' ? (obj.result as { language: string }).language : undefined;
	const text = typeof obj.text === 'string' ? obj.text : typeof (obj.result as { text?: string } | undefined)?.text === 'string' ? (obj.result as { text: string }).text : '';
	let segments: TranscriptSegment[] = [];

	if (typeof obj.vtt === 'string') segments = parseVttCues(obj.vtt);
	const rawSegments = Array.isArray(obj.segments) ? obj.segments : Array.isArray(obj.chunks) ? obj.chunks : null;
	if (!segments.length && rawSegments) {
		for (const raw of rawSegments as Record<string, unknown>[]) {
			const segText = String(raw.text ?? raw.transcript ?? '').trim();
			if (!segText) continue;
			const start = Number(raw.start ?? raw.timestamp_start ?? (Array.isArray(raw.timestamp) ? raw.timestamp[0] : 0)) || 0;
			const end = Number(raw.end ?? raw.timestamp_end ?? (Array.isArray(raw.timestamp) ? raw.timestamp[1] : start + (Number(raw.duration) || 2))) || start + 2;
			segments.push({ start, duration: Math.max(0.2, end - start), text: segText });
		}
	}
	if (!segments.length && Array.isArray(obj.words)) {
		const words = obj.words as Record<string, unknown>[];
		let group: string[] = [];
		let groupStart = 0;
		let lastEnd = 0;
		const flush = () => {
			if (!group.length) return;
			const joined = group.join(' ').replace(/\s+([,.!?;:])/g, '$1').replace(/\s+/g, ' ').trim();
			if (joined) segments.push({ start: groupStart, duration: Math.max(0.2, lastEnd - groupStart), text: joined });
			group = [];
		};
		for (const word of words) {
			const token = String(word.word ?? word.text ?? '').trim();
			if (!token) continue;
			const start = Number(word.start ?? (Array.isArray(word.timestamp) ? word.timestamp[0] : 0)) || 0;
			const end = Number(word.end ?? (Array.isArray(word.timestamp) ? word.timestamp[1] : start + 0.4)) || start + 0.4;
			if (!group.length) groupStart = start;
			group.push(token);
			lastEnd = end;
			if (group.length >= 14 || /[.!?…]$/.test(token)) flush();
		}
		flush();
	}
	segments = normalizeSegments(segments);
	if (!segments.length && text.trim()) segments = normalizeSegments(parseSyntheticSegments(text, fallbackDurationSec));
	return { segments, text: text.trim() || transcriptTextFromSegments(segments), language };
}

export async function transcribeAudio(
	ai: AiBinding | undefined,
	bytes: Uint8Array,
	mime: string,
	options: { language?: string; durationSec?: number } = {}
) {
	if (!ai?.run) {
		throw new IngestError('Speech transcription is not configured on this deployment. Upload a caption/transcript file instead.', 503);
	}
	if (!bytes.byteLength) throw new IngestError('The audio file is empty.', 400);
	const base64 = bytesToBase64(bytes);
	const models = ['@cf/openai/whisper-large-v3-turbo', '@cf/openai/whisper'];
	let lastError: unknown;
	for (const model of models) {
		try {
			const response = await ai.run(model, {
				audio: base64,
				task: 'transcribe',
				...(options.language ? { language: options.language.split('-')[0].toLowerCase() } : {})
			});
			const parsed = parseWhisperResponse(response, options.durationSec);
			if (parsed.segments.length) {
				return { ...parsed, model, mime };
			}
			lastError = new Error('Whisper returned no transcript text.');
		} catch (err) {
			lastError = err;
		}
	}
	const message = lastError instanceof Error ? lastError.message : 'Unknown transcription error';
	if (/needs to be run remotely|remote binding|binding .*remote/i.test(message)) {
		throw new IngestError(
			'Speech transcription needs the Cloudflare Workers AI binding. It runs on the deployed Cloudflare Worker. In local preview, upload a caption file (.srt, .vtt, .txt or .md) or configure a remote AI binding.',
			503
		);
	}
	throw new IngestError(`Speech transcription failed: ${message}`, 502);
}

/* ------------------------------------------------------------------ */
/* Main ingest entry points                                             */
/* ------------------------------------------------------------------ */

function buildResult(input: {
	url: string;
	platform: string;
	kind: 'article' | 'media';
	title: string;
	author?: string;
	description?: string;
	thumbnail?: string;
	publishedAt?: string;
	durationSec?: number;
	language?: string;
	captionType: string;
	segments: TranscriptSegment[];
	bodyMarkdown?: string;
	warnings: string[];
}): IngestResult {
	const transcriptText = input.segments.length
		? transcriptTextFromSegments(input.segments)
		: stripMarkup(input.bodyMarkdown ?? '').slice(0, MAX_TEXT_CHARS);
	const hooks = buildHookCandidates(input.segments, transcriptText);
	const assessment = analyzeText(transcriptText, {
		durationSec: input.durationSec,
		language: input.language,
		hookCount: hooks.length
	});
	const sourceInput = {
		url: input.url,
		platform: input.platform,
		title: input.title,
		author: input.author,
		description: input.description,
		durationSec: input.durationSec,
		language: input.language || assessment.language,
		captionType: input.captionType,
		fetchedAt: new Date().toISOString().slice(0, 10),
		bodyMarkdown: input.bodyMarkdown,
		segments: input.segments,
		keywords: assessment.keywords
	};
	return {
		ok: true,
		url: input.url,
		platform: input.platform,
		kind: input.kind,
		title: input.title,
		author: input.author,
		description: input.description,
		thumbnail: input.thumbnail,
		publishedAt: input.publishedAt,
		durationSec: input.durationSec,
		language: input.language || assessment.language,
		captionType: input.captionType,
		segments: input.segments,
		transcriptText,
		markdown: buildMarkdownNote(sourceInput),
		script: buildScript(sourceInput),
		srt: buildSrt(input.segments),
		vtt: buildVtt(input.segments),
		assessment,
		hooks,
		warnings: input.warnings
	};
}

async function ingestMediaUrl(url: URL, options: IngestOptions): Promise<IngestResult> {
	const response = await safeFetch(url.toString(), {
		headers: { 'User-Agent': BROWSER_UA, Accept: '*/*' }
	}, { timeoutMs: 30_000 });
	if (!response.ok) throw new IngestError(`The media link returned HTTP ${response.status}.`, 502);
	const length = Number(response.headers.get('content-length') || 0);
	if (length > MAX_MEDIA_BYTES) throw new IngestError('This media link is larger than 24 MB. Upload the file so only the audio track is sent for transcription.', 413);
	const buffer = await response.arrayBuffer();
	if (buffer.byteLength > MAX_MEDIA_BYTES) throw new IngestError('This media link is larger than 24 MB. Upload the file instead.', 413);
	const mime = (response.headers.get('content-type') || '').split(';')[0].trim() || 'audio/mpeg';
	const shared = await transcribeToResult(options.ai, new Uint8Array(buffer), mime, {
		title: options.title || decodeURIComponent(url.pathname.split('/').filter(Boolean).pop() || url.hostname),
		language: options.language,
		url: url.toString(),
		durationSec: options.durationSec
	});
	const plain = transcriptTextFromSegments(shared.segments);
	return {
		ok: true,
		url: url.toString(),
		platform: 'Media',
		kind: 'media',
		title: shared.title || url.hostname,
		durationSec: shared.durationSec,
		language: shared.language,
		captionType: 'whisper',
		segments: shared.segments,
		transcriptText: plain,
		markdown: shared.markdown,
		script: shared.script,
		srt: shared.srt,
		vtt: shared.vtt,
		assessment: shared.assessment,
		hooks: shared.hooks,
		warnings: shared.warnings
	};
}

export async function ingestUrl(rawUrl: string, options: IngestOptions = {}): Promise<IngestResult> {
	const url = normalizeUrl(rawUrl);
	const youtubeId = parseYouTubeId(url.toString());
	if (youtubeId) return ingestYouTube(url, youtubeId, options);

	const response = await safeFetch(url.toString(), {
		headers: {
			'User-Agent': BROWSER_UA,
			'Accept-Language': 'en-US,en;q=0.9',
			Accept: 'text/html,application/xhtml+xml,application/json,text/plain,video/*,audio/*;q=0.9,*/*;q=0.8'
		},
		timeoutMs: 25_000
	});
	if (!response.ok) {
		if ([401, 403, 429].includes(response.status)) {
			throw new IngestError(`The site blocked this request (HTTP ${response.status}). Log in on the site and download the file, then upload it here.`, 502);
		}
		throw new IngestError(`The link returned HTTP ${response.status}.`, 502);
	}
	const contentType = (response.headers.get('content-type') || '').toLowerCase();
	const isMediaType = contentType.startsWith('audio/') || contentType.startsWith('video/');
	const isMediaPath = /\.(mp4|webm|mov|m4v|mkv|mp3|wav|m4a|aac|ogg|flac)(\?|$)/i.test(url.pathname);
	if (isMediaType || isMediaPath) return ingestMediaUrl(url, options);
	if (!contentType.includes('html') && !contentType.includes('xml') && !contentType.includes('text') && !contentType.includes('json')) {
		throw new IngestError('This link is not a readable web page, video, audio file or document.', 415);
	}
	const html = await readTextLimited(response);
	const title =
		pickMeta(html, ['og:title', 'twitter:title']) ||
		decodeEntities((html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '').replace(/\s+/g, ' ').trim()) ||
		decodeEntities((html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? '').replace(/<[^>]+>/g, ' ').trim()) ||
		url.hostname;
	const author = pickMeta(html, ['author', 'article:author', 'og:site_name']);
	const description = pickMeta(html, ['og:description', 'description', 'twitter:description']);
	const publishedAt = pickMeta(html, ['article:published_time', 'og:published_time', 'date', 'datePublished']);
	const thumbnail = pickMeta(html, ['og:image', 'twitter:image']);
	const mainHtml = extractMainHtml(html);
	let bodyMarkdown = htmlToMarkdown(mainHtml, url.toString());
	if (bodyMarkdown.length < 180) bodyMarkdown = htmlToMarkdown(html, url.toString());
	if (bodyMarkdown.length < 80) {
		throw new IngestError('The page did not contain readable article text (it may need a login or run in the browser). Download the content or upload the file here.', 422);
	}
	const warnings: string[] = [];
	if (bodyMarkdown.length >= MAX_TEXT_CHARS) warnings.push('The page was long; the content was cut to 240,000 characters.');
	return buildResult({
		url: url.toString(),
		platform: url.hostname.replace(/^www\./, ''),
		kind: 'article',
		title,
		author,
		description,
		thumbnail,
		publishedAt,
		language: undefined,
		captionType: 'article',
		segments: [],
		bodyMarkdown,
		warnings
	});
}

export async function transcribeToResult(
	ai: AiBinding | undefined,
	bytes: Uint8Array,
	mime: string,
	options: { title?: string; fileName?: string; language?: string; url?: string; durationSec?: number } = {}
): Promise<TranscribeResult> {
	const transcription = await transcribeAudio(ai, bytes, mime, {
		language: options.language,
		durationSec: options.durationSec
	});
	const segments = transcription.segments;
	const title = (options.title || options.fileName || 'Uploaded media').replace(/\.[a-zA-Z0-9]{2,5}$/, '');
	const transcriptText = transcriptTextFromSegments(segments);
	const language = options.language || transcription.language || undefined;
	const hooks = buildHookCandidates(segments, transcriptText);
	const assessment = analyzeText(transcriptText, {
		durationSec: options.durationSec,
		language,
		hookCount: hooks.length
	});
	const url = options.url || options.fileName || title;
	const sourceInput = {
		url,
		platform: 'Upload',
		title,
		author: 'Uploaded by user',
		durationSec: options.durationSec,
		language: language || assessment.language,
		captionType: 'whisper',
		fetchedAt: new Date().toISOString().slice(0, 10),
		segments,
		keywords: assessment.keywords
	};
	const warnings: string[] = [];
	if (transcription.model) warnings.push(`Transcribed with ${transcription.model}. Review names and numbers before publishing.`);
	return {
		ok: true,
		title,
		language: language || assessment.language,
		model: transcription.model,
		durationSec: options.durationSec,
		segments,
		transcriptText,
		markdown: buildMarkdownNote(sourceInput),
		script: buildScript(sourceInput),
		srt: buildSrt(segments),
		vtt: buildVtt(segments),
		assessment,
		hooks,
		warnings
	};
}

export function parseYouTubeTranscriptXml(xml: string) {
	return parseTimedTextXml(xml);
}
