/**
 * Decodes one scan's entropy-coded data into the frame's coefficient arrays: sequential
 * (baseline) blocks and the four progressive kinds — DC first, DC refinement, AC first with
 * end-of-band runs, and AC refinement — with restart markers between MCUs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { BitReader } from "./bit-reader.js";
import type { Frame, Scan, ScanComponent } from "./frame.js";

import { decodeSymbol, extend } from "./huffman.js";
import { ZIGZAG } from "./tables.js";

/** What a block decoder reads with and carries from one block and one MCU row to the next. */
export interface ScanState {
	reader: BitReader;
	scan: Scan;
	decodeBlock: BlockDecoder;
	restartInterval: number;
	/** Whether the scan codes one component, so an MCU is one block of its own grid. */
	single: boolean;
	/** MCUs per row of the scan. */
	mcusPerLine: number;
	/** Rows of MCUs in the scan. */
	mcuRows: number;
	/** Blocks left in the current end-of-band run, which code no further coefficients. */
	endOfBandRun: number;
}

/** Decodes the block at `offset` of one component's coefficients. */
type BlockDecoder = (state: ScanState, entry: ScanComponent, offset: number) => void;

/** The state for decoding `scan` one row of MCUs at a time, with DC predictions reset. */
export function startScan(
	frame: Frame,
	scan: Scan,
	reader: BitReader,
	restartInterval: number,
): ScanState {
	for (let entry of scan.components) entry.component.prediction = 0;
	let single = scan.components.length === 1;
	let first = scan.components[0]?.component;
	return {
		reader,
		scan,
		decodeBlock: pickDecoder(frame, scan),
		restartInterval,
		single,
		mcusPerLine: single && first ? Math.ceil(first.width / 8) : frame.mcusPerLine,
		mcuRows: single && first ? Math.ceil(first.height / 8) : frame.mcusPerColumn,
		endOfBandRun: 0,
	};
}

/**
 * Decodes MCU row `row` of the scan, consuming a restart marker every `restartInterval` MCUs.
 * Stops at the first MCU that reads past the data or a bad code, leaving `reader.status` set.
 */
export function decodeScanRow(state: ScanState, row: number): void {
	let { reader, mcusPerLine, restartInterval, decodeBlock } = state;
	let first = state.scan.components[0];
	for (let column = 0; column < mcusPerLine; column++) {
		let mcu = row * mcusPerLine + column;
		if (restartInterval > 0 && mcu > 0 && mcu % restartInterval === 0) {
			restart(state);
			if (reader.status !== "ok") return;
		}
		if (state.single && first)
			decodeBlock(state, first, (row * first.component.blocksPerLine + column) * 64);
		else decodeMCU(state, decodeBlock, row, column);
		reader.check();
		if (reader.status !== "ok") return;
	}
}

/** Decodes the blocks each component contributes to the MCU at `row`, `column`. */
function decodeMCU(state: ScanState, decodeBlock: BlockDecoder, row: number, column: number): void {
	for (let entry of state.scan.components) {
		let { horizontal, vertical, blocksPerLine } = entry.component;
		for (let v = 0; v < vertical; v++) {
			for (let h = 0; h < horizontal; h++) {
				let blockRow = row * vertical + v;
				let blockColumn = column * horizontal + h;
				decodeBlock(state, entry, (blockRow * blocksPerLine + blockColumn) * 64);
			}
		}
	}
}

/** Consumes a restart marker and resets the DC predictions and end-of-band run. */
function restart(state: ScanState): void {
	state.reader.restart();
	state.endOfBandRun = 0;
	for (let entry of state.scan.components) entry.component.prediction = 0;
}

/** The block decoder for the scan's kind. */
function pickDecoder(frame: Frame, scan: Scan): BlockDecoder {
	if (!frame.progressive) return decodeSequential;
	if (scan.spectralStart === 0)
		return scan.approximationHigh === 0 ? decodeDCFirst : decodeDCRefine;
	return scan.approximationHigh === 0 ? decodeACFirst : decodeACRefine;
}

/** Reads one DC difference and adds it to the component's prediction. */
function readDC(state: ScanState, entry: ScanComponent): number {
	let size = decodeSymbol(state.reader, entry.dc);
	if (size > 16) {
		state.reader.corrupt();
		return entry.component.prediction;
	}
	let difference = size === 0 ? 0 : extend(state.reader.bits(size), size);
	entry.component.prediction += difference;
	return entry.component.prediction;
}

/** A sequential block: the DC difference, then run-length coded AC coefficients. */
function decodeSequential(state: ScanState, entry: ScanComponent, offset: number): void {
	let reader = state.reader;
	let coefficients = entry.component.coefficients;
	coefficients[offset] = readDC(state, entry);
	for (let k = 1; k < 64; k++) {
		let symbol = decodeSymbol(reader, entry.ac);
		let run = symbol >> 4;
		let size = symbol & 15;
		if (size === 0) {
			if (run !== 15) return;
			k += 15;
			continue;
		}
		k += run;
		if (k > 63) return reader.corrupt();
		coefficients[offset + (ZIGZAG[k] ?? 0)] = extend(reader.bits(size), size);
	}
}

/** The first pass over DC coefficients, scaled up by the scan's low bit position. */
function decodeDCFirst(state: ScanState, entry: ScanComponent, offset: number): void {
	entry.component.coefficients[offset] = readDC(state, entry) * (1 << state.scan.approximationLow);
}

/** One more bit of each DC coefficient. */
function decodeDCRefine(state: ScanState, entry: ScanComponent, offset: number): void {
	let coefficients = entry.component.coefficients;
	if (state.reader.bit())
		coefficients[offset] = (coefficients[offset] ?? 0) | (1 << state.scan.approximationLow);
}

/** Reads an end-of-band run of `1 << run` plus `run` more bits, counting this block. */
function readEndOfBandRun(state: ScanState, run: number): void {
	state.endOfBandRun = (1 << run) + state.reader.bits(run) - 1;
}

/** The first pass over a band of AC coefficients, scaled up by the scan's low bit position. */
function decodeACFirst(state: ScanState, entry: ScanComponent, offset: number): void {
	if (state.endOfBandRun > 0) {
		state.endOfBandRun -= 1;
		return;
	}
	let { reader, scan } = state;
	let coefficients = entry.component.coefficients;
	let scale = 1 << scan.approximationLow;
	for (let k = scan.spectralStart; k <= scan.spectralEnd; k++) {
		let symbol = decodeSymbol(reader, entry.ac);
		let run = symbol >> 4;
		let size = symbol & 15;
		if (size === 0) {
			if (run !== 15) return readEndOfBandRun(state, run);
			k += 15;
			continue;
		}
		k += run;
		if (k > 63) return reader.corrupt();
		coefficients[offset + (ZIGZAG[k] ?? 0)] = extend(reader.bits(size), size) * scale;
	}
}

/**
 * One more bit of a band of AC coefficients: a correction bit for each coefficient already
 * nonzero, and newly nonzero coefficients of magnitude one placed after runs of zeros, then
 * corrections alone for a block inside an end-of-band run. Follows libjpeg's
 * `decode_mcu_AC_refine` in one loop, with the reader's bits in locals.
 */
function decodeACRefine(state: ScanState, entry: ScanComponent, offset: number): void {
	let { reader, scan } = state;
	let coefficients = entry.component.coefficients;
	let lookup = entry.ac.lookup;
	let end = scan.spectralEnd;
	let positive = 1 << scan.approximationLow;
	let negative = -positive;
	let k = scan.spectralStart;
	if (reader.count < 16) reader.fill();
	let buffer = reader.buffer;
	let count = reader.count;
	if (state.endOfBandRun === 0) {
		for (; k <= end; k++) {
			if (count < 16) {
				reader.buffer = buffer;
				reader.count = count;
				reader.fill();
				buffer = reader.buffer;
				count = reader.count;
			}
			let symbol = lookup[buffer >>> 23] ?? 0;
			if (symbol !== 0) {
				buffer <<= symbol >> 8;
				count -= symbol >> 8;
				symbol &= 0xff;
			} else {
				reader.buffer = buffer;
				reader.count = count;
				symbol = decodeSymbol(reader, entry.ac);
				buffer = reader.buffer;
				count = reader.count;
			}
			let run = symbol >> 4;
			let value = 0;
			if ((symbol & 15) !== 0) {
				value = buffer < 0 ? positive : negative;
				buffer <<= 1;
				count -= 1;
			} else if (run !== 15) {
				reader.buffer = buffer;
				reader.count = count;
				state.endOfBandRun = (1 << run) + reader.bits(run);
				buffer = reader.buffer;
				count = reader.count;
				break;
			}
			for (; k <= end; k++) {
				let at = offset + (ZIGZAG[k] ?? 0);
				let coefficient = coefficients[at] ?? 0;
				if (coefficient !== 0) {
					if (count === 0) {
						reader.buffer = buffer;
						reader.count = count;
						reader.fill();
						buffer = reader.buffer;
						count = reader.count;
					}
					let bit = buffer < 0;
					buffer <<= 1;
					count -= 1;
					if (bit && (coefficient & positive) === 0)
						coefficients[at] = coefficient >= 0 ? coefficient + positive : coefficient + negative;
				} else if (run === 0) break;
				else run -= 1;
			}
			if (value === 0) continue;
			if (k > end) {
				reader.corrupt();
				break;
			}
			coefficients[offset + (ZIGZAG[k] ?? 0)] = value;
		}
	}
	if (state.endOfBandRun > 0 && reader.status === "ok") {
		for (; k <= end; k++) {
			let at = offset + (ZIGZAG[k] ?? 0);
			let coefficient = coefficients[at] ?? 0;
			if (coefficient === 0) continue;
			if (count === 0) {
				reader.buffer = buffer;
				reader.count = count;
				reader.fill();
				buffer = reader.buffer;
				count = reader.count;
			}
			let bit = buffer < 0;
			buffer <<= 1;
			count -= 1;
			if (bit && (coefficient & positive) === 0)
				coefficients[at] = coefficient >= 0 ? coefficient + positive : coefficient + negative;
		}
		state.endOfBandRun -= 1;
	}
	reader.buffer = buffer;
	reader.count = count;
}
