/**
 * Asks whether a picture is known child abuse material before it is stored. It decides what each
 * answer means here: a match and a check nobody could make both refuse the picture, and the log
 * keeps a match's digest, never the picture.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Log } from "@sdxc/logger";
import type { MediaSafety } from "@sdxc/media-safety";
import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import { PictureRefusedError, pictureType } from "~/app/services/picture-image";

/** What a check needs: the service, `null` while it is off, and where to record a match. */
export interface PictureCheckContext {
	mediaSafety: MediaSafety | null;
	log: Log;
}

/**
 * Checks a picture as it was sent. Call it once the file is known to be one, and before
 * anything is stored.
 *
 * @param file - The bytes as they arrived, since a picture encoded again is another file.
 * @returns A refusal when it matches, cannot be read by the service, or went unchecked.
 */
export async function checkPicture(
	ctx: PictureCheckContext,
	file: Uint8Array,
): Promise<Result<null, PictureRefusedError>> {
	if (ctx.mediaSafety === null) return success(null);

	let picture = new Blob([new Uint8Array(file)], { type: pictureType(file) });
	let scan = await ctx.mediaSafety.scan(picture);
	if (isFailure(scan)) {
		let { code, message } = scan.error;
		ctx.log.warn("picture.unchecked", { reason: code, error: message });
		let problem = code === "invalid_media" ? ("damaged" as const) : ("unchecked" as const);
		return failure(new PictureRefusedError(problem, { cause: scan.error }));
	}

	let { match, sha256 } = scan.data;
	if (match === null) return success(null);

	ctx.log.warn("picture.matched", {
		provider: ctx.mediaSafety.name,
		category: match.providerCategory,
		kind: match.kind,
		sha256,
	});
	return failure(new PictureRefusedError("matched"));
}
