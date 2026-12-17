/**
 * Changing the picture on an account: what a form asked for, checked and encoded before
 * anything is written, then stored with the row that says so.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { SubmittedPicture } from "~/app/http/validators/picture";
import type { AuthModels } from "~/app/models";
import type { PictureCheckContext } from "~/app/services/picture-check";

import { deleteAvatar, storeAvatar } from "~/app/models/avatars";
import { checkPicture } from "~/app/services/picture-check";
import { PictureRefusedError, preparePicture } from "~/app/services/picture-image";

/** A change ready to be saved. */
export type PictureChange =
	| { type: "keep" }
	| { type: "remove" }
	| { type: "replace"; picture: Uint8Array<ArrayBuffer> };

/** Checks and encodes what a form sent, so a page can refuse it before saving anything else. */
export async function readPictureChange(
	ctx: PictureCheckContext,
	submitted: SubmittedPicture,
): Promise<Result<PictureChange, PictureRefusedError>> {
	if (submitted.type === "oversized") return failure(new PictureRefusedError("size"));
	if (submitted.type !== "file") return success(submitted);

	let file = new Uint8Array(await submitted.file.arrayBuffer());
	let picture = await preparePicture(file);
	if (isFailure(picture)) return picture;
	let checked = await checkPicture(ctx, file);
	if (isFailure(checked)) return checked;
	return success({ type: "replace", picture: picture.data });
}

/**
 * Saves the change. A new picture is stored before its row names it, and a removed one leaves
 * the row first, so a row only ever names a picture that exists. Either way the address of a
 * picture hosted elsewhere is forgotten.
 */
export async function savePictureChange(
	models: AuthModels,
	subjectId: string,
	change: PictureChange,
): Promise<void> {
	if (change.type === "keep") return;

	if (change.type === "remove") {
		await models.subjects.setAvatar(subjectId, { uploadedAt: null });
		await deleteAvatar(subjectId);
		return;
	}

	await storeAvatar(subjectId, change.picture);
	await models.subjects.setAvatar(subjectId, { uploadedAt: Date.now() });
}
