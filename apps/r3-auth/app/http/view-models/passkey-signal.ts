/**
 * The messages pages hand the browser about a person's passkeys. They name the relying party and
 * the person exactly as enrolment did, since a browser drops a message that matches neither.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Base64Url } from "@sdxc/crypto";

import type { AppContext } from "~/app/initializers/router";
import type { Passkey } from "~/app/models/passkeys";
import type { PasskeySignalMessage } from "~/resources/components/passkey-signal";

import { relyingPartyId } from "~/app/initializers/passkeys";

/**
 * Every passkey that still signs the person in; the browser hides the rest. A suspended one never
 * signs in again, so it is left out. With none, the empty list hides them all.
 */
export function acceptedPasskeys(
	ctx: AppContext,
	subject: { id: string },
	passkeys: Passkey[],
): PasskeySignalMessage {
	return {
		kind: "accepted",
		rpId: relyingPartyId(ctx.url),
		userId: Base64Url.encode(subject.id),
		credentialIds: passkeys
			.filter((passkey) => passkey.suspended_at === null)
			.map((passkey) => passkey.credential_id),
	};
}

/** The address and name the browser shows beside the person's passkeys. */
export function currentDetails(
	ctx: AppContext,
	subject: { id: string; email_address: string; display_name: string },
): PasskeySignalMessage {
	return {
		kind: "details",
		rpId: relyingPartyId(ctx.url),
		userId: Base64Url.encode(subject.id),
		name: subject.email_address,
		displayName: subject.display_name,
	};
}

/** A passkey this server does not hold, for the browser to stop offering. */
export function unknownPasskey(ctx: AppContext, credentialId: string): PasskeySignalMessage {
	return { kind: "unknown", rpId: relyingPartyId(ctx.url), credentialId };
}
