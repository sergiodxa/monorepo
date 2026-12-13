/**
 * Writes an `Image` as a JFIF file: composites alpha onto a background, converts to YCbCr,
 * subsamples chroma, quantizes with the IJG tables scaled by quality one row of MCUs at a time,
 * then entropy-codes with Huffman tables optimal for this image, as libjpeg's `-optimize` does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Image } from "@sdxc/image";

import type { EncodedComponent, ScanSpec } from "./entropy.js";
import type { HuffmanCodes, HuffmanSpec } from "./huffman.js";
import type { JPEG } from "./jpeg.js";

import { BitWriter } from "./bit-writer.js";
import { CountingSink, WritingSink, countBlock, encodeScan, writeBlock } from "./entropy.js";
import { forwardDCT, quantizationDivisors } from "./fdct.js";
import { assignCodes, optimalSpec } from "./huffman.js";
import { CHROMINANCE_QUANTIZATION, LUMINANCE_QUANTIZATION, ZIGZAG } from "./tables.js";

/** The largest dimension a JPEG frame header holds. */
const MAX_DIMENSION = 65535;

/** A count table standing in where a key has none, which never happens for a valid encoder. */
const EMPTY_COUNTS = new Int32Array(256);

/** A sample plane standing in where a component has none. */
const EMPTY_PLANE = new Float32Array(64);

/** The JFIF 1.01 `APP0` payload: no thumbnail, 1:1 pixel aspect ratio. */
const JFIF = [0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0];

/** Everything an encode keeps between rows of MCUs. */
interface Encoder {
	image: Image;
	/** 1 for 4:4:4, 2 for 4:2:0: luma blocks per MCU across and down. */
	sampling: number;
	mcusPerLine: number;
	mcuRows: number;
	/** Samples per plane line, whole MCUs across. */
	stride: number;
	progressive: boolean;
	tables: number[][];
	/** Per table, the quantization multipliers in zigzag order. */
	divisors: Float64Array[];
	components: EncodedComponent[];
	/** One MCU row of Y, Cb and Cr at full resolution, level-shifted to center on 0. */
	planes: Float32Array[];
	/** One MCU row of Cb and Cr averaged over 2×2 squares, for 4:2:0. */
	chroma: Float32Array[];
	background: readonly [number, number, number];
	/** Symbol counts by table key: DC luma, DC chroma, AC luma, AC chroma. */
	counts: Int32Array[];
	/** The DC prediction per component while counting. */
	predictions: Int32Array;
	workspace: Float64Array;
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
	let encoder = createEncoder(image, options);
	for (let row = 0; row < encoder.mcuRows; row++) encodeRow(encoder, row);
	return finish(encoder);
}

/** The encoder for `image`, with its tables scaled and one MCU row of working memory. */
function createEncoder(image: Image, options: JPEG.EncodeOptions): Encoder {
	let quality = Math.min(100, Math.max(1, Math.round(options.quality ?? 85)));
	let sampling = options.subsampling === "4:4:4" ? 1 : 2;
	let mcusPerLine = Math.ceil(image.width / (8 * sampling));
	let mcuRows = Math.ceil(image.height / (8 * sampling));
	let stride = mcusPerLine * 8 * sampling;
	let tables = [
		scaleTable(LUMINANCE_QUANTIZATION, quality),
		scaleTable(CHROMINANCE_QUANTIZATION, quality),
	];
	let components = [0, 1, 2].map((index) =>
		createComponent(image, index, index === 0 ? sampling : 1, sampling, mcusPerLine, mcuRows),
	);
	let lines = 8 * sampling;
	return {
		image,
		sampling,
		mcusPerLine,
		mcuRows,
		stride,
		progressive: options.progressive === true,
		tables,
		divisors: tables.map((table) => quantizationDivisors(table)),
		components,
		planes: [0, 1, 2].map(() => new Float32Array(stride * lines)),
		chroma: sampling === 2 ? [0, 1].map(() => new Float32Array((stride / 2) * 8)) : [],
		background: options.background ?? [255, 255, 255],
		counts: [0, 1, 2, 3].map(() => new Int32Array(256)),
		predictions: new Int32Array(3),
		workspace: new Float64Array(64),
	};
}

/** One component's block storage for the whole image. */
function createComponent(
	image: Image,
	index: number,
	sampling: number,
	maxSampling: number,
	mcusPerLine: number,
	mcuRows: number,
): EncodedComponent {
	let blocksPerLine = mcusPerLine * sampling;
	return {
		id: index + 1,
		horizontal: sampling,
		vertical: sampling,
		table: index === 0 ? 0 : 1,
		width: Math.ceil((image.width * sampling) / maxSampling),
		height: Math.ceil((image.height * sampling) / maxSampling),
		blocksPerLine,
		blocks: new Int16Array(blocksPerLine * mcuRows * sampling * 64),
	};
}

/**
 * Converts, subsamples, transforms and quantizes MCU row `row`, counting the symbols a
 * baseline scan will code so its Huffman tables can be optimal.
 */
function encodeRow(encoder: Encoder, row: number): void {
	convertRows(encoder, row);
	if (encoder.sampling === 2) {
		downsample(encoder.planes[1], encoder.chroma[0], encoder.stride);
		downsample(encoder.planes[2], encoder.chroma[1], encoder.stride);
	}
	let { components, stride, divisors, workspace, counts, predictions, progressive } = encoder;
	for (let column = 0; column < encoder.mcusPerLine; column++) {
		for (let index = 0; index < 3; index++) {
			let component = components[index];
			if (!component) continue;
			let sampling = component.horizontal;
			let subsampled = index > 0 && encoder.sampling === 2;
			let source = (subsampled ? encoder.chroma[index - 1] : encoder.planes[index]) ?? EMPTY_PLANE;
			let sourceStride = subsampled ? stride / 2 : stride;
			let table = component.table;
			for (let v = 0; v < sampling; v++) {
				for (let h = 0; h < sampling; h++) {
					let blockColumn = column * sampling + h;
					let at = ((row * sampling + v) * component.blocksPerLine + blockColumn) * 64;
					let from = v * 8 * sourceStride + blockColumn * 8;
					forwardDCT(
						source,
						from,
						sourceStride,
						divisors[table] ?? workspace,
						component.blocks,
						at,
						workspace,
					);
					if (progressive) continue;
					predictions[index] = countBlock(
						component.blocks,
						at,
						predictions[index] ?? 0,
						counts[table] ?? EMPTY_COUNTS,
						counts[table + 2] ?? EMPTY_COUNTS,
					);
				}
			}
		}
	}
}

/**
 * Fills the planes with MCU row `row` as level-shifted Y, Cb and Cr, compositing alpha onto
 * the background and repeating the last column and row into the padding.
 */
function convertRows(encoder: Encoder, row: number): void {
	let { image, stride, planes } = encoder;
	let [luma, blue, red] = planes;
	if (!luma || !blue || !red) return;
	let { width, height, data } = image;
	let [backRed, backGreen, backBlue] = encoder.background;
	let lines = 8 * encoder.sampling;
	for (let line = 0; line < lines; line++) {
		let y = Math.min(row * lines + line, height - 1);
		let source = y * width * 4;
		let start = line * stride;
		for (let x = 0; x < width; x++) {
			let at = source + x * 4;
			let r = data[at] ?? 0;
			let g = data[at + 1] ?? 0;
			let b = data[at + 2] ?? 0;
			let a = data[at + 3] ?? 255;
			if (a !== 255) {
				let alpha = a / 255;
				r = r * alpha + backRed * (1 - alpha);
				g = g * alpha + backGreen * (1 - alpha);
				b = b * alpha + backBlue * (1 - alpha);
			}
			let index = start + x;
			luma[index] = 0.299 * r + 0.587 * g + 0.114 * b - 128;
			blue[index] = -0.168735892 * r - 0.331264108 * g + 0.5 * b;
			red[index] = 0.5 * r - 0.418687589 * g - 0.081312411 * b;
		}
		let last = start + width - 1;
		for (let x = start + width; x < start + stride; x++) {
			luma[x] = luma[last] ?? 0;
			blue[x] = blue[last] ?? 0;
			red[x] = red[last] ?? 0;
		}
	}
}

/** Averages each 2×2 square of one MCU row of `plane` into `target`, half as wide and tall. */
function downsample(
	plane: Float32Array | undefined,
	target: Float32Array | undefined,
	stride: number,
): void {
	if (!plane || !target) return;
	let half = stride / 2;
	for (let y = 0; y < 8; y++) {
		let top = y * 2 * stride;
		let bottom = top + stride;
		let out = y * half;
		for (let x = 0; x < half; x++) {
			let left = x * 2;
			target[out + x] =
				((plane[top + left] ?? 0) +
					(plane[top + left + 1] ?? 0) +
					(plane[bottom + left] ?? 0) +
					(plane[bottom + left + 1] ?? 0)) *
				0.25;
		}
	}
}

/** Writes the headers, then every scan, then `EOI`. */
function finish(encoder: Encoder): Uint8Array {
	let { image, components, tables, mcusPerLine, mcuRows, progressive } = encoder;
	let writer = new BitWriter((image.width * image.height) / 4 + 4096);
	writeHeaders(writer, image, components, tables, progressive);
	if (progressive) {
		for (let scan of progressiveScript(components)) writeScan(writer, scan, mcusPerLine, mcuRows);
	} else writeBaselineScan(writer, encoder);
	writer.uint16(0xffd9);
	return writer.finish();
}

/** The baseline scan: its four optimal tables from the counts, the `SOS` header, then every MCU. */
function writeBaselineScan(writer: BitWriter, encoder: Encoder): void {
	let codes: HuffmanCodes[] = [];
	for (let key of [0, 2, 1, 3]) {
		let spec = optimalSpec(encoder.counts[key] ?? EMPTY_COUNTS);
		codes[key] = assignCodes(spec);
		writeTable(writer, key, spec);
	}
	let { components, mcusPerLine, mcuRows } = encoder;
	writeScanHeader(writer, { components, spectralStart: 0, spectralEnd: 63 });
	let predictions = [0, 0, 0];
	let [lumaDC, chromaDC, lumaAC, chromaAC] = codes;
	if (!lumaDC || !chromaDC || !lumaAC || !chromaAC) return;
	for (let row = 0; row < mcuRows; row++) {
		for (let column = 0; column < mcusPerLine; column++) {
			for (let index = 0; index < 3; index++) {
				let component = components[index];
				if (!component) continue;
				let sampling = component.horizontal;
				let dc = index === 0 ? lumaDC : chromaDC;
				let ac = index === 0 ? lumaAC : chromaAC;
				for (let v = 0; v < sampling; v++) {
					for (let h = 0; h < sampling; h++) {
						let block = (row * sampling + v) * component.blocksPerLine + column * sampling + h;
						writer.reserve(512);
						predictions[index] = writeBlock(
							writer,
							component.blocks,
							block * 64,
							predictions[index] ?? 0,
							dc,
							ac,
						);
					}
				}
			}
		}
	}
	writer.flushBits();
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
		writeTable(writer, key, spec);
	}
	writeScanHeader(writer, scan);
	encodeScan(scan, mcusPerLine, mcusPerColumn, new WritingSink(writer, codes));
	writer.flushBits();
}

/** A `DHT` segment for table key `key`: DC keys 0–1 and AC keys 2–3, luma first. */
function writeTable(writer: BitWriter, key: number, spec: HuffmanSpec): void {
	writer.uint16(0xffc4);
	writer.uint16(2 + 17 + spec.values.length);
	writer.bytes([((key >> 1) << 4) | (key & 1)]);
	writer.bytes(spec.counts);
	writer.bytes(spec.values);
}

/** The `SOS` header naming the scan's components, tables and band. */
function writeScanHeader(writer: BitWriter, scan: ScanSpec): void {
	writer.uint16(0xffda);
	writer.uint16(6 + scan.components.length * 2);
	writer.bytes([scan.components.length]);
	for (let component of scan.components) {
		writer.bytes([component.id, (component.table << 4) | component.table]);
	}
	writer.bytes([scan.spectralStart, scan.spectralEnd, 0]);
}
