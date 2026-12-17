/**
 * Checks `resize` against a float64 reference written independently of the fixed-point core,
 * box against exact area averaging, transparent edges, Lanczos ringing, streamed against
 * whole sources, aborts at random points, extreme sizes, option errors and seeded random cases.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isFailure, isSuccess, success } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Image } from "../image.js";

import { DecodedImage, decoded } from "../decoded-image.js";
import { ImageError } from "../image.js";

import type { FilterName } from "./index.js";

import { resize } from "./index.js";

/** Every filter, for tests that hold for all of them. */
const FILTERS: FilterName[] = ["lanczos3", "mitchell", "box", "bilinear"];

/** A deterministic generator in [0, 1), so a failing random case reproduces from its seed. */
function random(seed: number): () => number {
	let state = seed >>> 0;
	return () => {
		state = (state + 0x6d2b79f5) >>> 0;
		let t = state;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/** An image whose pixels `pixel(x, y)` returns as `[r, g, b, a]`. */
function image(
	width: number,
	height: number,
	pixel: (x: number, y: number) => [number, number, number, number],
): Image {
	let data = new Uint8ClampedArray(width * height * 4);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) data.set(pixel(x, y), (y * width + x) * 4);
	}
	return { width, height, data };
}

/** Random pixels; `alpha` picks fully opaque, random, or a mix with fully transparent ones. */
function noise(
	next: () => number,
	width: number,
	height: number,
	alpha: "opaque" | "random" | "holes",
): Image {
	return image(width, height, () => {
		let a = 255;
		if (alpha === "random") a = Math.floor(next() * 256);
		if (alpha === "holes") a = next() < 0.3 ? 0 : 255;
		return [Math.floor(next() * 256), Math.floor(next() * 256), Math.floor(next() * 256), a];
	});
}

/** The reference kernels, written from their textbook definitions. */
function kernel(filter: Exclude<FilterName, "box">): { radius: number; at: (x: number) => number } {
	if (filter === "bilinear") return { radius: 1, at: (x) => Math.max(0, 1 - Math.abs(x)) };
	if (filter === "lanczos3") {
		let sinc = (x: number) => (x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x));
		return { radius: 3, at: (x) => (Math.abs(x) < 3 ? sinc(x) * sinc(x / 3) : 0) };
	}
	return {
		radius: 2,
		at: (value) => {
			let x = Math.abs(value);
			let b = 1 / 3;
			let c = 1 / 3;
			if (x < 1)
				return ((12 - 9 * b - 6 * c) * x ** 3 + (-18 + 12 * b + 6 * c) * x ** 2 + 6 - 2 * b) / 6;
			if (x < 2) {
				return (
					((-b - 6 * c) * x ** 3 +
						(6 * b + 30 * c) * x ** 2 +
						(-12 * b - 48 * c) * x +
						8 * b +
						24 * c) /
					6
				);
			}
			return 0;
		},
	};
}

/**
 * The dense `length × size` matrix that resamples `span` source pixels from `offset`, each row
 * normalized; taps past an edge land on the edge pixel, and box integrates pixel overlap.
 */
function matrix(
	size: number,
	length: number,
	offset: number,
	span: number,
	filter: FilterName,
): number[][] {
	let scale = span / length;
	let rows: number[][] = [];
	for (let out = 0; out < length; out++) {
		let row = Array.from({ length: size }, () => 0);
		let center = offset + (out + 0.5) * scale;
		if (filter === "box") {
			let from = center - scale / 2;
			let to = center + scale / 2;
			for (let source = Math.floor(from) - 1; source <= Math.ceil(to) + 1; source++) {
				let covered = Math.max(0, Math.min(to, source + 1) - Math.max(from, source));
				let edge = Math.min(size - 1, Math.max(0, source));
				row[edge] = (row[edge] as number) + covered;
			}
		} else {
			let { radius, at } = kernel(filter);
			let stretch = Math.max(1, scale);
			let reach = Math.ceil(radius * stretch) + 1;
			for (let source = Math.floor(center) - reach; source <= Math.ceil(center) + reach; source++) {
				let weight = at((source + 0.5 - center) / stretch);
				if (weight === 0) continue;
				let edge = Math.min(size - 1, Math.max(0, source));
				row[edge] = (row[edge] as number) + weight;
			}
		}
		let total = row.reduce((sum, value) => sum + value, 0);
		rows.push(row.map((value) => value / total));
	}
	return rows;
}

/** The source area a resize maps onto its output, as `fill` or `cover` defines it. */
interface Area {
	offsetX: number;
	offsetY: number;
	spanX: number;
	spanY: number;
}

/**
 * Resamples `source` to `width × height` in float64: premultiply, apply the column matrix to
 * every row, then the row matrix to every column, unpremultiply, and store through a
 * `Uint8ClampedArray`, which rounds and clamps.
 */
function reference(
	source: Image,
	width: number,
	height: number,
	filter: FilterName,
	area: Area = { offsetX: 0, offsetY: 0, spanX: source.width, spanY: source.height },
): Uint8ClampedArray {
	let across = matrix(source.width, width, area.offsetX, area.spanX, filter);
	let down = matrix(source.height, height, area.offsetY, area.spanY, filter);
	let premultiplied = (x: number, y: number, channel: number): number => {
		let index = (y * source.width + x) * 4;
		let alpha = (source.data[index + 3] as number) / 255;
		return channel === 3 ? alpha : (source.data[index + channel] as number) * alpha;
	};
	let wide = Array.from({ length: source.height }, (_, y) =>
		Array.from({ length: width }, (_, x) =>
			[0, 1, 2, 3].map((channel) => {
				let sum = 0;
				for (let column = 0; column < source.width; column++) {
					let weight = (across[x] as number[])[column] as number;
					if (weight !== 0) sum += weight * premultiplied(column, y, channel);
				}
				return sum;
			}),
		),
	);
	let output = new Uint8ClampedArray(width * height * 4);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let sums = [0, 0, 0, 0];
			for (let row = 0; row < source.height; row++) {
				let weight = (down[y] as number[])[row] as number;
				if (weight === 0) continue;
				let pixel = (wide[row] as number[][])[x] as number[];
				for (let channel = 0; channel < 4; channel++) {
					sums[channel] = (sums[channel] as number) + weight * (pixel[channel] as number);
				}
			}
			let alpha = sums[3] as number;
			let index = (y * width + x) * 4;
			if (alpha <= 0) continue;
			for (let channel = 0; channel < 3; channel++) {
				output[index + channel] = (sums[channel] as number) / alpha;
			}
			output[index + 3] = alpha * 255;
		}
	}
	return output;
}

/**
 * The largest difference from `expected`: alpha everywhere, colour where the expected alpha is
 * at least 32, below which a colour carries too little weight to see and amplifies rounding.
 */
function maxDifference(actual: Uint8ClampedArray, expected: Uint8ClampedArray): number {
	expect(actual.length).toBe(expected.length);
	let worst = 0;
	for (let index = 0; index < actual.length; index += 4) {
		let alpha = expected[index + 3] as number;
		worst = Math.max(worst, Math.abs((actual[index + 3] as number) - alpha));
		if (alpha < 32) continue;
		for (let channel = 0; channel < 3; channel++) {
			worst = Math.max(
				worst,
				Math.abs((actual[index + channel] as number) - (expected[index + channel] as number)),
			);
		}
	}
	return worst;
}

/** The pixels of a resize that must succeed. */
async function pixels(result: DecodedImage): Promise<Image> {
	let read = await result.image();
	if (isFailure(read)) throw read.error;
	return read.data;
}

/**
 * A decode of `source` that publishes its rows in random bands, yielding between them. It stops
 * after `last` rows until it is aborted, so an abort always finds it running.
 */
function streamed(source: Image, next: () => number, last = source.height): DecodedImage {
	return new DecodedImage("test", undefined, undefined, async (job) => {
		let copy = { ...source, data: new Uint8ClampedArray(source.data.length) };
		let info = { format: "test", width: source.width, height: source.height, alpha: true };
		let resumed = await job.header(info, copy);
		if (isFailure(resumed)) return resumed;
		let rows = 0;
		while (rows < source.height) {
			let band = Math.min(source.height - rows, 1 + Math.floor(next() * 5));
			let stride = source.width * 4;
			copy.data.set(source.data.subarray(rows * stride, (rows + band) * stride), rows * stride);
			rows += band;
			job.rows(rows);
			await new Promise((resolve) => setTimeout(resolve, 0));
			if (rows >= last && last < source.height && !job.signal.aborted) {
				await new Promise((resolve) => job.signal.addEventListener("abort", resolve));
			}
			if (job.signal.aborted) return success(undefined);
		}
		return success(undefined);
	});
}

describe("output size", () => {
	let source = image(1200, 800, () => [10, 20, 30, 255]);

	test.each([
		[{ width: 420 }, 420, 280],
		[{ height: 100 }, 150, 100],
		[{ width: 420, height: 420 }, 420, 420],
		[{ width: 420, height: 420, fit: "contain" as const }, 420, 280],
		[{ width: 420, height: 420, fit: "fill" as const }, 420, 420],
		[{ width: 2400 }, 2400, 1600],
		[{}, 1200, 800],
		[{ width: 1 }, 1, 1],
	])("%o gives %i×%i", async (options, width, height) => {
		let info = await resize(source, options).info();
		expect(info).toEqual(success({ format: "resize", width, height, alpha: true }));
	});

	test("keeps the source's orientation and metadata in its header", async () => {
		let metadata = { exif: new Uint8Array([1, 2]), icc: new Uint8Array([3]) };
		let info = await resize(decoded(source, { orientation: 6, metadata }), { width: 10 }).info();
		expect(isSuccess(info) && info.data.orientation).toBe(6);
		expect(isSuccess(info) && info.data.metadata).toBe(metadata);
		let plain = await resize(source, { width: 10 }).info();
		expect(isSuccess(plain) && "orientation" in plain.data).toBe(false);
	});

	test("keeps the source's alpha flag from its header", async () => {
		let opaque = decoded(source, { alpha: false });
		let info = await resize(opaque, { width: 10 }).info();
		expect(isSuccess(info) && info.data.alpha).toBe(false);
	});
});

describe("quality", () => {
	test.each(FILTERS)("%s matches the float reference within 1", async (filter) => {
		let next = random(7);
		for (let [width, height, toWidth, toHeight] of [
			[60, 40, 21, 14],
			[37, 23, 80, 51],
			[50, 50, 50, 17],
		] as const) {
			let source = noise(next, width, height, "random");
			let result = await pixels(
				resize(source, { width: toWidth, height: toHeight, fit: "fill", filter }),
			);
			expect(
				maxDifference(result.data, reference(source, toWidth, toHeight, filter)),
			).toBeLessThanOrEqual(1);
		}
	});

	test("cover crops the source's center by a fractional amount", async () => {
		let source = noise(random(3), 90, 40, "opaque");
		let result = await pixels(resize(source, { width: 30, height: 30 }));
		let spanX = 40;
		let area = { offsetX: (90 - spanX) / 2, offsetY: 0, spanX, spanY: 40 };
		expect(
			maxDifference(result.data, reference(source, 30, 30, "lanczos3", area)),
		).toBeLessThanOrEqual(1);
	});

	test("box averages exactly the area each output pixel covers", async () => {
		let source = noise(random(11), 10, 5, "opaque");
		let result = await pixels(resize(source, { width: 4, height: 2, fit: "fill", filter: "box" }));
		for (let y = 0; y < 2; y++) {
			for (let x = 0; x < 4; x++) {
				for (let channel = 0; channel < 3; channel++) {
					let sum = 0;
					for (let sy = 0; sy < 5; sy++) {
						let coverY = Math.max(0, Math.min((y + 1) * 2.5, sy + 1) - Math.max(y * 2.5, sy));
						for (let sx = 0; sx < 10; sx++) {
							let coverX = Math.max(0, Math.min((x + 1) * 2.5, sx + 1) - Math.max(x * 2.5, sx));
							sum += coverX * coverY * (source.data[(sy * 10 + sx) * 4 + channel] as number);
						}
					}
					let actual = result.data[(y * 4 + x) * 4 + channel] as number;
					expect(Math.abs(actual - sum / 6.25)).toBeLessThanOrEqual(0.5 + 1e-9);
				}
			}
		}
	});

	test("box averages an integer factor to the block mean", async () => {
		let source = image(8, 8, (x, y) => [x * 30, y * 30, (x + y) * 15, 255]);
		let result = await pixels(resize(source, { width: 2, height: 2, filter: "box" }));
		expect([...result.data.subarray(0, 4)]).toEqual([45, 45, 45, 255]);
		expect([...result.data.subarray(12, 16)]).toEqual([165, 165, 165, 255]);
	});

	test.each(FILTERS)("%s leaves no dark fringe on a transparent edge", async (filter) => {
		let source = image(64, 64, (x, y) =>
			x >= 20 && x < 44 && y >= 20 && y < 44 ? [255, 40, 0, 255] : [0, 0, 0, 0],
		);
		for (let size of [23, 100]) {
			let result = await pixels(resize(source, { width: size, filter }));
			for (let index = 0; index < result.data.length; index += 4) {
				if (result.data[index + 3] === 0) continue;
				expect(Math.abs((result.data[index] as number) - 255)).toBeLessThanOrEqual(1);
				expect(Math.abs((result.data[index + 1] as number) - 40)).toBeLessThanOrEqual(1);
				expect(result.data[index + 2]).toBeLessThanOrEqual(1);
			}
		}
	});

	test.each([
		["lanczos3", 16],
		["mitchell", 4],
		["box", 0],
		["bilinear", 0],
	] as const)("%s overshoots a hard edge by at most %i", async (filter, limit) => {
		let source = image(90, 4, (x) => (x < 45 ? [64, 64, 64, 255] : [192, 192, 192, 255]));
		for (let width of [37, 60, 181]) {
			let result = await pixels(resize(source, { width, height: 4, fit: "fill", filter }));
			let values = [...result.data].filter((_, index) => index % 4 === 0);
			expect(Math.max(...values)).toBeLessThanOrEqual(192 + limit);
			expect(Math.min(...values)).toBeGreaterThanOrEqual(64 - limit);
		}
	});

	test.each([
		[24, 48],
		[48, 17],
	] as const)(
		"lanczos3 matches the float reference on its largest sums, %i to %i",
		async (size, length) => {
			let across = matrix(size, length, 0, size, "lanczos3")[length >> 1] as number[];
			let lit = across.map((weight) => weight > 0);
			for (let alpha of [false, true]) {
				let source = image(size, size, (x, y) => {
					let on = lit[x] === true && lit[y] === true;
					if (alpha) return [255, 255, 255, on ? 255 : 0];
					return on ? [255, 255, 255, 255] : [0, 0, 0, 255];
				});
				let result = await pixels(resize(source, { width: length, height: length, fit: "fill" }));
				expect(
					maxDifference(result.data, reference(source, length, length, "lanczos3")),
				).toBeLessThanOrEqual(1);
			}
		},
	);

	test("a flat image stays flat under every filter and scale", async () => {
		let source = image(33, 17, () => [17, 99, 230, 128]);
		for (let filter of FILTERS) {
			for (let width of [1, 5, 33, 70]) {
				let result = await pixels(resize(source, { width, height: 9, fit: "fill", filter }));
				for (let index = 0; index < result.data.length; index += 4) {
					expect([...result.data.subarray(index, index + 4)]).toEqual([17, 99, 230, 128]);
				}
			}
		}
	});

	test("the same size copies the source unchanged", async () => {
		let source = noise(random(5), 31, 19, "random");
		for (let filter of FILTERS) {
			let result = await pixels(resize(source, { width: 31, filter }));
			expect(result.data).toEqual(source.data);
		}
	});
});

describe("odd sizes", () => {
	test.each([
		[1, 1, 1, 1],
		[1, 1, 5, 3],
		[1, 40, 1, 7],
		[1, 7, 1, 40],
		[1000, 1, 3, 1],
		[3000, 2, 1, 1],
		[2, 3000, 1, 1],
		[5, 5, 400, 1],
	])("%i×%i to %i×%i matches the reference", async (width, height, toWidth, toHeight) => {
		let source = noise(random(width * 31 + height), width, height, "random");
		for (let filter of FILTERS) {
			let result = await pixels(
				resize(source, { width: toWidth, height: toHeight, fit: "fill", filter }),
			);
			expect(result.width).toBe(toWidth);
			expect(result.height).toBe(toHeight);
			expect(
				maxDifference(result.data, reference(source, toWidth, toHeight, filter)),
			).toBeLessThanOrEqual(1);
		}
	});
});

describe("streaming", () => {
	test("a streamed source gives the same bytes as the whole image", async () => {
		let next = random(21);
		for (let filter of FILTERS) {
			let source = noise(next, 47, 61, "holes");
			let whole = await pixels(resize(source, { width: 19, filter }));
			let bands = await pixels(resize(streamed(source, next), { width: 19, filter, budget: 0 }));
			expect(bands.data).toEqual(whole.data);
		}
	});

	test("output bands arrive before the source finishes", async () => {
		let source = noise(random(2), 40, 200, "opaque");
		let result = resize(streamed(source, random(4)), { width: 20 });
		let bands: number[] = [];
		for await (let band of result) bands.push(band.height);
		expect(bands.length).toBeGreaterThan(5);
		expect(bands.reduce((sum, rows) => sum + rows, 0)).toBe(100);
	});

	test("info reads only the source's header", async () => {
		let wanted = false;
		let source = new DecodedImage("test", undefined, undefined, async (job) => {
			let image = { width: 30, height: 20, data: new Uint8ClampedArray(30 * 20 * 4) };
			let resumed = await job.header(
				{ format: "test", width: 30, height: 20, alpha: false },
				image,
			);
			wanted = true;
			if (isFailure(resumed)) return resumed;
			job.rows(20);
			return success(undefined);
		});
		let info = await resize(source, { width: 15 }).info();
		expect(isSuccess(info) && info.data.height).toBe(10);
		await new Promise((resolve) => setTimeout(resolve, 5));
		expect(wanted).toBe(false);
	});

	test("a failed source passes its own error through", async () => {
		let source = new DecodedImage("png", undefined, undefined, async () => {
			return { status: "failure", error: new ImageError("png", "corrupt", "Bad CRC") } as const;
		});
		let result = await resize(source, { width: 10 }).image();
		expect(isFailure(result) && result.error.format).toBe("png");
		expect(isFailure(result) && result.error.code).toBe("corrupt");
	});

	test("dispatches progress and load", async () => {
		let result = resize(noise(random(1), 300, 300, "opaque"), { width: 100, budget: 0 });
		let progress = 0;
		let loaded = false;
		result.addEventListener("progress", () => progress++);
		result.addEventListener("load", () => {
			loaded = true;
		});
		await result.image();
		expect(progress).toBeGreaterThan(0);
		expect(loaded).toBe(true);
	});
});

describe("aborts", () => {
	test("an abort at a random point fails with aborted or finishes correctly", async () => {
		let next = random(99);
		let source = noise(next, 120, 90, "random");
		let expected = await pixels(resize(source, { width: 50 }));
		for (let attempt = 0; attempt < 25; attempt++) {
			let controller = new AbortController();
			let input = attempt % 2 === 0 ? source : streamed(source, next);
			let result = resize(input, { width: 50, signal: controller.signal, budget: 0 });
			setTimeout(() => controller.abort(new Error("stop")), Math.floor(next() * 6));
			let read = await result.image();
			if (isSuccess(read)) expect(read.data.data).toEqual(expected.data);
			else expect(read.error.code).toBe("aborted");
		}
	});

	test("an abort releases a streamed source", async () => {
		let controller = new AbortController();
		let source = streamed(noise(random(8), 40, 400, "opaque"), random(9), 200);
		let result = resize(source, { width: 20, signal: controller.signal });
		let bands = result.bands().getReader();
		await bands.read();
		controller.abort();
		let read = await source.image();
		expect(isFailure(read) && read.error.code).toBe("aborted");
	});

	test("an aborted signal fails before any work", async () => {
		let result = await resize(
			image(4, 4, () => [0, 0, 0, 255]),
			{
				width: 2,
				signal: AbortSignal.abort(),
			},
		).image();
		expect(isFailure(result) && result.error.code).toBe("aborted");
	});
});

describe("errors", () => {
	let source = image(4, 4, () => [0, 0, 0, 255]);

	test.each([
		{ width: 0 },
		{ width: 1.5 },
		{ height: -3 },
		{ width: Number.NaN },
		{ width: 100_000, height: 100_000, fit: "fill" as const },
		{ filter: "nearest" as FilterName },
		{ width: 2, height: 2, fit: "stretch" as "fill" },
	])("%o fails every reader with unsupported", async (options) => {
		let result = resize(source, options);
		let read = await result.image();
		expect(isFailure(read) && read.error).toBeInstanceOf(ImageError);
		expect(isFailure(read) && read.error.code).toBe("unsupported");
		await expect(result.bands().getReader().read()).rejects.toBeInstanceOf(ImageError);
	});

	test("an invalid source image fails with corrupt", async () => {
		let read = await resize(
			{ width: 2, height: 2, data: new Uint8ClampedArray(3) },
			{ width: 1 },
		).image();
		expect(isFailure(read) && read.error.code).toBe("corrupt");
	});
});

describe("seeded random cases", () => {
	test.each([1, 2, 3, 4, 5, 6, 7, 8])("seed %i matches the reference", async (seed) => {
		let next = random(seed * 7919);
		for (let round = 0; round < 6; round++) {
			let width = 1 + Math.floor(next() * 40);
			let height = 1 + Math.floor(next() * 40);
			let toWidth = 1 + Math.floor(next() * 50);
			let toHeight = 1 + Math.floor(next() * 50);
			let filter = FILTERS[Math.floor(next() * FILTERS.length)] as FilterName;
			let alpha = (["opaque", "random", "holes"] as const)[Math.floor(next() * 3)] ?? "opaque";
			let source = noise(next, width, height, alpha);
			let input = next() < 0.5 ? source : streamed(source, next);
			let result = await pixels(
				resize(input, { width: toWidth, height: toHeight, fit: "fill", filter }),
			);
			let difference = maxDifference(result.data, reference(source, toWidth, toHeight, filter));
			expect(
				difference,
				`${width}×${height} to ${toWidth}×${toHeight} ${filter} ${alpha}`,
			).toBeLessThanOrEqual(1);
		}
	});
});
