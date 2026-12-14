/**
 * The contract every `#platform/scrypt` variant meets. TypeScript checks each variant file
 * against it, so the runtime-specific implementations keep one signature and the tests can
 * name which variant a runtime resolved.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import type { CryptoError } from "../errors.js";
import type { Bytes } from "../lib/bytes.js";

/** scrypt's cost parameters, with the scratch memory they need in bytes. */
export interface ScryptCost {
	N: number;
	r: number;
	p: number;
	/** The memory a derivation may use, which a runtime enforcing a lower default must allow. */
	maxmem: number;
}

/** One runtime's scrypt, deriving exactly the bytes every other variant derives. */
export interface ScryptPlatform {
	/** The file the runtime resolved, which the per-variant tests assert. */
	variant: "node" | "web";
	/**
	 * Derives `length` bytes from `secret` and `salt`.
	 *
	 * @returns The derived bytes, or a `CryptoError` when the runtime refuses the derivation
	 */
	scrypt(
		secret: Bytes,
		salt: Bytes,
		length: number,
		cost: ScryptCost,
	): Promise<Result<Bytes, CryptoError>>;
}
