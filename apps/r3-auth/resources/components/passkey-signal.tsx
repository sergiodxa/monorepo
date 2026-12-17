/**
 * Client island: tells the browser what this server knows about a person's passkeys, so their
 * password manager hides a removed one and shows the current name. The browser keeps the outcome
 * to itself, and one without these calls goes on as before.
 *
 * @see https://www.w3.org/TR/webauthn-3/#sctn-signal-methods
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { clientEntry } from "remix/component";

/**
 * What to tell the browser. `accepted` lists every passkey that still signs this person in, so one
 * left out stops being offered; `details` is the name to show; `unknown` is a passkey to forget.
 */
export type PasskeySignalMessage =
	| { kind: "accepted"; rpId: string; userId: string; credentialIds: string[] }
	| { kind: "details"; rpId: string; userId: string; name: string; displayName: string }
	| { kind: "unknown"; rpId: string; credentialId: string };

/** Declared as a `type` to satisfy the constraint a client entry's props are checked against. */
type PasskeySignalProps = { message: PasskeySignalMessage };

/** Makes the call a message stands for, where the browser has it. */
async function send(message: PasskeySignalMessage): Promise<void> {
	if (typeof PublicKeyCredential === "undefined") return;
	let browser: Partial<typeof PublicKeyCredential> = PublicKeyCredential;

	if (message.kind === "accepted") {
		await browser.signalAllAcceptedCredentials?.({
			rpId: message.rpId,
			userId: message.userId,
			allAcceptedCredentialIds: message.credentialIds,
		});
		return;
	}

	if (message.kind === "details") {
		await browser.signalCurrentUserDetails?.({
			rpId: message.rpId,
			userId: message.userId,
			name: message.name,
			displayName: message.displayName,
		});
		return;
	}

	await browser.signalUnknownCredential?.({
		rpId: message.rpId,
		credentialId: message.credentialId,
	});
}

/**
 * Renders nothing. Each distinct message is sent once, including one a later page brings while the
 * island stays mounted, such as the shorter list after a passkey is removed.
 */
export const PasskeySignal = clientEntry(
	import.meta.url,
	function PasskeySignal(handle: Handle<PasskeySignalProps>) {
		let sent: string | null = null;

		return () => {
			let { message } = handle.props;
			let key = JSON.stringify(message);
			if (key !== sent) {
				sent = key;
				handle.queueTask(() => void send(message).catch(() => {}));
			}
			return null;
		};
	},
);

export default PasskeySignal;
