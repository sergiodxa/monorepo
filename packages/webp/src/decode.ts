import type { Image, ImageError } from "@sdxc/image";
/**
 * Reads a WebP file into straight RGBA: lossy, lossless or lossy with alpha, simple or
 * extended. An animation yields its first frame, placed on a transparent canvas of the
 * animation's size.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { Container } from "./riff.js";
import type { WebP } from "./webp.js";

import { corrupt } from "./errors.js";
import { decodeFrame } from "./frame.js";
import { readContainer } from "./riff.js";

/** Copies `frame` onto a transparent canvas at the frame's placement. */
function compose(
	frame: Image,
	placement: NonNullable<Container["placement"]>,
	width: number,
	height: number,
): Image {
	let data = new Uint8ClampedArray(width * height * 4);
	for (let row = 0; row < frame.height; row++) {
		let source = frame.data.subarray(row * frame.width * 4, (row + 1) * frame.width * 4);
		data.set(source, ((placement.y + row) * width + placement.x) * 4);
	}
	return { width, height, data };
}

/** Checks the decoded frame against the size its container declares, then places it. */
function place(container: Container, frame: Image): Result<Image, ImageError> {
	let { canvas, placement } = container;
	let expected = placement ?? canvas;
	if (expected && (frame.width !== expected.width || frame.height !== expected.height)) {
		return failure(
			corrupt(
				`bitstream is ${frame.width}×${frame.height} but its container declares ${expected.width}×${expected.height}`,
			),
		);
	}
	if (!canvas || !placement) return success(frame);
	return success(compose(frame, placement, canvas.width, canvas.height));
}

/**
 * Decodes WebP bytes. Never rejects: a file that is not WebP fails as `"format"`, one cut
 * short as `"truncated"`, an invalid container or bitstream as `"corrupt"`.
 *
 * @param bytes - A complete WebP file
 * @returns The image and whether it was animated, or why it could not be read
 * @example let result = await decode(bytes); if (isSuccess(result)) result.data.animated
 */
export async function decode(bytes: Uint8Array): Promise<Result<WebP.Image, ImageError>> {
	let container = readContainer(bytes);
	if (isFailure(container)) return container;
	let frame = decodeFrame(container.data.frame);
	if (isFailure(frame)) return frame;
	let image = place(container.data, frame.data);
	if (isFailure(image)) return image;
	return success({ ...image.data, animated: container.data.animated });
}
