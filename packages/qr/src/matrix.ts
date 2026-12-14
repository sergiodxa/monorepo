/**
 * Builds the module grid for one symbol: function patterns, the codewords in the zigzag
 * placement order, the mask, and the format and version information. Each mask's penalty
 * is scored with the four rules of ISO/IEC 18004 §7.8.3.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { QrLevel } from "./encode.js";

import { ALIGNMENT_POSITIONS, LEVEL_FORMAT_BITS } from "./tables.js";

/** A square grid of modules, row-major, with a parallel record of which belong to function patterns. */
export interface Matrix {
	size: number;
	dark: Uint8Array;
	reserved: Uint8Array;
}

/** Penalty weights for runs (N1), 2×2 blocks (N2), finder-like patterns (N3) and dark balance (N4). */
const PENALTY_N1 = 3;
const PENALTY_N2 = 3;
const PENALTY_N3 = 40;
const PENALTY_N4 = 10;

/**
 * A grid for `version` with every function pattern drawn and the format and version areas
 * reserved, ready for `placeCodewords`.
 */
export function functionPatterns(version: number, level: QrLevel): Matrix {
	let size = version * 4 + 17;
	let matrix: Matrix = {
		size,
		dark: new Uint8Array(size * size),
		reserved: new Uint8Array(size * size),
	};

	for (let index = 0; index < size; index++) {
		setFunction(matrix, 6, index, index % 2 === 0);
		setFunction(matrix, index, 6, index % 2 === 0);
	}

	drawFinder(matrix, 3, 3);
	drawFinder(matrix, size - 4, 3);
	drawFinder(matrix, 3, size - 4);

	let positions = ALIGNMENT_POSITIONS[version] ?? [];
	let last = positions.length - 1;
	for (let row = 0; row <= last; row++) {
		for (let column = 0; column <= last; column++) {
			let overlapsFinder =
				(row === 0 && column === 0) ||
				(row === 0 && column === last) ||
				(row === last && column === 0);
			if (!overlapsFinder) drawAlignment(matrix, positions[column] ?? 0, positions[row] ?? 0);
		}
	}

	drawFormatBits(matrix, level, 0);
	drawVersion(matrix, version);
	return matrix;
}

/**
 * Place the codewords bit by bit in the standard's order: column pairs from the right,
 * alternating upward and downward, skipping function modules and the vertical timing column.
 */
export function placeCodewords(matrix: Matrix, codewords: Uint8Array): void {
	let { size } = matrix;
	let bit = 0;
	let totalBits = codewords.length * 8;
	for (let right = size - 1; right >= 1; right -= 2) {
		if (right === 6) right = 5;
		let upward = ((right + 1) & 2) === 0;
		for (let step = 0; step < size; step++) {
			let y = upward ? size - 1 - step : step;
			for (let offset = 0; offset < 2; offset++) {
				let index = y * size + right - offset;
				if (matrix.reserved[index] || bit >= totalBits) continue;
				let byte = codewords[bit >>> 3] ?? 0;
				matrix.dark[index] = (byte >>> (7 - (bit & 7))) & 1;
				bit++;
			}
		}
	}
}

/** Flip every data module the mask pattern selects; applying the same mask again undoes it. */
export function applyMask(matrix: Matrix, mask: number): void {
	let { size, dark, reserved } = matrix;
	let tile = maskTile();
	for (let y = 0, index = 0; y < size; y++) {
		let row = (y % 12) * 6;
		for (let x = 0, column = 0; x < size; x++, index++) {
			if (reserved[index] === 0)
				dark[index] = (dark[index] ?? 0) ^ (((tile[row + column] ?? 0) >>> mask) & 1);
			if (++column === 6) column = 0;
		}
	}
}

/**
 * The mask with the lowest penalty, scored with its format bits drawn; ties go to the lower
 * number. Each candidate is drawn on a copy, so `matrix` comes back as it went in.
 */
export function bestMask(matrix: Matrix, level: QrLevel): number {
	let { size, dark, reserved } = matrix;
	let tile = maskTile();
	let flips = new Uint8Array(size * size);
	for (let y = 0, index = 0; y < size; y++) {
		let row = (y % 12) * 6;
		for (let x = 0, column = 0; x < size; x++, index++) {
			if (reserved[index] === 0) flips[index] = tile[row + column] ?? 0;
			if (++column === 6) column = 0;
		}
	}

	let candidate: Matrix = { size, dark: new Uint8Array(size * size), reserved };
	let best = 0;
	let lowest = Infinity;
	for (let mask = 0; mask < 8; mask++) {
		let masked = candidate.dark;
		for (let index = 0; index < masked.length; index++) {
			masked[index] = (dark[index] ?? 0) ^ (((flips[index] ?? 0) >>> mask) & 1);
		}
		drawFormatBits(candidate, level, mask);
		let penalty = penaltyScore(candidate);
		if (penalty < lowest) {
			best = mask;
			lowest = penalty;
		}
	}
	return best;
}

/**
 * Write the format information into both copies around the finders, and set the
 * always-dark module beside the bottom-left finder.
 */
export function drawFormatBits(matrix: Matrix, level: QrLevel, mask: number): void {
	let { size } = matrix;
	let bits = formatBits(level, mask);

	for (let index = 0; index <= 5; index++) setFunction(matrix, 8, index, bitAt(bits, index));
	setFunction(matrix, 8, 7, bitAt(bits, 6));
	setFunction(matrix, 8, 8, bitAt(bits, 7));
	setFunction(matrix, 7, 8, bitAt(bits, 8));
	for (let index = 9; index < 15; index++) setFunction(matrix, 14 - index, 8, bitAt(bits, index));

	for (let index = 0; index < 8; index++)
		setFunction(matrix, size - 1 - index, 8, bitAt(bits, index));
	for (let index = 8; index < 15; index++)
		setFunction(matrix, 8, size - 15 + index, bitAt(bits, index));
	setFunction(matrix, 8, size - 8, true);
}

/** The level and mask as a BCH(15,5) code, XORed with 0x5412 so no format reads all light. */
export function formatBits(level: QrLevel, mask: number): number {
	let data = (LEVEL_FORMAT_BITS[level] << 3) | mask;
	let remainder = data;
	for (let step = 0; step < 10; step++) remainder = (remainder << 1) ^ ((remainder >>> 9) * 0x537);
	return ((data << 10) | remainder) ^ 0x5412;
}

/** The version as a BCH(18,6) code, which versions 7 and up carry. */
export function versionBits(version: number): number {
	let remainder = version;
	for (let step = 0; step < 12; step++)
		remainder = (remainder << 1) ^ ((remainder >>> 11) * 0x1f25);
	return (version << 12) | remainder;
}

/**
 * The mask's penalty score. Runs and finder-like patterns are counted per row and column,
 * with the light quiet zone counted as part of the first and last runs, so a pattern
 * touching the edge scores like one surrounded by light modules.
 */
export function penaltyScore(matrix: Matrix): number {
	let { size, dark } = matrix;
	let score = 0;

	for (let line = 0; line < size; line++) {
		score += linePenalty(dark, line * size, 1, size);
		score += linePenalty(dark, line, size, size);
	}

	let darkCount = 0;
	for (let y = 0; y < size - 1; y++) {
		let index = y * size;
		let below = index + size;
		let topLeft = dark[index] ?? 0;
		let bottomLeft = dark[below] ?? 0;
		darkCount += topLeft;
		for (let x = 1; x < size; x++) {
			let topRight = dark[index + x] ?? 0;
			let bottomRight = dark[below + x] ?? 0;
			darkCount += topRight;
			if (topLeft === topRight && topLeft === bottomLeft && topLeft === bottomRight) {
				score += PENALTY_N2;
			}
			topLeft = topRight;
			bottomLeft = bottomRight;
		}
	}
	for (let index = (size - 1) * size; index < size * size; index++) darkCount += dark[index] ?? 0;

	let total = size * size;
	let k = Math.ceil(Math.abs(darkCount * 20 - total * 10) / total) - 1;
	return score + k * PENALTY_N4;
}

/** Version information in the two 6×3 blocks, from version 7. */
function drawVersion(matrix: Matrix, version: number): void {
	if (version < 7) return;
	let bits = versionBits(version);
	for (let index = 0; index < 18; index++) {
		let a = matrix.size - 11 + (index % 3);
		let b = Math.floor(index / 3);
		setFunction(matrix, a, b, bitAt(bits, index));
		setFunction(matrix, b, a, bitAt(bits, index));
	}
}

/** A 7×7 finder centred on (x, y) with its light separator, clipped to the grid. */
function drawFinder(matrix: Matrix, x: number, y: number): void {
	for (let dy = -4; dy <= 4; dy++) {
		for (let dx = -4; dx <= 4; dx++) {
			let distance = Math.max(Math.abs(dx), Math.abs(dy));
			let xx = x + dx;
			let yy = y + dy;
			if (xx >= 0 && xx < matrix.size && yy >= 0 && yy < matrix.size) {
				setFunction(matrix, xx, yy, distance !== 2 && distance !== 4);
			}
		}
	}
}

/** A 5×5 alignment pattern centred on (x, y). */
function drawAlignment(matrix: Matrix, x: number, y: number): void {
	for (let dy = -2; dy <= 2; dy++) {
		for (let dx = -2; dx <= 2; dx++) {
			setFunction(matrix, x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
		}
	}
}

/** Set a module and mark it reserved, so data placement and masking leave it alone. */
function setFunction(matrix: Matrix, x: number, y: number, dark: boolean): void {
	let index = y * matrix.size + x;
	matrix.dark[index] = dark ? 1 : 0;
	matrix.reserved[index] = 1;
}

/**
 * Which masks invert a module, for x modulo 6 and y modulo 12, bit k set when mask k does:
 * every pattern of ISO/IEC 18004 Table 10 repeats within that tile. Filled on first use by
 * `maskTile()`.
 */
const MASK_TILE = { table: new Uint8Array(72), ready: false };

/** The mask tile, filled on the first call. */
function maskTile(): Uint8Array {
	if (MASK_TILE.ready) return MASK_TILE.table;
	for (let y = 0; y < 12; y++) {
		for (let x = 0; x < 6; x++) {
			let bits = 0;
			for (let mask = 0; mask < 8; mask++) bits |= (maskSelects(mask, x, y) ? 1 : 0) << mask;
			MASK_TILE.table[y * 6 + x] = bits;
		}
	}
	MASK_TILE.ready = true;
	return MASK_TILE.table;
}

/** Whether mask pattern `mask` inverts the module at (x, y), per ISO/IEC 18004 Table 10. */
function maskSelects(mask: number, x: number, y: number): boolean {
	switch (mask) {
		case 0:
			return (x + y) % 2 === 0;
		case 1:
			return y % 2 === 0;
		case 2:
			return x % 3 === 0;
		case 3:
			return (x + y) % 3 === 0;
		case 4:
			return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
		case 5:
			return ((x * y) % 2) + ((x * y) % 3) === 0;
		case 6:
			return (((x * y) % 2) + ((x * y) % 3)) % 2 === 0;
		default:
			return (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
	}
}

/**
 * N1 and N3 for the `size` modules from `start`, `step` apart. N1 scores each run of five or
 * more same-colored modules; N3 scores each 1:1:3:1:1 dark-light pattern with four light
 * modules on either side, read from the lengths of the last seven runs, newest first.
 * The first run recorded absorbs the light quiet zone before the line.
 */
function linePenalty(dark: Uint8Array, start: number, step: number, size: number): number {
	let score = 0;
	let runColor = 0;
	let runLength = 0;
	let h0 = 0;
	let h1 = 0;
	let h2 = 0;
	let h3 = 0;
	let h4 = 0;
	let h5 = 0;
	let h6 = 0;

	for (let position = 0, index = start; position < size; position++, index += step) {
		let color = dark[index] ?? 0;
		if (color === runColor) {
			runLength++;
			if (runLength === 5) score += PENALTY_N1;
			else if (runLength > 5) score++;
			continue;
		}
		h6 = h5;
		h5 = h4;
		h4 = h3;
		h3 = h2;
		h2 = h1;
		h1 = h0;
		h0 = h1 === 0 ? runLength + size : runLength;
		if (runColor === 0) score += finderPatterns(h0, h1, h2, h3, h4, h5, h6) * PENALTY_N3;
		runColor = color;
		runLength = 1;
	}

	if (runColor !== 0) {
		h6 = h5;
		h5 = h4;
		h4 = h3;
		h3 = h2;
		h2 = h1;
		h1 = h0;
		h0 = h1 === 0 ? runLength + size : runLength;
		runLength = 0;
	}
	h6 = h5;
	h5 = h4;
	h4 = h3;
	h3 = h2;
	h2 = h1;
	h1 = h0;
	h0 = h1 === 0 ? runLength + size * 2 : runLength + size;
	return score + finderPatterns(h0, h1, h2, h3, h4, h5, h6) * PENALTY_N3;
}

/**
 * Finder-like patterns ending at the newest light run `latest`: a 1:1:3:1:1 core of runs
 * `a`–`e`, with four modules of light on one side and at least one on the other.
 */
function finderPatterns(
	latest: number,
	a: number,
	b: number,
	c: number,
	d: number,
	e: number,
	earliest: number,
): number {
	if (a === 0 || b !== a || c !== a * 3 || d !== a || e !== a) return 0;
	return (latest >= a * 4 && earliest >= a ? 1 : 0) + (earliest >= a * 4 && latest >= a ? 1 : 0);
}

/** Bit `index` of `value` as a boolean. */
function bitAt(value: number, index: number): boolean {
	return ((value >>> index) & 1) !== 0;
}
