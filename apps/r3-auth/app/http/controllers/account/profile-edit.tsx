/**
 * `/account/profile/edit` — the form that changes a subject's display name, username and
 * picture, and the update it posts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ValidationError } from "@sdxc/validate";

import { redirect } from "@sdxc/http/response";
import { addressKey } from "@sdxc/rate-limit";
import { isFailure, unwrap } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { getContext } from "remix/middleware/async-context";
import { createController } from "remix/router";

import type { PictureRefusal } from "~/app/http/view-models/picture-field";
import type { AppContext } from "~/app/initializers/router";
import type { PictureProblem } from "~/app/services/picture-image";
import type { SelectSubject } from "~/database/schema";

import subjectAccess from "~/app/http/middleware/access";
import requireSubject from "~/app/http/middleware/require-subject";
import { updateProfileSchema } from "~/app/http/validators/account";
import { submittedPicture } from "~/app/http/validators/picture";
import { accountChrome } from "~/app/http/view-models/account-chrome";
import { pictureField, refusedPicture, unsavedPicture } from "~/app/http/view-models/picture-field";
import { typedValue } from "~/app/http/view-models/typed-value";
import { changedFields } from "~/app/services/changed-fields";
import { forgetPicture } from "~/app/services/image-cache";
import {
	changedPicture,
	readPictureChange,
	savePictureChange,
} from "~/app/services/profile-picture";
import { spendRateLimit } from "~/app/services/rate-limit";
import {
	guessPreferences,
	localeChoices,
	timeZoneGroups,
} from "~/app/services/regional-preferences";
import AccountLayout from "~/resources/layouts/account";
import ProfileEditView from "~/resources/views/account/profile-edit";
import routes from "~/routes/web";

/** The fields, as they were submitted or as they are currently stored. */
interface ProfileValues {
	displayName: string;
	username: string;
	/** Blank when there is neither a choice nor a guess. */
	locale: string;
	timezone: string;
}

/**
 * What the form starts with. A language or time zone nobody chose is suggested from the request,
 * and stored only when the person saves the form.
 */
function storedValues(subject: SelectSubject, request: Request): ProfileValues {
	let guess = guessPreferences(request);
	return {
		displayName: subject.display_name,
		username: subject.username,
		locale: subject.locale ?? guess.locale ?? "",
		timezone: subject.timezone ?? guess.timezone ?? "",
	};
}

/** What to say beside each refused field; a field with nothing wrong is absent. */
type ProfileErrors = Partial<Record<keyof ProfileValues, string>>;

/**
 * Says how to fix each field the validator refused, in the reader's language. One message
 * per field covers the one way it can fail: a name is missing, or a choice is not on its list.
 */
function fieldErrors(ctx: AppContext, issues: ValidationError["issues"]): ProfileErrors {
	let refused = new Set(
		issues.map((issue) => {
			let first = issue.path?.[0];
			return typeof first === "object" ? first.key : first;
		}),
	);

	let errors: ProfileErrors = {};
	if (refused.has("displayName")) {
		errors.displayName = ctx.intl.t("profile.edit.errors.displayName");
	}
	if (refused.has("username")) errors.username = ctx.intl.t("profile.edit.errors.username");
	if (refused.has("locale")) errors.locale = ctx.intl.t("profile.edit.errors.locale");
	if (refused.has("timezone")) errors.timezone = ctx.intl.t("profile.edit.errors.timezone");
	return errors;
}

/** Why a submission was refused: what each name needs, and what happened to the picture. */
interface Refusal {
	errors: ProfileErrors;
	picture: PictureRefusal;
}

/**
 * Renders the edit form. Passing `refusal` answers as one, with each field saying what is
 * wrong with it and the first of them focused.
 *
 * @param values - What the fields start with: the stored row, or what was just submitted and refused, so a rejected save keeps the typing.
 * @param refusal - Why the submission was refused, or `null` on a first render.
 */
async function editPage(
	ctx: AppContext,
	values: ProfileValues,
	refusal: Refusal | null = null,
): Promise<Response> {
	let errors = refusal?.errors ?? {};

	return await ctx.render(
		<AccountLayout
			assets={ctx.assets}
			{...await accountChrome(ctx, {
				current: "profile",
				heading: ctx.intl.t("profile.edit.title"),
				documentTitle: ctx.intl.t("profile.edit.title"),
				description: ctx.intl.t("profile.edit.description"),
				parent: { label: ctx.intl.t("profile.title"), href: routes.account.profile.href() },
			})}
		>
			<ProfileEditView
				picture={await pictureField(ctx, ctx.subject, refusal?.picture)}
				fields={{
					displayName: {
						label: ctx.intl.t("profile.edit.form.displayName.label"),
						placeholder: ctx.intl.t("profile.edit.form.displayName.placeholder"),
						description: ctx.intl.t("profile.edit.form.displayName.description"),
						value: values.displayName,
						error: errors.displayName ?? null,
					},
					username: {
						label: ctx.intl.t("profile.edit.form.username.label"),
						placeholder: ctx.intl.t("profile.edit.form.username.placeholder"),
						description: ctx.intl.t("profile.edit.form.username.description"),
						value: values.username,
						error: errors.username ?? null,
					},
				}}
				choices={{
					locale: {
						label: ctx.intl.t("profile.edit.form.locale.label"),
						description: ctx.intl.t("profile.edit.form.locale.description"),
						placeholder: ctx.intl.t("profile.edit.form.choose"),
						empty: ctx.intl.t("profile.edit.form.noMatch"),
						options: localeChoices(ctx.locale),
						value: values.locale,
						error: errors.locale ?? null,
					},
					timezone: {
						label: ctx.intl.t("profile.edit.form.timezone.label"),
						description: ctx.intl.t("profile.edit.form.timezone.description"),
						placeholder: ctx.intl.t("profile.edit.form.choose"),
						empty: ctx.intl.t("profile.edit.form.noMatch"),
						options: timeZoneGroups(ctx.locale, Date.now()),
						value: values.timezone,
						error: errors.timezone ?? null,
					},
				}}
				usernameCheck={{
					current: ctx.subject.username,
					href: routes.usernameAvailability.href(),
					available: ctx.intl.t("profile.usernameCheck.available"),
					taken: ctx.intl.t("profile.edit.errors.usernameTaken"),
					invalid: ctx.intl.t("profile.edit.errors.username"),
				}}
				labels={{
					submit: ctx.intl.t("profile.edit.form.submit"),
					cancel: ctx.intl.t("profile.edit.form.cancel"),
				}}
			/>
		</AccountLayout>,
		{ status: refusal ? 400 : 200 },
	);
}

export default createController(routes.account.profileEdit, {
	middleware: [requireSubject, subjectAccess],
	actions: {
		/** GET /account/profile/edit — the form, pre-filled from the stored row. */
		index() {
			let ctx = getContext();
			return editPage(ctx, storedValues(ctx.subject, ctx.request));
		},

		/**
		 * POST /account/profile/edit — validates and saves the subject the guard resolved,
		 * so the update always lands on that person's own row. `username` is unique, so a
		 * failed save comes back on the form as a taken username, correctable in place.
		 */
		action: async (ctx) => {
			let subject = ctx.subject;

			let stored = storedValues(subject, ctx.request);
			let typed = {
				displayName: typedValue(ctx.formData, "displayName", subject.display_name),
				username: typedValue(ctx.formData, "username", subject.username),
				locale: typedValue(ctx.formData, "locale", stored.locale),
				timezone: typedValue(ctx.formData, "timezone", stored.timezone),
			};

			/** Answers with the form as it was typed and what is wrong with the picture. */
			let refusePicture = (problem: PictureProblem) => {
				ctx.log.note("profile.picture_refused", { problem });
				return editPage(ctx, typed, { errors: {}, picture: refusedPicture(ctx, problem) });
			};

			let picture = submittedPicture(ctx.formData);
			if (picture.type === "oversized") return refusePicture("size");

			let result = await validate(ctx.formData, updateProfileSchema(subject.username));

			if (isFailure(result)) {
				ctx.log.note("profile.update_invalid");
				let errors = fieldErrors(ctx, result.error.issues);
				return editPage(ctx, typed, { errors, picture: unsavedPicture(ctx) });
			}

			if (picture.type === "file") {
				let limited = await spendRateLimit(ctx.limiters.login, addressKey(ctx.ip));
				if (limited) return limited;
			}

			let change = await readPictureChange(picture);
			if (isFailure(change)) return refusePicture(change.error.problem);

			/** Asks for another username, with the rest of the form as it was typed. */
			let refuseUsername = () =>
				editPage(ctx, typed, {
					errors: { username: ctx.intl.t("profile.edit.errors.usernameTaken") },
					picture: unsavedPicture(ctx),
				});

			if (await ctx.models.subjects.usernameTaken(result.data.username, subject.id)) {
				ctx.log.note("profile.username_taken");
				return refuseUsername();
			}

			let changes = {
				display_name: result.data.displayName,
				username: result.data.username,
				locale: result.data.locale ?? subject.locale,
				timezone: result.data.timezone ?? subject.timezone,
			};
			try {
				unwrap(await ctx.models.subjects.update(subject.id, changes));
			} catch (error) {
				ctx.log.note("profile.update_rejected", {
					error: error instanceof Error ? error.message : "Unknown error",
				});

				return refuseUsername();
			}

			await savePictureChange(ctx, subject.id, change.data);
			await forgetPicture(subject.id);

			ctx.log.note("profile.updated");
			let fields = [...changedFields(subject, changes), ...changedPicture(change.data)];
			if (fields.length > 0) {
				ctx.audit.person("profile.updated", subject.id, { details: { fields } });
			}

			return redirect(routes.account.profile.href(), { status: redirect.Status.SeeOther });
		},
	},
});
