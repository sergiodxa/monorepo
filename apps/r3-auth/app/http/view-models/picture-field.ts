/**
 * What the picture control shows for an account, shared by the two forms that carry it: the
 * picture there is, whether it can be removed, and why the last one was refused.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppContext } from "~/app/initializers/router";
import type { PictureProblem } from "~/app/services/picture-image";
import type { SelectSubject } from "~/database/schema";
import type { PictureFieldProps } from "~/resources/components/picture-field";

import { PICTURE_FIELD, REMOVE_PICTURE_FIELD } from "~/app/http/validators/picture";
import { defaultPictureSrc } from "~/app/services/default-picture";
import { hasPicture, ownPictureSrc } from "~/app/services/picture-url";

/** What a refused form says about its picture. */
export interface PictureRefusal {
	/** Whether "Remove" was checked. */
	removing: boolean;
	/** What to fix, or `null` when the picture was fine. */
	error: string | null;
	/** Whether the picture is why the form was refused, so the person lands on it. */
	focusOnLoad: boolean;
}

/** The picture's side of a form refused for what is wrong with the file. */
export function refusedPicture(ctx: AppContext, problem: PictureProblem): PictureRefusal {
	return { removing: false, error: ctx.intl.t(`picture.errors.${problem}`), focusOnLoad: true };
}

/**
 * The picture's side of a form refused for another field. A browser never fills a file input
 * again, so a person who had chosen a picture is asked for it once more.
 */
export function unsavedPicture(ctx: AppContext): PictureRefusal {
	let file = ctx.formData.get(PICTURE_FIELD);
	let chosen = file instanceof File && file.size > 0;
	return {
		removing: !chosen && ctx.formData.has(REMOVE_PICTURE_FIELD),
		error: chosen ? ctx.intl.t("picture.errors.again") : null,
		focusOnLoad: false,
	};
}

/** Builds the control's props for an account, whichever way a page lays it out. */
export async function pictureField(
	ctx: AppContext,
	subject: SelectSubject,
	refusal: PictureRefusal = {
		removing: false,
		error: subject.avatar_refused_at === null ? null : ctx.intl.t("picture.errors.matched"),
		focusOnLoad: false,
	},
): Promise<Omit<PictureFieldProps, "layout">> {
	let t = ctx.intl.t;
	return {
		src: ownPictureSrc(subject),
		fallback: await defaultPictureSrc(subject),
		removable: hasPicture(subject),
		removing: refusal.removing,
		labels: {
			caption: t("picture.label"),
			hint: t(subject.avatar_waiting_at === null ? "picture.hint" : "picture.waiting.description"),
			add: t("picture.add"),
			change: t("picture.change"),
			remove: t("picture.remove"),
			keep: t("picture.keep"),
			camera: {
				title: t("picture.camera.title"),
				stages: {
					starting: t("picture.camera.starting"),
					live: t("picture.camera.live"),
					taken: t("picture.camera.taken"),
					blocked: t("picture.camera.blocked"),
					unavailable: t("picture.camera.unavailable"),
				},
				take: t("picture.camera.take"),
				use: t("picture.camera.use"),
				retake: t("picture.camera.retake"),
				tryAgain: t("picture.camera.tryAgain"),
				cancel: t("picture.camera.cancel"),
			},
			problems: { type: t("picture.errors.type"), damaged: t("picture.errors.damaged") },
		},
		error: refusal.error,
		focusOnLoad: refusal.focusOnLoad,
	};
}
