/**
 * Builders for the `ImageError`s every WebP failure is reported as, so each module names the
 * chunk or stream at fault and the format is always `"webp"`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { ImageError } from "@sdxc/image";

/** The `format` every WebP error reports. */
export const FORMAT = "webp";

/** The largest canvas `decode` allocates, so a forged header cannot exhaust memory. */
export const MAX_PIXELS = 2 ** 28;

/** A bitstream, header or chunk the specification forbids. */
export function corrupt(message: string): ImageError {
	return new ImageError(FORMAT, "corrupt", message);
}

/** The file or one of its streams ends before its own sizes say it should. */
export function truncated(message: string): ImageError {
	return new ImageError(FORMAT, "truncated", message);
}

/** A valid file using a feature or size this decoder declines; the message names it. */
export function unsupported(message: string): ImageError {
	return new ImageError(FORMAT, "unsupported", message);
}

/** Bytes without the RIFF `WEBP` signature: another format, or no image. */
export function notWebP(): ImageError {
	return new ImageError(FORMAT, "format", "Not a RIFF WEBP file");
}
