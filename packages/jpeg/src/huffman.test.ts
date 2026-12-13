/**
 * Tests for the Huffman tables: optimal tables stay within T.81's 16-bit limit and never
 * assign the all-ones code, and the decode table reads back what the encoder's codes write.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { describe, expect, test } from "vitest";

import { BitReader } from "./bit-reader.js";
import { BitWriter } from "./bit-writer.js";
import { assignCodes, buildDecodeTable, decodeSymbol, optimalSpec } from "./huffman.js";

describe("optimalSpec", () => {
	test("folds codes longer than 16 bits back to 16 for Fibonacci frequencies", () => {
		let frequencies = new Float64Array(256);
		let [a, b] = [1, 1];
		for (let symbol = 0; symbol < 30; symbol++) {
			frequencies[symbol] = a;
			[a, b] = [b, a + b];
		}
		let spec = optimalSpec(frequencies);
		expect(spec.counts.length).toBe(16);
		expect(spec.counts.reduce((sum, count) => sum + count, 0)).toBe(30);
		let { codes, sizes } = assignCodes(spec);
		for (let symbol = 0; symbol < 30; symbol++) {
			let size = sizes[symbol] ?? 0;
			expect(size).toBeGreaterThan(0);
			expect(size).toBeLessThanOrEqual(16);
			expect(codes[symbol]).not.toBe((1 << size) - 1);
		}
	});

	test("gives a table with one used symbol a one-bit code", () => {
		let frequencies = new Float64Array(256);
		frequencies[7] = 42;
		let { sizes } = assignCodes(optimalSpec(frequencies));
		expect(sizes[7]).toBe(1);
	});
});

describe("decodeSymbol", () => {
	test("reads back short and long codes the encoder wrote", () => {
		let frequencies = new Float64Array(256).map((_, symbol) =>
			symbol < 200 ? 2 ** Math.min(20, symbol % 23) : 0,
		);
		let spec = optimalSpec(frequencies);
		let codes = assignCodes(spec);
		let table = buildDecodeTable(spec, true);
		let symbols = Array.from({ length: 200 }, (_, index) => (index * 37) % 200);
		let writer = new BitWriter();
		for (let symbol of symbols) writer.bits(codes.codes[symbol] ?? 0, codes.sizes[symbol] ?? 0);
		writer.flushBits();
		let reader = new BitReader(writer.finish(), 0);
		let decoded = symbols.map(() => (table ? decodeSymbol(reader, table) : -1));
		expect(decoded).toEqual(symbols);
		expect(reader.status).toBe("ok");
	});

	test("resolves a short AC code and its magnitude bits in one lookup, leaving EOB to the slow path", () => {
		let counts = new Uint8Array(16);
		counts[1] = 2;
		let table = buildDecodeTable({ counts, values: new Uint8Array([0x00, 0x12]) }, true);
		let fast = table?.fast ?? new Int32Array(512);
		expect(fast[0b00_0000000]).toBe(0);
		let positive = fast[0b01_11_00000] ?? 0;
		expect([positive >> 8, (positive >> 4) & 15, positive & 15]).toEqual([3, 1, 4]);
		let negative = fast[0b01_00_00000] ?? 0;
		expect(negative >> 8).toBe(-3);
	});
});
