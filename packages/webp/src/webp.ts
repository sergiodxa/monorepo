/**
 * The WebP-specific types: the `Image` `decode` returns, which adds whether the file was an
 * animation, and the `webp` codec's type, whose `decode` keeps that field.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ImageCodec, ImageError, Image as SharedImage } from "@sdxc/image";
import type { Result } from "@sdxc/result";

/** The types `decode` returns and the `webp` codec has. */
export namespace WebP {
	/** Straight RGBA pixels, top row first, as every `@sdxc/image` codec returns them. */
	export interface Image extends SharedImage {
		/**
		 * `true` when the file is an animation; the pixels are then its first frame drawn on a
		 * transparent canvas of the animation's size.
		 */
		animated: boolean;
	}

	/** A decode-only `ImageCodec` whose `decode` reports `animated`. */
	export interface Codec extends ImageCodec {
		decode(bytes: Uint8Array): Promise<Result<Image, ImageError>>;
	}
}
