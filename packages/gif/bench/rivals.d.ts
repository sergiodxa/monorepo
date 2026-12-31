/**
 * The parts of `gifenc` and `omggif` the benchmarks call, since neither package ships types.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

declare module "gifenc" {
	/** RGB triplets. */
	type Colors = number[][];
	interface FrameOptions {
		palette?: Colors;
		delay?: number;
		transparent?: boolean;
	}
	interface Encoder {
		writeFrame(index: Uint8Array, width: number, height: number, options: FrameOptions): void;
		finish(): void;
		bytes(): Uint8Array;
	}
	export function GIFEncoder(): Encoder;
	export function quantize(rgba: Uint8Array | Uint8ClampedArray, colors: number): Colors;
	export function applyPalette(rgba: Uint8Array | Uint8ClampedArray, colors: Colors): Uint8Array;
}

declare module "omggif" {
	export class GifReader {
		constructor(bytes: Uint8Array);
		readonly width: number;
		readonly height: number;
		numFrames(): number;
		frameInfo(index: number): {
			x: number;
			y: number;
			width: number;
			height: number;
			disposal: number;
		};
		decodeAndBlitFrameRGBA(index: number, pixels: Uint8Array | Uint8ClampedArray): void;
	}
}
