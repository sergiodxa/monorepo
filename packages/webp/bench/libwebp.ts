/**
 * Times native libwebp for the README's reference column: compiles `libwebp.c` against the
 * libwebp that ships `dwebp`, feeds it the case's file or pixels and reads back one sample per
 * call. Every step answers `undefined` on a machine without a C compiler or libwebp.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { isFailure, wrap } from "@sdxc/result";

import type { SampleOptions } from "../../../scripts/bench-images/suite.js";

/** The harness source, beside this file. */
const SOURCE = fileURLToPath(new URL("./libwebp.c", import.meta.url));

/** Install prefixes holding `include/webp` and `lib/libwebp`, the one owning `dwebp` first. */
function prefixes(): string[] {
	let found = wrap(() => execFileSync("which", ["dwebp"], { encoding: "utf8" }).trim());
	let owner = isFailure(found) ? [] : [dirname(dirname(realpathSync(found.data)))];
	return [...owner, "/opt/homebrew", "/usr/local", "/usr"];
}

/** The libwebp version `dwebp` reports, e.g. `1.6.0`. */
export function libwebpVersion(): string | undefined {
	let output = wrap(() => execFileSync("dwebp", ["-version"], { encoding: "utf8" }));
	return isFailure(output) ? undefined : output.data.trim().split("\n")[0];
}

/** Compiles the harness into a temporary folder, returning the binary's path. */
function compile(directory: string): string | undefined {
	let binary = join(directory, "libwebp-bench");
	for (let prefix of prefixes()) {
		let args = ["-O2", SOURCE, "-o", binary, `-I${prefix}/include`, `-L${prefix}/lib`, "-lwebp"];
		let built = wrap(() => execFileSync("cc", args, { stdio: "ignore" }));
		if (!isFailure(built)) return binary;
	}
	return undefined;
}

/** Runs the compiled harness on `bytes` with `args` before the timing options. */
function runHarness(
	bytes: Uint8Array,
	name: string,
	args: string[],
	options: SampleOptions,
): number[] | undefined {
	let directory = mkdtempSync(join(tmpdir(), "sdxc-libwebp-"));
	let binary = compile(directory);
	if (!binary) return undefined;
	let file = join(directory, name);
	writeFileSync(file, bytes);
	let timing = [options.warmupMs, options.timeMs, options.minSamples].map(String);
	let output = wrap(() =>
		execFileSync(binary, [file, ...args, ...timing], { encoding: "utf8", maxBuffer: 64 << 20 }),
	);
	if (isFailure(output)) return undefined;
	return output.data.trim().split("\n").map(Number);
}

/**
 * Milliseconds per `WebPDecodeRGBA` call on `bytes`, timed by the compiled harness with the
 * runner's warmup and duration, or `undefined` when it cannot be built or run here.
 */
export async function measureLibwebp(
	bytes: Uint8Array,
	options: SampleOptions,
): Promise<number[] | undefined> {
	return runHarness(bytes, "input.webp", [], options);
}

/**
 * Milliseconds per encode of `image`'s RGBA pixels: `WebPEncodeRGBA` at `quality`, or
 * `WebPEncodeLosslessRGBA` when `quality` is `"lossless"`; `undefined` when unavailable here.
 */
export async function measureLibwebpEncode(
	image: { width: number; height: number; data: Uint8ClampedArray },
	quality: number | "lossless",
	options: SampleOptions,
): Promise<number[] | undefined> {
	let pixels = new Uint8Array(image.data.buffer, image.data.byteOffset, image.data.byteLength);
	let args = [image.width, image.height, quality === "lossless" ? -1 : quality].map(String);
	return runHarness(pixels, "input.rgba", args, options);
}
