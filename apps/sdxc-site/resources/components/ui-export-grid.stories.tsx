/**
 * The gallery of what the component package exports beside its components, one grid per kind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import UiExportGrid from "~/resources/components/ui-export-grid";

export default {
	mixins: () => (
		<UiExportGrid
			subpath="mixins"
			entries={[
				{ title: "autoFocus", href: "/pkg/ui/mixins/autoFocus" },
				{ title: "somethingWithoutADrawingAndALongName", href: "/pkg/ui/mixins/something" },
			]}
		/>
	),
	behaviors: () => (
		<UiExportGrid
			subpath="behaviors"
			entries={[{ title: "ListSelection", href: "/pkg/ui/behaviors/ListSelection" }]}
		/>
	),
	animations: () => (
		<UiExportGrid
			subpath="animations"
			entries={[{ title: "fadeIn", href: "/pkg/ui/animations/fadeIn" }]}
		/>
	),
	styles: () => (
		<UiExportGrid
			subpath="styles"
			entries={[{ title: "displayHeading", href: "/pkg/ui/styles/displayHeading" }]}
		/>
	),
} satisfies Stories;
