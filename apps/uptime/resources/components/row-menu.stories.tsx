/**
 * A row's overflow menu, closed and opened over the row.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle } from "remix/component";

import { Menu, Text } from "@sdxc/ui";

import RowMenu from "~/resources/components/row-menu";

/** A menu with an edit link and a delete button. */
function Actions(handle: Handle<{ press?: string }>) {
	return () => (
		<div data-story-press={handle.props.press}>
			<RowMenu id="row-actions" label="Actions for Home page">
				<Menu.Item href="/edit">Edit</Menu.Item>
				<Menu.Item danger>Delete</Menu.Item>
			</RowMenu>
			<Text>Home page</Text>
		</div>
	);
}

export default {
	closed: () => <Actions />,
	opened: () => <Actions press='[commandfor="row-actions"]' />,
} satisfies Stories;
