/**
 * Signing and verifying through `node:crypto` with segments decoded by the native base64
 * decoder, the variant Bun resolves: JavaScriptCore runs `Uint8Array.fromBase64` and
 * `TextDecoder` faster than `atob`, which V8 prefers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SignaturePlatform } from "./types.js";

import node from "./signature.node.js";
import { webBytes, webText } from "./signature.web.js";

export default {
	...node,
	variant: "bun",
	bytes: webBytes,
	text: webText,
} satisfies SignaturePlatform;
