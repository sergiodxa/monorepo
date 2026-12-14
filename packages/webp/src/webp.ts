/**
 * The WebP-specific types: the `Image` `decode` returns, which adds whether the file was an
 * animation, the options `encode` takes, and the `webp` codec's type.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { DecodedImage, EncodedImage, ImageCodec, Image as SharedImage } from "@sdxc/image";

/** The types `decode` returns, `encode` takes and the `webp` codec has. */
export namespace WebP {
	/** Straight RGBA pixels, top row first, as every `@sdxc/image` codec returns them. */
	export interface Image extends SharedImage {
		/**
		 * `true` when the file is an animation; the pixels are then its first frame drawn on a
		 * transparent canvas of the animation's size.
		 */
		animated: boolean;
	}

	/** How `encode` writes an image. */
	export interface EncodeOptions {
		/**
		 * 0 (smallest file) to 100 (closest to the source) for a lossy file: it sets the
		 * quantizer, and with it how much detail survives.
		 *
		 * @default 80
		 */
		quality?: number;
		/**
		 * Writes a lossless VP8L file whose pixels decode exactly as given, RGB under
		 * transparent pixels included.
		 *
		 * @default false
		 */
		lossless?: boolean;
		/**
		 * 0 (fastest) to 6 (smallest file): how hard the encoder searches for a smaller file.
		 *
		 * @default 4
		 */
		effort?: number;
		/**
		 * 0 to 100: how many alpha levels a lossy file keeps, from 2 at 0 to all 256 at 100,
		 * which stores alpha exactly. Fully transparent and opaque pixels stay exact.
		 *
		 * @default 100
		 */
		alphaQuality?: number;
		/**
		 * `"keep"` copies the ICC profile, when it describes RGB, and the Exif block with its
		 * GPS directory removed from a `DecodedImage` source's header into `ICCP` and `EXIF`;
		 * `"strip"` writes neither, so an upload re-encoded by default loses its location and
		 * camera data. An `Image` in memory carries no metadata to keep.
		 *
		 * @default "strip"
		 */
		metadata?: "strip" | "keep";
	}

	/** An `ImageCodec` whose `encode` is always present, so `webp.encode(image)` needs no check. */
	export interface Codec extends ImageCodec<EncodeOptions, Image> {
		decode(input: DecodedImage.Input, options?: ImageCodec.RunOptions): DecodedImage<Image>;
		encode(
			input: SharedImage | DecodedImage,
			options?: EncodeOptions & ImageCodec.RunOptions,
		): EncodedImage;
	}
}
