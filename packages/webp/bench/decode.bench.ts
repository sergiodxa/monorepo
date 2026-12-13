/**
 * Decoding speed of this package against the pure-JavaScript WebP decoders on npm, on the
 * blog's real artwork plus a lossless and a lossy-with-alpha file written by `cwebp` at run time.
 * Run with `vp test bench --run --project packages packages/webp/bench`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { WebPDecoder } from "@lvcabral/libwebp/libwebp.mjs";
import { unwrap } from "@sdxc/result";
import { decode as decodeTsWebP } from "@stacksjs/ts-webp";
import { bench, describe } from "vitest";

import { decode } from "../src/index.js";

/** How long each library runs per file. */
const BENCH_TIME_MS = 2_000;

/** The blog's Malfoid artwork, read where the blog serves it. */
const ARTWORK = new URL("../../../apps/blog/public/apps/malfoid/", import.meta.url);

/** One decoder under test: it takes a whole file and returns RGBA bytes. */
type Decoder = (bytes: Uint8Array) => Promise<ArrayLike<number>> | ArrayLike<number>;

/** The libraries, this package first so every other output is checked against its pixels. */
const DECODERS: Record<string, Decoder> = {
	"@sdxc/webp": async (bytes) => unwrap(await decode(bytes).image()).data,
	"@stacksjs/ts-webp": (bytes) => decodeTsWebP(bytes).data,
	"libwebpjs (@lvcabral/libwebp)": (bytes) => {
		let pixels = new WebPDecoder().WebPDecodeRGBA(bytes, 0, bytes.length, [0], [0]);
		if (!pixels) throw new Error("libwebpjs returned no pixels");
		return pixels;
	},
};

/** Bytes of a file under the blog's Malfoid folder. */
function artwork(path: string): Uint8Array {
	return new Uint8Array(readFileSync(new URL(path, ARTWORK)));
}

/**
 * Encodes the 720-wide artwork losslessly and the sticker as lossy with lossless alpha, with
 * the `cwebp` and `dwebp` on PATH; without them those two cases are left out.
 */
function generated(): Array<[string, Uint8Array]> {
	let directory = mkdtempSync(join(tmpdir(), "sdxc-webp-bench-"));
	let file = (name: string) => join(directory, name);
	let run = (command: string, args: string[]) => execFileSync(command, ["-quiet", ...args]);
	try {
		run("dwebp", [
			new URL("puzzle/artwork/christmas-gift-720.webp", ARTWORK).pathname,
			"-o",
			file("art.png"),
		]);
		run("cwebp", ["-lossless", file("art.png"), "-o", file("lossless.webp")]);
		run("dwebp", [
			new URL("stickers/superior-look-480.webp", ARTWORK).pathname,
			"-o",
			file("sticker.png"),
		]);
		run("cwebp", ["-q", "80", "-alpha_q", "100", file("sticker.png"), "-o", file("alpha.webp")]);
	} catch {
		return [];
	}
	return [
		["lossless 720×1200 (cwebp -lossless)", new Uint8Array(readFileSync(file("lossless.webp")))],
		["lossy + alpha 480×480 (cwebp -q 80)", new Uint8Array(readFileSync(file("alpha.webp")))],
	];
}

/** The files, named by kind and size. */
const CASES: Array<[string, Uint8Array]> = [
	["lossy 2400×1029 (hero)", artwork("puzzle/hero/wide-2400.webp")],
	["lossy 720×1200 (artwork)", artwork("puzzle/artwork/christmas-gift-720.webp")],
	["lossy + alpha 480×480 (sticker)", artwork("stickers/superior-look-480.webp")],
	...generated(),
];

/**
 * Why a library's output disqualifies it for a file, or `undefined` when it matches this
 * package's pixels exactly: every library decodes these files bit-exact with `dwebp` when correct.
 */
async function mismatch(
	decoder: Decoder,
	bytes: Uint8Array,
	expected: ArrayLike<number>,
): Promise<string | undefined> {
	try {
		let pixels = await decoder(bytes);
		if (pixels.length !== expected.length) return "wrong size";
		for (let index = 0; index < pixels.length; index++) {
			if (pixels[index] !== expected[index]) return "different pixels";
		}
		return undefined;
	} catch {
		return "fails";
	}
}

for (let [name, bytes] of CASES) {
	let expected = await (DECODERS["@sdxc/webp"] as Decoder)(bytes);
	let verdicts = await Promise.all(
		Object.values(DECODERS).map((decoder) => mismatch(decoder, bytes, expected)),
	);
	describe(name, () => {
		Object.entries(DECODERS).forEach(([library, decoder], index) => {
			let verdict = verdicts[index];
			if (verdict) bench.skip(`${library} (${verdict})`, () => {});
			else bench(library, async () => void (await decoder(bytes)), { time: BENCH_TIME_MS });
		});
	});
}
