/**
 * Reads the two forms that can carry a picture, which are larger than any other this server
 * takes. A picture over the limit still reaches its page, so the person is told why beside the
 * field and keeps what they typed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Middleware } from "remix/router";

import {
	MaxFileSizeExceededError,
	MaxTotalSizeExceededError,
	parseFormData,
} from "remix/form-data-parser";

import { OVERSIZED_PICTURE, PICTURE_FIELD } from "~/app/http/validators/picture";
import routes from "~/routes/web";

/**
 * Past this a file stops being read, and the rest of its form is lost with it. It is well over
 * what is accepted, so a photo sent without script still gets its form back.
 */
const READ_LIMIT = 20 * 1024 * 1024;

/** Room for the other fields and the form's own framing. */
const FIELDS_LIMIT = 64 * 1024;

const PICTURE_FORM_PATHS = [
	routes.onboarding.action.href(),
	routes.account.profileEdit.action.href(),
];

/** Reads the form, answering one that only says "oversized" when its file was cut off. */
async function readForm(request: Request): Promise<FormData> {
	try {
		return await parseFormData(request, {
			maxFiles: 1,
			maxFileSize: READ_LIMIT,
			maxTotalSize: READ_LIMIT + FIELDS_LIMIT,
		});
	} catch (error) {
		let tooLarge =
			error instanceof MaxFileSizeExceededError || error instanceof MaxTotalSizeExceededError;
		if (!tooLarge) throw error;

		let cut = new FormData();
		cut.set(PICTURE_FIELD, OVERSIZED_PICTURE);
		return cut;
	}
}

/**
 * Publishes the parsed form of a picture page before `formData()` runs, which then keeps it.
 * Every other request, and a plain form posted to the same pages, is left to that one.
 */
export function pictureForms(): Middleware {
	return async (ctx, next) => {
		let isPictureForm =
			ctx.method === "POST" &&
			PICTURE_FORM_PATHS.includes(ctx.url.pathname) &&
			ctx.headers.get("Content-Type")?.toLowerCase().startsWith("multipart/form-data");

		if (isPictureForm) ctx.set(FormData, await readForm(ctx.request), { property: "formData" });
		return await next();
	};
}
