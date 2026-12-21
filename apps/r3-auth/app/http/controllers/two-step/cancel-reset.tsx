/**
 * Stops a two-step reset from the link in its emails. It works without signing in, since the
 * person reading the email may be nowhere near a browser that is, and stopping a reset only
 * ever keeps an account the way it was.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { addressKey } from "@sdxc/rate-limit";
import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createController } from "remix/router";

import type { AppContext } from "~/app/initializers/router";

import { ResetCancelSchema } from "~/app/http/validators/two-step";
import { spendRateLimit } from "~/app/services/rate-limit";
import { findCancellableReset } from "~/app/services/two-step-reset";
import DocumentLayout from "~/resources/layouts/document";
import ConfirmLinkView from "~/resources/views/confirm-link";
import NoticeView from "~/resources/views/notice";
import routes from "~/routes/web";

/** The address carries a token, so it stays out of `Referer` headers and caches. */
const TOKEN_PAGE_HEADERS: HeadersInit = {
	"Referrer-Policy": "no-referrer",
	"Cache-Control": "no-store",
};

/** Says the reset was stopped, or that the link has nothing left to stop. */
function outcomePage(ctx: AppContext, outcome: "stopped" | "over") {
	let t = ctx.intl.t;
	return ctx.render(
		<DocumentLayout
			assets={ctx.assets}
			title={t("twoStep.cancel.documentTitle")}
			clientRuntime={false}
		>
			<NoticeView
				title={t(`twoStep.cancel.${outcome}.title`)}
				description={t(`twoStep.cancel.${outcome}.description`)}
				action={{
					label: t("twoStep.cancel.review"),
					href: routes.account.sessions.index.href(),
				}}
			/>
		</DocumentLayout>,
		{ status: outcome === "stopped" ? 200 : 400, headers: TOKEN_PAGE_HEADERS },
	);
}

/** The button that stops the reset a live link names. */
function confirmPage(ctx: AppContext, link: { reset: string; token: string }) {
	let t = ctx.intl.t;
	return ctx.render(
		<DocumentLayout
			assets={ctx.assets}
			title={t("twoStep.cancel.documentTitle")}
			clientRuntime={false}
		>
			<ConfirmLinkView
				title={t("twoStep.cancel.confirm.title")}
				description={t("twoStep.cancel.confirm.description")}
				action={routes.twoStepResetCancel.action.href()}
				fields={{ ...link }}
				submit={t("twoStep.cancel.confirm.submit")}
			/>
		</DocumentLayout>,
		{ headers: TOKEN_PAGE_HEADERS },
	);
}

export default createController(routes.twoStepResetCancel, {
	actions: {
		/** GET /two-step/reset/cancel — offers the button, which is the only thing that changes anything. */
		index: async (ctx) => {
			let link = await validate(ctx.url.searchParams, ResetCancelSchema);
			if (isFailure(link)) return outcomePage(ctx, "over");
			let reset = await findCancellableReset(ctx.models, link.data);
			return reset ? confirmPage(ctx, link.data) : outcomePage(ctx, "over");
		},

		/** POST /two-step/reset/cancel — stops the reset. */
		action: async (ctx) => {
			let limited = await spendRateLimit(ctx.limiters.login, addressKey(ctx.ip));
			if (limited) return limited;

			let link = await validate(ctx.formData, ResetCancelSchema);
			let reset = isFailure(link) ? null : await findCancellableReset(ctx.models, link.data);
			if (!reset || !(await ctx.models.twoStepResets.cancel(reset.id))) {
				return outcomePage(ctx, "over");
			}

			ctx.log.set({ subject: { id: reset.subject_id } });
			ctx.log.note("two_step.reset_cancelled");
			ctx.audit.person("two_step.reset_cancelled", reset.subject_id);
			return outcomePage(ctx, "stopped");
		},
	},
});
