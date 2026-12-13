/**
 * Types for the part of pdf.js's standalone image decoders the benchmark calls, since the
 * `image_decoders` build ships without declarations.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
declare module "pdfjs-dist/image_decoders/pdf.image_decoders.mjs" {
	/** pdf.js's baseline and progressive JPEG decoder. */
	export class JpegImage {
		width: number;
		height: number;
		/** Decodes every scan of `data` into component samples. */
		parse(data: Uint8Array): void;
		/** The decoded samples converted to the requested layout. */
		getData(options: {
			width: number;
			height: number;
			forceRGBA?: boolean;
			forceRGB?: boolean;
		}): Uint8ClampedArray;
	}
}
