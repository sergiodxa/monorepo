/**
 * Stories of the small pieces the bands share: the link to read more, and the list of points in a
 * column and in a row.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_T, StoryBand } from "~/app/test/stories";
import { Checks, MoreLink } from "~/resources/components/marketing/bands";
import routes from "~/routes/web";

/** The points a band lists. */
const POINTS = [
	STORY_T("landing.features.cards.search.title"),
	STORY_T("landing.features.cards.filters.title"),
	STORY_T("landing.features.cards.organize.title"),
];

export default {
	moreLink: () => (
		<StoryBand padded>
			<MoreLink href={routes.docs.index.href()} label="Read the guide" />
		</StoryBand>
	),
	checks: () => (
		<StoryBand padded>
			<Checks items={POINTS} />
		</StoryBand>
	),
	checksInARow: () => (
		<StoryBand padded>
			<Checks items={POINTS} horizontal />
		</StoryBand>
	),
} satisfies Stories;
