/**
 * Random UUID generation: version 4 values from the platform's Web Crypto randomness,
 * narrowed to the branded `UUID` type. Every free bit is random, so a value reveals nothing,
 * including when it was created.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import platform from "#platform/v4";

import type { UUID } from "./index.js";

/**
 * The fastest generator this runtime has: Node writes values from a pooled draw, every other
 * runtime calls its native Web Crypto generator.
 */
const GENERATE = platform.generate ?? (() => crypto.randomUUID());

/**
 * Generates a version 4 UUID: 122 random bits, so values carry no ordering and expose no
 * creation time. Every runtime answers the canonical lowercase form, so it is a `UUID` as is.
 *
 * @returns A UUIDv4, narrowed to {@link UUID}.
 * @example
 * let id = generateUUID();
 * // "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d"
 */
export function generateUUID(): UUID {
	return GENERATE() as UUID;
}
