/**
 * Decides whether a form that mails a typed address was sent by a person. Cloudflare answers for
 * the token the form carries; when it cannot answer, the form goes on and the rate limits alone
 * bound it, so an outage there never locks people out of their accounts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";

import type { AppContext } from "~/app/initializers/router";

import { openTurnstile } from "~/app/initializers/turnstile";

/**
 * Longest token Turnstile issues. A longer one is refused here, so nobody can send one Cloudflare
 * rejects as malformed and have it read as an outage.
 */
const TOKEN_MAX_LENGTH = 2048;

/** Why a form is held back: it carried no token, or Cloudflare refused the one it did. */
export type BotCheckRefusal = "missing" | "refused";

/**
 * Checks the submitted form, spending its token. Call it once, after the address is known to be
 * valid and before anything looks the address up, so a refusal says nothing about it. The widget
 * serves other sites too, so a check passed on one of them is refused here.
 *
 * @returns Why the form is refused, or `null` when it may go on.
 */
export async function checkForBot(ctx: AppContext): Promise<BotCheckRefusal | null> {
	let turnstile = openTurnstile();
	if (!turnstile) {
		ctx.log.note("bot_check.off");
		return null;
	}

	let { service, namesHost } = turnstile;
	let token = ctx.formData.get(service.field);
	if (typeof token !== "string" || token === "") {
		ctx.log.note("bot_check.refused", { reason: "missing-token" });
		return "missing";
	}
	if (token.length > TOKEN_MAX_LENGTH) {
		ctx.log.note("bot_check.refused", { reason: "too-long" });
		return "refused";
	}

	let verified = await service.verify(token, { remoteIp: ctx.ip?.toString() });
	if (!isFailure(verified)) {
		let { hostname } = verified.data;
		if (!namesHost || hostname === ctx.url.hostname) return null;
		ctx.log.note("bot_check.refused", { reason: "other-site", hostname });
		return "refused";
	}

	let { code, providerCodes } = verified.error;
	if (code === "unavailable") {
		ctx.log.warn("bot_check.unavailable", { codes: providerCodes.join(" ") });
		return null;
	}

	ctx.log.note("bot_check.refused", { reason: code });
	return "refused";
}
