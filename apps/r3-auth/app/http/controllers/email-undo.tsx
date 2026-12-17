/**
 * Brings an account's earlier address back, from the link in the warning sent to it. It works
 * without signing in, since the person reading that inbox may no longer be able to.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { addressKey } from "@sdxc/rate-limit";
import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createController } from "remix/router";

import type { AppContext } from "~/app/initializers/router";

import { EmailUndoSchema } from "~/app/http/validators/email-code";
import { findUndoableChange, undoEmailChange } from "~/app/services/email-change";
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

/** Says the address is back, or that the link has nothing left to undo. */
function outcomePage(ctx: AppContext, outcome: "done" | "over") {
	let t = ctx.intl.t;
	return ctx.render(
		<DocumentLayout assets={ctx.assets} title={t("emailUndo.documentTitle")} clientRuntime={false}>
			<NoticeView
				title={t(`emailUndo.${outcome}.title`)}
				description={t(`emailUndo.${outcome}.description`)}
				action={{ label: t("emailUndo.done.action"), href: routes.authorize.href() }}
			/>
		</DocumentLayout>,
		{ status: outcome === "done" ? 200 : 400, headers: TOKEN_PAGE_HEADERS },
	);
}

export default createController(routes.emailUndo, {
	actions: {
		/** GET /email/undo — says what undoing does and offers the button, which alone does it. */
		index: async (ctx) => {
			let t = ctx.intl.t;
			let link = await validate(ctx.url.searchParams, EmailUndoSchema);
			if (isFailure(link) || !(await findUndoableChange(ctx.models, link.data))) {
				return outcomePage(ctx, "over");
			}

			return ctx.render(
				<DocumentLayout
					assets={ctx.assets}
					title={t("emailUndo.documentTitle")}
					clientRuntime={false}
				>
					<ConfirmLinkView
						title={t("emailUndo.confirm.title")}
						description={t("emailUndo.confirm.description")}
						action={routes.emailUndo.action.href()}
						fields={{ ...link.data }}
						submit={t("emailUndo.confirm.submit")}
					/>
				</DocumentLayout>,
				{ headers: TOKEN_PAGE_HEADERS },
			);
		},

		/** POST /email/undo — brings the address back and signs everyone out. */
		action: async (ctx) => {
			let limited = await spendRateLimit(ctx.limiters.login, addressKey(ctx.ip));
			if (limited) return limited;

			let link = await validate(ctx.formData, EmailUndoSchema);
			let change = isFailure(link) ? null : await findUndoableChange(ctx.models, link.data);
			if (!change) return outcomePage(ctx, "over");

			await undoEmailChange(ctx, change);
			return outcomePage(ctx, "done");
		},
	},
});
