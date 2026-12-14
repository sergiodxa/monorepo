/**
 * The engine every transform runs on: it reads an `Image` or a `DecodedImage` row by row in
 * slices, hands the rows to the operation, and publishes the output as a `DecodedImage`, so a
 * transform streams, aborts, replays and fails through its readers like a codec.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { Image, ImageBand, ImageCodec, ImageInfo } from "../image.js";
import type { Slicer } from "../slicer.js";

import { DecodedImage, decodeBuffer, isDecodedImage } from "../decoded-image.js";
import { ImageError } from "../image.js";
import { checkMaxPixels } from "../max-pixels.js";
import { createSlicer } from "../slicer.js";

/** The format every transform reports in its header and in the errors it raises itself. */
export const FORMAT = "transform";

/** The largest output a transform allocates: 2²⁸ pixels, a 1 GiB RGBA buffer. */
const MAX_PIXELS = 2 ** 28;

/** Output pixels a whole-image operation writes between checks of the slicer. */
const CHUNK_PIXELS = 65_536;

/** What a transform reads: pixels in memory, or a decode, read as its rows arrive. */
export type Source = Image | DecodedImage;

/** A source opened for reading top to bottom, band by band. */
export interface Rows {
	/** The source's header; an `Image` reports `alpha: true`, since only its pixels could tell. */
	info: ImageInfo;
	/** The next band, `undefined` after the last, or the error the source failed with. */
	next(): Promise<Result<ImageBand | undefined, ImageError>>;
	/** Every pixel; resolves at once after the last band, viewing the source's own buffer. */
	image(): Promise<Result<Image, ImageError>>;
	/** Stops reading, leaving the source itself running; called once the operation is done. */
	close(): void;
}

/**
 * Opens `source` for reading. An abort of `signal` cancels the reading and disposes a
 * `DecodedImage` source, releasing its input, until {@link Rows.close} is called.
 */
export async function openRows(
	source: Source,
	signal: AbortSignal | undefined,
): Promise<Result<Rows, ImageError>> {
	if (!isDecodedImage(source)) return openImage(source);
	let info = await source.info();
	if (isFailure(info)) return info;
	let reader = source.bands().getReader();
	let open = true;
	let release = () => {
		if (!open) return;
		open = false;
		reader.cancel(signal?.reason).catch(() => undefined);
		source[Symbol.asyncDispose]().catch(() => undefined);
	};
	signal?.addEventListener("abort", release, { once: true });
	return success({
		info: info.data,
		next: () => readBand(reader, source),
		image: () => source.image(),
		close() {
			signal?.removeEventListener("abort", release);
			if (!open) return;
			open = false;
			reader.cancel().catch(() => undefined);
		},
	});
}

/** An `Image` as one band, or a `"corrupt"` failure naming the field that breaks the contract. */
function openImage(image: Image): Result<Rows, ImageError> {
	let problem = imageProblem(image);
	if (problem) return failure(new ImageError(FORMAT, "corrupt", problem));
	let { width, height, data } = image;
	let sent = false;
	return success({
		info: { format: FORMAT, width, height, alpha: true },
		async next() {
			if (sent) return success(undefined);
			sent = true;
			return success({ y: 0, width, height, data });
		},
		image: async () => success(image),
		close: () => undefined,
	});
}

/**
 * The source's next band, `undefined` once it ends, or the error it failed with, taken from
 * `image()` so a source that is not a decode of this package still fails as an `ImageError`.
 */
async function readBand(
	reader: ReadableStreamDefaultReader<ImageBand>,
	source: DecodedImage,
): Promise<Result<ImageBand | undefined, ImageError>> {
	try {
		let { done, value } = await reader.read();
		return success(done ? undefined : value);
	} catch (error) {
		if (error instanceof ImageError) return failure(error);
		let image = await source.image();
		if (isFailure(image)) return image;
		return failure(
			new ImageError(FORMAT, "corrupt", "The source's bands failed", { cause: error }),
		);
	}
}

/** Why `image` breaks the `Image` contract, or `undefined` when it holds. */
function imageProblem(image: Image): string | undefined {
	let { width, height, data } = image;
	if (!Number.isInteger(width) || width < 1) return `The source width ${String(width)} is invalid`;
	if (!Number.isInteger(height) || height < 1) {
		return `The source height ${String(height)} is invalid`;
	}
	if (!(data instanceof Uint8ClampedArray) || data.length !== width * height * 4) {
		return `The source data must be a Uint8ClampedArray of ${width * height * 4} bytes`;
	}
	return undefined;
}

/**
 * Calls `visit` for every source row from the top until row `last`, yielding whenever the
 * slicer says so; `visit` returns the pixels of work the row cost. A source that ends before
 * `last` fails with `"truncated"`.
 */
export async function eachRow(
	rows: Rows,
	slicer: Slicer,
	last: number,
	visit: (data: Uint8ClampedArray, offset: number, y: number) => number,
): Promise<Result<void, ImageError>> {
	let y = 0;
	while (y < last) {
		let read = await rows.next();
		if (isFailure(read)) return read;
		let band = read.data;
		if (!band) break;
		let stride = band.width * 4;
		for (let row = 0; row < band.height && y < last; row++, y++) {
			if (!slicer.due(visit(band.data, row * stride, y))) continue;
			let resumed = await slicer.yield();
			if (isFailure(resumed)) return resumed;
		}
	}
	if (y < last) {
		return failure(new ImageError(FORMAT, "truncated", `The source ended after ${y} rows`));
	}
	return success(undefined);
}

/**
 * The source header's fields an output keeps: its Exif orientation, which still says how to
 * show the stored pixels, and its metadata, ICC profile included, since the output's colors
 * are in the source's color space.
 */
export function carried(info: ImageInfo): Pick<ImageInfo, "orientation" | "metadata"> {
	let kept: Pick<ImageInfo, "orientation" | "metadata"> = {};
	if (info.orientation !== undefined) kept.orientation = info.orientation;
	if (info.metadata !== undefined) kept.metadata = info.metadata;
	return kept;
}

/**
 * Hands a decode through unchanged: `info` is reported at once, then each source band as it
 * arrives, in the source's own buffer when this package created the decode and in a copy
 * otherwise, so a step with nothing to do streams like the decode beneath it. The source's
 * own decode admitted its size, so the copy skips the caller's `maxPixels`.
 */
export async function forward(
	source: DecodedImage,
	info: ImageInfo,
	job: DecodedImage.Job,
): Promise<Result<void, ImageError>> {
	let shared = decodeBuffer(source);
	let target = shared ? success(shared) : allocate(info.width, info.height, Infinity);
	if (isFailure(target)) return target;
	let resumed = await job.header(info, target.data);
	if (isFailure(resumed)) return resumed;
	let opened = await openRows(source, job.signal);
	if (isFailure(opened)) return opened;
	let rows = opened.data;
	try {
		let done = 0;
		for (;;) {
			let read = await rows.next();
			if (isFailure(read)) return read;
			let band = read.data;
			if (!band) break;
			if (!shared) target.data.data.set(band.data, band.y * band.width * 4);
			done = band.y + band.height;
			job.rows(done);
		}
		if (done < info.height) {
			return failure(new ImageError(FORMAT, "truncated", `The source ended after ${done} rows`));
		}
		return success(undefined);
	} finally {
		rows.close();
	}
}

/**
 * A blank `width` × `height` image, or an `"unsupported"` failure past the caller's
 * `maxPixels` or the 2²⁸ pixels a transform ever allocates.
 */
export function allocate(
	width: number,
	height: number,
	maxPixels: number,
): Result<Image, ImageError> {
	let fits = checkMaxPixels(FORMAT, width, height, maxPixels);
	if (isFailure(fits)) return fits;
	if (width * height > MAX_PIXELS) {
		return failure(
			new ImageError(
				FORMAT,
				"unsupported",
				`A ${width}×${height} output exceeds ${MAX_PIXELS} pixels`,
			),
		);
	}
	return success({ width, height, data: new Uint8ClampedArray(width * height * 4) });
}

/**
 * A row-local operation's work: takes source rows in order and writes output rows from the
 * top into the buffer it was built with.
 */
export interface RowStage {
	/** Takes source row `y` at `data[offset]`; returns how many output rows are now final. */
	push(data: Uint8ClampedArray, offset: number, y: number): number;
	/** Called after the last source row; returns how many output rows are final, all of them. */
	end(): number;
}

/** What a row-local operation needs, fixed from the source's header before any row arrives. */
export interface RowPlan {
	width: number;
	height: number;
	alpha: boolean;
	/** The first source row the operation reads; rows above it are skipped for free. */
	first?: number;
	/** The source row after the last one read; reading stops there. */
	last?: number;
	/** Source pixels the stage takes per millisecond, so a frozen clock ends slices in time. */
	pixelsPerMs: number;
	/** The stage writing into `output`, the output image's buffer. */
	stage(output: Uint8ClampedArray): RowStage;
}

/**
 * A transform whose output rows follow from a window of source rows: the header goes out as
 * soon as the source's arrives, and output rows stream as the source's do. `plan` checks the
 * options against the source's header and fails with the `"unsupported"` error for a bad one.
 */
export function streamRows(
	source: Source,
	options: ImageCodec.RunOptions,
	plan: (info: ImageInfo) => Result<RowPlan, ImageError>,
): DecodedImage {
	let { signal, budget, maxPixels } = options;
	return new DecodedImage(FORMAT, undefined, { signal, budget, maxPixels }, async (job) => {
		let opened = await openRows(source, job.signal);
		if (isFailure(opened)) return opened;
		let rows = opened.data;
		try {
			let planned = plan(rows.info);
			if (isFailure(planned)) return planned;
			let { width, height, alpha, pixelsPerMs } = planned.data;
			let output = allocate(width, height, job.maxPixels);
			if (isFailure(output)) return output;
			let header = { format: FORMAT, width, height, alpha, ...carried(rows.info) };
			let resumed = await job.header(header, output.data);
			if (isFailure(resumed)) return resumed;
			let slicer = createSlicer(FORMAT, { signal: job.signal, budget: job.budget, pixelsPerMs });
			let stage = planned.data.stage(output.data.data);
			let first = planned.data.first ?? 0;
			let cost = rows.info.width;
			let read = await eachRow(
				rows,
				slicer,
				planned.data.last ?? rows.info.height,
				(data, offset, y) => {
					if (y < first) return 0;
					job.rows(stage.push(data, offset, y));
					return cost;
				},
			);
			if (isFailure(read)) return read;
			job.rows(stage.end());
			return success(undefined);
		} finally {
			rows.close();
		}
	});
}

/** A whole-image operation's output, decided once every source row was seen. */
export interface WholePlan {
	width: number;
	height: number;
	alpha: boolean;
	/** Writes output rows `from` up to `to` into `output`, the output image's buffer. */
	emit(output: Uint8ClampedArray, from: number, to: number): void;
}

/** A whole-image operation, set up from the source's header. */
export interface WholeOperation {
	/** Output pixels written per millisecond, so a frozen clock ends slices in time. */
	pixelsPerMs: number;
	/**
	 * The output's size when the source's header decides it, so `info()` answers before a
	 * source row is read; omitted when the content decides it.
	 */
	size?: { width: number; height: number; alpha: boolean };
	/** Sees every source row as it arrives, to gather what {@link WholeOperation.plan} needs. */
	scan?(data: Uint8ClampedArray, offset: number, y: number): void;
	/** The output, given every source pixel. */
	plan(image: Image): Result<WholePlan, ImageError>;
}

/**
 * A transform that needs the whole source before its first output row, such as a rotation:
 * the source is read (and scanned) as it arrives, then output rows are written in slices.
 * `prepare` checks the options against the source's header.
 */
export function wholeImage(
	source: Source,
	options: ImageCodec.RunOptions,
	prepare: (info: ImageInfo) => Result<WholeOperation, ImageError>,
): DecodedImage {
	let { signal, budget, maxPixels } = options;
	return new DecodedImage(FORMAT, undefined, { signal, budget, maxPixels }, async (job) => {
		let opened = await openRows(source, job.signal);
		if (isFailure(opened)) return opened;
		let rows = opened.data;
		try {
			let prepared = prepare(rows.info);
			if (isFailure(prepared)) return prepared;
			let operation = prepared.data;
			let slicer = createSlicer(FORMAT, {
				signal: job.signal,
				budget: job.budget,
				pixelsPerMs: operation.pixelsPerMs,
			});
			let output: Image | undefined;
			if (operation.size) {
				let { width, height, alpha } = operation.size;
				let allocated = allocate(width, height, job.maxPixels);
				if (isFailure(allocated)) return allocated;
				output = allocated.data;
				let header = { format: FORMAT, width, height, alpha, ...carried(rows.info) };
				let resumed = await job.header(header, output);
				if (isFailure(resumed)) return resumed;
			}
			let cost = operation.scan ? rows.info.width : 0;
			let read = await eachRow(rows, slicer, rows.info.height, (data, offset, y) => {
				operation.scan?.(data, offset, y);
				return cost;
			});
			if (isFailure(read)) return read;
			let image = await rows.image();
			if (isFailure(image)) return image;
			let planned = operation.plan(image.data);
			if (isFailure(planned)) return planned;
			let plan = planned.data;
			if (!output) {
				let allocated = allocate(plan.width, plan.height, job.maxPixels);
				if (isFailure(allocated)) return allocated;
				output = allocated.data;
				let { width, height, alpha } = plan;
				let header = { format: FORMAT, width, height, alpha, ...carried(rows.info) };
				let resumed = await job.header(header, output);
				if (isFailure(resumed)) return resumed;
			}
			return await emitRows(plan, output.data, slicer, job);
		} finally {
			rows.close();
		}
	});
}

/** Writes a whole-image plan's rows in chunks, publishing each and yielding between slices. */
async function emitRows(
	plan: WholePlan,
	output: Uint8ClampedArray,
	slicer: Slicer,
	job: DecodedImage.Job,
): Promise<Result<void, ImageError>> {
	let chunk = Math.max(1, Math.floor(CHUNK_PIXELS / plan.width));
	for (let from = 0; from < plan.height; from += chunk) {
		let to = Math.min(plan.height, from + chunk);
		plan.emit(output, from, to);
		job.rows(to);
		if (!slicer.due((to - from) * plan.width)) continue;
		let resumed = await slicer.yield();
		if (isFailure(resumed)) return resumed;
	}
	return success(undefined);
}

/**
 * A 32-bit view of `data`'s pixels, so a pixel moves as one word; a copy when `data` does not
 * start on a 4-byte boundary, which a view cannot express.
 */
export function words(data: Uint8ClampedArray): Uint32Array {
	if (data.byteOffset % 4 === 0) {
		return new Uint32Array(data.buffer, data.byteOffset, data.length >> 2);
	}
	return new Uint32Array(data.slice().buffer);
}

/**
 * Word views of source rows, made once per buffer, so a row-local operation reads pixels as
 * words without a view per row. Rows of a buffer that is not 4-byte aligned are copied.
 */
export class WordRows {
	#buffer: ArrayBufferLike | undefined;
	#view: Uint32Array<ArrayBufferLike> = new Uint32Array(0);
	#scratch: Uint32Array<ArrayBufferLike>;
	#bytes: Uint8ClampedArray;

	/** @param width - The source's width, the most pixels a row holds */
	constructor(width: number) {
		this.#scratch = new Uint32Array(width);
		this.#bytes = new Uint8ClampedArray(this.#scratch.buffer);
	}

	/**
	 * The words holding the `width` pixels at `data[offset]`, and the index of the first; read
	 * them before the next call, which may reuse the scratch row.
	 */
	view(data: Uint8ClampedArray, offset: number, width: number): [Uint32Array, number] {
		let start = data.byteOffset + offset;
		if (start % 4 !== 0) {
			this.#bytes.set(data.subarray(offset, offset + width * 4));
			return [this.#scratch, 0];
		}
		if (this.#buffer !== data.buffer) {
			this.#buffer = data.buffer;
			this.#view = new Uint32Array(data.buffer, 0, data.buffer.byteLength >> 2);
		}
		return [this.#view, start >> 2];
	}
}
