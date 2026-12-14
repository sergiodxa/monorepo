/**
 * The `#platform/v4` variant Bun, workerd, browsers and unknown runtimes resolve: their Web
 * Crypto generator is native code and the fastest there, so `@sdxc/uuid/v4` calls it directly.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { V4Platform } from "./types.js";

/** Leaves generation to the runtime's own Web Crypto. */
export default {
	variant: "web",
	generate: undefined,
} satisfies V4Platform;
