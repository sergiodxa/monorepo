/**
 * Every case the ZIP benchmarks time, against fflate and JSZip storing the same entries
 * uncompressed, plus CRC-32 against the crc-32 package. `vp test bench` and
 * `bun run bench:images` both read this list, so the README times exactly these calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isFailure } from "@sdxc/result";
import CRC32 from "crc-32";
import { zipSync } from "fflate";
import JSZip from "jszip";

import type { BenchCase, Suite } from "../../../scripts/bench-images/suite.js";

import { defineCase } from "../../../scripts/bench-images/suite.js";
import { crc32, Zip } from "../src/index.js";
import portable from "../src/platform/crc32.web.js";

/** One archive entry, as every library receives it. */
interface Entry {
	path: string;
	bytes: Uint8Array;
}

/** Bytes that compress poorly, as images and fonts do, filled the same way on every run. */
function noise(length: number, seed: number): Uint8Array {
	let bytes = new Uint8Array(length);
	let state = seed >>> 0 || 1;
	for (let index = 0; index < length; index++) {
		state ^= state << 13;
		state ^= state >>> 17;
		state ^= state << 5;
		bytes[index] = state & 0xff;
	}
	return bytes;
}

/** `count` CSV-like text entries of about `size` bytes each. */
function textEntries(count: number, size: number): Entry[] {
	let encoder = new TextEncoder();
	return Array.from({ length: count }, (_, index) => {
		let row = `${index},order-${index},2026-12-01T00:00:00Z,42.00\n`;
		return {
			path: `reports/${index}.csv`,
			bytes: encoder.encode(row.repeat(Math.ceil(size / row.length)).slice(0, size)),
		};
	});
}

/** `count` binary entries of `size` bytes each. */
function binaryEntries(count: number, size: number): Entry[] {
	return Array.from({ length: count }, (_, index) => ({
		path: `images/${index}.png`,
		bytes: noise(size, index + 1),
	}));
}

/** Writing `entries()` as one stored archive with each library; every call returns the file. */
function archiveCase(name: string, entries: () => Entry[]): BenchCase {
	return defineCase({
		name,
		encodes: true,
		input: entries,
		libraries: [
			{
				name: "@sdxc/zip",
				run: async (input) => {
					let zip = new Zip();
					for (let entry of input) zip.add(entry.path, entry.bytes);
					let result = await zip.bytes();
					if (isFailure(result)) throw result.error;
					return result.data;
				},
			},
			{
				name: "fflate",
				package: "fflate",
				run: (input) =>
					zipSync(Object.fromEntries(input.map((entry) => [entry.path, entry.bytes])), {
						level: 0,
					}),
			},
			{
				name: "JSZip",
				package: "jszip",
				run: (input) => {
					let zip = new JSZip();
					for (let entry of input) zip.file(entry.path, entry.bytes);
					return zip.generateAsync({ type: "uint8array", compression: "STORE" });
				},
			},
		],
	});
}

/** CRC-32 of `size` bytes, through the runtime's variant, the portable one and crc-32. */
function crcCase(name: string, size: number): BenchCase {
	return defineCase({
		name,
		input: () => noise(size, 7),
		libraries: [
			{ name: "@sdxc/zip", run: (bytes) => crc32(bytes) },
			{
				name: "@sdxc/zip portable",
				title: "@sdxc/zip on Workers and browsers",
				run: (bytes) => portable.crc32(bytes, 0),
			},
			{ name: "crc-32", package: "crc-32", run: (bytes) => CRC32.buf(bytes) >>> 0 },
		],
	});
}

/** The archive and checksum cases, one table per runtime. */
export const SUITE: Suite = {
	layout: "tables",
	cases: [
		archiveCase("100 text files of 1 KB", () => textEntries(100, 1_000)),
		archiveCase("1,000 text files of 1 KB", () => textEntries(1_000, 1_000)),
		archiveCase("20 images of 250 KB", () => binaryEntries(20, 250_000)),
		crcCase("CRC-32 of 1 KB", 1_000),
		crcCase("CRC-32 of 1 MB", 1_000_000),
	],
};
