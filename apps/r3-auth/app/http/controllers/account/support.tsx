/**
 * `/account/support`: administrators asking to open an app as the subject. The person allows or
 * declines each one here, ends what they allowed, and sees every request that came before. The
 * email only links to it, so answering takes their own sign-in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createController } from "remix/router";

import subjectAccess from "~/app/http/middleware/access";
import { requireSecondStepWhenOn } from "~/app/http/middleware/require-second-step";
import requireSubject from "~/app/http/middleware/require-subject";
import { returnHere } from "~/app/http/middleware/return-here";
import { SupportIntentSchema } from "~/app/http/validators/account";
import { accountChrome } from "~/app/http/view-models/account-chrome";
import { toSupportRow } from "~/app/http/view-models/support-request";
import { offeredByApp } from "~/app/services/app-scopes";
import { endSupport, notifyAnswer } from "~/app/services/support-access";
import AccountLayout from "~/resources/layouts/account";
import SupportView from "~/resources/views/account/support";
import routes from "~/routes/web";

/** The page names who asked about one person, so it stays private to their browser. */
const NO_STORE: HeadersInit = { "Cache-Control": "no-store, private" };

/** Sends the browser back to the list, so a refresh re-runs the GET. */
function backToList(): Response {
	return redirect(routes.account.support.index.href(), { status: redirect.Status.SeeOther });
}

export default createController(routes.account.support, {
	middleware: [returnHere, requireSubject, subjectAccess, requireSecondStepWhenOn],
	actions: {
		/** GET /account/support — the requests waiting for an answer first, then every other one. */
		index: async (ctx) => {
			let t = ctx.intl.t;
			let requests = await ctx.models.supportRequests.findBySubjectId(ctx.subject.id);
			let offered = await offeredByApp(
				ctx,
				requests.map(({ client }) => client),
			);

			return await ctx.render(
				<AccountLayout
					assets={ctx.assets}
					{...await accountChrome(ctx, {
						current: "grants",
						heading: t("support.title"),
						description: t("support.description"),
						documentTitle: t("support.documentTitle"),
						parent: { label: t("grants.title"), href: routes.account.grants.index.href() },
					})}
				>
					<SupportView
						requests={requests.map((request) =>
							toSupportRow(ctx, request, "subject", offered.get(request.client_id) ?? []),
						)}
						labels={{
							waiting: t("support.sections.waiting"),
							current: t("support.sections.current"),
							past: t("support.sections.past"),
							allow: t("support.actions.allow"),
							decline: t("support.actions.decline"),
							end: t("support.actions.end"),
							empty: {
								title: t("support.empty.title"),
								description: t("support.empty.description"),
							},
						}}
					/>
				</AccountLayout>,
				{ headers: NO_STORE },
			);
		},

		/**
		 * POST /account/support — answers or ends one of the subject's own requests. One that was
		 * already answered, ended or belongs to someone else changes nothing.
		 */
		action: async (ctx) => {
			let result = await validate(ctx.formData, SupportIntentSchema);
			if (isFailure(result)) {
				ctx.log.note("support.intent_invalid");
				return backToList();
			}

			let { intent, requestId } = result.data;
			let subjectId = ctx.subject.id;

			if (intent === "end") {
				let request = await ctx.models.supportRequests.findBy({
					id: requestId,
					subject_id: subjectId,
				});
				if (request) {
					await endSupport(ctx.models, request);
					ctx.audit.person("support.ended", subjectId, { clientId: request.client_id });
				}
				ctx.log.note(request ? "support.ended" : "support.not_found", { requestId });
				return backToList();
			}

			let allowed = intent === "allow";
			let answered = allowed
				? await ctx.models.supportRequests.allow(requestId, subjectId)
				: await ctx.models.supportRequests.decline(requestId, subjectId);

			if (answered) {
				await notifyAnswer(ctx, requestId, allowed);
				let request = await ctx.models.supportRequests.find(requestId);
				ctx.audit.person(allowed ? "support.allowed" : "support.declined", subjectId, {
					clientId: request?.client_id,
				});
			}
			ctx.log.note(answered ? "support.answered" : "support.not_waiting", { requestId, allowed });
			return backToList();
		},
	},
});
