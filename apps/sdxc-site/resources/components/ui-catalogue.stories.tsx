/**
 * The index of the component package: its components first, then each kind of export under its own
 * title.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import UiCatalogue from "~/resources/components/ui-catalogue";

export default {
	usual: () => (
		<UiCatalogue
			components={[
				{ title: "Badge", href: "/pkg/ui/components/badge", description: "A short status." },
				{ title: "Button", href: "/pkg/ui/components/button", description: "Starts an action." },
			]}
			exports={[
				{ title: "Mixins", entries: [{ title: "autoFocus", href: "/pkg/ui/mixins/autoFocus" }] },
				{
					title: "Styles",
					entries: [{ title: "displayHeading", href: "/pkg/ui/styles/displayHeading" }],
				},
			]}
		/>
	),
} satisfies Stories;
