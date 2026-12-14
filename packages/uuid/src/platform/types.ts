/**
 * The contract every `#platform/v4` variant meets. TypeScript checks each variant file against
 * it, so the runtime-specific generators keep one signature and the tests can name which
 * variant a runtime resolved.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** One runtime's fastest way to write a version 4 UUID. */
export interface V4Platform {
	/** The file the runtime resolved, which the per-variant tests assert. */
	variant: "node" | "web";
	/**
	 * Writes a canonical lowercase version 4 UUID, or is `undefined` where the runtime's own
	 * Web Crypto generator is the fastest one, which `@sdxc/uuid/v4` then calls.
	 */
	generate: (() => string) | undefined;
}
