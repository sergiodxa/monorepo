/**
 * CRC-32 through `node:zlib`, the variant Node and Bun resolve: zlib's native checksum takes
 * the same continuation value as the portable one and answers the same number, about 50 times
 * faster on large inputs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { crc32 } from "node:zlib";

import type { Crc32Platform } from "./types.js";

/** zlib's native checksum. */
export default {
	variant: "node",
	crc32: (bytes: Uint8Array, previous: number) => crc32(bytes, previous),
} satisfies Crc32Platform;
