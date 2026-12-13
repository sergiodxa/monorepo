/**
 * `collect` assembles an `ImageStream`'s bands into one `Image`, for a caller that streams the
 * bytes in but needs every pixel at once, such as an encoder or a drawing surface.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import type { Image, ImageBand, ImageInfo, ImageStream } from "./image.js";

import { ImageError } from "./image.js";

/**
 * The whole image from a stream's bands. Bands must arrive top-down, contiguous and as wide
 * as the image: a band that breaks that is `"corrupt"`, a stream that ends before the last row
 * is `"truncated"`, and an error the stream raises becomes the failure.
 *
 * @example let image = await collect(unwrap(await images.decodeStream(response.body)));
 */
export async function collect(stream: ImageStream): Promise<Result<Image, ImageError>> {
	let { info, bands } = stream;
	let data = new Uint8ClampedArray(info.width * info.height * 4);
	let row = 0;
	let reader = bands.getReader();
	while (true) {
		let next: Awaited<ReturnType<typeof reader.read>>;
		try {
			next = await reader.read();
		} catch (error) {
			return failure(asImageError(info, error));
		}
		if (next.done) break;
		let problem = checkBand(info, next.value, row);
		if (problem) {
			await reader.cancel(problem);
			return failure(problem);
		}
		data.set(next.value.data, row * info.width * 4);
		row += next.value.height;
	}
	if (row < info.height) {
		return failure(
			new ImageError(info.format, "truncated", `The bands end at row ${row} of ${info.height}`),
		);
	}
	return success({ width: info.width, height: info.height, data });
}

/** Why a band cannot sit at `row`, or `undefined` when it continues the image exactly. */
function checkBand(info: ImageInfo, band: ImageBand, row: number): ImageError | undefined {
	let reason = bandProblem(info, band, row);
	if (!reason) return undefined;
	return new ImageError(info.format, "corrupt", reason);
}

/** The first rule `band` breaks, described for a log. */
function bandProblem(info: ImageInfo, band: ImageBand, row: number): string | undefined {
	if (band.y !== row) return `A band starts at row ${band.y}, expected ${row}`;
	if (band.width !== info.width) {
		return `A band is ${band.width} pixels wide, the image ${info.width}`;
	}
	if (!Number.isInteger(band.height) || band.height < 1 || row + band.height > info.height) {
		return `A band of ${band.height} rows at row ${row} leaves the ${info.height}-row image`;
	}
	if (band.data.length !== band.width * band.height * 4) {
		return `A band holds ${band.data.length} bytes, expected ${band.width * band.height * 4}`;
	}
	return undefined;
}

/** A stream's error as an `ImageError`, keeping one the codec raised as it is. */
function asImageError(info: ImageInfo, error: unknown): ImageError {
	if (error instanceof ImageError) return error;
	return new ImageError(info.format, "corrupt", "The band stream failed", { cause: error });
}
