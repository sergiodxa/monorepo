/**
 * Live example for a type-to-confirm `Confirm`. Deleting a whole team is big and
 * irreversible, so a `Confirm.Phrase` keeps the confirm button disabled until the team's
 * name is typed; routine confirms leave the field out and open on Cancel instead.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Button, Confirm } from "@sdxc/ui";

/** The source the page shows, matching the markup below apart from element ids. */
const CODE = `<Button commandfor="delete-team" command="show-modal" color="danger" variant="outline">
	Delete team
</Button>

<Confirm id="delete-team">
	<Confirm.Form action="/examples/teams/acme-ops/delete">
		<Confirm.Header>
			<Confirm.Title>Delete team?</Confirm.Title>
			<Confirm.Description>
				Acme Ops, its 14 monitors, 3 status pages and 90 days of check history are deleted for everyone.
			</Confirm.Description>
		</Confirm.Header>
		<Confirm.Phrase value="acme-ops" name="confirmation">
			Type "acme-ops" to confirm
		</Confirm.Phrase>
		<Confirm.Footer>
			<Confirm.Cancel>Cancel</Confirm.Cancel>
			<Confirm.Action>Delete team</Confirm.Action>
		</Confirm.Footer>
	</Confirm.Form>
</Confirm>`;

/** What the preview registry reads: the title, the source to show, and the markup to draw. */
export default {
	title: "Type to confirm",
	code: CODE,
	render: () => (
		<>
			<Button
				commandfor="example-confirm-delete-team"
				command="show-modal"
				color="danger"
				variant="outline"
			>
				Delete team
			</Button>

			<Confirm id="example-confirm-delete-team">
				<Confirm.Form action="/examples/teams/acme-ops/delete">
					<Confirm.Header>
						<Confirm.Title>Delete team?</Confirm.Title>
						<Confirm.Description>
							Acme Ops, its 14 monitors, 3 status pages and 90 days of check history are deleted for
							everyone.
						</Confirm.Description>
					</Confirm.Header>
					<Confirm.Phrase value="acme-ops" name="confirmation">
						Type "acme-ops" to confirm
					</Confirm.Phrase>
					<Confirm.Footer>
						<Confirm.Cancel>Cancel</Confirm.Cancel>
						<Confirm.Action>Delete team</Confirm.Action>
					</Confirm.Footer>
				</Confirm.Form>
			</Confirm>
		</>
	),
};
