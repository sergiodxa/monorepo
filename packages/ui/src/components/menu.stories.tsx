/**
 * The menu behind the button that opens it, closed and open, with sections, shortcuts and a
 * disabled item.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { ChevronDownIcon, CopyIcon, PencilIcon, ShareIcon, TrashIcon } from "@sdxc/icons";
import { grow } from "@sdxc/u/layout";

import { Button } from "./button.js";
import { Header } from "./header.js";
import { Keyboard } from "./keyboard.js";
import { Menu } from "./menu.js";
import { Section } from "./section.js";

/** What can be done to an issue; `open` presses the button as the story loads. */
function IssueMenu(handle: Handle<{ open?: boolean }>) {
	return () => (
		<>
			<Button
				commandfor="issue-menu"
				command="toggle-popover"
				variant="outline"
				data-story-press={handle.props.open ? "" : undefined}
			>
				Issue actions
				<ChevronDownIcon />
			</Button>
			<Menu id="issue-menu" aria-label="Issue actions" placement="bottom">
				<Section aria-labelledby="issue-menu-edit">
					<Header id="issue-menu-edit">Edit</Header>
					<Menu.Item href="/issues/482/edit">
						<PencilIcon />
						<span mix={grow()}>Rename</span>
						<Keyboard>R</Keyboard>
					</Menu.Item>
					<Menu.Item>
						<CopyIcon />
						<span mix={grow()}>Copy link</span>
						<Keyboard>⌘C</Keyboard>
					</Menu.Item>
					<Menu.Item disabled>
						<ShareIcon />
						<span mix={grow()}>Share externally</span>
					</Menu.Item>
				</Section>
				<Menu.Separator />
				<Menu.Item danger>
					<TrashIcon />
					<span mix={grow()}>Delete issue</span>
				</Menu.Item>
			</Menu>
		</>
	);
}

export default {
	sections: () => <IssueMenu />,
	open: () => <IssueMenu open />,
} satisfies Stories;
