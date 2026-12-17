/**
 * GET /admin/support/:requestId — sends an administrator to the app they were allowed to open as
 * someone else. It asks for their two-step code first, and the app then starts its own sign-in,
 * which is where the request is checked again and the visit begins.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { createAction } from "remix/router";

import defaultHandler from "~/app/http/controllers/default-handler";
import subjectAccess, { requireAdminArea } from "~/app/http/middleware/access";
import { requireRecentSecondStep } from "~/app/http/middleware/require-second-step";
import requireSubject from "~/app/http/middleware/require-subject";
import { supportStatus } from "~/app/models/support-requests";
import { SUPPORT_PROOF_TTL } from "~/app/services/support-access";
import { supportStartUrl } from "~/app/services/support-hint";
import routes from "~/routes/web";

/**
 * Redirects to the address the app registered for this. A request of someone else reads as
 * missing, and one that can no longer be opened goes back to the list that says why.
 */
export default createAction(routes.admin.supportVisit, {
	middleware: [
		requireSubject,
		subjectAccess,
		requireAdminArea,
		requireRecentSecondStep(SUPPORT_PROOF_TTL),
	],
	async handler(ctx) {
		let request = await ctx.models.supportRequests.findDetail(ctx.params.requestId!);
		if (!request || request.admin_id !== ctx.subject.id) return defaultHandler(ctx);

		let supportUri = request.client?.support_uri;
		if (!supportUri || supportStatus(request, Date.now()) !== "allowed") {
			ctx.log.note("support.visit_unavailable", { requestId: request.id });
			return redirect(routes.admin.subjectSupport.index.href({ subjectId: request.subject_id }), {
				status: redirect.Status.SeeOther,
			});
		}

		ctx.log.note("support.visit_started", { requestId: request.id });
		return redirect(supportStartUrl(supportUri, request.id), {
			status: redirect.Status.SeeOther,
		});
	},
});
