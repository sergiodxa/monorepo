/**
 * The profile form: filled in, without a picture or a chosen language and time zone, and given back
 * with what was typed when its names are refused.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { localeChoices, timeZoneGroups } from "~/app/services/regional-preferences";
import { STORY_CONTEXT, STORY_NOW, STORY_PICTURE } from "~/app/test/stories";
import ProfileEditView from "~/resources/views/account/profile-edit";

/** Reads the texts the controller reads. */
const { t } = STORY_CONTEXT.intl;

/** The form as it opens for an account with everything set. */
const FORM = {
	picture: {
		src: STORY_PICTURE,
		fallback: STORY_PICTURE,
		removable: true,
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
	},
	fields: {
		displayName: {
			label: t("profile.edit.form.displayName.label"),
			placeholder: t("profile.edit.form.displayName.placeholder"),
			description: t("profile.edit.form.displayName.description"),
			value: "Ada Lovelace",
			error: null,
		},
		username: {
			label: t("profile.edit.form.username.label"),
			placeholder: t("profile.edit.form.username.placeholder"),
			description: t("profile.edit.form.username.description"),
			value: "ada",
			error: null,
		},
	},
	choices: {
		locale: {
			label: t("profile.edit.form.locale.label"),
			description: t("profile.edit.form.locale.description"),
			placeholder: t("profile.edit.form.choose"),
			empty: t("profile.edit.form.noMatch"),
			options: localeChoices("en"),
			value: "en-GB",
			error: null,
		},
		timezone: {
			label: t("profile.edit.form.timezone.label"),
			description: t("profile.edit.form.timezone.description"),
			placeholder: t("profile.edit.form.choose"),
			empty: t("profile.edit.form.noMatch"),
			options: timeZoneGroups("en", STORY_NOW.getTime()),
			value: "Europe/London",
			error: null,
		},
	},
	usernameCheck: {
		current: "ada",
		href: "/usernames/availability",
		available: t("profile.usernameCheck.available"),
		taken: t("profile.edit.errors.usernameTaken"),
		invalid: t("profile.edit.errors.username"),
	},
	labels: { submit: t("profile.edit.form.submit"), cancel: t("profile.edit.form.cancel") },
};

export default {
	filled: () => <ProfileEditView {...FORM} />,
	nothingChosen: () => (
		<ProfileEditView
			{...FORM}
			picture={{ ...FORM.picture, removable: false }}
			choices={{
				locale: { ...FORM.choices.locale, value: "" },
				timezone: { ...FORM.choices.timezone, value: "" },
			}}
		/>
	),
	namesRefused: () => (
		<ProfileEditView
			{...FORM}
			picture={{ ...FORM.picture, error: t("picture.errors.again") }}
			fields={{
				displayName: {
					...FORM.fields.displayName,
					value: "",
					error: t("profile.edit.errors.displayName"),
				},
				username: {
					...FORM.fields.username,
					value: "ada lovelace!",
					error: t("profile.edit.errors.username"),
				},
			}}
		/>
	),
} satisfies Stories;
