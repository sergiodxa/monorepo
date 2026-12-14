/**
 * `ColorProfile`: a parsed ICC profile that converts pixels to sRGB. Parsing validates every
 * tag the conversion reads, so a profile that parses always converts; the lookup tables are
 * built on the first conversion and reused by every later one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import type { ImageError } from "../../image.js";

import type { Converter } from "./converter.js";
import type { Pipeline } from "./pipeline.js";

import { createConverter, isSRGBPipeline } from "./converter.js";
import { readProfile } from "./icc.js";
import { buildPipeline } from "./pipeline.js";

/**
 * An ICC profile of RGB, gray or CMYK data, read for conversion to sRGB with the relative
 * colorimetric intent: `A2B1`, else `A2B0`, else matrix and tone curves, as lcms2 chooses.
 *
 * @example let profile = ColorProfile.parse(info.metadata.icc); if (isSuccess(profile)) profile.data.convert(image.data);
 */
export class ColorProfile {
	/** `"RGB"`, `"GRAY"` or `"CMYK"`, the data color space the profile describes. */
	readonly colorSpace: string;
	/** Whether converting changes nothing: sRGB's colorants and curve, or a gray sRGB curve. */
	readonly isSRGB: boolean;
	#pipeline: Pipeline;
	#converter: Converter | undefined;

	/** Use {@link ColorProfile.parse}, which validates the profile first. */
	private constructor(colorSpace: string, pipeline: Pipeline) {
		this.colorSpace = colorSpace;
		this.#pipeline = pipeline;
		this.isSRGB = isSRGBPipeline(pipeline);
	}

	/**
	 * Reads `bytes` as an ICC profile. A malformed profile fails as `"corrupt"` or `"truncated"`,
	 * and a color space other than RGB, gray or CMYK, a device link or an unknown tag type as
	 * `"unsupported"`, each with format `"icc"`.
	 */
	static parse(bytes: Uint8Array): Result<ColorProfile, ImageError> {
		let profile = readProfile(bytes);
		if (isFailure(profile)) return profile;
		let pipeline = buildPipeline(profile.data);
		if (isFailure(pipeline)) return pipeline;
		return success(new ColorProfile(profile.data.colorSpace.trim(), pipeline.data));
	}

	/**
	 * Converts RGBA bytes `start` to `end` of `pixels` in place to sRGB, keeping alpha. For a
	 * CMYK profile the four bytes of a pixel are cyan, magenta, yellow and black ink, 0 none and
	 * 255 full, and come out as opaque RGB.
	 *
	 * @param start - A byte offset at a pixel's start, the first pixel when omitted
	 * @param end - The byte offset past the last pixel converted, the end when omitted
	 */
	convert(pixels: Uint8ClampedArray, start = 0, end = pixels.length): void {
		if (!this.#converter) this.#converter = createConverter(this.#pipeline);
		this.#converter(pixels, start, Math.min(end, pixels.length - 3));
	}
}
