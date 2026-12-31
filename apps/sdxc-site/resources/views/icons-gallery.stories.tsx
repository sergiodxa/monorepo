/**
 * The icon gallery with a screenful of icons, narrowed and restyled, and with a search no icon
 * answers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { DEFAULT_ICON_STYLE } from "~/app/services/icon-style";
import { listIcons } from "~/app/services/icons";
import { StoryBlock } from "~/app/test/stories";
import IconsGalleryView from "~/resources/views/icons-gallery";

const PAGE = {
	name: "@sdxc/icons",
	description: "Lucide's icons as components, each one imported alone or rendered by its name.",
	packages: ["@sdxc/icons", "remix"],
	packageHref: "#package",
	href: "#gallery",
	markdownHref: "#markdown",
	markdownUrl: "https://example.com/gallery.md",
	sourceUrl: "https://example.com/source",
	icons: listIcons().slice(0, 60),
};

export default {
	usual: () => (
		<StoryBlock column>
			<IconsGalleryView {...PAGE} query="" style={DEFAULT_ICON_STYLE} />
		</StoryBlock>
	),
	narrowedAndRestyled: () => (
		<StoryBlock column>
			<IconsGalleryView
				{...PAGE}
				manager="bun"
				query="arrow"
				style={{ size: 32, strokeWidth: 1.5, absoluteStrokeWidth: true, color: "#b4232a" }}
			/>
		</StoryBlock>
	),
	nothingFound: () => (
		<StoryBlock column>
			<IconsGalleryView {...PAGE} query="submarine" style={DEFAULT_ICON_STYLE} />
		</StoryBlock>
	),
} satisfies Stories;
