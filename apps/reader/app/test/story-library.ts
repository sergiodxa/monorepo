/**
 * The library every signed-in story reads from: invented feeds on `example.com` hosts, the
 * folders and labels they are filed under, and the posts they published. One set of records
 * keeps the queue, a feed's page and the settings telling the same reader's story.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { UserStore } from "~/app/models/user-store";

import { minutesAgo } from "~/app/test/story-clock";

/** One hour and one day, in the minutes {@link minutesAgo} counts. */
const HOUR = 60;
const DAY = 24 * HOUR;

/** A publisher's mark as an inline picture, so a story draws one without a request. */
function mark(letter: string, color: string): string {
	let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="${color}"/><text x="32" y="44" font-family="Georgia,serif" font-size="36" text-anchor="middle" fill="white">${letter}</text></svg>`;
	return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** A followed feed, with whatever `fields` change about it. */
export function storyFeed(fields: Partial<UserStore.FeedSummary> = {}): UserStore.FeedSummary {
	return {
		id: "feed_harbor",
		feedId: "origin_harbor",
		feedUrl: "https://harbordaily.example.com/feed.xml",
		siteUrl: "https://harbordaily.example.com/",
		title: "Harbor Daily",
		description: "News from the waterfront, the council and the ferries, every morning.",
		imageUrl: mark("H", "#1d4ed8"),
		velocity: "article",
		unreadCount: 9,
		folderId: "folder_news",
		folderTitle: "News",
		pinnedAt: null,
		notify: false,
		keepLinkParameters: false,
		postsPerDay: 14,
		...fields,
	};
}

/** The feeds the reader follows, in the order the sidebar lists them. */
export const STORY_FEEDS: UserStore.FeedSummary[] = [
	storyFeed({
		id: "feed_field",
		feedId: "origin_field",
		feedUrl: "https://fieldnotes.example.com/atom.xml",
		siteUrl: "https://fieldnotes.example.com/",
		title: "Field Notes",
		description: "Slow essays about walking.",
		imageUrl: null,
		unreadCount: 2,
		folderId: null,
		folderTitle: null,
		pinnedAt: minutesAgo(9 * DAY),
		notify: true,
		postsPerDay: 0.4,
	}),
	storyFeed(),
	storyFeed({
		id: "feed_city",
		feedId: "origin_city",
		feedUrl: "https://citydesk.example.com/rss",
		siteUrl: "https://citydesk.example.com/",
		title: "City Desk",
		imageUrl: mark("C", "#b91c1c"),
		unreadCount: 128,
		postsPerDay: 6,
	}),
	storyFeed({
		id: "feed_kettle",
		feedId: "origin_kettle",
		feedUrl: "https://kettle.example.com/releases.atom",
		siteUrl: null,
		title: "Kettle releases",
		description: null,
		imageUrl: null,
		unreadCount: 1,
		folderId: "folder_engineering",
		folderTitle: "Engineering",
		postsPerDay: 0.2,
	}),
	storyFeed({
		id: "feed_atlas",
		feedId: "origin_atlas",
		feedUrl: "https://atlas.example.com/feed",
		siteUrl: "https://atlas.example.com/",
		title: "The Atlas of Small Coastal Weather Stations and Tide Tables",
		imageUrl: mark("A", "#047857"),
		unreadCount: 0,
		folderId: null,
		folderTitle: null,
		postsPerDay: 0.01,
	}),
];

/** The folders the reader made. */
export const STORY_FOLDERS: UserStore.Folder[] = [
	{ id: "folder_news", title: "News" },
	{ id: "folder_engineering", title: "Engineering" },
];

/** The labels the reader made. */
export const STORY_TAGS: UserStore.Tag[] = [
	{ id: "tag_try", name: "To try", slug: "to try" },
	{ id: "tag_walks", name: "Walks", slug: "walks" },
	{ id: "tag_reference", name: "Reference", slug: "reference" },
];

/** One post, unread and unmarked, with whatever `fields` change about it. */
export function storyItem(fields: Partial<UserStore.Item> = {}): UserStore.Item {
	return {
		id: "item_ferry",
		feedId: "feed_harbor",
		title: "The night ferry returns after eleven winters",
		url: "https://harbordaily.example.com/2026/12/night-ferry",
		summary:
			"The council voted seven to two to bring back the last crossing of the day, starting with weekends in January.",
		author: "Mara Ellison",
		publishedAt: minutesAgo(35),
		readAt: null,
		savedAt: null,
		flaggedAt: null,
		tags: [],
		...fields,
	};
}

/** The newest posts across every feed, with each mark a row can carry on one of them. */
export const STORY_ITEMS: UserStore.Item[] = [
	storyItem(),
	storyItem({
		id: "item_route",
		feedId: "feed_field",
		title: "Walking the same route, every day, for a year",
		url: "https://fieldnotes.example.com/walking-the-same-route",
		summary: "What changes is never the path. It is the light, the shops and who says hello.",
		author: "Ines Okafor",
		publishedAt: minutesAgo(3 * HOUR),
		savedAt: minutesAgo(HOUR),
		tags: STORY_TAGS.slice(0, 2),
	}),
	storyItem({
		id: "item_kettle",
		feedId: "feed_kettle",
		title: "Kettle 4.2.0",
		url: "https://kettle.example.com/releases/4.2.0",
		summary: "Faster cold starts, a new plugin hook and fixes for three crashes on Windows.",
		author: null,
		publishedAt: minutesAgo(8 * HOUR),
		flaggedAt: minutesAgo(8 * HOUR),
	}),
	storyItem({
		id: "item_budget",
		feedId: "feed_city",
		title: "Budget talks run past midnight",
		url: "https://citydesk.example.com/budget-talks",
		summary: null,
		author: "City Desk staff",
		publishedAt: minutesAgo(1 * DAY),
		readAt: minutesAgo(20 * HOUR),
	}),
	storyItem({
		id: "item_note",
		feedId: "feed_field",
		title: "A note without an address",
		url: null,
		summary: "Some feeds publish a post that lives nowhere else, so its title is only text.",
		author: "Ines Okafor",
		publishedAt: minutesAgo(3 * DAY),
	}),
	storyItem({
		id: "item_tides",
		feedId: "feed_atlas",
		title:
			"Everything the lighthouse keepers wrote down about the tides between 1911 and 1938, transcribed, corrected against the harbor log and published in full for the first time",
		url: "https://atlas.example.com/tides",
		summary:
			"Twenty-seven years of handwritten tables, four keepers and one long argument about a barometer, with every page scanned and every correction explained where it was made.",
		author: "Station archive",
		publishedAt: minutesAgo(40 * DAY),
		readAt: minutesAgo(30 * DAY),
		savedAt: minutesAgo(30 * DAY),
		tags: STORY_TAGS,
	}),
	storyItem({
		id: "item_old",
		feedId: "feed_harbor",
		title: "Last year in the harbor, month by month",
		url: "https://harbordaily.example.com/2025/12/year",
		publishedAt: minutesAgo(345 * DAY),
	}),
];
