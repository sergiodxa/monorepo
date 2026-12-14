/**
 * The JPEG-specific shapes: the decoded image with its Exif orientation, and the options
 * `encode` takes. Pixels themselves are the shared `Image` every format package exchanges.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type {
	DecodedImage,
	EncodedImage,
	ImageCodec,
	ImageError,
	ImageInfo,
	Image as PixelImage,
} from "@sdxc/image";
import type { Result } from "@sdxc/result";

/** The types `decode` returns and `encode` takes. */
export namespace JPEG {
	/**
	 * The Exif orientation tag: 1 is upright, 3 is upside down, 6 and 8 are rotated a quarter
	 * turn, and 2, 4, 5 and 7 are those orientations mirrored.
	 */
	export type Orientation = ImageInfo.Orientation;

	/**
	 * The pixels exactly as stored, with the orientation a viewer applies when it displays
	 * them, so a caller decides whether to rotate.
	 */
	export interface Image extends PixelImage {
		/** From the Exif `APP1` segment, `1` when the file has none or an invalid one. */
		orientation: Orientation;
	}

	/** How `encode` writes an image. */
	export interface EncodeOptions {
		/**
		 * 1–100, scaling the IJG quantization tables the way libjpeg's `-quality` does.
		 *
		 * @default 85
		 */
		quality?: number;
		/**
		 * `"4:2:0"` stores color at half resolution both ways; `"4:4:4"` keeps every color
		 * sample, which keeps small colored text sharp at a larger size.
		 *
		 * @default "4:2:0"
		 */
		subsampling?: "4:2:0" | "4:4:4";
		/**
		 * Writes a progressive file that a browser paints coarse-to-fine as it arrives.
		 *
		 * @default false
		 */
		progressive?: boolean;
		/**
		 * Builds Huffman tables optimal for this image, as libjpeg's `-optimize` does, which
		 * reads every pixel before writing a byte. `false` codes with the standard Annex K
		 * tables instead, so a baseline file streams out row by row as the pixels arrive, a few
		 * percent larger.
		 *
		 * @default true
		 */
		optimize?: boolean;
		/**
		 * The `[red, green, blue]` color, 0–255 each, that translucent pixels are composited
		 * onto, since JPEG stores no alpha.
		 *
		 * @default [255, 255, 255]
		 */
		background?: readonly [number, number, number];
		/**
		 * `"keep"` copies the ICC profile, when it describes RGB, and the Exif block with its
		 * GPS directory removed from a `DecodedImage` source's header; `"strip"` writes neither,
		 * so an upload re-encoded by default loses its location and camera data. An `Image` in
		 * memory carries no metadata to keep.
		 *
		 * @default "strip"
		 */
		metadata?: "strip" | "keep";
	}

	/**
	 * The frame header's facts beyond the shared ones, for a caller that embeds the JPEG
	 * stream as is (a PDF's `DCTDecode`) and must name its color space.
	 */
	export interface Info extends ImageInfo {
		/** 1 for grayscale, 3 for YCbCr or RGB, 4 for CMYK or YCCK. */
		components: number;
		/** Whether an Adobe `APP14` segment is present, which marks CMYK samples as inverted. */
		adobe: boolean;
		progressive: boolean;
		/** Bits per sample; always 8 for a file `decode` reads. */
		precision: number;
	}

	/** An `ImageCodec` whose `encode` is always present, so `jpeg.encode(image)` needs no check. */
	export interface Codec extends ImageCodec<EncodeOptions, Image> {
		probe(bytes: Uint8Array): Result<Info, ImageError>;
		decode(input: DecodedImage.Input, options?: ImageCodec.RunOptions): DecodedImage<Image>;
		encode(
			input: PixelImage | DecodedImage,
			options?: EncodeOptions & ImageCodec.RunOptions,
		): EncodedImage;
	}
}
