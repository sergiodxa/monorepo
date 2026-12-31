/**
 * GET/POST /admin/subjects/:subjectId/support — asks a person to let this administrator open one
 * of their apps as them, and lists every such request with the ones that can be opened now.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Form } from "@sdxc/ui";

import { redirect } from "@sdxc/http/response";
import { badRequest } from "@sdxc/http/response/json";
import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createController } from "remix/router";

import type { AppContext } from "~/app/initializers/router";
import type { SelectSubject } from "~/database/schema";

import defaultHandler from "~/app/http/controllers/default-handler";
import subjectAccess, { requireAdminArea } from "~/app/http/middleware/access";
import requireSecondStep from "~/app/http/middleware/require-second-step";
import requireSubject from "~/app/http/middleware/require-subject";
import { AskForSupportSchema, EndSupportSchema } from "~/app/http/validators/admin";
import { toChrome } from "~/app/http/view-models/admin";
import { explainIssues } from "~/app/http/view-models/form-issues";
import { submittedText } from "~/app/http/view-models/submitted";
import { toSupportRow } from "~/app/http/view-models/support-request";
import { supportStatus } from "~/app/models/support-requests";
import { offeredByApp, offeredScopes } from "~/app/services/app-scopes";
import {
	askForSupport,
	endSupport,
	isVisitable,
	visitableApps,
} from "~/app/services/support-access";
import AdminLayout from "~/resources/layouts/admin";
import { SubjectSupportView } from "~/resources/views/admin/subject-support";
import routes from "~/routes/web";

/** A refused request, as it was typed, with what to fix. */
interface Refused {
	issues: Form.Issue[];
	values: SubjectSupportView.Values;
}

/** Renders the form and the list, with `refused` filled back in when there is one. */
async function supportPage(
	ctx: AppContext,
	subject: SelectSubject,
	refused?: Refused,
): Promise<Response> {
	let t = ctx.intl.t;
	let [apps, requests] = await Promise.all([
		visitableApps(ctx.models, subject.id),
		ctx.models.supportRequests.findBySubjectId(subject.id),
	]);
	let offered = await offeredByApp(ctx, [...apps, ...requests.map(({ client }) => client)]);
	let subjectHref = routes.admin.subject.index.href({ subjectId: subject.id });
	let blocked = isVisitable(subject) ? "noApps" : "admin";

	return await ctx.render(
		<AdminLayout
			assets={ctx.assets}
			chrome={toChrome(ctx, {
				documentTitle: t("admin.support.documentTitle", { name: subject.display_name }),
				heading: t("admin.support.title"),
				description: t("admin.support.description", { name: subject.display_name }),
				section: "subjects",
				parents: [
					{ label: t("admin.subjects.title"), href: routes.admin.subjects.href() },
					{ label: subject.display_name, href: subjectHref },
				],
			})}
		>
			<SubjectSupportView
				apps={
					isVisitable(subject)
						? apps.map(({ id, name }) => ({ id, name, scopes: offered.get(id) ?? [] }))
						: []
				}
				requests={requests.map((request) => {
					let row = toSupportRow(ctx, request, "admin", offered.get(request.client_id) ?? []);
					let mine = row.adminId === ctx.subject.id;
					return {
						...row,
						openHref:
							row.state === "allowed" && mine
								? routes.admin.supportVisit.href({ requestId: row.id })
								: null,
					};
				})}
				values={refused?.values}
				issues={refused?.issues}
				cancelHref={subjectHref}
				labels={{
					ask: t("admin.support.form.title"),
					app: { label: t("admin.support.form.app.label"), help: t("admin.support.form.app.help") },
					reason: {
						label: t("admin.support.form.reason.label"),
						help: t("admin.support.form.reason.help"),
						placeholder: t("admin.support.form.reason.placeholder"),
					},
					scopes: {
						label: t("admin.support.form.scopes.label"),
						help: t("admin.support.form.scopes.help"),
					},
					form: {
						submit: t("admin.support.form.submit"),
						cancel: t("admin.cancel"),
						invalid: t("admin.support.form.invalid"),
					},
					unavailable: {
						title: t(`admin.support.unavailable.${blocked}.title`),
						description: t(`admin.support.unavailable.${blocked}.description`),
					},
					requests: t("admin.support.requests"),
					open: t("admin.support.actions.open"),
					end: t("admin.support.actions.end"),
					cancelRequest: t("admin.support.actions.cancel"),
				}}
			/>
		</AdminLayout>,
		{ status: refused ? 400 : 200 },
	);
}

export default createController(routes.admin.subjectSupport, {
	middleware: [requireSubject, subjectAccess, requireAdminArea, requireSecondStep],
	actions: {
		/** GET — the form, and every request made about this person. */
		index: async (ctx) => {
			let subject = await ctx.models.subjects.find(ctx.params.subjectId!);
			return subject ? await supportPage(ctx, subject) : defaultHandler(ctx);
		},

		/**
		 * POST — sends a request, or ends one. An app that already has one waiting or allowed is
		 * refused, so the person never answers the same question twice.
		 */
		action: async (ctx) => {
			let subjectId = ctx.params.subjectId!;
			let subject = await ctx.models.subjects.find(subjectId);
			if (!subject) return defaultHandler(ctx);

			let t = ctx.intl.t;
			let here = routes.admin.subjectSupport.index.href({ subjectId });

			if (ctx.formData.get("intent") === "end") {
				let ending = await validate(ctx.formData, EndSupportSchema);
				if (isFailure(ending)) return badRequest({ error: "invalid_intent" });

				let request = await ctx.models.supportRequests.findBy({
					id: ending.data.requestId,
					subject_id: subjectId,
				});
				if (request) {
					await endSupport(ctx.models, request);
					ctx.audit.admin("support.ended", { subjectId, clientId: request.client_id });
				}
				ctx.log.note(request ? "support.ended" : "support.not_found");
				return redirect(here, { status: redirect.Status.SeeOther });
			}

			let values = {
				...submittedText(ctx.formData, ["clientId", "reason"]),
				scopes: ctx.formData.getAll("scope").map(String),
			};

			let result = await validate(ctx.formData, AskForSupportSchema);
			if (isFailure(result)) {
				ctx.log.note("support.request_invalid");
				let messages = {
					clientId: t("admin.support.form.errors.app"),
					reason: t("admin.support.form.errors.reason"),
				};
				let issues = explainIssues(result.error.issues, messages, t("admin.support.form.invalid"));
				return await supportPage(ctx, subject, { issues, values });
			}

			let { clientId, reason } = result.data;
			let apps = isVisitable(subject) ? await visitableApps(ctx.models, subjectId) : [];
			let client = apps.find((app) => app.id === clientId);
			if (!client) {
				let issues = [{ message: t("admin.support.form.errors.app"), path: ["clientId"] }];
				return await supportPage(ctx, subject, { issues, values });
			}

			let previous = await ctx.models.supportRequests.findBySubjectId(subjectId);
			let open = previous.some(
				(request) =>
					request.client_id === clientId &&
					["waiting", "allowed"].includes(supportStatus(request, Date.now())),
			);
			if (open) {
				let issues = [{ message: t("admin.support.form.errors.open"), path: ["clientId"] }];
				return await supportPage(ctx, subject, { issues, values });
			}

			let offered = await offeredScopes(ctx, client);
			let scopes = offered.filter(({ name }) => values.scopes.includes(`${clientId} ${name}`));
			if (scopes.length === 0) {
				let issues = [{ message: t("admin.support.form.errors.scopes"), path: ["scope"] }];
				return await supportPage(ctx, subject, { issues, values });
			}

			await askForSupport(ctx, { subject, client, reason, scopes });
			return redirect(here, { status: redirect.Status.SeeOther });
		},
	},
});
