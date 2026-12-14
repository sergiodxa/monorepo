/**
 * Encodes text or bytes as a QR Code Model 2 symbol: picks the smallest version that holds
 * the optimally segmented data, adds Reed–Solomon error correction, and chooses the mask
 * with the lowest penalty. Every failure is a `Result`, so a caller decides what to render.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import type { Matrix } from "./matrix.js";
import type { ImageOptions, QrImage } from "./raster.js";
import type { BitBuffer, Segment } from "./segment.js";
import type { SvgPath, SvgPathOptions } from "./svg-path.js";

import { applyMask, bestMask, drawFormatBits, functionPatterns, placeCodewords } from "./matrix.js";
import { raster } from "./raster.js";
import { writeErrorCorrection } from "./reed-solomon.js";
import { bytesSegments, textSegments, totalBits, writeSegments } from "./segment.js";
import { modulesPath } from "./svg-path.js";
import {
	dataCodewordCount,
	eccCodewordsPerBlock,
	errorCorrectionBlocks,
	LEVELS,
	rawDataModules,
} from "./tables.js";

/** Error correction level: `L` recovers about 7% of codewords, `M` 15%, `Q` 25%, `H` 30%. */
export type QrLevel = "L" | "M" | "Q" | "H";

/** How `QR.encode` chooses the symbol's version, level and mask. */
export interface QrOptions {
	/**
	 * The minimum error correction level.
	 *
	 * @default "M"
	 */
	level?: QrLevel;
	/**
	 * The smallest version to try, 1–40.
	 *
	 * @default 1
	 */
	minVersion?: number;
	/**
	 * The largest version to try, 1–40; data that does not fit it fails with `too-long`.
	 *
	 * @default 40
	 */
	maxVersion?: number;
	/** A fixed mask, 0–7; omitted, every mask is scored and the lowest penalty wins. */
	mask?: number;
	/**
	 * Raise the level as far as the chosen version still holds the data, since the extra
	 * correction costs no modules.
	 *
	 * @default true
	 */
	boostLevel?: boolean;
}

/**
 * Why `QR.encode` produced no symbol. `QR.encode` fails with one of its two subclasses, so
 * checking `code` narrows the error to the one that carries the matching details.
 */
export class QrError extends Error {
	override name = "QrError";

	/**
	 * @param code - What went wrong
	 * @param message - A description for logs
	 */
	constructor(
		readonly code: QrError.Code,
		message: string,
	) {
		super(message);
	}
}

/** The data does not fit `maxVersion` at `level`; `bits` says how much to cut. */
export class QrTooLongError extends QrError {
	declare readonly code: "too-long";

	/**
	 * @param bits - The bits the data needs and the bits `maxVersion` holds
	 * @param message - A description for logs
	 */
	constructor(
		readonly bits: QrError.Bits,
		message: string,
	) {
		super("too-long", message);
	}
}

/** An option is out of range: a version outside 1–40 or out of order, a mask outside 0–7, or an unknown level. */
export class QrOptionsError extends QrError {
	declare readonly code: "invalid-options";

	/** @param message - Which option was out of range, for logs */
	constructor(message: string) {
		super("invalid-options", message);
	}
}

/** The types {@link QrError} carries. */
export namespace QrError {
	/** `too-long` when the data exceeds `maxVersion` at `level`, `invalid-options` for an out-of-range option. */
	export type Code = "too-long" | "invalid-options";

	/** The data's size against the largest symbol allowed. */
	export interface Bits {
		needed: number;
		available: number;
	}
}

/**
 * One complete QR Code Model 2 symbol, the matrix a renderer draws. `QR.encode` is the only
 * way to get one, so every instance holds a valid symbol.
 */
export class QR {
	/** 1–40; the symbol is `17 + 4 * version` modules a side. */
	readonly version: number;
	/** The level actually applied, which `boostLevel` may have raised. */
	readonly level: QrLevel;
	readonly mask: number;
	/** Modules a side, quiet zone excluded. */
	readonly size: number;
	#dark: Uint8Array;

	private constructor(version: number, level: QrLevel, mask: number, matrix: Matrix) {
		this.version = version;
		this.level = level;
		this.mask = mask;
		this.size = matrix.size;
		this.#dark = matrix.dark;
	}

	/**
	 * Encode `data` as a QR symbol. A string is split into numeric, alphanumeric and UTF-8
	 * byte segments with the fewest bits; a `Uint8Array` is one byte-mode run.
	 *
	 * @param data - Text, or bytes for a payload that is not text
	 * @param options - Level, version range, mask and level boost
	 * @returns The symbol, a `QrOptionsError` when an option is out of range, or a `QrTooLongError` when the data does not fit
	 * @example QR.encode("https://example.com/device?user_code=WDJB-MJHT")
	 * @example QR.encode(uri, { level: "Q", maxVersion: 10 })
	 */
	static encode(
		data: string | Uint8Array,
		options: QrOptions = {},
	): Result<QR, QrTooLongError | QrOptionsError> {
		let { level = "M", minVersion = 1, maxVersion = 40, mask, boostLevel = true } = options;

		if (!isVersion(minVersion) || !isVersion(maxVersion) || minVersion > maxVersion) {
			return failure(
				new QrOptionsError("minVersion and maxVersion must be integers in 1–40, in order"),
			);
		}
		if (mask !== undefined && !(Number.isInteger(mask) && mask >= 0 && mask <= 7)) {
			return failure(new QrOptionsError("mask must be an integer in 0–7"));
		}
		if (!LEVELS.includes(level)) {
			return failure(new QrOptionsError("level must be one of L, M, Q or H"));
		}

		let segments: Segment[] = [];
		let usedBits = 0;
		let version = minVersion;
		for (; ; version++) {
			if (version === minVersion || version === 10 || version === 27) {
				segments =
					typeof data === "string" ? textSegments(data, version) : bytesSegments(data, version);
			}
			usedBits = totalBits(segments, version);
			let capacity = dataCodewordCount(version, level) * 8;
			if (usedBits <= capacity) break;
			if (version >= maxVersion) {
				return failure(
					new QrTooLongError(
						{ needed: usedBits, available: capacity },
						`The data needs ${usedBits} bits; version ${version}-${level} holds ${capacity}`,
					),
				);
			}
		}

		if (boostLevel) {
			for (let candidate of LEVELS.slice(LEVELS.indexOf(level) + 1)) {
				if (usedBits <= dataCodewordCount(version, candidate) * 8) level = candidate;
			}
		}

		let codewords = interleave(dataCodewords(segments, version, level), version, level);
		let matrix = functionPatterns(version, level);
		placeCodewords(matrix, codewords);

		let chosen = mask ?? bestMask(matrix, level);
		applyMask(matrix, chosen);
		drawFormatBits(matrix, level, chosen);

		return success(new QR(version, level, chosen, matrix));
	}

	/**
	 * Whether the module at (x, y) is dark. Coordinates outside the symbol answer `false`, so
	 * a renderer draws the quiet zone by reading past the edge.
	 */
	isDark(x: number, y: number): boolean {
		let { size } = this;
		return x >= 0 && x < size && y >= 0 && y < size && this.#dark[y * size + x] === 1;
	}

	/**
	 * Path data for this symbol: one rectangle per horizontal run of dark modules, one unit per
	 * module, offset by `margin` so the viewBox includes the quiet zone. It returns attribute
	 * values, so the caller's renderer owns the markup.
	 *
	 * @param options - The quiet zone width
	 * @returns The path, its viewBox and its side length in modules
	 * @example let { d, viewBox } = qr.toSVGPath();
	 */
	toSVGPath(options: SvgPathOptions = {}): SvgPath {
		return modulesPath(this.size, this.#dark, options);
	}

	/**
	 * Pixels for this symbol: black modules on a white quiet zone, `scale` pixels a module, as
	 * straight RGBA in the `ImageData` layout a PNG or canvas encoder takes.
	 *
	 * @param options - The quiet zone width and the pixels per module
	 * @returns The image, `(size + 2 * margin) * scale` pixels a side
	 * @example let image = qr.toImage({ scale: 10 }); await encode(image) // @sdxc/png
	 */
	toImage(options: ImageOptions = {}): QrImage {
		return raster(this, options);
	}
}

/**
 * The data codewords for `version` and `level`: the segments, a terminator of up to four
 * zero bits, zero bits to a byte boundary, then alternating 0xEC and 0x11 pad bytes.
 */
export function dataCodewords(
	segments: readonly Segment[],
	version: number,
	level: QrLevel,
): Uint8Array {
	let capacity = dataCodewordCount(version, level) * 8;
	let buffer: BitBuffer = { bytes: new Uint8Array(capacity / 8), length: 0 };
	writeSegments(segments, version, buffer);
	buffer.length += Math.min(4, capacity - buffer.length);
	let { bytes } = buffer;
	for (let index = (buffer.length + 7) >>> 3, pad = 0xec; index < bytes.length; index++) {
		bytes[index] = pad;
		pad ^= 0xec ^ 0x11;
	}
	return bytes;
}

/**
 * Split the data into the level's blocks, append each block's error correction, and
 * interleave: the nth data codeword of every block in turn, then the nth correction codeword.
 * Short blocks come first and lack the last data codeword the long ones carry.
 */
export function interleave(data: Uint8Array, version: number, level: QrLevel): Uint8Array {
	let blockCount = errorCorrectionBlocks(version, level);
	let eccLength = eccCodewordsPerBlock(version, level);
	let rawCodewords = Math.floor(rawDataModules(version) / 8);
	let shortBlocks = blockCount - (rawCodewords % blockCount);
	let shortDataLength = Math.floor(rawCodewords / blockCount) - eccLength;

	let result = new Uint8Array(rawCodewords);
	let ecc = new Uint8Array(eccLength);
	for (let block = 0, offset = 0; block < blockCount; block++) {
		let length = shortDataLength + (block < shortBlocks ? 0 : 1);
		let blockData = data.subarray(offset, offset + length);
		offset += length;
		for (let index = 0; index < shortDataLength; index++) {
			result[index * blockCount + block] = blockData[index] ?? 0;
		}
		if (block >= shortBlocks) {
			result[shortDataLength * blockCount + block - shortBlocks] = blockData[shortDataLength] ?? 0;
		}
		writeErrorCorrection(blockData, ecc);
		for (let index = 0; index < eccLength; index++) {
			result[data.length + index * blockCount + block] = ecc[index] ?? 0;
		}
	}
	return result;
}

/** An integer version within 1–40. */
function isVersion(value: number): boolean {
	return Number.isInteger(value) && value >= 1 && value <= 40;
}
