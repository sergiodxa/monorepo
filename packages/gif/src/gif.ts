/**
 * The types of GIF: how a file is written, and an animation as whole images with the time each
 * is shown, which is what `decodeAnimation` answers and `encodeAnimation` takes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { DecodedImage, EncodedImage, Image, ImageCodec } from "@sdxc/image";

/** The types of the `gif` codec and of its animations. */
export namespace GIF {
	/** How an image or an animation is written. */
	export interface EncodeOptions {
		/**
		 * The most colors the file holds, 2 to 256. Transparency takes one of them. Pixels that
		 * already fit are written exactly, and the rest are reduced to the best colors.
		 *
		 * @default 256
		 */
		colors?: number;
		/**
		 * Mixes two colors in a pattern where the image has one between them, which hides the bands
		 * of a gradient and makes the file larger. It changes nothing when the colors already fit.
		 *
		 * @default true
		 */
		dither?: boolean;
	}

	/** One image of an animation. */
	export interface Frame {
		/** Every pixel shown at this moment, as large as the animation. */
		image: Image;
		/** Milliseconds it is shown. */
		duration: number;
	}

	/** What `encodeAnimation` writes. */
	export interface Frames {
		/** The images in order, all of one size. */
		frames: ReadonlyArray<Frame>;
		/**
		 * How many times the whole animation plays, 1 to 65,536 or `Infinity`.
		 *
		 * @default Infinity
		 */
		plays?: number;
	}

	/** What `decodeAnimation` answers, which `encodeAnimation` takes back. */
	export interface Animation extends Frames {
		width: number;
		height: number;
		plays: number;
	}

	/** An `ImageCodec` whose `encode` is always present, so `gif.encode(image)` needs no check. */
	export interface Codec extends ImageCodec<EncodeOptions> {
		encode(
			input: Image | DecodedImage,
			options?: EncodeOptions & ImageCodec.RunOptions,
		): EncodedImage;
	}
}
