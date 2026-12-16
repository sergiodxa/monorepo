/**
 * `/account/profile/edit` — the form that changes a subject's display name, username and
 * avatar, and the update it posts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ValidationError } from "@sdxc/validate";

import { redirect } from "@sdxc/http/response";
import { isFailure, unwrap } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { getContext } from "remix/middleware/async-context";
import { createController } from "remix/router";

import type { AppContext } from "~/app/initializers/router";
import type { SelectSubject } from "~/database/schema";

import subjectAccess from "~/app/http/middleware/access";
import requireSubject from "~/app/http/middleware/require-subject";
import { UpdateProfileSchema } from "~/app/http/validators/account";
import { accountChrome } from "~/app/http/view-models/account-chrome";
import AccountLayout from "~/resources/layouts/account";
import ProfileEditView from "~/resources/views/account/profile-edit";
import routes from "~/routes/web";

/** The three editable values, as they were submitted or as they are currently stored. */
interface ProfileValues {
	displayName: string;
	username: string;
	avatar: string;
}

function storedValues(subject: SelectSubject): ProfileValues {
	return {
		displayName: subject.display_name,
		username: subject.username,
		avatar: subject.avatar,
	};
}

/** What to say beside each refused field; a field with nothing wrong is absent. */
type ProfileErrors = Partial<Record<keyof ProfileValues, string>>;

/**
 * Says how to fix each field the validator refused, in the reader's language. One message
 * per field covers every way it can fail: a name is only ever missing, and an avatar
 * is only ever malformed.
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
	if (refused.has("avatar")) errors.avatar = ctx.intl.t("profile.edit.errors.avatar");
	return errors;
}

/**
 * Renders the edit form. Passing `errors` marks the whole form as refused, so a summary
 * above the fields points at the ones that say why.
 *
 * @param values - What the fields start with: the stored row, or what was just submitted and refused, so a rejected save keeps the typing.
 * @param errors - Why the submission was refused, or `null` on a first render.
 */
function editPage(
	ctx: AppContext,
	values: ProfileValues,
	errors: ProfileErrors | null = null,
): Response | Promise<Response> {
	return ctx.render(
		<AccountLayout
			assets={ctx.assets}
			{...accountChrome(ctx, {
				current: "profile",
				heading: ctx.intl.t("profile.edit.title"),
				documentTitle: ctx.intl.t("profile.edit.title"),
				description: ctx.intl.t("profile.edit.description"),
				parent: { label: ctx.intl.t("profile.title"), href: routes.account.profile.href() },
			})}
		>
			<ProfileEditView
				fields={{
					displayName: {
						label: ctx.intl.t("profile.edit.form.displayName.label"),
						placeholder: ctx.intl.t("profile.edit.form.displayName.placeholder"),
						value: values.displayName,
						error: errors?.displayName ?? null,
					},
					username: {
						label: ctx.intl.t("profile.edit.form.username.label"),
						placeholder: ctx.intl.t("profile.edit.form.username.placeholder"),
						value: values.username,
						error: errors?.username ?? null,
					},
					avatar: {
						label: ctx.intl.t("profile.edit.form.avatar.label"),
						placeholder: ctx.intl.t("profile.edit.form.avatar.placeholder"),
						description: ctx.intl.t("profile.edit.form.avatar.description"),
						value: values.avatar,
						error: errors?.avatar ?? null,
					},
				}}
				usernameCheck={{
					current: ctx.subject.username,
					href: routes.usernameAvailability.href(),
					available: ctx.intl.t("profile.usernameCheck.available"),
					taken: ctx.intl.t("profile.edit.errors.usernameTaken"),
				}}
				labels={{
					submit: ctx.intl.t("profile.edit.form.submit"),
					cancel: ctx.intl.t("profile.edit.form.cancel"),
				}}
				error={errors ? ctx.intl.t("profile.edit.errors.invalid") : null}
			/>
		</AccountLayout>,
		{ status: errors ? 400 : 200 },
	);
}

export default createController(routes.account.profileEdit, {
	middleware: [requireSubject, subjectAccess],
	actions: {
		/** GET /account/profile/edit — the form, pre-filled from the stored row. */
		index() {
			let ctx = getContext();
			return editPage(ctx, storedValues(ctx.subject));
		},

		/**
		 * POST /account/profile/edit — validates and saves the subject the guard resolved,
		 * so the update always lands on that person's own row. `username` is unique, so a
		 * failed save comes back on the form as a taken username, correctable in place.
		 */
		action: async (ctx) => {
			let subject = ctx.subject;

			let result = await validate(ctx.formData, UpdateProfileSchema);

			if (isFailure(result)) {
				ctx.log.note("profile.update_invalid");
				return editPage(
					ctx,
					{
						displayName: readField(ctx.formData, "displayName", subject.display_name),
						username: readField(ctx.formData, "username", subject.username),
						avatar: readField(ctx.formData, "avatar", subject.avatar),
					},
					fieldErrors(ctx, result.error.issues),
				);
			}

			try {
				unwrap(
					await ctx.models.subjects.update(subject.id, {
						display_name: result.data.displayName,
						username: result.data.username,
						avatar: result.data.avatar,
					}),
				);
			} catch (error) {
				ctx.log.note("profile.update_rejected", {
					error: error instanceof Error ? error.message : "Unknown error",
				});

				return editPage(ctx, result.data, {
					username: ctx.intl.t("profile.edit.errors.usernameTaken"),
				});
			}

			ctx.log.note("profile.updated");

			return redirect(routes.account.profile.href(), { status: redirect.Status.SeeOther });
		},
	},
});

/** One submitted string, falling back to the stored value when the field was absent. */
function readField(formData: FormData, name: string, fallback: string): string {
	let value = formData.get(name);
	return typeof value === "string" ? value : fallback;
}
