/**
 * The `@sdxc/gif/probe` entry point: the size of a GIF and whether its first image has
 * transparency, from the first bytes of a file, so sizing one loads no decoder.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ImageInfo } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { ImageError } from "@sdxc/image";
import { failure, success } from "@sdxc/result";

import { FORMAT } from "./format.js";
import { corrupt, Scanner } from "./scanner.js";

/**
 * Reads the size and transparency of a GIF from the blocks before its first image. The first
 * kilobyte of a download is enough for almost every file.
 *
 * @param bytes - A GIF file, or its beginning
 * @returns The header's facts, or why they could not be read
 * @example let info = probe(bytes); if (isSuccess(info)) info.data.width
 */
export function probe(bytes: Uint8Array): Result<ImageInfo, ImageError> {
	let scanner = new Scanner();
	let frame = scanner.next({ bytes, offset: 0 });
	if (frame instanceof ImageError) return failure(frame);
	if (frame === "end") return failure(corrupt("The file has no image"));
	if (frame === "more") {
		let message = "The file ends before its first image";
		return failure(new ImageError(FORMAT.format, "truncated", message));
	}
	let { height, width } = scanner;
	return success({ format: FORMAT.format, width, height, alpha: scanner.hasAlpha(frame) });
}
