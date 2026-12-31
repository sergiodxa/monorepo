/**
 * The index of a catalogue: one flat list, and the same entries filed under titles.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import CatalogueIndex from "~/resources/components/catalogue-index";

/** A few entries, one described and one whose name outgrows its column. */
const ENTRIES = [
	{
		title: "Badge",
		href: "/pkg/ui/components/badge",
		description: "A short status beside a name.",
	},
	{ title: "Button", href: "/pkg/ui/components/button" },
	{ title: "AppShellNavigationSectionToggle", href: "/pkg/ui/components/toggle" },
	{ title: "Dialog", href: "/pkg/ui/components/dialog" },
];

export default {
	flat: () => <CatalogueIndex groups={ENTRIES} />,
	grouped: () => (
		<CatalogueIndex
			groups={[
				{ title: "Actions", entries: ENTRIES.slice(0, 2) },
				{ title: "Structure", entries: ENTRIES.slice(2) },
			]}
		/>
	),
	empty: () => <CatalogueIndex groups={[]} />,
} satisfies Stories;
