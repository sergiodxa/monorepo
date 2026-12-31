/**
 * `/unsubscribe/:token` — the only credential a trial lead ever holds, since they never
 * made an account to sign in with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "remix/component";

import { isOneClickUnsubscribe } from "@sdxc/mail/unsubscribe";
import { Button, LinkButton } from "@sdxc/ui";
import * as s from "remix/data-schema";
import { getContext } from "remix/middleware/async-context";
import { createController } from "remix/router";

import DocumentLayout from "~/resources/layouts/document";
import UnsubscribeView from "~/resources/views/unsubscribe";
import routes from "~/routes/web";

/** The one path param, as a schema so it is read the same way every other controller reads one. */
const ParamsSchema = s.object({ token: s.string() });

/**
 * The centered single-purpose page both methods answer with, differing only in copy and
 * in what sits under it.
 *
 * @param title - Heading and document title.
 * @param body - The one paragraph under the heading.
 * @param locale - Language the page is being served in.
 * @param footer - The button or link the page offers, if any.
 * @returns The rendered document.
 */
function renderPage(title: string, body: string, locale: string, footer: RemixNode) {
	let ctx = getContext();

	return ctx.render(
		<DocumentLayout assets={ctx.assets} title={title} locale={locale}>
			<UnsubscribeView title={title} body={body}>
				{footer}
			</UnsubscribeView>
		</DocumentLayout>,
	);
}

export default createController(routes.trial.unsubscribe, {
	actions: {
		/**
		 * GET /unsubscribe/:token — renders the same confirmation page regardless of the token,
		 * so skipping the lookup keeps this method structurally incapable of the delete.
		 */
		index(ctx) {
			let { token } = s.parse(ParamsSchema, ctx.params);
			let t = ctx.intl.t;

			return renderPage(
				t("page.unsubscribe.confirm.title"),
				t("page.unsubscribe.confirm.body"),
				ctx.locale,
				<form method="post" action={routes.trial.unsubscribe.action.href({ token })}>
					<Button type="submit" color="danger">
						{t("page.unsubscribe.confirm.cta")}
					</Button>
				</form>,
			);
		},

		/**
		 * POST /unsubscribe/:token — deletes the lead and everything attached to it, then
		 * reports it plainly: the answer to "do you still have my address?" becomes genuinely
		 * no. See `leads.forget` for the reasoning behind the hard delete.
		 */
		async action(ctx) {
			let { token } = s.parse(ParamsSchema, ctx.params);
			let t = ctx.intl.t;

			let lead = await ctx.models.leads.findBy({ unsubscribe_token: token });
			if (lead) await ctx.models.leads.forget(lead.id);
			if (isOneClickUnsubscribe(ctx.formData)) return new Response(null, { status: 200 });

			return renderPage(
				t("page.unsubscribe.done.title"),
				t("page.unsubscribe.done.body"),
				ctx.locale,
				<LinkButton href={routes.home.href()} color="neutral" variant="outline">
					{t("page.unsubscribe.done.cta")}
				</LinkButton>,
			);
		},
	},
});
