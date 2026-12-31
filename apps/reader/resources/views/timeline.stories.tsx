/**
 * Stories of a list of posts on its own: its rows across feeds and inside one, with labels, with
 * marks that can only be looked at, and each way a page of it can begin and end.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import {
	STORY_MIDDLE,
	STORY_PLACEMENT,
	STORY_TAGGING,
	STORY_TIMELINE_COPY,
	storyEntries,
} from "~/app/test/stories";
import { storyItem } from "~/app/test/story-library";
import Timeline from "~/resources/views/timeline";

/** One post whose every word is as long as a publisher makes it. */
const LONG = storyItem({
	id: "item_long",
	title:
		"https://harbordaily.example.com/2026/12/the-night-ferry-returns-after-eleven-winters-and-everything-else",
	author: "Mara Ellison, Ines Okafor, Dana Whitfield and the City Desk weekend team",
});

export default {
	acrossFeeds: () => (
		<Timeline entries={storyEntries()} copy={STORY_TIMELINE_COPY} {...STORY_PLACEMENT} />
	),
	insideOneFeed: () => (
		<Timeline
			entries={storyEntries([LONG, storyItem(), storyItem({ id: "item_anon", author: null })], {
				source: "author",
			})}
			copy={STORY_TIMELINE_COPY}
			{...STORY_PLACEMENT}
		/>
	),
	withLabels: () => (
		<Timeline
			entries={storyEntries(undefined, { tagging: true })}
			copy={STORY_TIMELINE_COPY}
			tagging={STORY_TAGGING}
			{...STORY_PLACEMENT}
		/>
	),
	withoutSaving: () => (
		<Timeline
			entries={storyEntries()}
			copy={STORY_TIMELINE_COPY}
			saving={false}
			{...STORY_PLACEMENT}
		/>
	),
	onlyLooking: () => (
		<Timeline
			entries={storyEntries().map((entry) => ({ ...entry, isFixed: true }))}
			copy={STORY_TIMELINE_COPY}
			{...STORY_PLACEMENT}
		/>
	),
	middlePage: () => (
		<Timeline entries={storyEntries()} copy={STORY_TIMELINE_COPY} {...STORY_MIDDLE} />
	),
	onePost: () => (
		<Timeline
			entries={storyEntries([storyItem()])}
			copy={STORY_TIMELINE_COPY}
			{...STORY_PLACEMENT}
		/>
	),
} satisfies Stories;
