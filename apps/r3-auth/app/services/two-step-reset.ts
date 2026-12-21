/**
 * Getting past a lost authenticator app. Every reset starts by proving the inbox; a passkey
 * older than the wait makes it immediate, and otherwise it waits three days while its owner is
 * warned by email, since an inbox alone can already be a person's whole first step.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { timingSafeEqual } from "@sdxc/crypto";
import { isFailure } from "@sdxc/result";

import type { AppContext } from "~/app/initializers/router";
import type { AuthModels } from "~/app/models";
import type { SelectTwoStepReset } from "~/database/schema";

import emails from "~/app/emails";
import { TWO_STEP_RESET_WAIT } from "~/app/models/two-step-resets";
import { notifyTwoStep, removeTwoStep } from "~/app/services/two-step";
import { resetCancelToken } from "~/app/services/two-step-keys";
import { ISSUER_HOST } from "~/config/oidc";
import routes from "~/routes/web";

/** Who is asking for a reset, and what their sign-in proved. */
export interface ResetRequester {
	id: string;
	email_address: string;
	/** When the passkey this sign-in used was added, or `null` when it used another way in. */
	passkeySince: number | null;
}

/** What asking for a reset led to: two-step sign-in is off, or it will be from `opensAt`. */
export type ResetOutcome = { done: true } | { done: false; opensAt: number };

/** The link that stops a reset, from any inbox holding one of its emails. */
export async function resetCancelUrl(resetId: string): Promise<string> {
	let url = new URL(routes.twoStepResetCancel.index.href(), ISSUER_HOST);
	url.searchParams.set("reset", resetId);
	url.searchParams.set("token", await resetCancelToken(resetId));
	return url.toString();
}

/**
 * Whether this sign-in's passkey can vouch for a reset. One added inside the wait cannot: it
 * may have been added with nothing but the inbox, which is the case the wait exists for.
 */
export function passkeyVouches(passkeySince: number | null, now: number): boolean {
	return passkeySince !== null && now - passkeySince >= TWO_STEP_RESET_WAIT;
}

/**
 * Resets two-step sign-in for someone who just proved their inbox, or starts the wait and
 * mails the owner a link that stops it. Asking again while it waits sends nothing new.
 */
export async function requestTwoStepReset(
	ctx: AppContext,
	requester: ResetRequester,
): Promise<ResetOutcome> {
	let now = Date.now();
	let current = await ctx.models.twoStepResets.findCurrent(requester.id, now);

	if (passkeyVouches(requester.passkeySince, now) || (current && current.opens_at <= now)) {
		await removeTwoStep(ctx.models, requester.id);
		await notifyTwoStep(ctx, requester, "reset");
		ctx.log.note("two_step.reset");
		ctx.audit.person("two_step.reset", requester.id);
		return { done: true };
	}

	let { reset, started } = await ctx.models.twoStepResets.request(requester.id, now);
	if (started) {
		let queued = await ctx.email.queue(emails.twoStepResetRequested, {
			to: requester.email_address,
			props: { opensAt: reset.opens_at, url: await resetCancelUrl(reset.id), reminder: false },
		});
		if (isFailure(queued)) {
			ctx.log.warn("two_step.reset_warning_not_queued", { error: queued.error.message });
			await ctx.models.twoStepResets.cancel(reset.id);
			throw queued.error;
		}
		ctx.log.note("two_step.reset_requested");
		ctx.audit.person("two_step.reset_requested", requester.id);
	}
	return { done: false, opensAt: reset.opens_at };
}

/** The reset a cancel link names, or `null` when the link is wrong or the reset is over. */
export async function findCancellableReset(
	models: AuthModels,
	link: { reset: string; token: string },
): Promise<SelectTwoStepReset | null> {
	if (!timingSafeEqual(await resetCancelToken(link.reset), link.token)) return null;
	let row = await models.twoStepResets.find(link.reset);
	return row && row.closes_at > Date.now() ? row : null;
}
