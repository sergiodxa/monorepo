/**
 * The `@sdxc/png/sniff` entry point: whether some bytes are a PNG, read from the eight-byte
 * signature alone, so a caller that only routes files loads none of the decoder or encoder.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { SIGNATURE } from "./chunks.js";

/**
 * Whether `bytes` start with the eight-byte PNG signature.
 *
 * @example sniff(await file.bytes()) // true for any PNG
 */
export function sniff(bytes: Uint8Array): boolean {
	if (bytes.length < SIGNATURE.length) return false;
	return SIGNATURE.every((byte, index) => bytes[index] === byte);
}
