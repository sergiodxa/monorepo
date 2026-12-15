/**
 * The contracts every `#platform/v4` and `#platform/v7` variant meets. TypeScript checks each variant file against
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

/** One runtime's fastest way to write a version 7 UUID from its clock and random bytes. */
export interface V7Platform {
	/** The file the runtime resolved, which the per-variant tests assert. */
	variant: "node" | "web";
	/**
	 * Writes `prefix` (the timestamp's `xxxxxxxx-xxxx-`), the version and 12-bit `counter`, the
	 * variant, and 62 random bits from `bytes[at]` to `bytes[at + 7]`, as every variant does.
	 */
	write(prefix: string, counter: number, bytes: Uint8Array, at: number): string;
}
