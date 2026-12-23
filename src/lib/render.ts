import type { BrandPresence } from './data';

export type RenderScene = {
	ratio: string;
	title: string;
	franchise: string;
	brand: string;
	hook: string;
	captionLines: string[];
	cta: string;
	family: string;
	brandLevel: BrandPresence;
	showBrand: boolean;
	showCaptions: boolean;
	palette: number;
	sourceImage?: CanvasImageSource | null;
	peaks?: number[];
	durationSec: number;
	variantIndex: number;
};

const PALETTES = [
	{ a: '#36D65C', b: '#F59A23' },
	{ a: '#4CC9F0', b: '#36D65C' },
	{ a: '#B388FF', b: '#F59A23' },
	{ a: '#FF5C8A', b: '#4CC9F0' }
];

export function ratioDimensions(ratio: string) {
	if (ratio === '1:1') return { width: 800, height: 800 };
	if (ratio === '16:9') return { width: 1280, height: 720 };
	return { width: 720, height: 1280 };
}

export function alternateRatio(ratio: string, offset: number) {
	const order = ['9:16', '1:1', '16:9'];
	const start = Math.max(0, order.indexOf(ratio));
	return order[(start + offset) % order.length];
}

export function supportsVideoRender() {
	return (
		typeof window !== 'undefined' &&
		typeof MediaRecorder !== 'undefined' &&
		typeof HTMLCanvasElement !== 'undefined' &&
		typeof HTMLCanvasElement.prototype.captureStream === 'function'
	);
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
	const radius = Math.min(r, w / 2, h / 2);
	ctx.beginPath();
	ctx.moveTo(x + radius, y);
	ctx.arcTo(x + w, y, x + w, y + h, radius);
	ctx.arcTo(x + w, y + h, x, y + h, radius);
	ctx.arcTo(x, y + h, x, y, radius);
	ctx.arcTo(x, y, x + w, y, radius);
	ctx.closePath();
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines = 5): string[] {
	const words = text.trim().split(/\s+/).filter(Boolean);
	const lines: string[] = [];
	let line = '';
	for (const word of words) {
		const test = line ? `${line} ${word}` : word;
		if (ctx.measureText(test).width <= maxWidth || !line) {
			line = test;
		} else {
			lines.push(line);
			line = word;
			if (lines.length === maxLines) break;
		}
	}
	if (line && lines.length < maxLines) lines.push(line);
	if (lines.length === maxLines && words.length) {
		let last = lines[maxLines - 1];
		while (ctx.measureText(`${last}…`).width > maxWidth && last.length > 4) last = last.slice(0, -2);
		lines[maxLines - 1] = `${last}…`;
	}
	return lines;
}

function drawCover(ctx: CanvasRenderingContext2D, source: CanvasImageSource, w: number, h: number, zoom: number) {
	const dims = source as unknown as { width?: number; height?: number; videoWidth?: number; videoHeight?: number };
	const sw = dims.width ?? dims.videoWidth ?? w;
	const sh = dims.height ?? dims.videoHeight ?? h;
	const factor = Math.max(w / sw, h / sh) * zoom;
	const dw = sw * factor;
	const dh = sh * factor;
	ctx.drawImage(source, (w - dw) / 2, (h - dh) / 2, dw, dh);
}

function drawFrame(ctx: CanvasRenderingContext2D, w: number, h: number, scene: RenderScene, t: number) {
	const palette = PALETTES[Math.abs(scene.palette) % PALETTES.length];
	const progress = Math.max(0, Math.min(1, t / scene.durationSec));
	const fade = Math.min(1, t / 0.6);
	const portrait = h > w;
	const landscape = w > h;
	const margin = Math.round(w * 0.07);

	// Background
	ctx.clearRect(0, 0, w, h);
	ctx.fillStyle = '#07110C';
	ctx.fillRect(0, 0, w, h);
	if (scene.sourceImage) {
		ctx.save();
		ctx.globalAlpha = 1;
		drawCover(ctx, scene.sourceImage, w, h, 1.02 + progress * 0.06);
		ctx.restore();
		const shade = ctx.createLinearGradient(0, 0, 0, h);
		shade.addColorStop(0, 'rgba(4,12,8,0.72)');
		shade.addColorStop(0.45, 'rgba(4,12,8,0.5)');
		shade.addColorStop(1, 'rgba(4,12,8,0.92)');
		ctx.fillStyle = shade;
		ctx.fillRect(0, 0, w, h);
	} else {
		const bg = ctx.createLinearGradient(0, 0, w, h);
		bg.addColorStop(0, '#07110C');
		bg.addColorStop(0.55, '#0B2316');
		bg.addColorStop(1, '#073B25');
		ctx.fillStyle = bg;
		ctx.fillRect(0, 0, w, h);

		// Slow moving glow shapes
		ctx.save();
		ctx.globalAlpha = 0.22;
		const glow = ctx.createRadialGradient(
			w * (0.2 + progress * 0.15) + Math.sin(t * 0.6) * w * 0.04,
			h * 0.22,
			10,
			w * 0.3,
			h * 0.25,
			w * 0.75
		);
		glow.addColorStop(0, palette.a);
		glow.addColorStop(1, 'rgba(0,0,0,0)');
		ctx.fillStyle = glow;
		ctx.fillRect(0, 0, w, h);
		ctx.globalAlpha = 0.16;
		const glow2 = ctx.createRadialGradient(w * 0.85, h * (0.62 + Math.cos(t * 0.5) * 0.03), 8, w * 0.85, h * 0.65, w * 0.55);
		glow2.addColorStop(0, palette.b);
		glow2.addColorStop(1, 'rgba(0,0,0,0)');
		ctx.fillStyle = glow2;
		ctx.fillRect(0, 0, w, h);
		ctx.restore();

		// Fine grid lines for a studio / data look
		ctx.save();
		ctx.strokeStyle = 'rgba(255,255,255,0.045)';
		ctx.lineWidth = 1;
		const gap = Math.round(w / 12);
		for (let x = (t * 12) % gap; x < w; x += gap) {
			ctx.beginPath();
			ctx.moveTo(x, 0);
			ctx.lineTo(x, h);
			ctx.stroke();
		}
		for (let y = 0; y < h; y += gap) {
			ctx.beginPath();
			ctx.moveTo(0, y);
			ctx.lineTo(w, y);
			ctx.stroke();
		}
		ctx.restore();

		// Large editorial frame
		ctx.save();
		ctx.strokeStyle = palette.a;
		ctx.globalAlpha = 0.22;
		ctx.lineWidth = Math.max(2, w * 0.004);
		roundRect(ctx, margin * 0.55, margin * 0.55, w - margin * 1.1, h - margin * 1.1, w * 0.045);
		ctx.stroke();
		ctx.restore();
	}

	const accentGradient = ctx.createLinearGradient(margin, 0, w - margin, 0);
	accentGradient.addColorStop(0, palette.a);
	accentGradient.addColorStop(1, palette.b);

	// Top brand bar
	ctx.save();
	ctx.globalAlpha = fade;
	const brandSize = scene.brandLevel === 'subtle_editorial' ? w * 0.03 : scene.brandLevel === 'balanced_brand' ? w * 0.036 : w * 0.042;
	if (scene.showBrand) {
		const badge = Math.round(brandSize * 1.85);
		const bx = margin;
		const by = margin;
		ctx.fillStyle = accentGradient;
		roundRect(ctx, bx, by, badge, badge, badge * 0.28);
		ctx.fill();
		ctx.fillStyle = '#07110C';
		ctx.font = `800 ${Math.round(badge * 0.44)}px "Space Grotesk", "Inter", sans-serif`;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText('EW', bx + badge / 2, by + badge / 2 + 1);
		ctx.textAlign = 'left';
		ctx.textBaseline = 'alphabetic';
		ctx.fillStyle = '#EAF5EE';
		ctx.font = `700 ${Math.round(brandSize)}px "Space Grotesk", "Inter", sans-serif`;
		const brandMax = w - margin - (bx + badge + brandSize * 0.6) - margin * 0.4;
		let brandLine = scene.brand.split('(')[0].trim() || 'E-WIN';
		while (ctx.measureText(brandLine).width > brandMax && brandLine.length > 4) brandLine = brandLine.slice(0, -1);
		ctx.fillText(brandLine, bx + badge + brandSize * 0.6, by + badge * 0.44);
		ctx.fillStyle = 'rgba(234,245,238,0.68)';
		ctx.font = `500 ${Math.round(brandSize * 0.72)}px "Inter", sans-serif`;
		ctx.fillText(scene.franchise.toUpperCase(), bx + badge + brandSize * 0.6, by + badge * 0.86);
	}
	ctx.restore();

	// Tag pill on the right
	ctx.save();
	ctx.globalAlpha = fade * 0.9;
	ctx.font = `600 ${Math.round(w * 0.024)}px "Inter", sans-serif`;
	const tag = scene.family.split('&')[0].trim().toUpperCase();
	const tagW = ctx.measureText(tag).width + w * 0.045;
	const tagX = w - margin - tagW;
	const tagY = margin + w * 0.004;
	ctx.fillStyle = 'rgba(7,17,12,0.68)';
	ctx.strokeStyle = 'rgba(54,214,92,0.35)';
	ctx.lineWidth = 1.5;
	roundRect(ctx, tagX, tagY, tagW, w * 0.058, w * 0.03);
	ctx.fill();
	ctx.stroke();
	ctx.fillStyle = '#A7B2AA';
	ctx.textBaseline = 'middle';
	ctx.fillText(tag, tagX + w * 0.0225, tagY + w * 0.03);
	ctx.restore();

	// Headline hook
	ctx.save();
	ctx.globalAlpha = fade;
	const headlineSize = landscape ? w * 0.062 : w * 0.082;
	ctx.font = `800 ${Math.round(headlineSize)}px "Space Grotesk", "Inter", sans-serif`;
	const headlineLines = wrapLines(ctx, scene.hook, w - margin * 2, landscape ? 2 : 4);
	const lineHeight = headlineSize * 1.12;
	const blockHeight = headlineLines.length * lineHeight;
	let y = portrait ? h * 0.33 : landscape ? h * 0.28 : h * 0.3;
	const highlightW = Math.min(w - margin * 2, Math.max(w * 0.22, ctx.measureText(headlineLines[0] ?? '').width));
	ctx.fillStyle = accentGradient;
	roundRect(ctx, margin, y - headlineSize * 0.86, highlightW, Math.max(6, headlineSize * 0.13), 6);
	ctx.fill();
	ctx.fillStyle = '#F4FBF6';
	ctx.shadowColor = 'rgba(0,0,0,0.55)';
	ctx.shadowBlur = 18;
	ctx.shadowOffsetY = 4;
	for (const line of headlineLines) {
		ctx.fillText(line, margin, y);
		y += lineHeight;
	}
	ctx.restore();

	// Sound wave (real peaks from an uploaded audio file, or a soft animated rhythm)
	if (scene.peaks?.length) {
		ctx.save();
		ctx.globalAlpha = 0.8;
		const bars = scene.peaks.length;
		const barAreaW = w - margin * 2;
		const barW = Math.max(2, (barAreaW / bars) * 0.55);
		const baseY = h * 0.76;
		const maxH = h * 0.075;
		for (let i = 0; i < bars; i++) {
			const active = i / bars <= progress + 0.08;
			const level = scene.peaks[i] ?? 0.2;
			const barH = Math.max(3, level * maxH * (0.75 + 0.25 * Math.sin(t * 5 + i)));
			ctx.fillStyle = active ? palette.a : 'rgba(234,245,238,0.25)';
			roundRect(ctx, margin + (i / bars) * barAreaW, baseY - barH / 2, barW, barH, barW / 2);
			ctx.fill();
		}
		ctx.restore();
	}

	// Caption line
	if (scene.showCaptions && scene.captionLines.length) {
		const idx = Math.min(scene.captionLines.length - 1, Math.floor((t / scene.durationSec) * scene.captionLines.length));
		const caption = scene.captionLines[idx] ?? '';
		ctx.save();
		ctx.globalAlpha = fade;
		const capSize = landscape ? w * 0.027 : w * 0.037;
		ctx.font = `600 ${Math.round(capSize)}px "Inter", sans-serif`;
		const capLines = wrapLines(ctx, caption, w - margin * 2 - w * 0.08, 2);
		const capLineH = capSize * 1.32;
		const boxH = capLines.length * capLineH + capSize * 0.9;
		const boxY = portrait ? h * 0.84 : landscape ? h * 0.63 : h * 0.79;
		ctx.fillStyle = 'rgba(4,12,8,0.74)';
		ctx.strokeStyle = 'rgba(255,255,255,0.12)';
		ctx.lineWidth = 1.5;
		roundRect(ctx, margin, boxY, w - margin * 2, boxH, w * 0.03);
		ctx.fill();
		ctx.stroke();
		ctx.fillStyle = '#EAF5EE';
		ctx.textAlign = 'center';
		let cy = boxY + capSize * 1.05;
		for (const line of capLines) {
			ctx.fillText(line, w / 2, cy);
			cy += capLineH;
		}
		ctx.restore();
	}

	// CTA pill
	ctx.save();
	ctx.globalAlpha = fade;
	const ctaSize = landscape ? w * 0.024 : w * 0.03;
	ctx.font = `700 ${Math.round(ctaSize)}px "Inter", sans-serif`;
	const ctaText = scene.cta || 'Learn more at ewinproject.org';
	const ctaPad = ctaSize * 0.9;
	const ctaW = Math.min(w - margin * 2, ctx.measureText(ctaText).width + ctaPad * 2);
	const ctaH = ctaSize * 2.15;
	const ctaY = portrait ? h - margin - ctaH - h * 0.022 : h - margin - ctaH - h * 0.03;
	const ctaX = landscape ? margin : (w - ctaW) / 2;
	const ctaGrad = ctx.createLinearGradient(ctaX, 0, ctaX + ctaW, 0);
	ctaGrad.addColorStop(0, palette.a);
	ctaGrad.addColorStop(1, palette.b);
	ctx.fillStyle = ctaGrad;
	roundRect(ctx, ctaX, ctaY, ctaW, ctaH, ctaH / 2);
	ctx.fill();
	ctx.fillStyle = '#07110C';
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.fillText(ctaText, ctaX + ctaW / 2, ctaY + ctaH / 2 + 1);
	ctx.restore();

	// Progress line
	ctx.save();
	const barY = h - Math.max(10, h * 0.016);
	const barX = margin;
	const barW = w - margin * 2;
	ctx.fillStyle = 'rgba(255,255,255,0.14)';
	roundRect(ctx, barX, barY, barW, Math.max(4, h * 0.006), 6);
	ctx.fill();
	ctx.fillStyle = accentGradient;
	roundRect(ctx, barX, barY, Math.max(3, barW * progress), Math.max(4, h * 0.006), 6);
	ctx.fill();
	ctx.restore();

	// Subtle vignette
	const vignette = ctx.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
	vignette.addColorStop(0, 'rgba(0,0,0,0)');
	vignette.addColorStop(1, 'rgba(0,0,0,0.32)');
	ctx.fillStyle = vignette;
	ctx.fillRect(0, 0, w, h);
}

export async function renderPosterBlob(scene: RenderScene): Promise<Blob> {
	const { width, height } = ratioDimensions(scene.ratio);
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	const ctx = canvas.getContext('2d');
	if (!ctx) throw new Error('Canvas 2D is not available in this browser.');
	drawFrame(ctx, width, height, scene, Math.min(0.35, scene.durationSec * 0.2));
	const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
	if (!blob) throw new Error('The poster image could not be created.');
	return blob;
}

function pickMime() {
	const candidates = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'];
	return candidates.find((type) => {
		try {
			return MediaRecorder.isTypeSupported(type);
		} catch {
			return false;
		}
	});
}

export async function renderVideoBlob(
	scene: RenderScene,
	onProgress?: (value: number) => void
): Promise<{ blob: Blob | null; mime?: string; warning?: string }> {
	if (!supportsVideoRender()) {
		return { blob: null, warning: 'This browser cannot record canvas video (MediaRecorder is not available). Poster, captions and copy were still produced.' };
	}
	const mime = pickMime();
	if (!mime) {
		return { blob: null, warning: 'This browser does not support a video recording format. Poster, captions and copy were still produced.' };
	}
	const { width, height } = ratioDimensions(scene.ratio);
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	const ctx = canvas.getContext('2d');
	if (!ctx) return { blob: null, warning: 'Canvas 2D is not available in this browser.' };

	drawFrame(ctx, width, height, scene, 0);
	const stream = canvas.captureStream(24);
	return await new Promise((resolve) => {
		let settled = false;
		let recorder: MediaRecorder;
		const finish = (result: { blob: Blob | null; mime?: string; warning?: string }) => {
			if (settled) return;
			settled = true;
			stream.getTracks().forEach((track) => track.stop());
			resolve(result);
		};
		try {
			recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 2_000_000 });
		} catch (err) {
			finish({ blob: null, warning: err instanceof Error ? err.message : 'Video recorder could not start.' });
			return;
		}
		const chunks: Blob[] = [];
		recorder.ondataavailable = (event) => {
			if (event.data.size > 0) chunks.push(event.data);
		};
		recorder.onerror = () => finish({ blob: null, warning: 'The browser reported a video recording error.' });
		recorder.onstop = () => {
			if (!chunks.length) {
				finish({ blob: null, warning: 'The video recorder returned no data.' });
				return;
			}
			const blob = new Blob(chunks, { type: mime });
			finish({ blob, mime });
		};
		const start = performance.now();
		const tick = () => {
			if (settled) return;
			const elapsed = (performance.now() - start) / 1000;
			const current = Math.min(elapsed, scene.durationSec);
			drawFrame(ctx, width, height, scene, current);
			onProgress?.(Math.min(1, current / scene.durationSec));
			if (elapsed >= scene.durationSec) {
				if (recorder.state !== 'inactive') recorder.stop();
				else finish({ blob: null, warning: 'The video recorder stopped early.' });
				return;
			}
			requestAnimationFrame(tick);
		};
		try {
			recorder.start(250);
			requestAnimationFrame(tick);
		} catch (err) {
			finish({ blob: null, warning: err instanceof Error ? err.message : 'Video recording could not start.' });
			return;
		}
		// Safety stop in case the tab is throttled.
		setTimeout(() => {
			if (!settled && recorder.state !== 'inactive') {
				try {
					recorder.stop();
				} catch {
					finish({ blob: null, warning: 'The video recorder did not stop cleanly.' });
				}
			}
		}, (scene.durationSec + 3) * 1000);
	});
}
