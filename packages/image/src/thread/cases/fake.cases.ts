/**
 * A test codec built the way a real one offloads: its file is `[width, height, mode]` and each
 * row's value, and a mode makes the decoder stream rows from the input, hang, crash its thread,
 * fail or throw. `ORIGIN` differs in every module instance, so a test tells where a job ran.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { Image, ImageCodec, ImageInfo } from "../../image.js";
import type { HeaderReader } from "../decode.js";

import { DecodedImage } from "../../decoded-image.js";
import { EncodedImage } from "../../encoded-image.js";
import { ImageError } from "../../image.js";
import { threadedDecoder } from "../decode.js";
import { threadedEncoder } from "../encode.js";
import { Offloader } from "../offloader.js";

import contract from "./contract.cases.js";

/** Different in the module on each thread that loads it. */
export const ORIGIN = Math.random();

/** What the test decoder does after the header. */
export const MODE = {
	/** Every row's value follows the header in one byte each. */
	rows: 0,
	/** Hangs after the first row, until terminated. */
	hang: 1,
	/** Kills its thread from outside the job, and never settles. */
	crash: 2,
	/** Resolves to a `"corrupt"` failure. */
	fail: 3,
	/** Throws a `RangeError`. */
	throw: 4,
} as const;

/** The test codec's pixels, with where they were decoded. */
export interface FakeImage extends Image {
	origin: number;
}

/** A file of the test format. */
export function fakeFile(width: number, height: number, mode: number = MODE.rows): Uint8Array {
	let bytes = new Uint8Array(3 + height);
	bytes.set([width, height, mode]);
	for (let row = 0; row < height; row++) bytes[3 + row] = (row * 37 + 11) & 255;
	return bytes;
}

/** Reads the three header bytes as they arrive. */
function fakeHeader(maxPixels: number): HeaderReader<FakeImage> {
	let seen: number[] = [];
	return {
		push(chunk) {
			for (let byte of chunk) if (seen.length < 3) seen.push(byte);
			if (seen.length < 3) return { status: "more" };
			let [width = 0, height = 0] = seen;
			if (width * height > maxPixels || width === 0 || height === 0) return { status: "inline" };
			let info: ImageInfo = { format: "fake", width, height, alpha: true };
			return {
				status: "header",
				info,
				image: () => ({
					width,
					height,
					data: new Uint8ClampedArray(width * height * 4),
					origin: 0,
				}),
			};
		},
	};
}

/** The test codec's decoder, which runs inline and through `serveDecode`. */
export async function decodeFake(
	job: DecodedImage.Job<FakeImage>,
): Promise<Result<void, ImageError>> {
	let reader = job.input.getReader();
	let bytes: number[] = [];
	let more = async (): Promise<boolean> => {
		let next = await reader.read().catch((error: unknown) => ({ done: true, error }));
		if ("error" in next) return false;
		if (next.done) return false;
		bytes.push(...next.value);
		return true;
	};
	while (bytes.length < 3) if (!(await more())) return failure(truncated());
	let [width = 0, height = 0, mode = 0] = bytes;
	if (width * height > job.maxPixels) {
		return failure(new ImageError("fake", "unsupported", "Too many pixels"));
	}
	let image: FakeImage = {
		width,
		height,
		data: new Uint8ClampedArray(width * height * 4),
		origin: ORIGIN,
	};
	let wanted = await job.header({ format: "fake", width, height, alpha: true }, image);
	if (isFailure(wanted)) return wanted;
	if (mode === MODE.fail) return failure(new ImageError("fake", "corrupt", "Mode three fails"));
	if (mode === MODE.throw) throw new RangeError("Mode four throws");
	if (mode === MODE.crash) {
		setTimeout(() => {
			throw new Error("The thread fell over");
		});
		return await new Promise<never>(() => undefined);
	}
	for (let row = 0; row < height; row++) {
		while (bytes.length < 4 + row) if (!(await more())) return failure(truncated());
		image.data.fill(bytes[3 + row] ?? 0, row * width * 4, (row + 1) * width * 4);
		job.rows(row + 1);
		if (mode === MODE.hang) return await new Promise<never>(() => undefined);
	}
	return success(undefined);
}

/** The failure for a file that ends early. */
function truncated(): ImageError {
	return new ImageError("fake", "truncated", "The file ends early");
}

/**
 * The test codec's encoder: `[prefix, width, height]`, then each row's first red value, one
 * chunk per band.
 */
export async function encodeFake(
	job: EncodedImage.Job,
	options: Record<string, unknown>,
): Promise<Result<void, ImageError>> {
	let info = await job.info();
	if (isFailure(info)) return info;
	let { width, height } = info.data;
	job.write(new Uint8Array([Number(options.prefix ?? 0), width, height]));
	let reader = job.bands().getReader();
	while (true) {
		let next: Awaited<ReturnType<typeof reader.read>>;
		try {
			next = await reader.read();
		} catch (error) {
			if (error instanceof ImageError) return failure(error);
			return failure(new ImageError("fake", "corrupt", "The source failed", { cause: error }));
		}
		if (next.done) return success(undefined);
		let band = next.value;
		let firsts = new Uint8Array(band.height);
		for (let row = 0; row < band.height; row++) firsts[row] = band.data[row * width * 4] ?? 0;
		job.write(firsts);
	}
}

/** The test codec's decode handler, loaded from its own file. */
const DECODE = new Offloader(
	contract.fake.decode,
	() => import("./decode.cases.js"),
	import.meta.url,
);

/** The test codec's encode handler, loaded from its own file. */
const ENCODE = new Offloader(
	contract.fake.encode,
	() => import("./encode.cases.js"),
	import.meta.url,
);

/** Decodes with a header of 16 pixels or more going to a thread unless `thread` says otherwise. */
export function fakeDecode(
	input: DecodedImage.Input,
	options?: ImageCodec.RunOptions,
	offloader: Offloader<typeof contract.fake.decode> = DECODE,
): DecodedImage<FakeImage> {
	let decoder = threadedDecoder<FakeImage>({
		format: "fake",
		decoder: decodeFake,
		header: fakeHeader,
		minPixels: 16,
		offloader,
	});
	return new DecodedImage<FakeImage>("fake", input, options, decoder);
}

/** Encodes with the test codec, on a thread for 16 pixels or more unless `thread` says otherwise. */
export function fakeEncode(
	input: Image | DecodedImage,
	options: { prefix?: number } & ImageCodec.RunOptions = {},
): EncodedImage {
	let encoder = threadedEncoder({
		format: "fake",
		encoder: (job) => encodeFake(job, { prefix: options.prefix }),
		options,
		minPixels: 16,
		offloader: ENCODE,
	});
	return new EncodedImage({ format: "fake", mimeType: "image/x-fake" }, input, options, encoder);
}

/** An offloader whose handler a thread cannot import. */
export function missingOffloader(): Offloader<typeof contract.fake.decode> {
	return new Offloader(
		contract.fake.missing,
		() => import("./missing.cases.js"),
		import.meta.url,
	) as unknown as Offloader<typeof contract.fake.decode>;
}

/** An offloader whose handler reports the caller's own URL, as a single-file bundle does. */
export function foldedOffloader(): Offloader<typeof contract.fake.decode> {
	return new Offloader(
		contract.fake.decode,
		async () => ({
			default: { ...(await import("./decode.cases.js")).default, url: import.meta.url },
		}),
		import.meta.url,
	);
}
