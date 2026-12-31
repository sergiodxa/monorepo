/**
 * The showcase's grid of demos, full and with a single one of its kind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_SHOWCASE_ITEMS } from "~/app/test/showcase-stories";
import { StoryBlock } from "~/app/test/stories";
import ShowcaseDemos from "~/resources/views/showcase/index/demos";

const DEMOS = STORY_SHOWCASE_ITEMS.filter((item) => item.kind === "demo");

/** The samples again under other addresses, enough for more than one row. */
const MANY = ["a", "b", "c"].flatMap((copy) =>
	DEMOS.map((item) => ({ ...item, slug: `${item.slug}-${copy}` })),
);

export default {
	rows: () => (
		<StoryBlock>
			<ShowcaseDemos title="Demos" items={MANY} />
		</StoryBlock>
	),
	one: () => (
		<StoryBlock>
			<ShowcaseDemos title="Personal site demos" items={DEMOS.slice(0, 1)} />
		</StoryBlock>
	),
} satisfies Stories;
