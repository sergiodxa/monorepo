/**
 * The `@sdxc/gif/decode-animation` entry point: every frame of a GIF as a whole image, already
 * drawn over the ones before it, with the time it is shown.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ImageCodec, ImageError } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { DecodedImage } from "@sdxc/image";
import { failure, isFailure, success } from "@sdxc/result";

import type { Animated } from "./decode-job.js";
import type { GIF } from "./gif.js";

import { decodeGIF } from "./decode-job.js";
import { FORMAT } from "./format.js";
import { corrupt } from "./scanner.js";

/**
 * Decodes every frame of a GIF. A file with one image answers an animation of one frame. A frame
 * that asks for 10 milliseconds or less answers 100, the time browsers give it.
 *
 * @param input - A GIF file, or a stream of its bytes
 * @param options - `signal`, `budget`, and `maxPixels` for all the frames together, 100 million
 * unless told otherwise
 * @example let animation = await decodeAnimation(bytes); if (isSuccess(animation)) animation.data.frames
 */
export async function decodeAnimation(
	input: DecodedImage.Input,
	options?: ImageCodec.RunOptions,
): Promise<Result<GIF.Animation, ImageError>> {
	let decoding = new DecodedImage<Animated>(FORMAT.format, input, options, (job) =>
		decodeGIF(job, true),
	);
	let image = await decoding.image();
	if (isFailure(image)) return image;
	let { animation } = image.data;
	return animation ? success(animation) : failure(corrupt("The file has no image"));
}
