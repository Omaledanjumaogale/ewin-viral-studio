import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

const OUT = new URL('../static/icons/', import.meta.url);
mkdirSync(OUT, { recursive: true });

const crcTable = (() => {
	const t = new Uint32Array(256);
	for (let n = 0; n < 256; n++) {
		let c = n;
		for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
		t[n] = c >>> 0;
	}
	return t;
})();

function crc32(buf) {
	let c = 0xffffffff;
	for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
	return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
	const len = Buffer.alloc(4);
	len.writeUInt32BE(data.length);
	const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
	const crc = Buffer.alloc(4);
	crc.writeUInt32BE(crc32(td));
	return Buffer.concat([len, td, crc]);
}

function encodePng(width, height, rgba) {
	const raw = Buffer.alloc((width * 4 + 1) * height);
	for (let y = 0; y < height; y++) {
		raw[y * (width * 4 + 1)] = 0;
		rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
	}
	const ihdr = Buffer.alloc(13);
	ihdr.writeUInt32BE(width, 0);
	ihdr.writeUInt32BE(height, 4);
	ihdr[8] = 8; // bit depth
	ihdr[9] = 6; // RGBA
	return Buffer.concat([
		Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
		chunk('IHDR', ihdr),
		chunk('IDAT', deflateSync(raw, { level: 9 })),
		chunk('IEND', Buffer.alloc(0))
	]);
}

const ss = 3;

function clamp01(v) {
	return v < 0 ? 0 : v > 1 ? 1 : v;
}
function lerp(a, b, t) {
	return a + (b - a) * t;
}
function mix(c1, c2, t) {
	return [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)];
}
function roundRectContains(x, y, r) {
	const qx = Math.max(Math.abs(x - 0.5) - (0.5 - r), 0);
	const qy = Math.max(Math.abs(y - 0.5) - (0.5 - r), 0);
	return qx * qx + qy * qy <= r * r;
}
function rectContains(x, y, x0, y0, x1, y1) {
	return x >= x0 && x <= x1 && y >= y0 && y <= y1;
}
function distToSegment(px, py, x1, y1, x2, y2) {
	const dx = x2 - x1;
	const dy = y2 - y1;
	const len2 = dx * dx + dy * dy;
	const t = len2 === 0 ? 0 : clamp01(((px - x1) * dx + (py - y1) * dy) / len2);
	const cx = x1 + t * dx;
	const cy = y1 + t * dy;
	return Math.hypot(px - cx, py - cy);
}

function renderIcon(size, { maskable = false, rounded = true } = {}) {
	const W = size * ss;
	const H = size * ss;
	const out = Buffer.alloc(W * H * 4);
	const g1 = [54, 214, 92]; // #36D65C
	const g2 = [11, 143, 69]; // #0B8F45
	const ink = [7, 17, 12]; // #07110C
	const radius = maskable ? 0 : 0.22;
	const letterScale = maskable ? 0.4 : 0.56;
	const letterWidth = letterScale;
	const letterHeight = letterScale * 0.62;

	for (let py = 0; py < H; py++) {
		for (let px = 0; px < W; px++) {
			const x = (px + 0.5) / W;
			const y = (py + 0.5) / H;
			const i = (py * W + px) * 4;
			if (rounded && !roundRectContains(x, y, radius)) continue;
			const t = clamp01(x * 0.55 + y * 0.75);
			let col = mix(g1, g2, t);
			const hl = Math.max(0, 1 - Math.hypot(x - 0.18, y - 0.12) * 1.6) * 0.22;
			col = mix(col, [234, 245, 238], hl);
			const u = (x - 0.5) / letterWidth + 0.5;
			const v = (y - 0.5) / letterHeight + 0.5;
			if (u >= 0 && u <= 1 && v >= 0 && v <= 1) {
				const thick = 0.17;
				const e =
					rectContains(u, v, 0.0, 0.0, thick, 1.0) ||
					rectContains(u, v, 0.0, 0.0, 0.42, thick) ||
					rectContains(u, v, 0.0, 0.42, 0.34, 0.42 + thick) ||
					rectContains(u, v, 0.0, 1.0 - thick, 0.42, 1.0);
				const w = 0.06;
				const pts = [
					[0.56, 0.0],
					[0.66, 1.0],
					[0.775, 0.3],
					[0.89, 1.0],
					[0.99, 0.0]
				];
				let wHit = false;
				for (let k = 0; k < pts.length - 1 && !wHit; k++) {
					if (distToSegment(u, v, pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1]) <= w) wHit = true;
				}
				if (e || wHit) col = ink;
			}
			out[i] = Math.round(col[0]);
			out[i + 1] = Math.round(col[1]);
			out[i + 2] = Math.round(col[2]);
			out[i + 3] = 255;
		}
	}

	const final = Buffer.alloc(size * size * 4);
	for (let y = 0; y < size; y++) {
		for (let x = 0; x < size; x++) {
			let r = 0, g = 0, b = 0, a = 0;
			for (let sy = 0; sy < ss; sy++) {
				for (let sx = 0; sx < ss; sx++) {
					const i = ((y * ss + sy) * W + (x * ss + sx)) * 4;
					const alpha = out[i + 3] / 255;
					r += out[i] * alpha;
					g += out[i + 1] * alpha;
					b += out[i + 2] * alpha;
					a += alpha;
				}
			}
			const fi = (y * size + x) * 4;
			const n = ss * ss;
			if (a > 0) {
				final[fi] = Math.round(r / a);
				final[fi + 1] = Math.round(g / a);
				final[fi + 2] = Math.round(b / a);
				final[fi + 3] = Math.round((a / n) * 255);
			}
		}
	}
	return encodePng(size, size, final);
}

writeFileSync(new URL('icon-192.png', OUT), renderIcon(192));
writeFileSync(new URL('icon-512.png', OUT), renderIcon(512));
writeFileSync(new URL('icon-maskable-512.png', OUT), renderIcon(512, { maskable: true }));
writeFileSync(new URL('apple-touch-icon.png', OUT), renderIcon(180, { rounded: false }));
console.log('icons written');
