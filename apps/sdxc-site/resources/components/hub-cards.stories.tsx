/**
 * A hub's two kinds of card, and the odd one out at the end of a row.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StoryBlock } from "~/app/test/stories";
import HubCards from "~/resources/components/hub-cards";

const CARDS = [
	{ title: "Conventions", href: "#a", description: "Results and exports.", count: "4 guides" },
	{
		title: "Identity and security",
		href: "#b",
		description:
			"Sessions, signed cookies, passkeys, and the checks that run before any is trusted.",
		count: "12 guides",
	},
	{ title: "Releases", href: "#c", description: "How versions are named.", count: "1 guide" },
];

export default {
	start: () => (
		<StoryBlock column>
			<HubCards
				kind="start"
				title="Start here"
				cards={CARDS.map((card) => ({ ...card, count: undefined, eyebrow: "Getting started" }))}
			/>
		</StoryBlock>
	),
	sections: () => (
		<StoryBlock column>
			<HubCards kind="sections" title="Browse by topic" cards={CARDS} />
		</StoryBlock>
	),
} satisfies Stories;
