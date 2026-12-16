/**
 * `/authorize/passkey/offer` — the pause after a sign-in by code or GitHub where a person
 * with no passkey may add one. Adding it or choosing "Not now" both complete the held
 * sign-in; "Not now" also stops this browser offering again.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { badRequest } from "@sdxc/http/response/json";
import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createController } from "remix/router";

import type { PasskeyOfferState } from "~/app/http/middleware/session";
import type { ParkedSignIn } from "~/app/http/responses/sign-in-page";
import type { AppContext } from "~/app/initializers/router";

import { getPasskeyOffer, unsetPasskeyOffer } from "~/app/http/middleware/session";
import { PASSKEY_OFFER_TTL, passkeyOfferDeclined } from "~/app/http/responses/passkey-offer";
import { getParkedSignIn, getReturnHost } from "~/app/http/responses/sign-in-page";
import { completeSubjectSignIn } from "~/app/http/responses/subject-sign-in";
import { PasskeyOfferSchema } from "~/app/http/validators/passkey-offer";
import { enrolPasskey, issuePasskeyEnrolment } from "~/app/services/passkeys";
import DocumentLayout from "~/resources/layouts/document";
import PasskeyOfferView from "~/resources/views/passkey-offer";
import routes from "~/routes/web";

/** A held sign-in with the request it answers, both still current. */
interface HeldSignIn {
	parked: ParkedSignIn;
	offer: PasskeyOfferState;
}

/**
 * The sign-in this browser holds for the offer, or `null` when there is none, it is older
 * than {@link PASSKEY_OFFER_TTL}, or its authorization request is gone.
 */
async function getHeldSignIn(ctx: AppContext): Promise<HeldSignIn | null> {
	let offer = getPasskeyOffer();
	if (!offer || Date.now() - offer.issuedAt > PASSKEY_OFFER_TTL) return null;

	let parked = await getParkedSignIn(ctx);
	if (!parked) return null;

	return { parked, offer };
}

/** The answer when nothing is held: the same refusal as every sign-in step without a request. */
function nothingHeld(ctx: AppContext): Response {
	ctx.log.note("passkey.offer_missing");
	return badRequest({ message: "Invalid request" });
}

/**
 * Renders the offer with a fresh enrolment challenge. A failed attempt re-renders with
 * its reason at a 400, keeping "Not now" one click away.
 */
async function offerPage(ctx: AppContext, held: HeldSignIn, error?: string): Promise<Response> {
	let subject = await ctx.models.subjects.find(held.offer.subjectId);
	if (!subject) return nothingHeld(ctx);

	let t = ctx.intl.t;
	let { client, authz } = held.parked;
	let returnHost = getReturnHost(ctx, authz.redirectUri);
	return await ctx.render(
		<DocumentLayout assets={ctx.assets} title={t("passkeyOffer.title")}>
			<PasskeyOfferView
				app={{ name: client.name, logoUrl: client.logo_url }}
				action={routes.passkeyOffer.action.href()}
				title={t("passkeyOffer.title")}
				description={t("passkeyOffer.description")}
				error={error ?? null}
				returnsTo={returnHost ? t("passkeyOffer.returnsTo", { host: returnHost }) : null}
				enrolOptions={issuePasskeyEnrolment(ctx, subject, [])}
				labels={{
					enrol: t("passkeyOffer.enrol"),
					unsupported: t("passkeys.enrol.unsupported"),
					failed: t("passkeys.enrol.failed"),
					skip: t("passkeyOffer.skip"),
				}}
			/>
		</DocumentLayout>,
		{ status: error ? 400 : 200, headers: { "Cache-Control": "private, no-store" } },
	);
}

/** Releases the held sign-in and answers the relying party for its subject. */
async function release(ctx: AppContext, held: HeldSignIn): Promise<Response> {
	unsetPasskeyOffer();
	return await completeSubjectSignIn(ctx, held.parked.authz, held.offer.subjectId);
}

export default createController(routes.passkeyOffer, {
	actions: {
		/** GET /authorize/passkey/offer — offers a passkey for the held sign-in. */
		index: async (ctx) => {
			let held = await getHeldSignIn(ctx);
			if (!held) return nothingHeld(ctx);
			return await offerPage(ctx, held);
		},

		/**
		 * POST /authorize/passkey/offer — enrols the browser's new passkey or skips, then
		 * completes the held sign-in. A refused enrolment stays on the offer.
		 */
		action: async (ctx) => {
			let held = await getHeldSignIn(ctx);
			if (!held) return nothingHeld(ctx);

			let form = await validate(ctx.formData, PasskeyOfferSchema);
			if (isFailure(form)) {
				ctx.log.note("passkey.offer_form_invalid");
				return await offerPage(ctx, held, ctx.intl.t("passkeys.errors.invalid"));
			}

			if (form.data.intent === "skip") {
				ctx.log.note("passkey.offer_declined");
				let response = await release(ctx, held);
				response.headers.append("Set-Cookie", await passkeyOfferDeclined.serialize("1"));
				return response;
			}

			let enrolled = await enrolPasskey(ctx, held.offer.subjectId, form.data.credential);
			if (isFailure(enrolled)) {
				let reason = enrolled.error.reason === "challenge" ? "challenge" : "rejected";
				return await offerPage(ctx, held, ctx.intl.t(`passkeys.errors.${reason}`));
			}

			return await release(ctx, held);
		},
	},
});
