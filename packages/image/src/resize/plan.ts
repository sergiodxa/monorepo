/**
 * Turns a source size and the caller's options into a resize plan: the output size, the source
 * area that maps onto it, and both axes' weight tables. A plan is plain numbers and typed
 * arrays, so it can be built on one thread and run on another.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import { ImageError } from "../image.js";

import type { FilterName } from "./filters.js";
import type { Axis } from "./weights.js";

import { FILTER_NAMES } from "./filters.js";
import { axisWeights } from "./weights.js";

/** The name a resize reports in its header and in every error it raises itself. */
export const FORMAT = "resize";

/** How a resize given both a width and a height fits the source into them. */
export type FitName = "cover" | "contain" | "fill";

/** Every fit name, for validating options. */
const FIT_NAMES: ReadonlyArray<FitName> = ["cover", "contain", "fill"];

/** The largest output a resize allocates: 2²⁸ pixels, a 1 GiB RGBA buffer. */
const MAX_PIXELS = 2 ** 28;

/** The sizing options a plan reads. */
export interface SizeOptions {
	width?: number;
	height?: number;
	fit?: FitName;
	filter?: FilterName;
}

/** Everything the row loop needs, fixed before the first source row arrives. */
export interface Plan {
	sourceWidth: number;
	sourceHeight: number;
	width: number;
	height: number;
	/** The output is the source unchanged, so rows are copied instead of filtered. */
	copy: boolean;
	x: Axis;
	y: Axis;
}

/**
 * The plan for resizing a `sourceWidth` × `sourceHeight` image with `options`, or an
 * `"unsupported"` failure naming the option that is out of range.
 */
export function planResize(
	sourceWidth: number,
	sourceHeight: number,
	options: SizeOptions,
): Result<Plan, ImageError> {
	let problem = optionProblem(options);
	if (problem) return failure(new ImageError(FORMAT, "unsupported", problem));
	let filter = options.filter ?? "lanczos3";
	let box = fitBox(sourceWidth, sourceHeight, options);
	if (box.width * box.height > MAX_PIXELS) {
		return failure(
			new ImageError(
				FORMAT,
				"unsupported",
				`A ${box.width}×${box.height} output exceeds ${MAX_PIXELS} pixels`,
			),
		);
	}
	let copy =
		box.width === sourceWidth &&
		box.height === sourceHeight &&
		box.spanX === sourceWidth &&
		box.spanY === sourceHeight;
	return success({
		sourceWidth,
		sourceHeight,
		width: box.width,
		height: box.height,
		copy,
		x: axisWeights(sourceWidth, box.width, box.offsetX, box.spanX, filter),
		y: axisWeights(sourceHeight, box.height, box.offsetY, box.spanY, filter),
	});
}

/** Why `options` cannot be planned, or `undefined` when every field is valid. */
function optionProblem(options: SizeOptions): string | undefined {
	for (let field of ["width", "height"] as const) {
		let value = options[field];
		if (value === undefined) continue;
		if (!Number.isInteger(value) || value < 1) {
			return `The ${field} must be a positive integer, got ${String(value)}`;
		}
	}
	if (options.fit !== undefined && !FIT_NAMES.includes(options.fit)) {
		return `The fit must be one of ${FIT_NAMES.join(", ")}, got ${String(options.fit)}`;
	}
	if (options.filter !== undefined && !FILTER_NAMES.includes(options.filter)) {
		return `The filter must be one of ${FILTER_NAMES.join(", ")}, got ${String(options.filter)}`;
	}
	return undefined;
}

/** The output size and the source area, possibly fractional, that maps onto it. */
interface Box {
	width: number;
	height: number;
	offsetX: number;
	offsetY: number;
	spanX: number;
	spanY: number;
}

/**
 * The output size and source area for `options`: one dimension keeps the aspect ratio, both
 * apply the fit, `cover` cropping the source's center by a fractional amount so no row or
 * column is stretched to reach an integer edge.
 */
function fitBox(sourceWidth: number, sourceHeight: number, options: SizeOptions): Box {
	let whole = { offsetX: 0, offsetY: 0, spanX: sourceWidth, spanY: sourceHeight };
	let { width, height } = options;
	if (width === undefined && height === undefined) {
		return { width: sourceWidth, height: sourceHeight, ...whole };
	}
	if (height === undefined) {
		let scaled = Math.max(1, Math.round((sourceHeight * (width as number)) / sourceWidth));
		return { width: width as number, height: scaled, ...whole };
	}
	if (width === undefined) {
		let scaled = Math.max(1, Math.round((sourceWidth * height) / sourceHeight));
		return { width: scaled, height, ...whole };
	}
	let fit = options.fit ?? "cover";
	if (fit === "fill") return { width, height, ...whole };
	if (fit === "contain") {
		let scale = Math.min(width / sourceWidth, height / sourceHeight);
		return {
			width: Math.min(width, Math.max(1, Math.round(sourceWidth * scale))),
			height: Math.min(height, Math.max(1, Math.round(sourceHeight * scale))),
			...whole,
		};
	}
	let scale = Math.max(width / sourceWidth, height / sourceHeight);
	let spanX = Math.min(sourceWidth, width / scale);
	let spanY = Math.min(sourceHeight, height / scale);
	return {
		width,
		height,
		offsetX: (sourceWidth - spanX) / 2,
		offsetY: (sourceHeight - spanY) / 2,
		spanX,
		spanY,
	};
}
