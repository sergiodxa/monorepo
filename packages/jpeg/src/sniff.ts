/**
 * The `@sdxc/jpeg/sniff` entry point: whether some bytes are a JPEG, read from the first three
 * bytes alone, so a caller that only routes files loads none of the decoder or encoder.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * Whether `bytes` start with the SOI marker and the first byte of another.
 *
 * @example sniff(await file.bytes()) // true for any JPEG
 */
export function sniff(bytes: Uint8Array): boolean {
	return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}
