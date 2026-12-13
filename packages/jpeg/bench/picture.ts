/**
 * Deterministic photo-like pixels for the benchmarks: layered value noise shaded into a sky,
 * hills and foliage, with sharp-edged panels, so the DCT sees the mix of smooth areas, texture
 * and edges a real photograph or social card holds, without shipping a large file.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Image } from "@sdxc/image";

/** Lattice values per noise octave, a power of two so a wrap is a mask. */
const LATTICE = 256;

/** A fixed pseudo-random lattice of 0–1 values, the same on every run. */
const NOISE = (() => {
	let values = new Float32Array(LATTICE * LATTICE);
	let seed = 0x2545f491;
	for (let index = 0; index < values.length; index++) {
		seed ^= seed << 13;
		seed ^= seed >>> 17;
		seed ^= seed << 5;
		values[index] = (seed >>> 0) / 0xffffffff;
	}
	return values;
})();

/** Smoothly interpolated lattice noise at `x`, `y`, 0–1. */
function noise(x: number, y: number): number {
	let x0 = Math.floor(x);
	let y0 = Math.floor(y);
	let fx = x - x0;
	let fy = y - y0;
	let sx = fx * fx * (3 - 2 * fx);
	let sy = fy * fy * (3 - 2 * fy);
	let row0 = (y0 & (LATTICE - 1)) * LATTICE;
	let row1 = ((y0 + 1) & (LATTICE - 1)) * LATTICE;
	let col0 = x0 & (LATTICE - 1);
	let col1 = (x0 + 1) & (LATTICE - 1);
	let top = (NOISE[row0 + col0] ?? 0) * (1 - sx) + (NOISE[row0 + col1] ?? 0) * sx;
	let bottom = (NOISE[row1 + col0] ?? 0) * (1 - sx) + (NOISE[row1 + col1] ?? 0) * sx;
	return top * (1 - sy) + bottom * sy;
}

/** Five octaves of noise, coarse shapes first and fine texture last, 0–1. */
function fractal(x: number, y: number): number {
	let total = 0;
	let amplitude = 0.5;
	let frequency = 1 / 160;
	for (let octave = 0; octave < 5; octave++) {
		total += noise(x * frequency, y * frequency) * amplitude;
		amplitude /= 2;
		frequency *= 2.2;
	}
	return total / 0.97;
}

/**
 * A `width` × `height` RGBA picture: a sky above a textured hillside, and, when `panels` is
 * set, flat-colored panels with hard edges like the text blocks of a social card.
 */
export function picture(width: number, height: number, panels = false): Image {
	let data = new Uint8ClampedArray(width * height * 4);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let texture = fractal(x, y);
			let horizon = height * (0.45 + 0.15 * noise(x / 300, 7.5));
			let at = (y * width + x) * 4;
			if (y < horizon) {
				let sky = y / horizon;
				data[at] = 90 + 90 * sky + 30 * texture;
				data[at + 1] = 140 + 70 * sky + 30 * texture;
				data[at + 2] = 220 + 20 * sky;
			} else {
				let light = 0.4 + texture;
				let grain = noise(x / 2.5, y / 2.5);
				data[at] = 70 * light + 40 * noise(x / 9, y / 9) + 50 * grain;
				data[at + 1] = 110 * light + 30 * noise(y / 7, x / 7) + 60 * grain;
				data[at + 2] = 40 * light + 30 * noise(y / 3.5, x / 1.5);
			}
			data[at + 3] = 255;
		}
	}
	if (panels) drawPanels(data, width, height);
	return { width, height, data };
}

/** Flat panels and thin bars, the hard edges and solid fills of a card's text and badges. */
function drawPanels(data: Uint8ClampedArray, width: number, height: number): void {
	let fill = (left: number, top: number, w: number, h: number, rgb: number[]): void => {
		for (let y = top; y < Math.min(height, top + h); y++) {
			for (let x = left; x < Math.min(width, left + w); x++) data.set(rgb, (y * width + x) * 4);
		}
	};
	fill(
		Math.round(width * 0.06),
		Math.round(height * 0.1),
		Math.round(width * 0.5),
		Math.round(height * 0.5),
		[250, 248, 240],
	);
	for (let line = 0; line < 6; line++) {
		let top = Math.round(height * 0.14) + line * Math.round(height * 0.06);
		for (let word = 0; word < 7; word++) {
			let left = Math.round(width * 0.08) + word * Math.round(width * 0.065);
			fill(left, top, Math.round(width * 0.05), Math.round(height * 0.03), [30, 30, 40]);
		}
	}
	fill(
		Math.round(width * 0.7),
		Math.round(height * 0.7),
		Math.round(width * 0.2),
		Math.round(height * 0.12),
		[220, 40, 60],
	);
}
