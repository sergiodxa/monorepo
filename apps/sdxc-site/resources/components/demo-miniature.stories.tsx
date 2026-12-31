/**
 * A page shrunk to a card in its own colours, light and dark.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { Heading } from "@sdxc/ui";

import DemoMiniature from "~/resources/components/demo-miniature";
import { KEEL_THEME } from "~/resources/views/demos/keel/theme";
import { ROOFTREE_THEME } from "~/resources/views/demos/rooftree/theme";

export default {
	keel: () => (
		<div style={{ inlineSize: "20rem", maxInlineSize: "100%" }}>
			<DemoMiniature {...KEEL_THEME}>
				<div style={{ padding: "2rem" }}>
					<Heading level={2}>Bill for what they used</Heading>
				</div>
			</DemoMiniature>
		</div>
	),
	rooftree: () => (
		<div style={{ inlineSize: "20rem", maxInlineSize: "100%" }}>
			<DemoMiniature {...ROOFTREE_THEME}>
				<div style={{ padding: "2rem" }}>
					<Heading level={2}>A home for the people in it</Heading>
				</div>
			</DemoMiniature>
		</div>
	),
} satisfies Stories;
