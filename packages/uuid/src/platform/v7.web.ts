/**
 * The `#platform/v7` variant Bun, workerd, browsers and unknown runtimes resolve: joining the
 * hex of each byte with `+` is the fastest way to build a value there, including once it is read.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { BYTE_HEX } from "../lib/entropy.js";

import type { V7Platform } from "./types.js";

/** Joins the timestamp's prefix with the hex of the counter and the random bytes. */
export default {
	variant: "web",
	write: (prefix, counter, bytes, at) =>
		prefix +
		BYTE_HEX[0x70 | (counter >> 8)]! +
		BYTE_HEX[counter & 0xff]! +
		"-" +
		BYTE_HEX[0x80 | (bytes[at]! & 0x3f)]! +
		BYTE_HEX[bytes[at + 1]!]! +
		"-" +
		BYTE_HEX[bytes[at + 2]!]! +
		BYTE_HEX[bytes[at + 3]!]! +
		BYTE_HEX[bytes[at + 4]!]! +
		BYTE_HEX[bytes[at + 5]!]! +
		BYTE_HEX[bytes[at + 6]!]! +
		BYTE_HEX[bytes[at + 7]!]!,
} satisfies V7Platform;
