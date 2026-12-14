/**
 * Decode and encode throughput of this package against fast-png, UPNG.js and pngjs on the
 * same generated files. The others inflate and deflate with pako in JavaScript; this package
 * uses the platform's zlib. Run with `vp test bench --run --project packages packages/png/bench`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isFailure } from "@sdxc/result";
import * as fastPNG from "fast-png";
import { PNG as PNGJS } from "pngjs";
import UPNG from "upng-js";
import { bench, describe } from "vitest";

import { decode } from "../src/decode.js";
import { encode } from "../src/encode.js";

import { fixtures } from "./fixtures.js";

/** How long each library runs per case. */
const BENCH_TIME_MS = 1_500;

/** The generated inputs, built once for every case. */
const FIXTURES = fixtures();

/** Bench options shared by every case. */
const OPTIONS = { time: BENCH_TIME_MS, warmupTime: 300 };

/** The pixels without their alpha bytes, for encoders that take the channels they write. */
function withoutAlpha(data: Uint8ClampedArray): Uint8Array {
	let rgb = new Uint8Array((data.length / 4) * 3);
	for (let pixel = 0, target = 0; pixel < data.length; pixel += 4, target += 3) {
		rgb[target] = data[pixel] as number;
		rgb[target + 1] = data[pixel + 1] as number;
		rgb[target + 2] = data[pixel + 2] as number;
	}
	return rgb;
}

/** Whether every alpha byte is 255, the test every encoder here makes before dropping alpha. */
function opaque(data: Uint8ClampedArray): boolean {
	for (let index = 3; index < data.length; index += 4) if (data[index] !== 255) return false;
	return true;
}

for (let fixture of FIXTURES.decode) {
	let { file } = fixture;
	let buffer = Buffer.from(file);
	let arrayBuffer = file.slice().buffer;
	describe(`decode ${fixture.name}`, () => {
		bench(
			"@sdxc/png",
			async () => {
				let result = await decode(file).image();
				if (isFailure(result)) throw result.error;
			},
			OPTIONS,
		);
		bench("fast-png (raw samples, no RGBA)", () => void fastPNG.decode(file), OPTIONS);
		bench("upng-js (decode + toRGBA8)", () => void UPNG.toRGBA8(UPNG.decode(arrayBuffer)), OPTIONS);
		bench("pngjs (sync)", () => void PNGJS.sync.read(buffer), OPTIONS);
	});
}

for (let fixture of FIXTURES.encode) {
	let { image } = fixture;
	let isOpaque = opaque(image.data);
	let channels = isOpaque ? 3 : 4;
	let samples = isOpaque ? withoutAlpha(image.data) : new Uint8Array(image.data.buffer);
	let rgba = image.data.slice().buffer;
	let pngjsImage = Object.assign(new PNGJS({ width: image.width, height: image.height }), {
		data: Buffer.from(image.data.buffer),
	});
	describe(`encode ${fixture.name}`, () => {
		bench(
			"@sdxc/png",
			async () => {
				let result = await encode(image).bytes();
				if (isFailure(result)) throw result.error;
			},
			OPTIONS,
		);
		bench(
			"fast-png",
			() =>
				void fastPNG.encode({ width: image.width, height: image.height, data: samples, channels }),
			OPTIONS,
		);
		bench(
			"upng-js (lossless)",
			() => void UPNG.encode([rgba], image.width, image.height, 0),
			OPTIONS,
		);
		bench(
			"pngjs (sync)",
			() => void PNGJS.sync.write(pngjsImage, { colorType: isOpaque ? 2 : 6 }),
			OPTIONS,
		);
	});
}
