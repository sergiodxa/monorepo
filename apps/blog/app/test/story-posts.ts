/**
 * The posts the stories of the search and its dialog find, one of each kind, and what a search
 * over them answers, built the way the search's controllers build it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Pagination } from "@sdxc/pagination";
import { unwrap } from "@sdxc/result";

import type { Kind } from "~/app/models/kinds";

import { SearchViewModel } from "~/app/http/view-models/search";
import { KINDS } from "~/app/models/kinds";
import { PostSearch } from "~/app/models/search";

/** What every hit below shares unless it says otherwise. */
const HIT = { excerpt: undefined, tags: [], publishedAt: "2026-11-28T09:00:00.000Z" };

/** One published post of every kind, all of them about streams. */
const HITS: Array<PostSearch.Hit> = [
	{
		...HIT,
		id: "article",
		kind: "article",
		title: "Streaming HTML from a Worker",
		slug: "streaming-html-from-a-worker",
		url: "/articles/streaming-html-from-a-worker",
		excerpt: "Send the head of the page before the data is ready, so the browser starts early.",
		body: "The first bytes decide how fast a page feels. **Streaming** them costs one line.",
	},
	{
		...HIT,
		id: "tutorial",
		kind: "tutorial",
		title:
			"Read a very large upload as a stream, validate it while it arrives and answer before the last byte",
		slug: "read-a-large-upload",
		url: "/tutorials/read-a-large-upload",
		body: "A form with a file reaches the server as a body that can be read in parts, and streaming it keeps the memory a request takes small whatever the size of the file somebody picked.",
		tags: ["Remix"],
	},
	{
		...HIT,
		id: "glossary",
		kind: "glossary",
		title: "Backpressure",
		slug: "backpressure",
		url: "/glossary#backpressure",
		body: "How the reader of a stream tells its writer to slow down.",
		publishedAt: "2026-02-03T09:00:00.000Z",
	},
	{
		...HIT,
		id: "bookmark",
		kind: "bookmark",
		title: "example.com/streams/everything-there-is-to-know-about-them-in-one-long-address",
		slug: "streams",
		url: "https://example.com/streams/everything-there-is-to-know-about-them-in-one-long-address",
		body: "example.com/streams",
	},
	{
		...HIT,
		id: "til",
		kind: "til",
		title: "A stream can be teed only once",
		slug: "a-stream-can-be-teed-only-once",
		url: "/til/a-stream-can-be-teed-only-once",
		body: "After `tee()` the original stream is locked.",
		publishedAt: null,
	},
];

/** The matches of a search for streams: how many there are, and the first ones. */
function firstPage(query: string, total: number, page: number) {
	return {
		query,
		parsed: unwrap(PostSearch.parse(query))!,
		page: {
			items: total === 0 ? [] : HITS,
			pagination: new Pagination({ page, perPage: 5, total }),
		},
	};
}

/**
 * What `/search` shows for a query.
 *
 * @param query The text searched for.
 * @param total How many posts match; the page always lists the sample ones.
 * @param page Which page of them is open.
 * @param topic What the author can do with the search; nothing for a reader.
 */
export function searchModel(
	query: string,
	total: number,
	page = 1,
	topic: SearchViewModel.TopicLink | null = null,
): SearchViewModel.Model {
	let url = new URL(`https://example.com/search?${new URLSearchParams({ q: query })}`);
	return SearchViewModel.results({ ...firstPage(query, total, page), url, topic });
}

/**
 * What the search dialog shows for a query, with a tab per kind.
 *
 * @param query The text searched for.
 * @param total How many posts match.
 * @param kind The tab that is open; every kind by default.
 */
export function suggestionsModel(
	query: string,
	total: number,
	kind: Kind | null = null,
): SearchViewModel.Suggestions {
	let matches = firstPage(query, total, 1);
	let items = kind === null ? matches.page.items : HITS.filter((hit) => hit.kind === kind);
	let counts = Object.fromEntries(
		KINDS.map((each) => [
			each,
			total === 0 ? 0 : HITS.filter((hit) => hit.kind === each).length * Math.ceil(total / 5),
		]),
	) as Record<Kind, number>;
	return SearchViewModel.suggestions({
		...matches,
		page: { ...matches.page, items },
		kind,
		counts,
	});
}
