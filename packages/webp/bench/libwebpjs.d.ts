/**
 * Types for libwebpjs, the JavaScript translation of libwebp 0.6.0 this package's benchmark
 * compares against; the module ships none of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
declare module "@lvcabral/libwebp/libwebp.mjs" {
	/** libwebp's decoder object; each call allocates its own state. */
	export class WebPDecoder {
		/** Decodes `size` bytes from `offset` into RGBA, writing the dimensions into the arrays. */
		WebPDecodeRGBA(
			bytes: Uint8Array,
			offset: number,
			size: number,
			width: number[],
			height: number[],
		): ArrayLike<number> | null;
	}
}
