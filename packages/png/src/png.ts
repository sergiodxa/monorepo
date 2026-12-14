/**
 * The options `encode` takes. Pixels travel as `@sdxc/image`'s `Image`, so this namespace
 * holds what is specific to PNG: the encoder options and the `png` codec's type.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { DecodedImage, EncodedImage, Image, ImageCodec } from "@sdxc/image";

/** The PNG-specific types `encode` reads and the `png` codec has. */
export namespace PNG {
	/** How `encode` writes an image. */
	export interface EncodeOptions {
		/**
		 * `"auto"` drops the alpha channel (color type 2) when every pixel of an `Image` is
		 * opaque, or when a `DecodedImage`'s header declares no alpha, which shrinks the file by
		 * a quarter before compression; `"keep"` always writes RGBA.
		 *
		 * @default "auto"
		 */
		alpha?: "auto" | "keep";
		/**
		 * `"keep"` copies the ICC profile, when it describes RGB, and the Exif block with its
		 * GPS directory removed from a `DecodedImage` source's header into `iCCP` and `eXIf`;
		 * `"strip"` writes neither, so an upload re-encoded by default loses its location and
		 * camera data. An `Image` in memory carries no metadata to keep.
		 *
		 * @default "strip"
		 */
		metadata?: "strip" | "keep";
		/**
		 * Writes an image of 256 or fewer distinct RGBA values as an indexed PNG (`PLTE`, plus
		 * `tRNS` for its translucent entries) at 1, 2, 4 or 8 bits per pixel; `false` always
		 * writes truecolor. `alpha: "keep"` writes RGBA either way.
		 *
		 * @default true
		 */
		palette?: boolean;
		/**
		 * Text written as one `tEXt` chunk per entry. Keywords are 1–79 Latin-1 characters;
		 * values are Latin-1 with no NUL.
		 *
		 * @example { Software: "My App", Title: "Social card" }
		 */
		text?: Record<string, string>;
	}

	/** An `ImageCodec` whose `encode` is always present, so `png.encode(image)` needs no check. */
	export interface Codec extends ImageCodec<EncodeOptions> {
		encode(
			input: Image | DecodedImage,
			options?: EncodeOptions & ImageCodec.RunOptions,
		): EncodedImage;
	}
}
