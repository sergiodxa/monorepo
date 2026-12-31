/**
 * A namespace's foundations as the site publishes them: the general components, and the landing
 * kit, which points at the showcase too.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StoryBlock } from "~/app/test/stories";
import { FOUNDATIONS } from "~/resources/content/foundations";
import FoundationsView from "~/resources/views/reference/foundations";

const LINKS = {
	href: "#foundations",
	themingHref: "#theming",
	markdownHref: "#markdown",
	markdownUrl: "https://example.com/foundations.md",
	sourceUrl: "https://example.com/source",
};

export default {
	components: () => (
		<StoryBlock column>
			{FOUNDATIONS.filter((entry) => entry.module === "components").map((entry) => (
				<FoundationsView key={entry.slug} {...LINKS} foundations={entry} />
			))}
		</StoryBlock>
	),
	landing: () => (
		<StoryBlock column>
			{FOUNDATIONS.filter((entry) => entry.module === "landing").map((entry) => (
				<FoundationsView key={entry.slug} {...LINKS} foundations={entry} />
			))}
		</StoryBlock>
	),
} satisfies Stories;
