import { browser } from '$app/env';
import type { Asset, SourceKind } from './data';

/**
 * Browser media store. Uploaded source files and rendered outputs are saved as Blobs in
 * IndexedDB so they survive reloads. A small in-memory map keeps reads fast.
 */
const DB_NAME = 'ewin-media-v1';
const STORE_NAME = 'files';
const memory = new Map<string, Blob>();
let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
	if (!browser || typeof indexedDB === 'undefined') return Promise.resolve(null);
	if (!dbPromise) {
		dbPromise = new Promise((resolve) => {
			try {
				const req = indexedDB.open(DB_NAME, 1);
				req.onupgradeneeded = () => {
					if (!req.result.objectStoreNames.contains(STORE_NAME)) req.result.createObjectStore(STORE_NAME);
				};
				req.onsuccess = () => resolve(req.result);
				req.onerror = () => resolve(null);
			} catch {
				resolve(null);
			}
		});
	}
	return dbPromise;
}

function txDone(tx: IDBTransaction) {
	return new Promise<void>((resolve, reject) => {
		tx.oncomplete = () => resolve();
		tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
		tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
	});
}

export async function putBlob(key: string, blob: Blob) {
	memory.set(key, blob);
	const db = await openDb();
	if (!db) return;
	try {
		const tx = db.transaction(STORE_NAME, 'readwrite');
		tx.objectStore(STORE_NAME).put(blob, key);
		await txDone(tx);
	} catch {
		// IndexedDB may be blocked; the blob still lives in memory for this session.
	}
}

export async function getBlob(key: string | undefined): Promise<Blob | null> {
	if (!key) return null;
	if (memory.has(key)) return memory.get(key) ?? null;
	const db = await openDb();
	if (!db) return null;
	try {
		const blob = await new Promise<Blob | null>((resolve) => {
			const tx = db.transaction(STORE_NAME, 'readonly');
			const req = tx.objectStore(STORE_NAME).get(key);
			req.onsuccess = () => resolve((req.result as Blob | undefined) ?? null);
			req.onerror = () => resolve(null);
		});
		if (blob) memory.set(key, blob);
		return blob;
	} catch {
		return null;
	}
}

export async function deleteBlob(key: string | undefined) {
	if (!key) return;
	memory.delete(key);
	const db = await openDb();
	if (!db) return;
	try {
		const tx = db.transaction(STORE_NAME, 'readwrite');
		tx.objectStore(STORE_NAME).delete(key);
		await txDone(tx);
	} catch {
		// ignore
	}
}

export async function clearBlobs() {
	memory.clear();
	const db = await openDb();
	if (!db) return;
	try {
		const tx = db.transaction(STORE_NAME, 'readwrite');
		tx.objectStore(STORE_NAME).clear();
		await txDone(tx);
	} catch {
		// ignore
	}
}

export function downloadBlob(blob: Blob, filename: string) {
	const url = URL.createObjectURL(blob);
	const a = document.createElement('a');
	a.href = url;
	a.download = filename;
	document.body.appendChild(a);
	a.click();
	a.remove();
	setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function downloadAssetFile(asset: Asset) {
	const blob = await getBlob(asset.id);
	if (!blob) return false;
	downloadBlob(blob, asset.downloadName || asset.name);
	return true;
}

export function formatDuration(seconds: number | undefined) {
	if (!seconds || !Number.isFinite(seconds)) return '—';
	const total = Math.round(seconds);
	const m = Math.floor(total / 60);
	const s = total % 60;
	return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function formatBytes(bytes: number | undefined) {
	if (!bytes || !Number.isFinite(bytes)) return '—';
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
	return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export type ParsedCaption = {
	transcriptText: string;
	segments: { start: number; duration: number; text: string }[];
};

function captionTimeToSeconds(value: string) {
	const parts = value.replace(',', '.').split(':').map(Number);
	if (parts.some((n) => !Number.isFinite(n))) return 0;
	if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
	if (parts.length === 2) return parts[0] * 60 + parts[1];
	return parts[0] ?? 0;
}

/** Parse SRT, WebVTT, YouTube JSON3, segment JSON or plain text into transcript segments. */
export function parseCaptionText(raw: string, fileName = ''): ParsedCaption {
	const trimmed = raw.trim();
	const lower = fileName.toLowerCase();
	if (!trimmed) return { transcriptText: '', segments: [] };
	if (/\.json$/.test(lower) || trimmed.startsWith('{') || trimmed.startsWith('[')) {
		try {
			const parsed = JSON.parse(trimmed) as unknown;
			const segments: ParsedCaption['segments'] = [];
			const events = Array.isArray(parsed)
				? parsed
				: Array.isArray((parsed as { events?: unknown[] })?.events)
					? (parsed as { events: unknown[] }).events
					: Array.isArray((parsed as { segments?: unknown[] })?.segments)
						? (parsed as { segments: unknown[] }).segments
						: [];
			for (const item of events) {
				if (!item || typeof item !== 'object') continue;
				const event = item as { tStartMs?: number; dDurationMs?: number; start?: number; duration?: number; text?: string; segs?: { utf8?: string }[] };
				const text = event.text ?? (event.segs ?? []).map((seg) => seg.utf8 ?? '').join('');
				const clean = text.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
				if (!clean) continue;
				const start = (event.tStartMs ?? (typeof event.start === 'number' ? event.start * 1000 : 0)) / 1000;
				const duration = (event.dDurationMs ?? (typeof event.duration === 'number' ? event.duration * 1000 : 0)) / 1000;
				segments.push({ start, duration: duration > 0 ? duration : 2, text: clean });
			}
			if (segments.length) {
				return { transcriptText: segments.map((s) => s.text).join(' ').replace(/\s+/g, ' ').trim(), segments };
			}
		} catch {
			// not JSON; fall through to text parsing
		}
	}
	if (/\.(srt|vtt)$/.test(lower) || /-->/.test(trimmed)) {
		const segments: ParsedCaption['segments'] = [];
		const lines = raw.replace(/\r/g, '').split('\n');
		const cue = /^((?:\d{1,2}:)?\d{2}:\d{2}[.,]\d{3})\s*-->\s*((?:\d{1,2}:)?\d{2}:\d{2}[.,]\d{3})/;
		let current: { start: number; end: number; lines: string[] } | null = null;
		const flush = () => {
			if (!current) return;
			const text = current.lines.join(' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
			if (text) segments.push({ start: current.start, duration: Math.max(0.4, current.end - current.start), text });
			current = null;
		};
		for (const line of lines) {
			const match = line.trim().match(cue);
			if (match) {
				flush();
				current = { start: captionTimeToSeconds(match[1]), end: captionTimeToSeconds(match[2]), lines: [] };
			} else if (current) {
				const t = line.trim();
				if (!t) flush();
				else if (!/^\d+$/.test(t) && !/^(NOTE|STYLE|REGION)\b/.test(t)) current.lines.push(t);
			}
		}
		flush();
		if (segments.length) {
			return { transcriptText: segments.map((s) => s.text).join(' ').replace(/\s+/g, ' ').trim(), segments };
		}
	}
	const transcriptText = /\.(srt|vtt)$/.test(lower) ? cleanTranscript(raw) : trimmed;
	return { transcriptText, segments: [] };
}

/** Decode any browser-supported media file and render 16 kHz mono PCM WAV for Whisper. */
export async function extractAudioWav(file: Blob, options: { maxSeconds?: number } = {}): Promise<{
	blob: Blob;
	durationSec: number;
	truncated: boolean;
}> {
	if (!browser) throw new Error('Audio extraction runs in the browser.');
	const AudioCtor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
	const OfflineCtor = window.OfflineAudioContext ?? (window as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext }).webkitOfflineAudioContext;
	if (!AudioCtor || !OfflineCtor) throw new Error('This browser cannot decode audio. Upload a .wav, .mp3 or a caption file instead.');
	const maxSeconds = options.maxSeconds ?? 720;
	const targetRate = 16000;
	let decoded: AudioBuffer;
	const decoder = new AudioCtor();
	try {
		decoded = await decoder.decodeAudioData(await file.arrayBuffer());
	} catch {
		throw new Error('Could not decode audio from this file. Try MP4, WebM, MP3, WAV or M4A, or upload an .srt/.vtt caption file.');
	} finally {
		void decoder.close?.().catch(() => undefined);
	}
	if (!decoded.length || !Number.isFinite(decoded.duration) || decoded.duration < 0.05) {
		throw new Error('The uploaded file has no readable audio track.');
	}
	const truncated = decoded.duration > maxSeconds;
	const durationSec = Math.min(decoded.duration, maxSeconds);
	const length = Math.max(1, Math.ceil(durationSec * targetRate));
	const offline = new OfflineCtor(1, length, targetRate);
	const source = offline.createBufferSource();
	source.buffer = decoded;
	source.connect(offline.destination);
	source.start(0);
	const rendered = await offline.startRendering();
	const channel = rendered.getChannelData(0);
	const buffer = new ArrayBuffer(44 + channel.length * 2);
	const view = new DataView(buffer);
	const writeString = (offset: number, value: string) => {
		for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i));
	};
	writeString(0, 'RIFF');
	view.setUint32(4, 36 + channel.length * 2, true);
	writeString(8, 'WAVE');
	writeString(12, 'fmt ');
	view.setUint32(16, 16, true);
	view.setUint16(20, 1, true);
	view.setUint16(22, 1, true);
	view.setUint32(24, targetRate, true);
	view.setUint32(28, targetRate * 2, true);
	view.setUint16(32, 2, true);
	view.setUint16(34, 16, true);
	writeString(36, 'data');
	view.setUint32(40, channel.length * 2, true);
	for (let i = 0; i < channel.length; i++) {
		const sample = Math.max(-1, Math.min(1, channel[i] ?? 0));
		view.setInt16(44 + i * 2, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
	}
	return { blob: new Blob([buffer], { type: 'audio/wav' }), durationSec, truncated };
}

/** Remove timestamp and cue markup from SRT/VTT files to leave readable sentences. */
export function cleanTranscript(raw: string) {
	return raw
		.replace(/^WEBVTT[^\n]*\n/i, '')
		.split(/\r?\n/)
		.filter((line) => {
			const t = line.trim();
			if (!t) return false;
			if (/^\d+$/.test(t)) return false;
			if (/^\d{2}:\d{2}(:\d{2})?[.,]\d{3}\s*-->/.test(t)) return false;
			if (/^(NOTE|STYLE|REGION)\b/.test(t)) return false;
			return true;
		})
		.join(' ')
		.replace(/<[^>]+>/g, '')
		.replace(/\s+/g, ' ')
		.trim();
}

export type ProbedMedia = {
	kind: SourceKind;
	duration?: string;
	durationSec?: number;
	width?: number;
	height?: number;
	transcriptText?: string;
	posterBlob?: Blob;
	peaks?: number[];
	warnings: string[];
};

async function probeImage(blob: Blob, url: string) {
	const img = new Image();
	img.src = url;
	await img.decode();
	if (!img.naturalWidth) throw new Error('Image could not be decoded.');
	return { width: img.naturalWidth, height: img.naturalHeight };
}

async function probeVideo(file: File, url: string) {
	const video = document.createElement('video');
	video.preload = 'metadata';
	video.muted = true;
	video.playsInline = true;
	video.src = url;
	await new Promise<void>((resolve, reject) => {
		video.onloadedmetadata = () => resolve();
		video.onerror = () => reject(new Error('Video metadata could not be read.'));
	});
	const durationSec = Number.isFinite(video.duration) ? video.duration : undefined;
	const width = video.videoWidth;
	const height = video.videoHeight;
	let posterBlob: Blob | undefined;
	try {
		const seekTo = Math.min(durationSec ? durationSec * 0.2 : 0.5, 2);
		await new Promise<void>((resolve) => {
			video.onseeked = () => resolve();
			video.currentTime = seekTo;
			setTimeout(resolve, 1200);
		});
		const scale = Math.min(1, 960 / Math.max(width || 960, 1));
		const canvas = document.createElement('canvas');
		canvas.width = Math.max(2, Math.round((width || 640) * scale));
		canvas.height = Math.max(2, Math.round((height || 360) * scale));
		const ctx = canvas.getContext('2d');
		if (ctx && width && height) {
			ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
			posterBlob = (await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82))) ?? undefined;
		}
	} catch {
		// poster capture is optional
	}
	return { duration: formatDuration(durationSec), durationSec, width, height, posterBlob };
}

async function probeAudio(url: string, durationSec?: number, blob?: Blob) {
	let peaks: number[] | undefined;
	if (blob) {
		try {
			const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
			if (Ctor) {
				const ac = new Ctor();
				const buffer = await ac.decodeAudioData(await blob.arrayBuffer());
				const channel = buffer.getChannelData(0);
				const buckets = 48;
				const size = Math.floor(channel.length / buckets) || 1;
				const values: number[] = [];
				let max = 0.0001;
				for (let i = 0; i < buckets; i++) {
					let sum = 0;
					for (let j = 0; j < size; j++) sum += Math.abs(channel[i * size + j] ?? 0);
					const v = sum / size;
					values.push(v);
					if (v > max) max = v;
				}
				peaks = values.map((v) => Number((v / max).toFixed(3)));
				await ac.close();
			}
		} catch {
			peaks = undefined;
		}
	}
	return { duration: formatDuration(durationSec), durationSec, peaks };
}

/** Read real metadata, a poster frame, transcript text or audio peaks from an uploaded file. */
export async function probeUpload(file: File): Promise<ProbedMedia> {
	const warnings: string[] = [];
	const type = file.type || '';
	const name = file.name.toLowerCase();
	const isText = type.startsWith('text/') || /\.(txt|md|srt|vtt|json)$/.test(name);

	if (isText) {
		const raw = await file.text();
		const transcriptText = /\.(srt|vtt)$/.test(name) ? cleanTranscript(raw) : raw.trim();
		return { kind: 'document', transcriptText, warnings };
	}

	const url = URL.createObjectURL(file);
	try {
		if (type.startsWith('image/') || /\.(png|jpe?g|webp|gif|avif)$/.test(name)) {
			const dims = await probeImage(file, url);
			return { kind: 'image', width: dims.width, height: dims.height, posterBlob: file, warnings };
		}
		if (type.startsWith('audio/') || /\.(mp3|wav|m4a|aac|ogg|flac)$/.test(name)) {
			const audio = document.createElement('audio');
			audio.preload = 'metadata';
			audio.src = url;
			await new Promise<void>((resolve) => {
				audio.onloadedmetadata = () => resolve();
				audio.onerror = () => resolve();
				setTimeout(resolve, 1500);
			});
			const durationSec = Number.isFinite(audio.duration) ? audio.duration : undefined;
			const probed = await probeAudio(url, durationSec, file);
			return { kind: 'audio', ...probed, warnings };
		}
		if (type.startsWith('video/') || /\.(mp4|mov|webm|m4v|mkv)$/.test(name)) {
			try {
				const probed = await probeVideo(file, url);
				return { kind: 'video', ...probed, warnings };
			} catch (err) {
				warnings.push(err instanceof Error ? err.message : 'Video metadata could not be read.');
				return { kind: 'video', warnings };
			}
		}
	} finally {
		URL.revokeObjectURL(url);
	}

	warnings.push('Unknown file type. Stored as a document; add a transcript to use its text.');
	return { kind: 'document', warnings };
}

export async function loadImageBitmap(blob: Blob | null | undefined) {
	if (!blob) return null;
	try {
		if (typeof createImageBitmap === 'function') return await createImageBitmap(blob);
		const url = URL.createObjectURL(blob);
		try {
			const img = new Image();
			img.src = url;
			await img.decode();
			return img;
		} finally {
			URL.revokeObjectURL(url);
		}
	} catch {
		return null;
	}
}
