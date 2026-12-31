/**
 * A person's picture and what changes it: the drawn one, their own, one about to be removed, a refused
 * file, and the short form's centered layout. A device with a camera gets its button on the picture.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import type { PictureFieldProps } from "~/resources/components/picture-field";

import { STORY_CONTEXT, STORY_PICTURE } from "~/app/test/stories";
import PictureField from "~/resources/components/picture-field";

/** The app's own words. */
const { t } = STORY_CONTEXT.intl;

/** The picture drawn for somebody without one. */
const DRAWN = `data:image/svg+xml,${encodeURIComponent(
	'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><path fill="#ff9a6c" d="M0 0h1v1H0z"/></svg>',
)}`;

/** The control in the profile form, for a person without a picture. */
const FIELD: PictureFieldProps = {
	layout: "field",
	src: DRAWN,
	fallback: DRAWN,
	removable: false,
	removing: false,
	labels: {
		caption: t("picture.label"),
		hint: t("picture.hint"),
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
	error: null,
	focusOnLoad: false,
};

export default {
	drawn: () => <PictureField {...FIELD} />,
	own: () => <PictureField {...FIELD} src={STORY_PICTURE} removable />,
	removing: () => <PictureField {...FIELD} src={STORY_PICTURE} removable removing />,
	refused: () => (
		<PictureField
			{...FIELD}
			src={STORY_PICTURE}
			removable
			error={t("picture.errors.size")}
			focusOnLoad
		/>
	),
	centered: () => <PictureField {...FIELD} layout="centered" />,
} satisfies Stories;
