/**
 * Reads the 5-byte VP8L header: signature, 14-bit dimensions, alpha hint and version. `probe`
 * sizes a lossless file from it alone, so it stands apart from the decoder and reads its 32
 * bits directly, least significant first as VP8L writes them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ImageError } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import { corrupt, truncated } from "../errors.js";

/** The byte every VP8L stream starts with. */
const SIGNATURE = 0x2f;

/** What a VP8L header declares. */
export interface LosslessHeader {
	width: number;
	height: number;
	/** The encoder's hint that some pixel is not opaque. */
	alpha: boolean;
}

/** Reads the 5-byte VP8L header: signature, 14-bit dimensions, alpha hint and version 0. */
export function readLosslessHeader(bytes: Uint8Array): Result<LosslessHeader, ImageError> {
	if (bytes.length < 5) return failure(truncated("VP8L header is shorter than 5 bytes"));
	if (bytes[0] !== SIGNATURE) return failure(corrupt("VP8L stream does not start with 0x2f"));
	let bits =
		((bytes[1] ?? 0) |
			((bytes[2] ?? 0) << 8) |
			((bytes[3] ?? 0) << 16) |
			((bytes[4] ?? 0) << 24)) >>>
		0;
	if (bits >>> 29 !== 0) return failure(corrupt("VP8L version is not 0"));
	return success({
		width: (bits & 0x3fff) + 1,
		height: ((bits >>> 14) & 0x3fff) + 1,
		alpha: ((bits >>> 28) & 1) === 1,
	});
}
