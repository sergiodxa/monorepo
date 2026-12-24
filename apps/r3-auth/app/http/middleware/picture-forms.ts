/**
 * Reads the forms that can carry a picture or a logo, which are larger than any other this
 * server takes. A file over the limit still reaches its page, so the person is told why beside the
 * field and keeps what they typed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Middleware, RequestContext } from "remix/router";

import {
	MaxFileSizeExceededError,
	MaxTotalSizeExceededError,
	parseFormData,
} from "remix/form-data-parser";
import { createMatcher } from "remix/route-pattern/match";

import { LOGO_FIELD, OVERSIZED_PICTURE, PICTURE_FIELD } from "~/app/http/validators/picture";
import routes from "~/routes/web";

/**
 * Past this a file stops being read, and the rest of its form is lost with it. It is well over
 * what is accepted, so a photo sent without script still gets its form back.
 */
const READ_LIMIT = 20 * 1024 * 1024;

/** Room for the other fields and the form's own framing. */
const FIELDS_LIMIT = 64 * 1024;

/** The forms that carry a file, with the name its input posts under. */
const PICTURE_FORMS = [
	{ page: createMatcher(routes.onboarding.action.pattern), field: PICTURE_FIELD },
	{ page: createMatcher(routes.account.profileEdit.action.pattern), field: PICTURE_FIELD },
	{ page: createMatcher(routes.admin.clientNew.action.pattern), field: LOGO_FIELD },
	{ page: createMatcher(routes.admin.clientEdit.action.pattern), field: LOGO_FIELD },
];

/** Reads the form, answering one that only says "oversized" in `field` when its file was cut off. */
async function readForm(request: Request, field: string): Promise<FormData> {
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
		cut.set(field, OVERSIZED_PICTURE);
		return cut;
	}
}

/** The picture form a request submits, or nothing when it submits any other or carries no file. */
function pictureFormOf(ctx: RequestContext) {
	let isMultipart =
		ctx.method === "POST" &&
		ctx.headers.get("Content-Type")?.toLowerCase().startsWith("multipart/form-data");
	return isMultipart ? PICTURE_FORMS.find(({ page }) => page.match(ctx.url)) : undefined;
}

/**
 * Whether {@link pictureForms} reads this request. It stops at a size of its own and gives the
 * person their form back, so any other limit leaves these to it.
 */
export function isPictureForm(ctx: RequestContext): boolean {
	return pictureFormOf(ctx) !== undefined;
}

/**
 * Publishes the parsed form of a picture page before `formData()` runs, which then keeps it.
 * Every other request, and a plain form posted to the same pages, is left to that one.
 */
export function pictureForms(): Middleware {
	return async (ctx, next) => {
		let form = pictureFormOf(ctx);

		if (form) {
			ctx.set(FormData, await readForm(ctx.request, form.field), { property: "formData" });
		}
		return await next();
	};
}
