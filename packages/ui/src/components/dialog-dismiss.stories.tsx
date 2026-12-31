/**
 * A dialog of section links that a press outside it, or on any of the links, closes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { vstack } from "@sdxc/u/layout";

import { Button } from "./button.js";
import { DialogDismiss } from "./dialog-dismiss.js";
import { Dialog } from "./dialog.js";
import { Link } from "./link.js";

/** A page's section links in a dialog; `open` presses the button as the story loads. */
function SectionMenu(handle: Handle<{ open?: boolean }>) {
	return () => (
		<>
			<Button
				commandfor="section-menu"
				command="show-modal"
				data-story-press={handle.props.open ? "" : undefined}
			>
				Menu
			</Button>
			<Dialog id="section-menu" aria-labelledby="section-menu-title">
				<Dialog.Header>
					<Dialog.Title id="section-menu-title">Menu</Dialog.Title>
				</Dialog.Header>
				<nav mix={vstack({ gap: 2, align: "start" })}>
					<Link href="#features">Features</Link>
					<Link href="#pricing">Pricing</Link>
					<Link href="#faq">FAQ</Link>
				</nav>
				<Dialog.Close commandfor="section-menu" aria-label="Close" />
				<DialogDismiss />
			</Dialog>
		</>
	);
}

export default {
	sectionMenu: () => <SectionMenu />,
	open: () => <SectionMenu open />,
} satisfies Stories;
