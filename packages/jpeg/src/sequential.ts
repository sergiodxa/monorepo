/**
 * Decodes a sequential scan that covers the whole frame one row of MCUs at a time, running the
 * inverse DCT on each block as soon as its coefficients are read, so a baseline file needs no
 * coefficient memory beyond one block and its rows can be written while later bytes arrive.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { BitReader } from "./bit-reader.js";
import type { Frame, Scan } from "./frame.js";
import type { HuffmanTable } from "./huffman.js";
import type { Output } from "./output.js";

import { decodeSymbol, extend } from "./huffman.js";
import { inverseDC, inverseDCT } from "./idct.js";
import { slotOffset } from "./output.js";
import { ZIGZAG } from "./tables.js";

/** One scan's MCU layout and the running state between rows. */
export interface SequentialScan {
	reader: BitReader;
	output: Output;
	mcusPerLine: number;
	mcuRows: number;
	restartInterval: number;
	/** Per block of an MCU: its component's index in the frame. */
	blockPlane: Int32Array;
	/** Per block of an MCU: its column of blocks within the MCU. */
	blockColumn: Int32Array;
	/** Per block of an MCU: its row of blocks within the MCU. */
	blockRow: Int32Array;
	/** Per block of an MCU: blocks across the component's MCU. */
	blockWidth: Int32Array;
	dc: HuffmanTable[];
	ac: HuffmanTable[];
	/** The running DC prediction per frame component. */
	predictions: Int32Array;
	/** One block's coefficients, zeroed after each inverse DCT. */
	block: Int16Array;
}

/**
 * Whether `scan` can be decoded row by row: a sequential frame whose first scan codes every
 * component, which is how every baseline encoder writes, so no later scan refines it.
 */
export function isSequentialWhole(frame: Frame, scan: Scan): boolean {
	return !frame.progressive && scan.components.length === frame.components.length;
}

/** The row decoder for a scan {@link isSequentialWhole} accepts. */
export function createSequentialScan(
	frame: Frame,
	scan: Scan,
	reader: BitReader,
	output: Output,
	restartInterval: number,
): SequentialScan {
	let planes: number[] = [];
	let columns: number[] = [];
	let rows: number[] = [];
	let widths: number[] = [];
	let dc: HuffmanTable[] = [];
	let ac: HuffmanTable[] = [];
	for (let entry of scan.components) {
		let index = frame.components.indexOf(entry.component);
		let { horizontal, vertical } = entry.component;
		for (let v = 0; v < vertical; v++) {
			for (let h = 0; h < horizontal; h++) {
				planes.push(index);
				columns.push(h);
				rows.push(v);
				widths.push(horizontal);
				dc.push(entry.dc);
				ac.push(entry.ac);
			}
		}
	}
	let single = frame.components.length === 1;
	let only = frame.components[0];
	return {
		reader,
		output,
		mcusPerLine: single && only ? Math.ceil(only.width / 8) : frame.mcusPerLine,
		mcuRows: single && only ? Math.ceil(only.height / 8) : frame.mcusPerColumn,
		restartInterval,
		blockPlane: Int32Array.from(planes),
		blockColumn: Int32Array.from(columns),
		blockRow: Int32Array.from(rows),
		blockWidth: Int32Array.from(widths),
		dc,
		ac,
		predictions: new Int32Array(frame.components.length),
		block: new Int16Array(64),
	};
}

/**
 * Decodes MCU row `row` into the output's sample slots. Stops early when the reader's status
 * leaves `"ok"`, which the caller reports or, for `"starved"`, retries with more bytes.
 */
export function decodeSequentialRow(scan: SequentialScan, row: number): void {
	let { reader, output, mcusPerLine, restartInterval, block } = scan;
	let blocks = scan.blockPlane.length;
	for (let column = 0; column < mcusPerLine; column++) {
		let mcu = row * mcusPerLine + column;
		if (restartInterval > 0 && mcu > 0 && mcu % restartInterval === 0) {
			reader.restart();
			scan.predictions.fill(0);
			if (reader.status !== "ok") return;
		}
		for (let index = 0; index < blocks; index++) {
			let planeIndex = scan.blockPlane[index] ?? 0;
			let plane = output.planes[planeIndex];
			if (!plane) continue;
			let last = decodeBlock(scan, index, planeIndex);
			let x = (column * (scan.blockWidth[index] ?? 1) + (scan.blockColumn[index] ?? 0)) * 8;
			let at = slotOffset(plane, row, scan.blockRow[index] ?? 0) + x;
			if (last === 0) {
				inverseDC(block[0] ?? 0, plane.quantization, plane.samples, at, plane.stride);
				block[0] = 0;
			} else {
				inverseDCT(block, 0, plane.quantization, plane.samples, at, plane.stride, output.workspace);
				block.fill(0);
			}
		}
		reader.check();
		if (reader.status !== "ok") return;
	}
}

/**
 * Reads block `index` of the current MCU into `scan.block`: the DC difference, then run-length
 * coded AC coefficients, most through the one-lookup `fast` table with the bits in locals.
 *
 * @returns The zigzag position of the last coefficient read, 0 for a block with only DC
 */
function decodeBlock(scan: SequentialScan, index: number, planeIndex: number): number {
	let reader = scan.reader;
	let block = scan.block;
	let dc = scan.dc[index];
	let ac = scan.ac[index];
	if (!dc || !ac) return 0;
	if (reader.count < 16) reader.fill();
	let buffer = reader.buffer;
	let count = reader.count;
	let entry = dc.fast[buffer >>> 23] as number;
	let difference = 0;
	if (entry !== 0) {
		let length = entry & 15;
		buffer <<= length;
		count -= length;
		difference = entry >> 8;
	} else {
		reader.buffer = buffer;
		reader.count = count;
		let size = decodeSymbol(reader, dc);
		if (size > 16) reader.corrupt();
		else if (size > 0) difference = extend(reader.bits(size), size);
		buffer = reader.buffer;
		count = reader.count;
	}
	let prediction = (scan.predictions[planeIndex] as number) + difference;
	scan.predictions[planeIndex] = prediction;
	block[0] = prediction;
	let fastAC = ac.fast;
	let lookup = ac.lookup;
	let last = 0;
	let k = 1;
	while (k < 64) {
		if (count < 16) {
			reader.buffer = buffer;
			reader.count = count;
			reader.fill();
			buffer = reader.buffer;
			count = reader.count;
		}
		let look = buffer >>> 23;
		entry = fastAC[look] as number;
		if (entry !== 0) {
			let length = entry & 15;
			buffer <<= length;
			count -= length;
			k += (entry >> 4) & 15;
			if (k > 63) {
				reader.corrupt();
				break;
			}
			block[ZIGZAG[k] ?? 0] = entry >> 8;
			last = k;
			k += 1;
			continue;
		}
		let symbol = 0;
		entry = lookup[look] as number;
		if (entry !== 0) {
			let length = entry >> 8;
			buffer <<= length;
			count -= length;
			symbol = entry & 0xff;
		} else {
			reader.buffer = buffer;
			reader.count = count;
			symbol = decodeSymbol(reader, ac);
			buffer = reader.buffer;
			count = reader.count;
		}
		let size = symbol & 15;
		if (size === 0) {
			if (symbol !== 0xf0) break;
			k += 16;
			continue;
		}
		k += symbol >> 4;
		if (k > 63) {
			reader.corrupt();
			break;
		}
		if (count < size) {
			reader.buffer = buffer;
			reader.count = count;
			reader.fill();
			buffer = reader.buffer;
			count = reader.count;
		}
		let bits = buffer >>> (32 - size);
		buffer <<= size;
		count -= size;
		block[ZIGZAG[k] ?? 0] = bits < 1 << (size - 1) ? bits - (1 << size) + 1 : bits;
		last = k;
		k += 1;
	}
	reader.buffer = buffer;
	reader.count = count;
	return last;
}
