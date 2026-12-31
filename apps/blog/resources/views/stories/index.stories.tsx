/**
 * Stories of the page that lists every story: none yet, one on a plain cover, and several with
 * covers, long titles and a finished one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { renderPage } from "~/app/test/stories";
import { COVER, STORY } from "~/app/test/story-fiction";
import { StoriesView } from "~/resources/views/stories/index";

/** The ongoing story, with its cover. */
const ONGOING = { story: STORY, cover: COVER, chapters: 6, words: 24_240 };

/** A finished story without a cover, its title long and its summary empty. */
const COMPLETE = {
	story: {
		...STORY,
		id: "tide",
		slug: "tide",
		title: "An Incomplete Inventory of Things the Tide Has Brought Back to Cape Merrow",
		summary: "",
		status: "complete" as const,
	},
	cover: null,
	chapters: 48,
	words: 212_900,
};

export default {
	none: () => renderPage(StoriesView, { entries: [] }),
	one: () => renderPage(StoriesView, { entries: [ONGOING] }),
	several: () => renderPage(StoriesView, { entries: [COMPLETE, ONGOING] }),
} satisfies Stories;
