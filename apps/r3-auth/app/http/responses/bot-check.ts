/**
 * Puts the Turnstile widget on a page: what its form shows, and the policy that lets the browser
 * frame it. Every form that mails a typed address goes through here, so a page never shows a
 * widget its policy blocks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppContext } from "~/app/initializers/router";
import type { BotCheckRefusal } from "~/app/services/bot-check";
import type { BotCheck } from "~/resources/components/bot-check";

import { admitBotCheck } from "~/app/http/responses/page-policy";
import { openTurnstile } from "~/app/initializers/turnstile";

/**
 * What a form shows for the check, or `null` while it is off.
 *
 * @param form - Which sentence someone without JavaScript reads; sign-in has another way in.
 * @param refusal - Why the form was refused just now, when it was.
 */
export function botCheckField(
	ctx: AppContext,
	form: "signIn" | "form",
	refusal: BotCheckRefusal | null = null,
): BotCheck.Props | null {
	let turnstile = openTurnstile();
	if (!turnstile) return null;

	admitBotCheck(ctx);
	let t = ctx.intl.t;
	return {
		siteKey: turnstile.siteKey,
		nonce: ctx.assets.nonce,
		language: ctx.locale,
		error: refusal && t(`botCheck.errors.${refusal}`),
		waiting: t("botCheck.waiting"),
		noscript: t(`botCheck.noscript.${form}`),
	};
}
