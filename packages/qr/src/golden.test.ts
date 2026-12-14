/**
 * Pins the encoder's output: every version 1–40 at every level, in numeric, alphanumeric, byte,
 * mixed and raw-bytes input, hashed module by module and as SVG path data, so a change to how a
 * symbol is computed proves it still draws the same symbol.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isSuccess, unwrap } from "@sdxc/result";
import { expect, test } from "vitest";

import type { QrLevel, QrOptions } from "./encode.js";

import { QR } from "./encode.js";
import { dataCodewordCount, LEVELS } from "./tables.js";

/** The kinds of input the corpus covers, each sized to fill its version. */
const KINDS = ["numeric", "alphanumeric", "byte", "mixed", "bytes"] as const;

/** Characters each text kind draws from; mixed text joins runs from the first three and adds UTF-8. */
const POOLS = {
	numeric: "0123456789",
	alphanumeric: "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:",
	byte: "abcdefghijklmnopqrstuvwxyz?&=_@~",
	utf8: "éü世界",
};

/** A seeded linear congruential generator, so the corpus is the same on every run and runtime. */
function generator(seed: number): (limit: number) => number {
	let state = seed >>> 0;
	return (limit) => {
		state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
		return state % limit;
	};
}

/** Text of `length` characters of one kind; mixed text switches pool every few characters. */
function text(
	kind: Exclude<(typeof KINDS)[number], "bytes">,
	length: number,
	next: (limit: number) => number,
): string {
	let result = "";
	let pool = kind === "mixed" ? POOLS.numeric : POOLS[kind];
	for (let index = 0; index < length; index++) {
		if (kind === "mixed" && next(12) === 0) {
			pool = [POOLS.numeric, POOLS.alphanumeric, POOLS.byte, POOLS.utf8][next(4)] ?? POOLS.byte;
		}
		result += pool[next(pool.length)];
	}
	return result;
}

/** FNV-1a over a sequence of numbers, as eight hex digits. */
function hash(values: Iterable<number>): string {
	let state = 0x811c9dc5;
	for (let value of values) state = Math.imul(state ^ value, 0x01000193) >>> 0;
	return state.toString(16).padStart(8, "0");
}

/**
 * Every module of `symbol`, row by row.
 *
 * @yields 1 for a dark module, 0 for a light one
 */
function* modules(symbol: QR): Generator<number> {
	for (let y = 0; y < symbol.size; y++) {
		for (let x = 0; x < symbol.size; x++) yield symbol.isDark(x, y) ? 1 : 0;
	}
}

/**
 * The code units of `value`, for hashing a string.
 *
 * @yields Each UTF-16 code unit in order
 */
function* codeUnits(value: string): Generator<number> {
	for (let index = 0; index < value.length; index++) yield value.charCodeAt(index);
}

/**
 * The largest input of `kind` that still fits `version` at `level`, scaled down by a seeded
 * fraction so padding varies, encoded with that version forced.
 */
function corpusSymbol(version: number, level: QrLevel, kind: (typeof KINDS)[number]): QR {
	let next = generator(version * 97 + LEVELS.indexOf(level) * 13 + KINDS.indexOf(kind));
	let options: QrOptions = { level, minVersion: version, maxVersion: version, boostLevel: false };
	let bitsPerUnit = { numeric: 10 / 3, alphanumeric: 5.5, byte: 8, mixed: 6, bytes: 8 }[kind];
	let length = Math.floor(
		((dataCodewordCount(version, level) * 8 - 24) / bitsPerUnit) * (0.6 + next(40) / 100),
	);
	for (; ; length = Math.floor(length * 0.9)) {
		let data =
			kind === "bytes" ? Uint8Array.from({ length }, () => next(256)) : text(kind, length, next);
		let result = QR.encode(data, options);
		if (isSuccess(result)) return result.data;
	}
}

test("draws the same symbols at every version, level and mode", async () => {
	let lines: string[] = [];
	for (let version = 1; version <= 40; version++) {
		for (let level of LEVELS) {
			for (let kind of KINDS) {
				let symbol = corpusSymbol(version, level, kind);
				let { d } = symbol.toSVGPath();
				lines.push(
					`${version}-${level} ${kind} v${symbol.version} mask ${symbol.mask} modules ${hash(modules(symbol))} svg ${hash(codeUnits(d))}`,
				);
			}
		}
	}
	for (let mask = 0; mask < 8; mask++) {
		let symbol = unwrap(QR.encode("https://example.com/device?user_code=WDJB-MJHT", { mask }));
		lines.push(
			`url mask ${mask} ${symbol.version}-${symbol.level} modules ${hash(modules(symbol))}`,
		);
	}
	await expect(`${lines.join("\n")}\n`).toMatchFileSnapshot("./fixtures/golden.txt");
});
