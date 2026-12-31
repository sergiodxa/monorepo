/**
 * One button and one line of text under the site's palette and under two demos' own, which is all
 * a theme changes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { Button } from "@sdxc/ui";

import DemoTheme from "~/resources/components/demo-theme";
import { HOLLYHOCK_THEME } from "~/resources/views/demos/hollyhock/theme";
import { ROOFTREE_THEME } from "~/resources/views/demos/rooftree/theme";

export default {
	site: () => <Button color="brand">Reserve a table</Button>,
	hollyhock: () => (
		<DemoTheme {...HOLLYHOCK_THEME}>
			<Button color="brand">Reserve a table</Button>
		</DemoTheme>
	),
	rooftree: () => (
		<DemoTheme {...ROOFTREE_THEME}>
			<Button color="brand">Reserve a table</Button>
		</DemoTheme>
	),
} satisfies Stories;
