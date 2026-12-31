/**
 * The dialog behind the button that opens it, short and with more than a phone shows at once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { Button } from "./button.js";
import { Dialog } from "./dialog.js";
import { TextField } from "./text-field.js";
import { Text } from "./text.js";

/** A form in a dialog, with the button that opens it. */
function InviteDialog() {
	return () => (
		<>
			<Button commandfor="invite" command="show-modal">
				Invite people
			</Button>
			<Dialog id="invite" aria-labelledby="invite-title">
				<Dialog.Header>
					<Dialog.Title id="invite-title">Invite people to Acme</Dialog.Title>
					<Dialog.Description>You can change their role later.</Dialog.Description>
				</Dialog.Header>
				<TextField name="invites" type="email" placeholder="ana@acme.com">
					<TextField.Label>Email address</TextField.Label>
				</TextField>
				<Dialog.Footer>
					<Button commandfor="invite" command="close" variant="outline" color="neutral">
						Cancel
					</Button>
					<Button commandfor="invite" command="close">
						Send invite
					</Button>
				</Dialog.Footer>
				<Dialog.Close commandfor="invite" aria-label="Close" />
			</Dialog>
		</>
	);
}

export default {
	form: () => <InviteDialog />,
	longText: () => (
		<>
			<Button commandfor="terms" command="show-modal">
				Read the terms
			</Button>
			<Dialog id="terms" aria-labelledby="terms-title">
				<Dialog.Header>
					<Dialog.Title id="terms-title">Terms of service</Dialog.Title>
				</Dialog.Header>
				{Array.from({ length: 24 }, (_, index) => (
					<Text key={index}>
						{index + 1}. The workspace belongs to whoever pays for it, and everyone in it can export
						what they wrote at any time.
					</Text>
				))}
				<Dialog.Footer>
					<Button commandfor="terms" command="close">
						Accept
					</Button>
				</Dialog.Footer>
				<Dialog.Close commandfor="terms" aria-label="Close" />
			</Dialog>
		</>
	),
	open: () => (
		<div data-story-press="[command=show-modal]">
			<InviteDialog />
		</div>
	),
} satisfies Stories;
