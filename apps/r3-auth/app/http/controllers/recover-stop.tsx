/**
 * Stops someone from getting into an account with its backup address, from the link in the
 * warnings sent to the main one. It works without signing in, since stopping only ever keeps an
 * account the way it was.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { addressKey } from "@sdxc/rate-limit";
import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createController } from "remix/router";

import type { AppContext } from "~/app/initializers/router";

import { RecoveryStopSchema } from "~/app/http/validators/email-code";
import { findStoppableRecovery } from "~/app/services/account-recovery";
import { spendRateLimit } from "~/app/services/rate-limit";
import DocumentLayout from "~/resources/layouts/document";
import ConfirmLinkView from "~/resources/views/confirm-link";
import NoticeView from "~/resources/views/notice";
import routes from "~/routes/web";

/** The address carries a token, so it stays out of `Referer` headers and caches. */
const TOKEN_PAGE_HEADERS: HeadersInit = {
	"Referrer-Policy": "no-referrer",
	"Cache-Control": "no-store",
};

/** Says it was stopped, or that the link has nothing left to stop. */
function outcomePage(ctx: AppContext, outcome: "stopped" | "over") {
	let t = ctx.intl.t;
	return ctx.render(
		<DocumentLayout
			assets={ctx.assets}
			title={t("recoverStop.documentTitle")}
			clientRuntime={false}
		>
			<NoticeView
				title={t(`recoverStop.${outcome}.title`)}
				description={t(`recoverStop.${outcome}.description`)}
				action={{ label: t("recoverStop.action"), href: routes.account.backupEmail.index.href() }}
			/>
		</DocumentLayout>,
		{ status: outcome === "stopped" ? 200 : 400, headers: TOKEN_PAGE_HEADERS },
	);
}

export default createController(routes.recoverStop, {
	actions: {
		/** GET /recover/stop — offers the button, which is the only thing that changes anything. */
		index: async (ctx) => {
			let t = ctx.intl.t;
			let link = await validate(ctx.url.searchParams, RecoveryStopSchema);
			if (isFailure(link) || !(await findStoppableRecovery(ctx.models, link.data))) {
				return outcomePage(ctx, "over");
			}

			return ctx.render(
				<DocumentLayout
					assets={ctx.assets}
					title={t("recoverStop.documentTitle")}
					clientRuntime={false}
				>
					<ConfirmLinkView
						title={t("recoverStop.confirm.title")}
						description={t("recoverStop.confirm.description")}
						action={routes.recoverStop.action.href()}
						fields={{ ...link.data }}
						submit={t("recoverStop.confirm.submit")}
					/>
				</DocumentLayout>,
				{ headers: TOKEN_PAGE_HEADERS },
			);
		},

		/** POST /recover/stop — stops it. */
		action: async (ctx) => {
			let limited = await spendRateLimit(ctx.limiters.login, addressKey(ctx.ip));
			if (limited) return limited;

			let link = await validate(ctx.formData, RecoveryStopSchema);
			let recovery = isFailure(link) ? null : await findStoppableRecovery(ctx.models, link.data);
			if (!recovery || !(await ctx.models.backupEmails.stopRecovery(recovery))) {
				return outcomePage(ctx, "over");
			}

			ctx.log.set({ subject: { id: recovery.subject_id } });
			ctx.log.note("recovery.stopped");
			ctx.audit.person("recovery.stopped", recovery.subject_id);
			return outcomePage(ctx, "stopped");
		},
	},
});
