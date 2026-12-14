/**
 * Reads a VP8 key frame's uncompressed tag: the frame type, start code and dimensions. `probe`
 * sizes a lossy file from it alone, so it stands apart from the boolean-coded header and the
 * decoder.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ImageError } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import { corrupt, truncated, unsupported } from "../errors.js";

/** Bytes of frame tag, start code and dimensions before the first partition. */
export const FRAME_HEADER_SIZE = 10;

/** The uncompressed part of a key frame. */
export interface FrameTag {
	width: number;
	height: number;
	/** Bytes of the first partition, which follows the 10-byte header. */
	partitionSize: number;
}

/** Reads the frame tag, start code and dimensions, which `probe` needs alone. */
export function readFrameTag(data: Uint8Array): Result<FrameTag, ImageError> {
	if (data.length < FRAME_HEADER_SIZE)
		return failure(truncated("VP8 frame header is shorter than 10 bytes"));
	let bits = (data[0] ?? 0) | ((data[1] ?? 0) << 8) | ((data[2] ?? 0) << 16);
	if (bits & 1) return failure(unsupported("VP8 interframes"));
	if (((bits >>> 1) & 7) > 3) return failure(corrupt("VP8 profile is above 3"));
	if (!((bits >>> 4) & 1)) return failure(unsupported("VP8 frames marked not to be shown"));
	if (data[3] !== 0x9d || data[4] !== 0x01 || data[5] !== 0x2a) {
		return failure(corrupt("VP8 start code is not 9d 01 2a"));
	}
	let width = ((data[6] ?? 0) | ((data[7] ?? 0) << 8)) & 0x3fff;
	let height = ((data[8] ?? 0) | ((data[9] ?? 0) << 8)) & 0x3fff;
	if (width === 0 || height === 0) return failure(corrupt("VP8 frame has a zero dimension"));
	return success({ width, height, partitionSize: bits >>> 5 });
}
