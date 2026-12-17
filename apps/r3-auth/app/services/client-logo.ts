/**
 * The steps a client's logo goes through when its form is saved. A client's logo is either a
 * file hosted here or an address elsewhere, and this decides which one a submission leaves it
 * with, so the two can never both be set.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { SubmittedPicture } from "~/app/http/validators/picture";
import type { PictureCheckContext } from "~/app/services/picture-check";
import type { SelectClient } from "~/database/schema";

import { checkPicture } from "~/app/services/picture-check";
import { PictureRefusedError, prepareLogo } from "~/app/services/picture-image";

/** The logo columns a save writes. */
export type LogoColumns = Pick<SelectClient, "logo_url" | "logo_uploaded_at">;

/** What a save leaves a client with: the columns to write, and the file to store first if any. */
export interface LogoChange {
	columns: LogoColumns;
	upload: Uint8Array<ArrayBuffer> | null;
}

/** A client before it has any logo. */
export const NO_LOGO: LogoColumns = { logo_url: null, logo_uploaded_at: null };

/**
 * Checks and encodes what a form sent. An upload wins over the address field; "Remove" clears
 * both, unless a new address was typed with it; a blank address leaves a hosted logo alone.
 *
 * @param typedUrl - The address field as posted, which still holds the current one if untouched.
 * @param current - The client's logo before this save.
 */
export async function readLogoChange(
	ctx: PictureCheckContext,
	submitted: SubmittedPicture,
	typedUrl: string | null,
	current: LogoColumns = NO_LOGO,
): Promise<Result<LogoChange, PictureRefusedError>> {
	if (submitted.type === "oversized") return failure(new PictureRefusedError("size"));

	if (submitted.type === "file") {
		let file = new Uint8Array(await submitted.file.arrayBuffer());
		let upload = await prepareLogo(file);
		if (isFailure(upload)) return upload;
		let checked = await checkPicture(ctx, file);
		if (isFailure(checked)) return checked;
		return success({
			columns: { logo_url: null, logo_uploaded_at: Date.now() },
			upload: upload.data,
		});
	}

	let removed = submitted.type === "remove" && typedUrl === current.logo_url;
	if (typedUrl !== null && !removed) {
		return success({ columns: { logo_url: typedUrl, logo_uploaded_at: null }, upload: null });
	}
	if (submitted.type === "remove") return success({ columns: NO_LOGO, upload: null });
	return success({
		columns: { logo_url: null, logo_uploaded_at: current.logo_uploaded_at },
		upload: null,
	});
}
