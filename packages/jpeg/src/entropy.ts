/**
 * Entropy-codes the encoder's quantized blocks, scan by scan: sequential (baseline) scans and
 * the progressive DC-first and AC-first kinds, with end-of-band runs. Each scan runs twice
 * through a {@link SymbolSink}, once counting symbols for optimal tables, once writing them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { BitWriter } from "./bit-writer.js";
import type { HuffmanCodes } from "./huffman.js";

/** The longest end-of-band run T.81 codes, 2^15 − 1 blocks. */
const MAX_END_OF_BAND_RUN = 0x7fff;

/** One component's quantized blocks, 64 coefficients each in zigzag order. */
export interface EncodedComponent {
	id: number;
	horizontal: number;
	vertical: number;
	/** 0 for luminance, 1 for chrominance: the quantization and Huffman slot it uses. */
	table: number;
	/** Samples across and down at the component's own resolution. */
	width: number;
	height: number;
	blocksPerLine: number;
	blocks: Int16Array;
}

/** One scan of the script: which components and which band of coefficients. */
export interface ScanSpec {
	components: EncodedComponent[];
	spectralStart: number;
	spectralEnd: number;
}

/**
 * Where a scan's symbols go. Table keys are `table` for DC and `table + 2` for AC, so one
 * scan addresses at most four tables.
 */
export interface SymbolSink {
	symbol(table: number, value: number): void;
	bits(value: number, count: number): void;
}

/** A sink that tallies symbol frequencies per table key for {@link optimalSpec}. */
export class CountingSink implements SymbolSink {
	readonly frequencies = Array.from({ length: 4 }, () => new Float64Array(256));

	/** Counts one occurrence of `value` in table `table`. */
	symbol(table: number, value: number): void {
		let counts = this.frequencies[table];
		if (counts) counts[value] = (counts[value] ?? 0) + 1;
	}

	/** Raw bits carry no symbol, so counting ignores them. */
	bits(): void {}
}

/** A sink that writes each symbol's code and each value's bits. */
export class WritingSink implements SymbolSink {
	/** The file being written. */
	readonly writer: BitWriter;
	/** The codes for each table key the scan uses. */
	readonly tables: Array<HuffmanCodes | undefined>;

	/**
	 * @param writer - The file being written
	 * @param tables - The codes for each table key the scan uses
	 */
	constructor(writer: BitWriter, tables: Array<HuffmanCodes | undefined>) {
		this.writer = writer;
		this.tables = tables;
	}

	/** Writes the code of `value` in table `table`. */
	symbol(table: number, value: number): void {
		let codes = this.tables[table];
		if (!codes) return;
		this.writer.bits(codes.codes[value] ?? 0, codes.sizes[value] ?? 0);
	}

	/** Writes `count` raw bits. */
	bits(value: number, count: number): void {
		this.writer.bits(value, count);
	}
}

/** The magnitude category of `value`: how many bits its absolute value takes. */
function category(value: number): number {
	let magnitude = Math.abs(value);
	return magnitude === 0 ? 0 : 32 - Math.clz32(magnitude);
}

/** Writes `value` as its category's bits, negative values in one's complement. */
function emitValue(sink: SymbolSink, value: number, size: number): void {
	sink.bits(value < 0 ? value + (1 << size) - 1 : value, size);
}

/**
 * Codes every block of `scan`: a scan of one component walks that component's own block grid,
 * an interleaved scan walks MCUs, as a decoder reads them.
 */
export function encodeScan(
	scan: ScanSpec,
	mcusPerLine: number,
	mcusPerColumn: number,
	sink: SymbolSink,
): void {
	let predictions = scan.components.map(() => 0);
	let run = { length: 0 };
	let codeBlock = (index: number, component: EncodedComponent, offset: number): void => {
		if (scan.spectralStart === 0) {
			let dc = component.blocks[offset] ?? 0;
			let difference = dc - (predictions[index] ?? 0);
			predictions[index] = dc;
			let size = category(difference);
			sink.symbol(component.table, size);
			emitValue(sink, difference, size);
		}
		if (scan.spectralEnd === 0) return;
		let start = Math.max(1, scan.spectralStart);
		if (scan.spectralStart === 0) codeSequentialAC(sink, component, offset);
		else codeBandAC(sink, component, offset, start, scan.spectralEnd, run);
	};
	let first = scan.components[0];
	if (scan.components.length === 1 && first) {
		let columns = Math.ceil(first.width / 8);
		let rows = Math.ceil(first.height / 8);
		for (let row = 0; row < rows; row++) {
			for (let column = 0; column < columns; column++) {
				codeBlock(0, first, (row * first.blocksPerLine + column) * 64);
			}
		}
	} else {
		for (let mcu = 0; mcu < mcusPerLine * mcusPerColumn; mcu++) {
			let row = Math.floor(mcu / mcusPerLine);
			let column = mcu - row * mcusPerLine;
			scan.components.forEach((component, index) => {
				for (let v = 0; v < component.vertical; v++) {
					for (let h = 0; h < component.horizontal; h++) {
						let block =
							(row * component.vertical + v) * component.blocksPerLine +
							column * component.horizontal +
							h;
						codeBlock(index, component, block * 64);
					}
				}
			});
		}
	}
	flushEndOfBandRun(sink, first?.table ?? 0, run);
}

/** A baseline block's AC coefficients: run/size symbols, `ZRL` for 16 zeros, `EOB` at the end. */
function codeSequentialAC(sink: SymbolSink, component: EncodedComponent, offset: number): void {
	let table = component.table + 2;
	let zeros = 0;
	for (let k = 1; k < 64; k++) {
		let value = component.blocks[offset + k] ?? 0;
		if (value === 0) {
			zeros += 1;
			continue;
		}
		while (zeros > 15) {
			sink.symbol(table, 0xf0);
			zeros -= 16;
		}
		let size = category(value);
		sink.symbol(table, (zeros << 4) | size);
		emitValue(sink, value, size);
		zeros = 0;
	}
	if (zeros > 0) sink.symbol(table, 0);
}

/**
 * A progressive band of AC coefficients; a block whose band ends in zeros joins the pending
 * end-of-band run, written before the next nonzero coefficient or at the scan's end.
 */
function codeBandAC(
	sink: SymbolSink,
	component: EncodedComponent,
	offset: number,
	start: number,
	end: number,
	run: { length: number },
): void {
	let table = component.table + 2;
	let zeros = 0;
	for (let k = start; k <= end; k++) {
		let value = component.blocks[offset + k] ?? 0;
		if (value === 0) {
			zeros += 1;
			continue;
		}
		flushEndOfBandRun(sink, component.table, run);
		while (zeros > 15) {
			sink.symbol(table, 0xf0);
			zeros -= 16;
		}
		let size = category(value);
		sink.symbol(table, (zeros << 4) | size);
		emitValue(sink, value, size);
		zeros = 0;
	}
	if (zeros === 0) return;
	run.length += 1;
	if (run.length === MAX_END_OF_BAND_RUN) flushEndOfBandRun(sink, component.table, run);
}

/** Writes the pending end-of-band run as an `EOBn` symbol and its extra bits. */
function flushEndOfBandRun(sink: SymbolSink, table: number, run: { length: number }): void {
	if (run.length === 0) return;
	let size = category(run.length) - 1;
	sink.symbol(table + 2, size << 4);
	sink.bits(run.length, size);
	run.length = 0;
}

/**
 * Tallies the baseline symbols of the zigzag block at `offset`: its DC difference from
 * `prediction` and its AC run/size pairs, `ZRL`s and `EOB`.
 *
 * @returns The block's DC coefficient, the next block's prediction
 */
export function countBlock(
	blocks: Int16Array,
	offset: number,
	prediction: number,
	dc: Int32Array,
	ac: Int32Array,
): number {
	let value = blocks[offset] ?? 0;
	let difference = value - prediction;
	let magnitude = difference < 0 ? -difference : difference;
	let size = magnitude === 0 ? 0 : 32 - Math.clz32(magnitude);
	dc[size] = (dc[size] ?? 0) + 1;
	let zeros = 0;
	for (let k = 1; k < 64; k++) {
		let coefficient = blocks[offset + k] ?? 0;
		if (coefficient === 0) {
			zeros += 1;
			continue;
		}
		while (zeros > 15) {
			ac[0xf0] = (ac[0xf0] ?? 0) + 1;
			zeros -= 16;
		}
		let symbol = (zeros << 4) | (32 - Math.clz32(coefficient < 0 ? -coefficient : coefficient));
		ac[symbol] = (ac[symbol] ?? 0) + 1;
		zeros = 0;
	}
	if (zeros > 0) ac[0] = (ac[0] ?? 0) + 1;
	return value;
}

/**
 * Writes the baseline codes of the zigzag block at `offset` straight into `writer`'s bytes:
 * the DC difference from `prediction` with `dc`'s codes, then the AC coefficients with `ac`'s.
 * The caller reserves room for the block first.
 *
 * @returns The block's DC coefficient, the next block's prediction
 */
export function writeBlock(
	writer: BitWriter,
	blocks: Int16Array,
	offset: number,
	prediction: number,
	dc: HuffmanCodes,
	ac: HuffmanCodes,
): number {
	let output = writer.output;
	let length = writer.length;
	let buffer = writer.buffer;
	let count = writer.count;
	let acCodes = ac.codes;
	let acSizes = ac.sizes;
	let value = blocks[offset] ?? 0;
	let difference = value - prediction;
	let magnitude = difference < 0 ? -difference : difference;
	let size = magnitude === 0 ? 0 : 32 - Math.clz32(magnitude);
	let codeSize = dc.sizes[size] ?? 0;
	buffer = (buffer << codeSize) | (dc.codes[size] ?? 0);
	count += codeSize;
	while (count >= 8) {
		count -= 8;
		let byte = (buffer >>> count) & 0xff;
		output[length++] = byte;
		if (byte === 0xff) output[length++] = 0;
	}
	if (size > 0) {
		buffer =
			(buffer << size) | ((difference < 0 ? difference - 1 : difference) & ((1 << size) - 1));
		count += size;
	}
	while (count >= 8) {
		count -= 8;
		let byte = (buffer >>> count) & 0xff;
		output[length++] = byte;
		if (byte === 0xff) output[length++] = 0;
	}
	let zeros = 0;
	for (let k = 1; k < 64; k++) {
		let coefficient = blocks[offset + k] ?? 0;
		if (coefficient === 0) {
			zeros += 1;
			continue;
		}
		while (zeros > 15) {
			codeSize = acSizes[0xf0] ?? 0;
			buffer = (buffer << codeSize) | (acCodes[0xf0] ?? 0);
			count += codeSize;
			zeros -= 16;
			while (count >= 8) {
				count -= 8;
				let byte = (buffer >>> count) & 0xff;
				output[length++] = byte;
				if (byte === 0xff) output[length++] = 0;
			}
		}
		magnitude = coefficient < 0 ? -coefficient : coefficient;
		size = 32 - Math.clz32(magnitude);
		let symbol = (zeros << 4) | size;
		codeSize = acSizes[symbol] ?? 0;
		buffer = (buffer << codeSize) | (acCodes[symbol] ?? 0);
		count += codeSize;
		while (count >= 8) {
			count -= 8;
			let byte = (buffer >>> count) & 0xff;
			output[length++] = byte;
			if (byte === 0xff) output[length++] = 0;
		}
		buffer =
			(buffer << size) | ((coefficient < 0 ? coefficient - 1 : coefficient) & ((1 << size) - 1));
		count += size;
		while (count >= 8) {
			count -= 8;
			let byte = (buffer >>> count) & 0xff;
			output[length++] = byte;
			if (byte === 0xff) output[length++] = 0;
		}
		zeros = 0;
	}
	if (zeros > 0) {
		codeSize = acSizes[0] ?? 0;
		buffer = (buffer << codeSize) | (acCodes[0] ?? 0);
		count += codeSize;
		while (count >= 8) {
			count -= 8;
			let byte = (buffer >>> count) & 0xff;
			output[length++] = byte;
			if (byte === 0xff) output[length++] = 0;
		}
	}
	writer.length = length;
	writer.buffer = buffer & ((1 << count) - 1);
	writer.count = count;
	return value;
}
