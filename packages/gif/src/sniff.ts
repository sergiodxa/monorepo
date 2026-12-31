/**
 * The `@sdxc/gif/sniff` entry point: whether some bytes are a GIF, read from the signature
 * alone, so a caller that only routes files loads none of the decoder or encoder.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
/** `GIF87a` and `GIF89a`, the two versions there are. */
const SIGNATURES = ["GIF87a", "GIF89a"];

/**
 * Whether `bytes` start with the signature of a GIF.
 *
 * @example sniff(await file.bytes()) // true for any GIF
 */
export function sniff(bytes: Uint8Array): boolean {
	return SIGNATURES.includes(String.fromCharCode(...bytes.subarray(0, 6)));
}
