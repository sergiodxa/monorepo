/**
 * `/authorize/passkey/offer` — the pause after a proved sign-in where a person with no
 * passkey may add one, or create a password. Adding one or choosing "Not now" both continue
 * the held sign-in; "Not now" also stops this browser offering again.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createController } from "remix/router";

import type { HeldSignIn } from "~/app/http/responses/held-sign-in";
import type { AppContext } from "~/app/initializers/router";

import {
	getHeldSignIn,
	leaveOffer,
	passkeyOfferDeclined,
	startOver,
} from "~/app/http/responses/held-sign-in";
import { admitSignIn } from "~/app/http/responses/page-policy";
import { getReturnHost } from "~/app/http/responses/sign-in-page";
import { PasskeyOfferSchema } from "~/app/http/validators/passkey-offer";
import { enrolPasskey, issuePasskeyEnrolment } from "~/app/services/passkeys";
import { canCreatePassword } from "~/app/services/password-policy";
import DocumentLayout from "~/resources/layouts/document";
import PasskeyOfferView from "~/resources/views/passkey-offer";
import routes from "~/routes/web";

/**
 * Renders the offer with a fresh enrolment challenge. A failed attempt re-renders with
 * its reason at a 400, keeping "Not now" one click away.
 */
async function offerPage(ctx: AppContext, held: HeldSignIn, error?: string): Promise<Response> {
	let subject = await ctx.models.subjects.find(held.subjectId);
	if (!subject) return startOver(ctx);

	let t = ctx.intl.t;
	let passwordHref = (await canCreatePassword(ctx, subject))
		? routes.passwordOffer.index.href()
		: null;
	let { client, authz } = held.parked;
	let returnHost = getReturnHost(ctx, authz.redirectUri);
	admitSignIn(ctx, { logoUrl: client.logo_url, redirectUri: authz.redirectUri });

	return await ctx.render(
		<DocumentLayout assets={ctx.assets} title={t("passkeyOffer.title")}>
			<PasskeyOfferView
				app={{ name: client.name, logoUrl: client.logo_url }}
				action={routes.passkeyOffer.action.href()}
				title={t("passkeyOffer.title")}
				description={t("passkeyOffer.description")}
				error={error ?? null}
				returnsTo={returnHost ? t("passkeyOffer.returnsTo", { host: returnHost }) : null}
				passwordHref={passwordHref}
				enrolOptions={issuePasskeyEnrolment(ctx, subject, [])}
				labels={{
					enrol: t("passkeyOffer.enrol"),
					unsupported: t("passkeys.enrol.unsupported"),
					failed: t("passkeys.enrol.failed"),
					password: t("passkeyOffer.password"),
					skip: t("passkeyOffer.skip"),
				}}
			/>
		</DocumentLayout>,
		{ status: error ? 400 : 200, headers: { "Cache-Control": "private, no-store" } },
	);
}

export default createController(routes.passkeyOffer, {
	actions: {
		/** GET /authorize/passkey/offer — offers a passkey for the held sign-in. */
		index: async (ctx) => {
			let held = await getHeldSignIn(ctx, "offer");
			if (!held) return startOver(ctx);
			return await offerPage(ctx, held);
		},

		/**
		 * POST /authorize/passkey/offer — enrols the browser's new passkey or skips, then
		 * completes the held sign-in. A refused enrolment stays on the offer.
		 */
		action: async (ctx) => {
			let held = await getHeldSignIn(ctx, "offer");
			if (!held) return startOver(ctx);

			let form = await validate(ctx.formData, PasskeyOfferSchema);
			if (isFailure(form)) {
				ctx.log.note("passkey.offer_form_invalid");
				return await offerPage(ctx, held, ctx.intl.t("passkeys.errors.invalid"));
			}

			if (form.data.intent === "skip") {
				ctx.log.note("passkey.offer_declined");
				let response = await leaveOffer(ctx, held.parked.authz, {
					id: held.subjectId,
					created: held.created,
				});
				response.headers.append("Set-Cookie", await passkeyOfferDeclined.serialize("1"));
				return response;
			}

			let enrolled = await enrolPasskey(ctx, held.subjectId, form.data.credential);
			if (isFailure(enrolled)) {
				let reason = enrolled.error.reason === "challenge" ? "challenge" : "rejected";
				return await offerPage(ctx, held, ctx.intl.t(`passkeys.errors.${reason}`));
			}

			return await leaveOffer(ctx, held.parked.authz, {
				id: held.subjectId,
				created: held.created,
			});
		},
	},
});
