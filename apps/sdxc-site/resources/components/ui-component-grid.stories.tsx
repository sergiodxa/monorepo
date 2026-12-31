/**
 * The gallery of components, each tile a small drawing of one, among them a component without a
 * drawing of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import UiComponentGrid from "~/resources/components/ui-component-grid";

export default {
	usual: () => (
		<UiComponentGrid
			entries={[
				{
					title: "Badge",
					href: "/pkg/ui/components/badge",
					description: "A short status beside a name.",
				},
				{
					title: "Button",
					href: "/pkg/ui/components/button",
					description:
						"Starts an action where the reader stands, in as many tones as an action has consequences, and holds its size while the work runs.",
				},
				{ title: "Dialog", href: "/pkg/ui/components/dialog" },
				{ title: "SomethingWithoutADrawing", href: "/pkg/ui/components/something-new" },
			]}
		/>
	),
} satisfies Stories;
