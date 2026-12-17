/**
 * Brings the picture GitHub gave a new account into this server's own bucket, off the request
 * that created it. The account keeps GitHub's address until the copy is stored, so a failed
 * import costs nothing, and whatever the person chooses meanwhile wins.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Log } from "@sdxc/logger";
import type { MediaSafety } from "@sdxc/media-safety";
import type { Result } from "@sdxc/result";

import { follow, readBytes, release } from "@sdxc/outbound";
import { failure, isFailure, success, wrap } from "@sdxc/result";

import type { AuthModels } from "~/app/models";

import jobs from "~/app/jobs";
import { deleteAvatarVersion, storeFirstAvatar } from "~/app/models/avatars";
import { forgetPicture } from "~/app/services/image-cache";
import { checkPicture } from "~/app/services/picture-check";
import { preparePicture } from "~/app/services/picture-image";
import { PICTURE_MAX_BYTES, PICTURE_TYPES } from "~/config/pictures";

/** The one host pictures are downloaded from. */
const GITHUB_AVATARS_HOST = "avatars.githubusercontent.com";

/** Covers the request and its body. */
const DOWNLOAD_TIMEOUT = "10 seconds";

/** How an import ended: stored, not needed, or given up on. */
export type AvatarImportOutcome = "imported" | "skipped" | "failed";

/** A download that did not produce a file, and whether another try might. */
class AvatarDownloadError extends Error {
	readonly retryable: boolean;

	constructor(message: string, options: { retryable: boolean; cause?: unknown }) {
		super(message, { cause: options.cause });
		this.name = "AvatarDownloadError";
		this.retryable = options.retryable;
	}
}

/** Whether an address is a GitHub picture served over HTTPS. */
function isGitHubAvatar(address: string): boolean {
	let url = URL.parse(address);
	return url?.protocol === "https:" && url.host === GITHUB_AVATARS_HOST;
}

/** Downloads the file, refusing any redirect so the address checked is the one answering. */
async function download(address: string): Promise<Result<Uint8Array, AvatarDownloadError>> {
	let followed = await follow(address, {
		headers: { Accept: PICTURE_TYPES.join(", "), "User-Agent": "auth.sergiodxa.com" },
		timeout: DOWNLOAD_TIMEOUT,
		maxRedirects: 0,
	});
	if (isFailure(followed)) {
		let { message, retryable } = followed.error;
		return failure(new AvatarDownloadError(message, { retryable, cause: followed.error }));
	}

	let { response } = followed.data;
	if (!response.ok) {
		release(response.body);
		let retryable = response.status >= 500 || response.status === 429;
		return failure(new AvatarDownloadError(`GitHub answered ${response.status}`, { retryable }));
	}

	let body = await readBytes(response, { maxBytes: PICTURE_MAX_BYTES });
	if (isFailure(body)) {
		let { message, retryable } = body.error;
		return failure(new AvatarDownloadError(message, { retryable, cause: body.error }));
	}
	return success(body.data.data);
}

/**
 * Copies an account's GitHub picture here. The bucket takes it only while the account has none,
 * and the row only while it still names the address downloaded, so a picture the person chose or
 * removed meanwhile stands; a copy the row refused is deleted again.
 *
 * @returns How it ended, or a failure worth another try.
 */
export async function importAvatar(
	ctx: { models: AuthModels; log: Log; mediaSafety: MediaSafety | null },
	subjectId: string,
): Promise<Result<AvatarImportOutcome, Error>> {
	let subject = await ctx.models.subjects.find(subjectId);
	if (!subject || subject.avatar_uploaded_at !== null) return success("skipped");
	if (!isGitHubAvatar(subject.avatar)) return success("skipped");

	let file = await download(subject.avatar);
	if (isFailure(file)) {
		ctx.log.warn("avatar.import.download_failed", { error: file.error.message });
		return file.error.retryable ? file : success("failed");
	}

	let picture = await preparePicture(file.data);
	if (isFailure(picture)) {
		ctx.log.warn("avatar.import.picture_refused", { problem: picture.error.problem });
		return success("failed");
	}

	let checked = await checkPicture(ctx, file.data);
	if (isFailure(checked)) {
		return checked.error.problem === "unchecked" ? checked : success("failed");
	}

	let version = await storeFirstAvatar(subjectId, picture.data);
	if (version === null) return success("skipped");

	let adopted = await ctx.models.subjects.adoptAvatar(subjectId, subject.avatar, Date.now());
	if (adopted) {
		await forgetPicture(subjectId);
		return success("imported");
	}

	await deleteAvatarVersion(subjectId, version);
	return success("skipped");
}

/**
 * Asks for a new account's GitHub picture to be copied here in the background. It always
 * resolves: a queue that refuses is logged, and the account keeps GitHub's address.
 *
 * @example await queueAvatarImport(ctx, subject.id);
 */
export async function queueAvatarImport(ctx: { log: Log }, subjectId: string): Promise<void> {
	let queued = await wrap(async () => {
		let { dispatcher } = await import("~/app/initializers/dispatcher");
		await dispatcher.enqueue(jobs.avatars.import, { subjectId });
	});
	if (isFailure(queued)) {
		ctx.log.warn("avatar.import.not_queued", {
			subject_id: subjectId,
			error: queued.error.message,
		});
	}
}
