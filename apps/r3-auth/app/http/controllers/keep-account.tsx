/**
 * `/authorize/keep-account` — asks someone who signs in to an account waiting to be deleted
 * whether to keep it. Their sign-in waits here already proved, so keeping it continues to the app.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createController } from "remix/router";

import type { HeldSignIn } from "~/app/http/responses/held-sign-in";
import type { AppContext } from "~/app/initializers/router";

import { unsetHeldSignIn } from "~/app/http/middleware/session";
import { getHeldSignIn, releaseSignIn, startOver } from "~/app/http/responses/held-sign-in";
import { admitSignIn } from "~/app/http/responses/page-policy";
import { KeepAccountSchema } from "~/app/http/validators/keep-account";
import { formatMoment } from "~/app/http/view-models/two-step";
import DocumentLayout from "~/resources/layouts/document";
import KeepAccountView from "~/resources/views/keep-account";
import NoticeView from "~/resources/views/notice";
import routes from "~/routes/web";

const NO_STORE: HeadersInit = { "Cache-Control": "private, no-store" };

/** Asks, saying when the account goes. */
function askPage(ctx: AppContext, held: HeldSignIn, deletesAt: number) {
	let t = ctx.intl.t;
	admitSignIn(ctx, { logoUrl: null, redirectUri: held.parked.authz.redirectUri });
	return ctx.render(
		<DocumentLayout assets={ctx.assets} title={t("keepAccount.title")} clientRuntime={false}>
			<KeepAccountView
				title={t("keepAccount.title")}
				description={t("keepAccount.description", { date: formatMoment(deletesAt, ctx.locale) })}
				keep={t("keepAccount.keep")}
				leave={t("keepAccount.leave")}
			/>
		</DocumentLayout>,
		{ headers: NO_STORE },
	);
}

export default createController(routes.keepAccount, {
	actions: {
		/** GET /authorize/keep-account — asks, for the account this browser just proved. */
		index: async (ctx) => {
			let held = await getHeldSignIn(ctx, "keep-account");
			let subject = held && (await ctx.models.subjects.find(held.subjectId));
			if (!held || !subject) return startOver(ctx);
			if (subject.deletes_at === null) return await releaseSignIn(ctx, held.parked.authz, held);
			return askPage(ctx, held, subject.deletes_at);
		},

		/** POST /authorize/keep-account — keeps the account and continues, or leaves it as it is. */
		action: async (ctx) => {
			let held = await getHeldSignIn(ctx, "keep-account");
			let subject = held && (await ctx.models.subjects.find(held.subjectId));
			if (!held || !subject) return startOver(ctx);

			let form = await validate(ctx.formData, KeepAccountSchema);
			if (subject.deletes_at !== null) {
				if (isFailure(form)) return askPage(ctx, held, subject.deletes_at);
				if (form.data.intent === "leave") {
					return leavePage(ctx, subject.deletes_at);
				}
				await ctx.models.subjects.setDeletion(subject.id, null);
				ctx.log.note("account.kept");
				ctx.audit.person("account.kept", subject.id);
			}
			return await releaseSignIn(ctx, held.parked.authz, held);
		},
	},
});

/** Says nothing changed, and forgets the sign-in that was waiting. */
function leavePage(ctx: AppContext, deletesAt: number) {
	let t = ctx.intl.t;
	unsetHeldSignIn();
	ctx.log.note("account.deletion_confirmed");
	return ctx.render(
		<DocumentLayout assets={ctx.assets} title={t("keepAccount.left.title")} clientRuntime={false}>
			<NoticeView
				title={t("keepAccount.left.title")}
				description={t("keepAccount.left.description", {
					date: formatMoment(deletesAt, ctx.locale),
				})}
				action={null}
			/>
		</DocumentLayout>,
		{ headers: NO_STORE },
	);
}
