/**
 * The operations a transcode applies between its decode and its encode, described as data so a
 * list of them crosses to a thread as is. Each runs as the public function it names, loaded
 * through a dynamic import, so a splitting bundler gives a thread only the operations a job names.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import type { DecodedImage } from "../decoded-image.js";
import type { ImageCodec, ImageInfo } from "../image.js";
import type { ResizeOptions } from "../resize/resize.js";
import type { ToSRGBOptions } from "../transform/color/index.js";
import type { BlurOptions, SharpenOptions } from "../transform/filters.js";
import type { CropOptions, ExtendOptions, TrimOptions } from "../transform/geometry.js";
import type { Color } from "../transform/options.js";
import type { QuantizeOptions } from "../transform/quantize.js";
import type { SmartCropOptions } from "../transform/smart-crop.js";
import type { ModulateOptions, NormalizeOptions } from "../transform/tone.js";

import { ImageError } from "../image.js";

/** The format a transcode reports for the errors it raises itself. */
export const FORMAT = "transcode";

/** An operation's options without the run options, which the transcode passes to every step. */
type Arguments<O> = Omit<O, keyof ImageCodec.RunOptions>;

/**
 * One step between the decode and the encode: the name of an `@sdxc/image` operation and its
 * arguments after the source, as the function takes them, without the run options.
 *
 * @example ["resize", { width: 1600 }]
 * @example ["rotate", 90]
 */
export type Operation =
	| readonly ["orient"]
	| readonly ["resize", Arguments<ResizeOptions>]
	| readonly ["crop", Arguments<CropOptions>]
	| readonly ["smartCrop", Arguments<SmartCropOptions>]
	| readonly ["extend", Arguments<ExtendOptions>?]
	| readonly ["trim", Arguments<TrimOptions>?]
	| readonly ["rotate", number]
	| readonly ["flip"]
	| readonly ["flop"]
	| readonly ["toSRGB", Arguments<ToSRGBOptions>?]
	| readonly ["blur", Arguments<BlurOptions>]
	| readonly ["sharpen", Arguments<SharpenOptions>?]
	| readonly ["quantize", Arguments<QuantizeOptions>?]
	| readonly ["grayscale"]
	| readonly ["invert"]
	| readonly ["modulate", Arguments<ModulateOptions>?]
	| readonly ["normalize", Arguments<NormalizeOptions>?]
	| readonly ["contrast", number]
	| readonly ["gamma", number]
	| readonly ["tint", Color]
	| readonly ["duotone", Color, Color]
	| readonly ["flatten", Color];

/** The run options every step of a transcode shares. */
export interface StepOptions {
	signal?: AbortSignal;
	budget?: number;
	maxPixels?: number;
	thread?: ImageCodec.Thread;
}

/** An operation bound to its call shape: the source, the tuple's arguments, the run options. */
type Step = (source: DecodedImage, args: readonly unknown[], run: StepOptions) => DecodedImage;

/** An operation that takes the source and the run options alone. */
type Plain = (source: DecodedImage, options: StepOptions) => DecodedImage;

/** An operation whose last parameter is its options, which the run options join. */
type WithOptions = (source: DecodedImage, options: never) => DecodedImage;

/** An operation whose arguments come before its run options. */
type Positional = (source: DecodedImage, ...args: never[]) => DecodedImage;

/** Calls `operation` with the source and the run options alone. */
function plain(operation: Plain): Step {
	return (source, _args, run) => operation(source, run);
}

/** Calls `operation` with the tuple's options object joined by the run options. */
function withOptions(operation: WithOptions): Step {
	return (source, args, run) =>
		(operation as (source: DecodedImage, options: object) => DecodedImage)(source, {
			...(args[0] as object | undefined),
			...run,
		});
}

/** Calls `operation` with the tuple's arguments, then the run options. */
function positional(operation: Positional): Step {
	return (source, args, run) =>
		(operation as (source: DecodedImage, ...rest: unknown[]) => DecodedImage)(source, ...args, run);
}

/** Loads each operation's module on first use and binds the function to its call shape. */
const operations: Record<Operation[0], () => Promise<Step>> = {
	orient: async () => plain((await import("../transform/orient.js")).orient),
	resize: async () => withOptions((await import("../resize/offloaded.js")).resize),
	crop: async () => withOptions((await import("../transform/geometry.js")).crop),
	smartCrop: async () => withOptions((await import("../transform/smart-crop.js")).smartCrop),
	extend: async () => withOptions((await import("../transform/geometry.js")).extend),
	trim: async () => withOptions((await import("../transform/geometry.js")).trim),
	rotate: async () => positional((await import("../transform/geometry.js")).rotate),
	flip: async () => plain((await import("../transform/geometry.js")).flip),
	flop: async () => plain((await import("../transform/geometry.js")).flop),
	toSRGB: async () => withOptions((await import("../transform/color/index.js")).toSRGB),
	blur: async () => withOptions((await import("../transform/offloaded.js")).blur),
	sharpen: async () => withOptions((await import("../transform/offloaded.js")).sharpen),
	quantize: async () => withOptions((await import("../transform/offloaded.js")).quantize),
	grayscale: async () => plain((await import("../transform/tone.js")).grayscale),
	invert: async () => plain((await import("../transform/tone.js")).invert),
	modulate: async () => withOptions((await import("../transform/tone.js")).modulate),
	normalize: async () => withOptions((await import("../transform/tone.js")).normalize),
	contrast: async () => positional((await import("../transform/tone.js")).contrast),
	gamma: async () => positional((await import("../transform/tone.js")).gamma),
	tint: async () => positional((await import("../transform/tone.js")).tint),
	duotone: async () => positional((await import("../transform/tone.js")).duotone),
	flatten: async () => positional((await import("../transform/tone.js")).flatten),
};

/**
 * `source` through every operation in order, each called as its public function with `run`.
 * A name no operation has, or a step that is not a list, fails with `"unsupported"`.
 */
export async function applyOperations(
	source: DecodedImage,
	steps: ReadonlyArray<readonly unknown[]>,
	run: StepOptions,
): Promise<Result<DecodedImage, ImageError>> {
	let image = source;
	for (let step of steps) {
		let name = Array.isArray(step) ? step[0] : undefined;
		if (typeof name !== "string" || !Object.hasOwn(operations, name)) {
			let message = `transcode: no operation named ${String(name)}`;
			return failure(new ImageError(FORMAT, "unsupported", message));
		}
		let bound = await operations[name as Operation[0]]();
		image = bound(image, step.slice(1), run);
	}
	return success(image);
}

/**
 * The most pixels any stage holds, from the source's header and the sizes the operations ask
 * for, so a small file resized up is weighed by its output. Sizes an operation computes from
 * the pixels (a trim, a smart crop) are taken as the source's.
 */
export function largestPixels(info: ImageInfo, steps: ReadonlyArray<readonly unknown[]>): number {
	let width = info.width;
	let height = info.height;
	let largest = width * height;
	for (let step of steps) {
		let [name, first] = step;
		let size = (first ?? {}) as { width?: number; height?: number };
		if (name === "resize" || name === "crop") {
			let aspect = width / height;
			let next = sized(size.width, size.height, aspect);
			if (next) [width, height] = next;
		} else if (name === "rotate" && typeof first === "number" && Math.abs(first % 180) === 90) {
			[width, height] = [height, width];
		}
		largest = Math.max(largest, width * height);
	}
	return largest;
}

/** The size `width` and `height` ask for, the missing one following `aspect`. */
function sized(
	width: number | undefined,
	height: number | undefined,
	aspect: number,
): [number, number] | undefined {
	let w = typeof width === "number" && width > 0 ? width : undefined;
	let h = typeof height === "number" && height > 0 ? height : undefined;
	if (w && h) return [w, h];
	if (w) return [w, Math.max(1, Math.round(w / aspect))];
	if (h) return [Math.max(1, Math.round(h * aspect)), h];
	return undefined;
}
