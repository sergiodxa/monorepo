/**
 * `/authorize/password/new` — creates a first password for a sign-in already proved and
 * held, for a person who would rather have one than a passkey. Saving it continues the held
 * sign-in; "Not now" goes back through the offer's own answer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { password } from "@sdxc/crypto";
import { addressKey } from "@sdxc/rate-limit";
import { isFailure, unwrap } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createController } from "remix/router";

import type { HeldSignIn } from "~/app/http/responses/held-sign-in";
import type { AppContext } from "~/app/initializers/router";
import type { Subject } from "~/app/models/subjects";

import emails from "~/app/emails";
import {
	continueSignIn,
	countRefusedPassword,
	getHeldSignIn,
	startOver,
} from "~/app/http/responses/held-sign-in";
import { admitSignIn } from "~/app/http/responses/page-policy";
import { PasswordOfferSchema } from "~/app/http/validators/password";
import {
	canCreatePassword,
	checkNewPassword,
	PASSWORD_MIN_LENGTH,
	passwordRefusalMessage,
} from "~/app/services/password-policy";
import { spendRateLimit } from "~/app/services/rate-limit";
import DocumentLayout from "~/resources/layouts/document";
import PasswordOfferView from "~/resources/views/password-offer";
import routes from "~/routes/web";

/** Refusals after which the page says that signing in needs no password. */
const REFUSALS_BEFORE_CODES = 3;

/** A held sign-in whose subject may create a password, with that subject's row. */
interface Held {
	held: HeldSignIn;
	subject: Subject;
}

/** The held sign-in this page works on, or `null` when its subject cannot create a password. */
async function getHeld(ctx: AppContext): Promise<Held | null> {
	let held = await getHeldSignIn(ctx, "offer");
	if (!held) return null;
	let subject = await ctx.models.subjects.find(held.subjectId);
	if (!subject || !(await canCreatePassword(ctx, subject))) return null;
	return { held, subject };
}

/**
 * Renders the form, with why the last password was refused when there is a reason.
 *
 * @param refused - How many passwords this sign-in has had refused.
 */
function passwordPage(
	ctx: AppContext,
	{ held, subject }: Held,
	refused = held.refusedPasswords ?? 0,
	refusal?: string,
) {
	let t = ctx.intl.t;
	let { client, authz } = held.parked;
	admitSignIn(ctx, { logoUrl: client.logo_url, redirectUri: authz.redirectUri });

	return ctx.render(
		<DocumentLayout assets={ctx.assets} title={t("passwordOffer.title")}>
			<PasswordOfferView
				app={{ name: client.name, logoUrl: client.logo_url }}
				email={subject.email_address}
				title={t("passwordOffer.title")}
				minLength={PASSWORD_MIN_LENGTH}
				identifiers={[subject.email_address, subject.username]}
				error={refusal ?? null}
				offerCodes={refused >= REFUSALS_BEFORE_CODES}
				labels={{
					password: t("passwordOffer.password"),
					rule: t("passwordOffer.rule", { minLength: PASSWORD_MIN_LENGTH }),
					strength: t("passwordOffer.strength.label"),
					strengths: {
						weak: t("passwordOffer.strength.weak"),
						fair: t("passwordOffer.strength.fair"),
						strong: t("passwordOffer.strength.strong"),
					},
					show: t("passwordField.show"),
					suggest: {
						offer: t("passwordOffer.suggest.offer"),
						another: t("passwordOffer.suggest.another"),
						copy: t("passwordOffer.suggest.copy"),
						copied: t("passwordOffer.suggest.copied"),
						keep: t("passwordOffer.suggest.keep"),
					},
					submit: t("passwordOffer.submit"),
					skip: t("passkeyOffer.skip"),
					codes: {
						description: t("passwordOffer.codes.description"),
						submit: t("passwordOffer.codes.submit"),
					},
				}}
			/>
		</DocumentLayout>,
		{ status: refusal ? 400 : 200, headers: { "Cache-Control": "private, no-store" } },
	);
}

export default createController(routes.passwordOffer, {
	actions: {
		/** Shows the new-password form for the held sign-in. */
		index: async (ctx) => {
			let current = await getHeld(ctx);
			return current ? passwordPage(ctx, current) : startOver(ctx);
		},

		/** Stores the password once it passes the policy, then continues the held sign-in. */
		action: async (ctx) => {
			let limited = await spendRateLimit(ctx.limiters.login, addressKey(ctx.ip));
			if (limited) return limited;

			let current = await getHeld(ctx);
			if (!current) return startOver(ctx);
			let { held, subject } = current;

			let form = await validate(ctx.formData, PasswordOfferSchema);
			let chosen = isFailure(form) ? "" : form.data.password;
			let accepted = await checkNewPassword(chosen, [subject.email_address, subject.username]);
			if (isFailure(accepted)) {
				let refused = countRefusedPassword(held);
				ctx.log.set({ password: { refused: accepted.error.issue.reason, refusals: refused } });
				ctx.log.note("password_offer.refused");
				let refusal = passwordRefusalMessage(ctx, accepted.error.issue);
				return passwordPage(ctx, current, refused, refusal);
			}

			let hash = unwrap(await password.hash(chosen));
			unwrap(await ctx.models.credentials.setVerifiedPassword(subject.id, hash, Date.now()));
			let queued = await ctx.email.queue(emails.passwordAdded, {
				to: subject.email_address,
				props: {},
			});
			if (isFailure(queued)) {
				ctx.log.warn("password_offer.notice_not_queued", { error: queued.error.message });
			}
			ctx.log.note("password_offer.created");

			return await continueSignIn(ctx, held.parked.authz, held);
		},
	},
});
