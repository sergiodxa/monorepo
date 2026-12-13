/**
 * Writes an `Image` as a JFIF file: composites alpha onto a background, converts to YCbCr,
 * subsamples chroma, quantizes with the IJG tables scaled by quality, then entropy-codes each
 * scan twice so its Huffman tables are optimal for this image, as libjpeg's `-optimize` does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Image } from "@sdxc/image";

import type { EncodedComponent, ScanSpec } from "./entropy.js";
import type { HuffmanCodes } from "./huffman.js";
import type { JPEG } from "./jpeg.js";

import { BitWriter } from "./bit-writer.js";
import { CountingSink, WritingSink, encodeScan } from "./entropy.js";
import { forwardDCT, quantizationDivisors } from "./fdct.js";
import { assignCodes, optimalSpec } from "./huffman.js";
import { CHROMINANCE_QUANTIZATION, LUMINANCE_QUANTIZATION, ZIGZAG } from "./tables.js";

/** The largest dimension a JPEG frame header holds. */
const MAX_DIMENSION = 65535;

/** The JFIF 1.01 `APP0` payload: no thumbnail, 1:1 pixel aspect ratio. */
const JFIF = [0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0];

/** The three image planes at full resolution, padded to whole MCUs by repeating the edges. */
interface Planes {
	width: number;
	height: number;
	samples: [Float32Array, Float32Array, Float32Array];
}

/**
 * The image as a JPEG file. Rejects with a `RangeError` when `data` is not
 * `width * height * 4` bytes or a dimension is not an integer from 1 to 65535.
 *
 * @example let card = await encode(image, { quality: 86, subsampling: "4:4:4" });
 */
export async function encode(image: Image, options: JPEG.EncodeOptions = {}): Promise<Uint8Array> {
	let invalid = checkImage(image);
	if (invalid) return Promise.reject(new RangeError(invalid));
	let quality = Math.min(100, Math.max(1, Math.round(options.quality ?? 85)));
	let lumaSampling = options.subsampling === "4:4:4" ? 1 : 2;
	let mcusPerLine = Math.ceil(image.width / (8 * lumaSampling));
	let mcusPerColumn = Math.ceil(image.height / (8 * lumaSampling));
	let planes = toPlanes(
		image,
		mcusPerLine * 8 * lumaSampling,
		mcusPerColumn * 8 * lumaSampling,
		options.background,
	);
	let tables = [
		scaleTable(LUMINANCE_QUANTIZATION, quality),
		scaleTable(CHROMINANCE_QUANTIZATION, quality),
	];
	let components = planes.samples.map((plane, index) => {
		let sampling = index === 0 ? lumaSampling : 1;
		let source =
			sampling === lumaSampling
				? plane
				: downsample(plane, planes.width, planes.height, lumaSampling);
		return quantize(
			image,
			source,
			index,
			sampling,
			lumaSampling,
			tables[index === 0 ? 0 : 1] ?? [],
		);
	});
	let writer = new BitWriter();
	writeHeaders(writer, image, components, tables, options.progressive === true);
	let script = options.progressive
		? progressiveScript(components)
		: [{ components, spectralStart: 0, spectralEnd: 63 }];
	for (let scan of script) writeScan(writer, scan, mcusPerLine, mcusPerColumn);
	writer.uint16(0xffd9);
	return writer.finish();
}

/** Why `image` cannot be encoded, if it cannot. */
function checkImage(image: Image): string | undefined {
	let { width, height, data } = image;
	let valid = (size: number): boolean =>
		Number.isInteger(size) && size >= 1 && size <= MAX_DIMENSION;
	if (!valid(width) || !valid(height))
		return `A JPEG is 1 to ${MAX_DIMENSION} pixels each way, not ${width}×${height}`;
	if (data.length !== width * height * 4)
		return `Expected ${width * height * 4} bytes of RGBA, got ${data.length}`;
	return undefined;
}

/**
 * libjpeg's `jpeg_quality_scaling`: quality 50 is the table as given, lower qualities scale
 * it up by `5000 / quality` percent and higher ones down by `200 - 2 * quality` percent,
 * clamped to 1–255 for a baseline file.
 */
export function scaleTable(base: ReadonlyArray<number>, quality: number): number[] {
	let scale = quality < 50 ? Math.floor(5000 / quality) : 200 - quality * 2;
	return base.map((value) => Math.min(255, Math.max(1, Math.floor((value * scale + 50) / 100))));
}

/**
 * Y, Cb and Cr planes of `width` × `height`, the image composited onto `background` and its
 * last column and row repeated into the padding.
 */
function toPlanes(
	image: Image,
	width: number,
	height: number,
	background: readonly [number, number, number] = [255, 255, 255],
): Planes {
	let samples: Planes["samples"] = [
		new Float32Array(width * height),
		new Float32Array(width * height),
		new Float32Array(width * height),
	];
	let [backRed, backGreen, backBlue] = background;
	for (let y = 0; y < height; y++) {
		let sourceRow = Math.min(y, image.height - 1) * image.width;
		for (let x = 0; x < width; x++) {
			let at = (sourceRow + Math.min(x, image.width - 1)) * 4;
			let alpha = (image.data[at + 3] ?? 255) / 255;
			let red = (image.data[at] ?? 0) * alpha + backRed * (1 - alpha);
			let green = (image.data[at + 1] ?? 0) * alpha + backGreen * (1 - alpha);
			let blue = (image.data[at + 2] ?? 0) * alpha + backBlue * (1 - alpha);
			let index = y * width + x;
			samples[0][index] = 0.299 * red + 0.587 * green + 0.114 * blue;
			samples[1][index] = -0.168735892 * red - 0.331264108 * green + 0.5 * blue + 128;
			samples[2][index] = 0.5 * red - 0.418687589 * green - 0.081312411 * blue + 128;
		}
	}
	return { width, height, samples };
}

/** The plane averaged over `factor` × `factor` squares. */
function downsample(
	plane: Float32Array,
	width: number,
	height: number,
	factor: number,
): Float32Array {
	let outWidth = width / factor;
	let outHeight = height / factor;
	let output = new Float32Array(outWidth * outHeight);
	for (let y = 0; y < outHeight; y++) {
		for (let x = 0; x < outWidth; x++) {
			let sum = 0;
			for (let dy = 0; dy < factor; dy++) {
				for (let dx = 0; dx < factor; dx++)
					sum += plane[(y * factor + dy) * width + x * factor + dx] ?? 0;
			}
			output[y * outWidth + x] = sum / (factor * factor);
		}
	}
	return output;
}

/** Transforms and quantizes every block of one plane, sized to whole MCUs. */
function quantize(
	image: Image,
	plane: Float32Array,
	index: number,
	sampling: number,
	maxSampling: number,
	table: ReadonlyArray<number>,
): EncodedComponent {
	let stride = Math.ceil(image.width / (8 * maxSampling)) * 8 * sampling;
	let rows = Math.ceil(image.height / (8 * maxSampling)) * sampling;
	let blocksPerLine = stride / 8;
	let blocks = new Int16Array(blocksPerLine * rows * 64);
	let divisors = quantizationDivisors(table);
	let block = new Float64Array(64);
	for (let row = 0; row < rows; row++) {
		for (let column = 0; column < blocksPerLine; column++) {
			for (let y = 0; y < 8; y++) {
				let start = (row * 8 + y) * stride + column * 8;
				for (let x = 0; x < 8; x++) block[y * 8 + x] = (plane[start + x] ?? 0) - 128;
			}
			forwardDCT(block, divisors, blocks, (row * blocksPerLine + column) * 64);
		}
	}
	return {
		id: index + 1,
		horizontal: sampling,
		vertical: sampling,
		table: index === 0 ? 0 : 1,
		width: Math.ceil((image.width * sampling) / maxSampling),
		height: Math.ceil((image.height * sampling) / maxSampling),
		blocksPerLine,
		blocks,
	};
}

/**
 * A spectral-selection script: every DC coefficient first, then the lowest luminance
 * frequencies, the chrominance, and the rest of the luminance, so an early paint is sharp.
 */
function progressiveScript(components: EncodedComponent[]): ScanSpec[] {
	let [luma, ...chroma] = components;
	if (!luma) return [];
	return [
		{ components, spectralStart: 0, spectralEnd: 0 },
		{ components: [luma], spectralStart: 1, spectralEnd: 5 },
		...chroma.map((component) => ({ components: [component], spectralStart: 1, spectralEnd: 63 })),
		{ components: [luma], spectralStart: 6, spectralEnd: 63 },
	];
}

/** `SOI`, the JFIF `APP0`, both `DQT` tables and the frame header. */
function writeHeaders(
	writer: BitWriter,
	image: Image,
	components: EncodedComponent[],
	tables: number[][],
	progressive: boolean,
): void {
	writer.uint16(0xffd8);
	writer.uint16(0xffe0);
	writer.uint16(2 + JFIF.length);
	writer.bytes(JFIF);
	tables.forEach((table, slot) => {
		writer.uint16(0xffdb);
		writer.uint16(67);
		writer.bytes([
			slot,
			...Array.from({ length: 64 }, (_, index) => table[ZIGZAG[index] ?? 0] ?? 1),
		]);
	});
	writer.uint16(progressive ? 0xffc2 : 0xffc0);
	writer.uint16(8 + components.length * 3);
	writer.bytes([8]);
	writer.uint16(image.height);
	writer.uint16(image.width);
	writer.bytes([components.length]);
	for (let component of components) {
		writer.bytes([component.id, (component.horizontal << 4) | component.vertical, component.table]);
	}
}

/** Counts the scan's symbols, writes the optimal tables it needs, then the scan itself. */
function writeScan(
	writer: BitWriter,
	scan: ScanSpec,
	mcusPerLine: number,
	mcusPerColumn: number,
): void {
	let counting = new CountingSink();
	encodeScan(scan, mcusPerLine, mcusPerColumn, counting);
	let codes: Array<HuffmanCodes | undefined> = [];
	let keys = new Set<number>();
	for (let component of scan.components) {
		if (scan.spectralStart === 0) keys.add(component.table);
		if (scan.spectralEnd > 0) keys.add(component.table + 2);
	}
	for (let key of keys) {
		let spec = optimalSpec(counting.frequencies[key] ?? []);
		codes[key] = assignCodes(spec);
		let total = spec.values.length;
		writer.uint16(0xffc4);
		writer.uint16(2 + 17 + total);
		writer.bytes([((key >> 1) << 4) | (key & 1)]);
		writer.bytes(spec.counts);
		writer.bytes(spec.values);
	}
	writer.uint16(0xffda);
	writer.uint16(6 + scan.components.length * 2);
	writer.bytes([scan.components.length]);
	for (let component of scan.components) {
		writer.bytes([component.id, (component.table << 4) | component.table]);
	}
	writer.bytes([scan.spectralStart, scan.spectralEnd, 0]);
	encodeScan(scan, mcusPerLine, mcusPerColumn, new WritingSink(writer, codes));
	writer.flushBits();
}
