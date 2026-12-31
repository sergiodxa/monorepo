/**
 * Unsubscribe controller for `/notifications/unsubscribe/:token`, the link a notification email
 * carries. It answers without a session, since the link alone names the reader: `GET` asks,
 * and `POST` turns the email channel off for a person or a mailbox provider's one-click request.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isOneClickUnsubscribe } from "@sdxc/mail/unsubscribe";
import * as s from "remix/data-schema";
import { createController } from "remix/router";

import type { AppContext } from "~/app/initializers/router";

import { userStore } from "~/app/models/user-store";
import { unsubscribingReader } from "~/app/services/unsubscribe";
import DocumentLayout from "~/resources/layouts/document";
import Unsubscribe from "~/resources/views/unsubscribe";
import routes from "~/routes/web";

/** The path this route matches: the signed token and nothing else. */
const Params = s.object({ token: s.string() });

/** What a state's document is titled, the same words its heading says. */
const TITLES = {
	ask: "unsubscribe.title",
	done: "unsubscribe.doneTitle",
	invalid: "unsubscribe.invalidTitle",
} as const;

/** Renders one state of the page, asking for the submission only when `token` is given. */
function page(ctx: AppContext, state: keyof typeof TITLES, token?: string) {
	return ctx.render(
		<DocumentLayout assets={ctx.assets} title={ctx.intl.t(TITLES[state])} locale={ctx.locale}>
			<Unsubscribe intl={ctx.intl} state={state} token={token} />
		</DocumentLayout>,
		{ status: state === "invalid" ? 404 : 200 },
	);
}

export default createController(routes.unsubscribe, {
	actions: {
		/**
		 * GET /notifications/unsubscribe/:token — the confirmation. It changes nothing, because
		 * a mail scanner follows every link it sees; a link this app did not sign answers `404`.
		 */
		async index(ctx) {
			let { token } = s.parse(Params, ctx.params);
			if ((await unsubscribingReader(token)) === null) {
				return page(ctx, "invalid");
			}

			return page(ctx, "ask", token);
		},

		/**
		 * POST /notifications/unsubscribe/:token — turns the email channel off. A mailbox
		 * provider's RFC 8058 request reads no body, so it gets an empty `200` whatever the
		 * token was; a person gets the page saying what happened.
		 */
		async action(ctx) {
			let { token } = s.parse(Params, ctx.params);
			let subject = await unsubscribingReader(token);

			if (subject !== null) await userStore(subject).stopEmail();

			if (isOneClickUnsubscribe(ctx.formData)) return new Response(null, { status: 200 });

			if (subject === null) {
				return page(ctx, "invalid");
			}

			return page(ctx, "done");
		},
	},
});
