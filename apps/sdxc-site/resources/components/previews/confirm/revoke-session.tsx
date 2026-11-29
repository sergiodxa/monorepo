/**
 * Live example for a `Confirm` that submits a form. A `Confirm.Form` turns the confirm button
 * into a submit for a POST carrying the hidden fields written inside it, so confirming reaches the server
 * as a plain request and the example is markup that needs no island.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Button, Confirm } from "@sdxc/ui";

/** The source the page shows, matching the markup below apart from element ids. */
const CODE = `<Button commandfor="revoke-session" command="show-modal" variant="outline" color="neutral">
	Sign out of MacBook Pro
</Button>

<Confirm id="revoke-session">
	<Confirm.Form action="/examples/settings/sessions/macbook-pro/revoke">
		<input type="hidden" name="csrf" value="b1f4c9e2" />
		<Confirm.Header>
			<Confirm.Title>Sign out of MacBook Pro?</Confirm.Title>
		</Confirm.Header>
		<Confirm.Footer>
			<Confirm.Cancel>Stay signed in</Confirm.Cancel>
			<Confirm.Action>Sign out</Confirm.Action>
		</Confirm.Footer>
	</Confirm.Form>
</Confirm>`;

/** What the preview registry reads: the title, the source to show, and the markup to draw. */
export default {
	title: "Submitting a form",
	code: CODE,
	render: () => (
		<>
			<Button
				commandfor="example-confirm-revoke-session"
				command="show-modal"
				variant="outline"
				color="neutral"
			>
				Sign out of MacBook Pro
			</Button>

			<Confirm id="example-confirm-revoke-session">
				<Confirm.Form action="/examples/settings/sessions/macbook-pro/revoke">
					<input type="hidden" name="csrf" value="b1f4c9e2" />
					<Confirm.Header>
						<Confirm.Title>Sign out of MacBook Pro?</Confirm.Title>
					</Confirm.Header>
					<Confirm.Footer>
						<Confirm.Cancel>Stay signed in</Confirm.Cancel>
						<Confirm.Action>Sign out</Confirm.Action>
					</Confirm.Footer>
				</Confirm.Form>
			</Confirm>
		</>
	),
};
