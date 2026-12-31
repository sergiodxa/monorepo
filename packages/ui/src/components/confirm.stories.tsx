/**
 * Confirmations behind the button that asks for them: one that reports the decision, one that wants
 * a name typed back, one in the brand color, one that submits a form, and the panel open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, on } from "@remix-run/component";
import { fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { text } from "@sdxc/u/typography";

import { Button } from "./button.js";
import { Confirm } from "./confirm.js";

/** A subscription cancellation hydrated so the decision reports itself; `open` asks as the story loads. */
export const CancelSubscription = clientEntry(
	import.meta.url,
	function CancelSubscription(handle: Handle<{ open?: boolean }>) {
		let outcome = "No decision yet.";

		/** Records which control closed the panel. */
		function settle(next: string) {
			outcome = next;
			void handle.update();
		}

		return () => (
			<div mix={vstack({ gap: 3, align: "start" })}>
				<Button
					commandfor="cancel-plan"
					command="show-modal"
					color="danger"
					variant="outline"
					data-story-press={handle.props.open ? "" : undefined}
				>
					Cancel subscription
				</Button>
				<Confirm id="cancel-plan" color="danger">
					<Confirm.Header>
						<Confirm.Title>Cancel the Team plan?</Confirm.Title>
						<Confirm.Description>
							Billing stops at the end of the period on 30 September. The workspace keeps read
							access, and the nine seats over the free limit lose theirs that day.
						</Confirm.Description>
					</Confirm.Header>
					<Confirm.Footer>
						<Confirm.Cancel
							mix={on<HTMLButtonElement, "click">("click", () => settle("Still on the Team plan."))}
						>
							Keep the plan
						</Confirm.Cancel>
						<Confirm.Action
							mix={on<HTMLButtonElement, "click">("click", () =>
								settle("Cancellation scheduled for 30 September."),
							)}
						>
							Cancel the plan
						</Confirm.Action>
					</Confirm.Footer>
				</Confirm>
				<p mix={[text("sm"), fg("neutral")]}>{outcome}</p>
			</div>
		);
	},
);

export default {
	reportsTheDecision: () => <CancelSubscription />,
	typeToConfirm: () => (
		<>
			<Button commandfor="delete-team" command="show-modal" color="danger" variant="outline">
				Delete team
			</Button>
			<Confirm id="delete-team">
				<Confirm.Form action="/teams/acme-ops/delete">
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
	brandColor: () => (
		<>
			<Button commandfor="publish-post" command="show-modal">
				Publish
			</Button>
			<Confirm id="publish-post" color="brand">
				<Confirm.Header>
					<Confirm.Title>Publish “Shipping the Acme 2.0 editor”?</Confirm.Title>
				</Confirm.Header>
				<Confirm.Footer>
					<Confirm.Cancel>Keep editing</Confirm.Cancel>
					<Confirm.Action>Publish</Confirm.Action>
				</Confirm.Footer>
			</Confirm>
		</>
	),
	submitsAForm: () => (
		<>
			<Button commandfor="revoke-session" command="show-modal" variant="outline" color="neutral">
				Sign out of MacBook Pro
			</Button>
			<Confirm id="revoke-session">
				<Confirm.Form action="/settings/sessions/macbook-pro/revoke">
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
	open: () => <CancelSubscription open />,
} satisfies Stories;
