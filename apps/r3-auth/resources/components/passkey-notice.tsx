/**
 * Client island: says at the top of the sign-in card why a passkey did not sign the person in.
 * The server's refusal arrives with the page, and a prompt that fails in the browser reports
 * itself, so both read the same and neither sits between two buttons.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { Alert } from "@sdxc/ui";
import { clientEntry } from "remix/component";

/** The event a failed passkey prompt is announced with; it bubbles from the passkey form. */
export const PASSKEY_FAILED_EVENT = "passkey-failed";

declare global {
	interface DocumentEventMap {
		[PASSKEY_FAILED_EVENT]: PasskeyFailedEvent;
	}
}

/** Dispatched, bubbling, when the browser's passkey prompt ends in a failure worth telling. */
export class PasskeyFailedEvent extends Event {
	/** Why, already translated. */
	readonly reason: string;

	/** @param reason - The sentence to show. */
	constructor(reason: string) {
		super(PASSKEY_FAILED_EVENT, { bubbles: true });
		this.reason = reason;
	}
}

/** Declared as a `type` to satisfy the constraint a client entry's props are checked against. */
type PasskeyNoticeProps = {
	/** Why the server refused the last passkey, or `null`. */
	error: string | null;
};

/** Renders nothing until there is a reason to show; a later one takes its place. */
export const PasskeyNotice = clientEntry(
	import.meta.url,
	function PasskeyNotice(handle: Handle<PasskeyNoticeProps>) {
		let message = handle.props.error;

		handle.queueTask(() => {
			document.addEventListener(
				PASSKEY_FAILED_EVENT,
				(event) => {
					message = event.reason;
					void handle.update();
				},
				{ signal: handle.signal },
			);
		});

		return () =>
			message && (
				<Alert color="danger">
					<Alert.Content>
						<Alert.Description>{message}</Alert.Description>
					</Alert.Content>
				</Alert>
			);
	},
);

export default PasskeyNotice;
