/**
 * The modal behind the button that opens it: a form, and a deletion to confirm.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { vstack } from "@sdxc/u/layout";

import { Button } from "./button.js";
import { Description } from "./description.js";
import { Input } from "./input.js";
import { Label } from "./label.js";
import { Modal } from "./modal.js";

/** A longer form in a modal, with the button that opens it. */
function InviteModal() {
	return () => (
		<>
			<Button commandfor="invite" command="show-modal">
				Invite members
			</Button>
			<Modal id="invite" aria-labelledby="invite-title">
				<Modal.Header>
					<Modal.Title id="invite-title">Invite members</Modal.Title>
					<Modal.Description>
						They will get an email with a link that expires in seven days.
					</Modal.Description>
				</Modal.Header>
				<form
					id="invite-form"
					method="post"
					action="/members/invite"
					mix={vstack({ gap: 4, align: "stretch" })}
				>
					<div mix={vstack({ gap: 2, align: "stretch" })}>
						<Label htmlFor="invite-emails">Email addresses</Label>
						<Input
							id="invite-emails"
							name="emails"
							placeholder="ana@example.com, sergio@example.com"
							aria-describedby="invite-emails-hint"
						/>
						<Description id="invite-emails-hint">
							Separate several addresses with commas.
						</Description>
					</div>
					<div mix={vstack({ gap: 2, align: "stretch" })}>
						<Label htmlFor="invite-note">Note</Label>
						<Input id="invite-note" name="note" placeholder="Optional message" />
					</div>
				</form>
				<Modal.Footer>
					<Button commandfor="invite" command="close" color="neutral" variant="outline">
						Cancel
					</Button>
					<Button type="submit" form="invite-form">
						Send invites
					</Button>
				</Modal.Footer>
				<Modal.Close commandfor="invite" aria-label="Close" />
			</Modal>
		</>
	);
}

/** A question about losing work, with the button that asks it. */
function DeleteModal() {
	return () => (
		<>
			<Button commandfor="confirm-delete" command="show-modal" color="danger" variant="outline">
				Delete project
			</Button>
			<Modal id="confirm-delete" aria-labelledby="confirm-delete-title">
				<Modal.Header>
					<Modal.Title id="confirm-delete-title">Delete Q3 roadmap?</Modal.Title>
					<Modal.Description>
						Its 48 issues and their comments are removed for everyone at Acme. This cannot be
						undone.
					</Modal.Description>
				</Modal.Header>
				<Modal.Footer>
					<Button commandfor="confirm-delete" command="close" variant="outline" color="neutral">
						Cancel
					</Button>
					<Button commandfor="confirm-delete" command="close" color="danger">
						Delete project
					</Button>
				</Modal.Footer>
				<Modal.Close commandfor="confirm-delete" aria-label="Close" />
			</Modal>
		</>
	);
}

export default {
	form: () => <InviteModal />,
	confirmDelete: () => <DeleteModal />,
	open: () => (
		<div data-story-press="[command=show-modal]">
			<InviteModal />
		</div>
	),
	confirmDeleteOpen: () => (
		<div data-story-press="[command=show-modal]">
			<DeleteModal />
		</div>
	),
} satisfies Stories;
