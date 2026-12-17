/**
 * The passkey relying party for the host a request reached. Passkeys are bound to the
 * host they were created on, so production enrols them for `auth.sergiodxa.com` and a
 * local server for its own origin; the browser refuses a ceremony for any other host.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { RelyingParty } from "@sdxc/passkey/server";

/** The name passkey prompts show beside the account. */
const RELYING_PARTY_NAME = "Auth";

/** How long the browser keeps a passkey prompt open, matching how long a challenge lives. */
const PROMPT_TIMEOUT_MS = 5 * 60 * 1000;

/** The host passkeys are bound to, which every message about one to the browser names too. */
export function relyingPartyId(url: URL): string {
	return url.hostname;
}

/**
 * The relying party for the request's own origin. A biometric or PIN is required, so a
 * passkey proves its holder the way a code proves an inbox.
 */
export function relyingParty(url: URL): RelyingParty {
	return new RelyingParty({
		id: relyingPartyId(url),
		name: RELYING_PARTY_NAME,
		origin: url.origin,
		userVerification: "required",
		timeout: PROMPT_TIMEOUT_MS,
	});
}
