/**
 * GET/POST /admin/subjects/:subjectId/edit — updates an account's profile, its role, and
 * whether its address counts as verified.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Form } from "@sdxc/ui";
import type { ValidationError } from "@sdxc/validate";

import { redirect } from "@sdxc/http/response";
import { isFailure, unwrap } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createController } from "remix/router";

import type { AppContext } from "~/app/initializers/router";

import defaultHandler from "~/app/http/controllers/default-handler";
import subjectAccess, { requireAdminArea } from "~/app/http/middleware/access";
import requireSecondStep from "~/app/http/middleware/require-second-step";
import requireSubject from "~/app/http/middleware/require-subject";
import { UpdateSubjectSchema } from "~/app/http/validators/admin";
import { toChrome, toSubjectDetail } from "~/app/http/view-models/admin";
import { explainIssues, isTaken } from "~/app/http/view-models/form-issues";
import { submittedText } from "~/app/http/view-models/submitted";
import { deleteAvatar } from "~/app/models/avatars";
import { forgetPicture } from "~/app/services/image-cache";
import SubjectEditView from "~/resources/views/admin/subject-edit";
import routes from "~/routes/web";

/** The page's chrome, shared by the form and a failed submission. */
function chrome(ctx: AppContext, displayName: string, subjectId: string) {
	return toChrome(ctx, {
		documentTitle: ctx.intl.t("admin.subjects.edit.documentTitle", { name: displayName }),
		heading: ctx.intl.t("admin.subjects.edit.title"),
		section: "subjects",
		parents: [
			{ label: ctx.intl.t("admin.subjects.title"), href: routes.admin.subjects.href() },
			{ label: displayName, href: routes.admin.subject.index.href({ subjectId }) },
		],
	});
}

/** Every string the edit page renders, resolved once per request. */
function labels(ctx: AppContext) {
	return {
		sections: {
			profile: ctx.intl.t("admin.subjects.sections.profile"),
			access: ctx.intl.t("admin.subjects.sections.access"),
		},
		fields: {
			displayName: {
				label: ctx.intl.t("admin.subjects.form.displayName.label"),
				placeholder: ctx.intl.t("admin.subjects.form.displayName.placeholder"),
				help: ctx.intl.t("admin.subjects.form.displayName.help"),
			},
			username: {
				label: ctx.intl.t("admin.subjects.form.username.label"),
				placeholder: ctx.intl.t("admin.subjects.form.username.placeholder"),
				help: ctx.intl.t("admin.subjects.form.username.help"),
			},
			avatar: {
				label: ctx.intl.t("admin.subjects.form.avatar.label"),
				placeholder: ctx.intl.t("admin.subjects.form.avatar.placeholder"),
				help: ctx.intl.t("admin.subjects.form.avatar.help"),
			},
		},
		email: {
			label: ctx.intl.t("admin.subjects.form.email.label"),
			help: ctx.intl.t("admin.subjects.form.email.help"),
		},
		role: {
			label: ctx.intl.t("admin.subjects.form.role.label"),
			help: ctx.intl.t("admin.subjects.form.role.help"),
		},
		roles: {
			user: ctx.intl.t("admin.subjects.roles.user"),
			admin: ctx.intl.t("admin.subjects.roles.admin"),
		},
		emailVerified: ctx.intl.t("admin.subjects.form.emailVerified.label"),
		form: {
			submit: ctx.intl.t("admin.subjects.form.submit"),
			cancel: ctx.intl.t("admin.subjects.form.cancel"),
			invalid: ctx.intl.t("admin.subjects.form.invalid"),
		},
	};
}

/** Fields a refused edit gives back as typed. */
const TEXT_FIELDS = ["displayName", "username", "avatar", "role"] as const;

/** Words a refused submission for the fields it names. */
function explain(ctx: AppContext, issues: ValidationError["issues"]) {
	return explainIssues(
		issues,
		{
			displayName: ctx.intl.t("admin.subjects.form.errors.displayName"),
			username: ctx.intl.t("admin.subjects.form.errors.username"),
			avatar: ctx.intl.t("admin.subjects.form.errors.avatar"),
		},
		ctx.intl.t("admin.subjects.form.invalid"),
	);
}

export default createController(routes.admin.subjectEdit, {
	middleware: [requireSubject, subjectAccess, requireAdminArea, requireSecondStep],
	actions: {
		/** GET /admin/subjects/:subjectId/edit — renders the form filled from the stored row. */
		index: async (ctx) => {
			let subjectId = ctx.params.subjectId!;
			ctx.log.set({ admin: { subject_id: subjectId } });

			let subject = await ctx.models.subjects.find(subjectId);
			if (!subject) {
				ctx.log.note("admin.subject.not_found");
				return defaultHandler(ctx);
			}

			return ctx.render(
				<SubjectEditView
					assets={ctx.assets}
					chrome={chrome(ctx, subject.display_name, subjectId)}
					labels={labels(ctx)}
					subject={{ ...toSubjectDetail(subject, ctx.locale), avatar: subject.avatar }}
					detailHref={routes.admin.subject.index.href({ subjectId })}
				/>,
			);
		},

		/**
		 * POST /admin/subjects/:subjectId/edit — persists the edit and returns to the detail
		 * page. Ticking the verified box stamps the time and clearing it drops the stamp. A
		 * picture's address replaces one the person uploaded, which is deleted with it.
		 */
		action: async (ctx) => {
			let subjectId = ctx.params.subjectId!;
			ctx.log.set({ admin: { subject_id: subjectId } });

			let subject = await ctx.models.subjects.find(subjectId);
			if (!subject) {
				ctx.log.note("admin.subject.not_found");
				return defaultHandler(ctx);
			}

			/** Answers with the form as it was typed and what to fix. */
			let refuse = (issues: Form.Issue[]) =>
				ctx.render(
					<SubjectEditView
						assets={ctx.assets}
						chrome={chrome(ctx, subject.display_name, subjectId)}
						labels={labels(ctx)}
						subject={{
							...toSubjectDetail(subject, ctx.locale),
							...submittedText(ctx.formData, TEXT_FIELDS),
							emailVerified: ctx.formData.has("emailVerified"),
						}}
						detailHref={routes.admin.subject.index.href({ subjectId })}
						issues={issues}
					/>,
					{ status: 400 },
				);

			let result = await validate(ctx.formData, UpdateSubjectSchema);
			if (isFailure(result)) {
				ctx.log.note("admin.subject.update_invalid");
				return refuse(explain(ctx, result.error.issues));
			}

			let input = result.data;
			let replacesUpload = input.avatar !== "" && subject.avatar_uploaded_at !== null;

			let updated = await ctx.models.subjects.update(subjectId, {
				display_name: input.displayName,
				username: input.username,
				avatar: input.avatar,
				avatar_uploaded_at: replacesUpload ? null : subject.avatar_uploaded_at,
				role: input.role,
				email_verified_at: input.emailVerified ? (subject.email_verified_at ?? Date.now()) : null,
			});

			if (isFailure(updated) && isTaken(updated.error, "username")) {
				ctx.log.note("admin.subject.username_taken");
				return refuse([
					{ message: ctx.intl.t("admin.subjects.form.errors.usernameTaken"), path: ["username"] },
				]);
			}
			unwrap(updated);
			if (replacesUpload) await deleteAvatar(subjectId);
			await forgetPicture(subjectId);

			ctx.log.note("admin.subject.updated", { role: input.role });

			return redirect(routes.admin.subject.index.href({ subjectId }), {
				status: redirect.Status.SeeOther,
			});
		},
	},
});
