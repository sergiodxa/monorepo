/**
 * Changing the picture on an account. While pictures are checked, a new one is shown to its owner
 * at once and to everyone else when a background job has cleared it, so nobody waits on a form
 * for the check and nobody sees a picture that failed it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Log } from "@sdxc/logger";
import type { MediaSafety } from "@sdxc/media-safety";
import type { Result } from "@sdxc/result";

import { toMs } from "@sdxc/duration";
import { failure, isFailure, success, wrap } from "@sdxc/result";

import type { SubmittedPicture } from "~/app/http/validators/picture";
import type { AuthModels } from "~/app/models";

import jobs from "~/app/jobs";
import {
	deleteAvatar,
	deleteWaitingAvatar,
	deleteWaitingAvatars,
	readWaitingAvatar,
	storeAvatar,
	storeWaitingAvatar,
} from "~/app/models/avatars";
import { forgetPicture } from "~/app/services/image-cache";
import { checkPicture } from "~/app/services/picture-check";
import { PictureRefusedError, preparePicture } from "~/app/services/picture-image";

/** How long a picture waits before the daily run takes its check as lost and asks for it again. */
const LOST_AFTER_MS = toMs("1 hour");

/** A change ready to be saved. */
export type PictureChange =
	| { type: "keep" }
	| { type: "remove" }
	| {
			type: "replace";
			picture: Uint8Array<ArrayBuffer>;
			/** The bytes as they arrived, since a picture encoded again is another file to a check. */
			file: Uint8Array<ArrayBuffer>;
	  };

/** The field a change of picture counts as in the audit log, none when it stays. */
export function changedPicture(change: PictureChange): string[] {
	return change.type === "keep" ? [] : ["picture"];
}

/** What saving or checking a picture needs. */
export interface PictureContext {
	models: AuthModels;
	log: Log;
	/** What pictures are checked with, or `null` while the check is off. */
	mediaSafety: MediaSafety | null;
}

/** How a check ended: everyone sees the picture, nobody does, or it was no longer waiting. */
export type PictureCheckOutcome = "released" | "refused" | "skipped";

/** Reads and encodes what a form sent, so a page can refuse it before saving anything else. */
export async function readPictureChange(
	submitted: SubmittedPicture,
): Promise<Result<PictureChange, PictureRefusedError>> {
	if (submitted.type === "oversized") return failure(new PictureRefusedError("size"));
	if (submitted.type !== "file") return success(submitted);

	let file = new Uint8Array(await submitted.file.arrayBuffer());
	let picture = await preparePicture(file);
	if (isFailure(picture)) return picture;
	return success({ type: "replace", picture: picture.data, file });
}

/**
 * Saves the change. A new picture is stored before its row names it, and a removed one leaves
 * the row first, so a row only ever names a picture that exists. With the check on, a new one
 * waits for it and everyone else keeps seeing the picture before it.
 */
export async function savePictureChange(
	ctx: PictureContext,
	subjectId: string,
	change: PictureChange,
): Promise<void> {
	let { subjects } = ctx.models;
	if (change.type === "keep") return await subjects.dismissRefusedAvatar(subjectId);

	if (change.type === "remove") {
		await subjects.setAvatar(subjectId, { uploadedAt: null });
		await Promise.all([deleteAvatar(subjectId), deleteWaitingAvatars(subjectId)]);
		return;
	}

	let uploadedAt = Date.now();
	if (ctx.mediaSafety === null) {
		await storeAvatar(subjectId, change.picture);
		await subjects.setAvatar(subjectId, { uploadedAt });
		await deleteWaitingAvatars(subjectId);
		return;
	}

	await storeWaitingAvatar(subjectId, uploadedAt, change);
	await subjects.holdAvatar(subjectId, uploadedAt);
	await deleteWaitingAvatars(subjectId, uploadedAt);
	await queuePictureCheck(ctx, subjectId, uploadedAt);
}

/**
 * Checks a waiting picture, then shows it to everyone or deletes it. One its owner replaced or
 * removed meanwhile is left alone, and a removed one never comes back.
 *
 * @param uploadedAt - Which upload to check, as its row names it.
 * @returns How it ended, or a failure when nobody could check it and it has to wait longer.
 */
export async function checkWaitingPicture(
	ctx: PictureContext,
	subjectId: string,
	uploadedAt: number,
): Promise<Result<PictureCheckOutcome, PictureRefusedError>> {
	let { subjects } = ctx.models;
	let subject = await subjects.find(subjectId);
	if (subject?.avatar_waiting_at !== uploadedAt) {
		await deleteWaitingAvatar(subjectId, uploadedAt);
		return success("skipped");
	}

	let waiting = await readWaitingAvatar(subjectId, uploadedAt);
	let checked = waiting
		? await checkPicture(ctx, waiting.file)
		: failure(new PictureRefusedError("damaged"));
	if (isFailure(checked) && checked.error.problem === "unchecked") return checked;

	if (isFailure(checked) || !waiting) {
		await subjects.refuseAvatar(subjectId, uploadedAt);
		await deleteWaitingAvatar(subjectId, uploadedAt);
		return success("refused");
	}

	await storeAvatar(subjectId, waiting.picture);
	let released = await subjects.releaseAvatar(subjectId, uploadedAt);
	await deleteWaitingAvatar(subjectId, uploadedAt);
	if (!released) {
		let current = await subjects.find(subjectId);
		if (!current || current.avatar_uploaded_at === null) await deleteAvatar(subjectId);
	}
	await forgetPicture(subjectId);
	return success(released ? "released" : "skipped");
}

/** Asks again for every check that got lost, such as after an outage longer than its retries. */
export async function queueLostPictureChecks(ctx: PictureContext, now: number): Promise<number> {
	let lost = await ctx.models.subjects.withAvatarWaitingSince(now - LOST_AFTER_MS);
	for (let { id, avatar_waiting_at } of lost) {
		if (avatar_waiting_at !== null) await queuePictureCheck(ctx, id, avatar_waiting_at);
	}
	return lost.length;
}

/** Queues a check. One the queue refuses is logged and waits for the daily run. */
async function queuePictureCheck(
	ctx: { log: Log },
	subjectId: string,
	uploadedAt: number,
): Promise<void> {
	let queued = await wrap(async () => {
		let { dispatcher } = await import("~/app/initializers/dispatcher");
		await dispatcher.enqueue(jobs.avatars.check, { subjectId, uploadedAt });
	});
	if (isFailure(queued)) {
		ctx.log.warn("picture.check_not_queued", {
			subject_id: subjectId,
			error: queued.error.message,
		});
	}
}
