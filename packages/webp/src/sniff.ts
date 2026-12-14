/**
 * The `@sdxc/webp/sniff` entry point: whether some bytes are a WebP file, read from the RIFF
 * header alone, so a caller that only routes files loads none of the decoder or encoders.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isWebP } from "./riff.js";

/** Whether `bytes` start with `RIFF`, a size, and `WEBP`. */
export function sniff(bytes: Uint8Array): boolean {
	return isWebP(bytes);
}
