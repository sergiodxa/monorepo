/**
 * `transcode` against the chained calls it replaces: the same bytes for every pair of PNG, JPEG
 * and WebP, with and without operations, from bytes and from a stream, inline and on a thread;
 * then where the work ran, how errors and aborts surface, and the inline fallbacks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { jpeg } from "@sdxc/jpeg";
import { png } from "@sdxc/png";
import { isFailure, unwrap } from "@sdxc/result";
import { Pool } from "@sdxc/threads";
import { webp } from "@sdxc/webp";
import { afterAll, describe, expect, test, vi } from "vitest";

import type { DecodedImage } from "../decoded-image.js";
import type { Image, ImageCodec } from "../image.js";
import type { AnyImageCodec } from "../images.js";

import { Images } from "../images.js";
import { resize } from "../resize/index.js";
import { orient, rotate } from "../transform/index.js";
import { sharpen } from "../transform/offloaded.js";

import type { Operation } from "./operations.js";

import { transcode } from "./transcode.js";

/** A pool of its own, so the threaded runs never wait on other suites' jobs. */
const POOL = new Pool({ size: 2 });

/** The codecs every pair is drawn from. */
const CODECS = { png, jpeg, webp } as Record<string, AnyImageCodec>;

/** The encoder options each target is written with, the defaults but for a faster WebP. */
const ENCODE: Record<string, Record<string, unknown>> = {
	png: {},
	jpeg: { quality: 82 },
	webp: { quality: 75, effort: 1 },
};

afterAll(() => POOL.close());

/** Noise over gradients with a translucent corner, the same on every run. */
function picture(width: number, height: number): Image {
	let data = new Uint8ClampedArray(width * height * 4);
	let seed = 0x2545f491;
	for (let index = 0; index < width * height; index++) {
		seed ^= seed << 13;
		seed ^= seed >>> 17;
		seed ^= seed << 5;
		let x = index % width;
		let y = Math.floor(index / width);
		let alpha = x < 30 && y < 30 ? 160 : 255;
		data.set([(x * 255) / width + ((seed >>> 0) % 40), (y * 255) / height, 120, alpha], index * 4);
	}
	return { width, height, data };
}

/** `image` written in `format`, inline. */
async function file(format: string, image: Image): Promise<Uint8Array> {
	let codec = CODECS[format] as ImageCodec<Record<string, unknown>>;
	return unwrap(await codec.encode!(image, { ...ENCODE[format], thread: false }).bytes());
}

/** `bytes` as a stream of `size`-byte chunks. */
function chunked(bytes: Uint8Array, size: number): ReadableStream<Uint8Array> {
	let offset = 0;
	return new ReadableStream<Uint8Array>({
		pull(controller) {
			if (offset >= bytes.length) return controller.close();
			controller.enqueue(bytes.slice(offset, offset + size));
			offset += size;
		},
	});
}

/** The chained calls a transcode stands for, each step inline. */
async function chained(
	bytes: Uint8Array,
	from: AnyImageCodec,
	to: string,
	steps: (source: DecodedImage) => DecodedImage,
): Promise<Uint8Array> {
	let target = CODECS[to] as ImageCodec<Record<string, unknown>>;
	let decoded = steps(from.decode(bytes, { thread: false }));
	return unwrap(await target.encode!(decoded, { ...ENCODE[to], thread: false }).bytes());
}

/** The operation lists the pairs run with, and the chained calls each stands for. */
const PIPELINES: Array<{
	name: string;
	operations: Operation[];
	steps: (source: DecodedImage) => DecodedImage;
}> = [
	{ name: "no operations", operations: [], steps: (source) => source },
	{
		name: "orient, resize, sharpen",
		operations: [["orient"], ["resize", { width: 211 }], ["sharpen", { amount: 0.6 }]],
		steps: (source) =>
			sharpen(resize(orient(source, { thread: false }), { width: 211, thread: false }), {
				amount: 0.6,
				thread: false,
			}),
	},
	{
		name: "rotate",
		operations: [["rotate", 90]],
		steps: (source) => rotate(source, 90, { thread: false }),
	},
];

let source = picture(360, 240);

describe("transcode writes the chained calls' bytes", () => {
	for (let from of Object.keys(CODECS)) {
		for (let to of Object.keys(CODECS)) {
			for (let pipeline of PIPELINES) {
				test(`${from} → ${to}, ${pipeline.name}`, async () => {
					let input = await file(from, source);
					let codec = CODECS[from] as AnyImageCodec;
					let expected = await chained(input, codec, to, pipeline.steps);
					let base = {
						from: codec,
						to: CODECS[to] as ImageCodec<Record<string, unknown>>,
						encode: ENCODE[to],
						operations: pipeline.operations,
					};
					let inline = transcode(input, { ...base, thread: false });
					let threaded = transcode(input, { ...base, thread: POOL });
					let streamed = transcode(chunked(input, 1000), { ...base, thread: POOL });
					let sniffed = transcode(chunked(input, 7), {
						...base,
						from: new Images([png, jpeg, webp]),
					});
					expect(unwrap(await inline.bytes())).toEqual(expected);
					expect(unwrap(await threaded.bytes())).toEqual(expected);
					expect(unwrap(await streamed.bytes())).toEqual(expected);
					expect(unwrap(await sniffed.bytes())).toEqual(expected);
				});
			}
		}
	}
});

describe("where a transcode runs", () => {
	test("a threaded transcode never decodes on the calling thread", async () => {
		let input = await file("jpeg", source);
		let decode = vi.spyOn(jpeg, "decode");
		try {
			let output = transcode(input, { from: jpeg, to: png, thread: POOL });
			expect(isFailure(await output.bytes())).toBe(false);
			expect(decode).not.toHaveBeenCalled();
		} finally {
			decode.mockRestore();
		}
	});

	test("unset, a small source runs inline and a large one on a thread", async () => {
		let small = await file("png", picture(64, 64));
		let large = await file("png", picture(400, 300));
		let decode = vi.spyOn(png, "decode");
		try {
			unwrap(await transcode(small, { from: png, to: jpeg }).bytes());
			expect(decode).toHaveBeenCalledTimes(1);
			unwrap(await transcode(large, { from: png, to: jpeg }).bytes());
			expect(decode).toHaveBeenCalledTimes(1);
		} finally {
			decode.mockRestore();
		}
	});

	test("an upscale counts its output's pixels", async () => {
		let small = await file("png", picture(64, 64));
		let decode = vi.spyOn(png, "decode");
		try {
			let operations: Operation[] = [["resize", { width: 512 }]];
			unwrap(await transcode(small, { from: png, to: jpeg, operations }).bytes());
			expect(decode).not.toHaveBeenCalled();
		} finally {
			decode.mockRestore();
		}
	});

	test("a codec without modules transcodes as the chained calls", async () => {
		let input = await file("png", source);
		let bare: AnyImageCodec = { ...png, modules: undefined };
		let expected = await chained(input, png, "webp", (image) => image);
		let output = transcode(input, { from: bare, to: webp, encode: ENCODE.webp, thread: POOL });
		expect(unwrap(await output.bytes())).toEqual(expected);
	});

	test("the file streams in chunks typed with the target's MIME type", async () => {
		let input = await file("png", source);
		let output = transcode(input, { from: png, to: jpeg, thread: POOL });
		let chunks: Uint8Array[] = [];
		for await (let chunk of output) chunks.push(chunk);
		expect(chunks.length).toBeGreaterThan(0);
		for (let chunk of chunks) expect(chunk.buffer).toBeInstanceOf(ArrayBuffer);
		let blob = unwrap(await output.blob());
		expect(blob.type).toBe("image/jpeg");
	});
});

describe("transcode failures", () => {
	test("a corrupt file fails as its decoder does, on a thread and inline", async () => {
		let input = await file("jpeg", source);
		let broken = input.slice(0, input.length >> 1);
		let chain = await jpeg.encode(jpeg.decode(broken, { thread: false })).bytes();
		let threaded = await transcode(broken, { from: jpeg, to: jpeg, thread: POOL }).bytes();
		let inline = await transcode(broken, { from: jpeg, to: jpeg, thread: false }).bytes();
		expect(isFailure(chain)).toBe(true);
		for (let result of [threaded, inline]) {
			if (!isFailure(result) || !isFailure(chain)) throw new Error("expected a failure");
			expect(result.error.format).toBe(chain.error.format);
			expect(result.error.code).toBe(chain.error.code);
			expect(result.error.message).toBe(chain.error.message);
		}
	});

	test("an unknown operation fails as unsupported", async () => {
		let input = await file("png", source);
		let operations = [["melt"]] as unknown as Operation[];
		for (let thread of [false, POOL]) {
			let result = await transcode(input, { from: png, to: png, operations, thread }).bytes();
			if (!isFailure(result)) throw new Error("expected a failure");
			expect(result.error.code).toBe("unsupported");
			expect(result.error.format).toBe("transcode");
		}
	});

	test("an operation's own error crosses with its format and code", async () => {
		let input = await file("png", source);
		let operations: Operation[] = [["rotate", 45]];
		let chain = await png.encode(rotate(png.decode(input), 45)).bytes();
		let result = await transcode(input, { from: png, to: png, operations, thread: POOL }).bytes();
		if (!isFailure(result) || !isFailure(chain)) throw new Error("expected failures");
		expect([result.error.format, result.error.code]).toEqual([
			chain.error.format,
			chain.error.code,
		]);
	});

	test("an abort fails the readers and cancels the input", async () => {
		let input = await file("webp", picture(900, 600));
		let cancelled = Promise.withResolvers<unknown>();
		let offset = 0;
		let stream = new ReadableStream<Uint8Array>({
			async pull(controller) {
				await new Promise((resolve) => setTimeout(resolve, 5));
				if (offset >= input.length) return controller.close();
				controller.enqueue(input.slice(offset, offset + 512));
				offset += 512;
			},
			cancel: (reason) => cancelled.resolve(reason),
		});
		let controller = new AbortController();
		let output = transcode(stream, {
			from: webp,
			to: jpeg,
			thread: POOL,
			signal: controller.signal,
		});
		let bytes = output.bytes();
		setTimeout(() => controller.abort(new Error("gone")), 40);
		let result = await bytes;
		if (!isFailure(result)) throw new Error("expected a failure");
		expect(result.error.code).toBe("aborted");
		await expect(cancelled.promise).resolves.toBeDefined();
	});

	test("a target that cannot encode fails as unsupported", async () => {
		let input = await file("png", source);
		let readOnly = { ...png, encode: undefined } as unknown as ImageCodec;
		let result = await transcode(input, { from: png, to: readOnly, thread: false }).bytes();
		if (!isFailure(result)) throw new Error("expected a failure");
		expect(result.error.code).toBe("unsupported");
	});
});
