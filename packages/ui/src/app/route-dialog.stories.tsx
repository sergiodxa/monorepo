/**
 * An edit form an address opens over its page: as the server renders it for that address, and behind
 * a link that stands in for the navigation.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, css, on } from "@remix-run/component";
import { m } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";

import { Button } from "../components/button.js";
import { Dialog } from "../components/dialog.js";
import { LinkButton } from "../components/link-button.js";
import { TextField } from "../components/text-field.js";

import { RouteDialog } from "./route-dialog.js";

/** The dialog both stories open; its Cancel and Save carry `data-cancel`. */
function EditEvent(_handle: Handle) {
	return () => (
		<RouteDialog
			id="edit-event"
			closeHref="/week"
			closeLabel="Close"
			aria-labelledby="edit-event-title"
		>
			<form method="post" action="?" mix={css({ display: "grid", gap: "1rem" })}>
				<Dialog.Header>
					<Dialog.Title id="edit-event-title">Edit event</Dialog.Title>
					<Dialog.Description>
						Reload or share the address and it opens the same way.
					</Dialog.Description>
				</Dialog.Header>
				<TextField name="title" defaultValue="Design review">
					<TextField.Label>Title</TextField.Label>
				</TextField>
				<Dialog.Footer>
					<LinkButton href="/week" variant="outline" color="neutral" data-cancel="">
						Cancel
					</LinkButton>
					<Button type="submit" data-cancel="">
						Save
					</Button>
				</Dialog.Footer>
			</form>
		</RouteDialog>
	);
}

/** Keeps the open state the address would hold, so opening and closing stay on the story. */
export const EditLink = clientEntry(import.meta.url, function EditLink(handle: Handle) {
	let open = false;

	/** Opens or closes the dialog in place of the navigation. */
	function toggle(event: Event) {
		event.preventDefault();
		open = !open;
		void handle.update();
	}

	return () => (
		<>
			<a
				href="/week?edit=42"
				mix={[
					css({ fontWeight: "600", color: "var(--ui-brand-fg)" }),
					on<HTMLAnchorElement, "click">("click", toggle),
				]}
			>
				Edit “Design review”
			</a>
			{open ? (
				<div
					mix={on("click", (event) => {
						if (!(event.target instanceof Element)) return;
						if (event.target.closest("[data-route-dialog-close], [data-cancel]")) toggle(event);
					})}
				>
					<EditEvent />
				</div>
			) : null}
		</>
	);
});

export default {
	openedByItsAddress: () => (
		<>
			<h1 mix={[m(0), text("xl"), weight("semibold")]}>This week</h1>
			<ul>
				<li>Monday 10:00, Design review</li>
				<li>Wednesday 15:30, Incident retrospective</li>
				<li>Friday 9:00, Release planning</li>
			</ul>
			<EditEvent />
		</>
	),
	pressTheLink: () => <EditLink />,
} satisfies Stories;
