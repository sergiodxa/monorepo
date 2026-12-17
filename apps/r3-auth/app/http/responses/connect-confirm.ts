/**
 * Asking for a code before a provider's account signs in: when the provider did not verify its
 * address, or nobody proved it here yet. The code goes to the address the provider gave, and
 * the step reads the same whether or not an account has it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";

import type { PendingConnection, ProviderIdentity } from "~/app/http/middleware/session";
import type { AppContext } from "~/app/initializers/router";

import { getPendingConnection, setPendingConnection } from "~/app/http/middleware/session";
import {
	hasLiveEmailCode,
	normalizeEmailAddress,
	requestEmailCode,
} from "~/app/services/email-code-sign-in";
import routes from "~/routes/web";

/** How long the provider's answer counts before the person signs in there again. */
const PENDING_TTL = 30 * 60 * 1000;

/** The provider sign-in this browser is proving an address for, or `null` when it waits for none. */
export function getConfirmable(): PendingConnection | null {
	let pending = getPendingConnection();
	return pending && Date.now() - pending.issuedAt < PENDING_TTL ? pending : null;
}

/** Whether the code this browser was sent for the address still works. */
export async function confirmCodeWorks(ctx: AppContext, address: string): Promise<boolean> {
	return await hasLiveEmailCode(ctx.models, address, "connect-provider", Date.now());
}

/** Mails a code for the address, unless the last one this browser asked for still works. */
export async function sendConfirmCode(ctx: AppContext, address: string): Promise<void> {
	if (await confirmCodeWorks(ctx, address)) return;
	await requestEmailCode(ctx, address, "connect-provider");
}

/** Holds a provider's sign-in, mails the code its address needs, and goes to the step. */
export async function askToConfirm(
	ctx: AppContext,
	identity: ProviderIdentity,
	typedAddress: string,
): Promise<Response> {
	let address = normalizeEmailAddress(typedAddress);
	setPendingConnection({ ...identity, address, issuedAt: Date.now() });
	await sendConfirmCode(ctx, address);
	ctx.log.note("auth.provider.confirm_asked");
	return redirect(routes.connectConfirm.index.href(), { status: redirect.Status.SeeOther });
}
