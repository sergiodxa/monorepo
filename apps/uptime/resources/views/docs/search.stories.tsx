/**
 * Stories for the documentation's search: answers of every kind, none, and before a question is
 * asked.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import type { DocsSearchResult } from "~/app/services/docs-search";

import { STORY_T, STORY_DOC_LIST, DocsPage } from "~/app/test/stories-public";
import DocsSearchView from "~/resources/views/docs/search";

/** One answer of each kind, the matched words apart from the rest. */
const RESULTS: DocsSearchResult[] = [
	{
		href: "/docs/troubleshooting/monitor-down#compare",
		path: "/docs/troubleshooting/monitor-down",
		title: [
			{ text: "My ", match: false },
			{ text: "monitor", match: true },
			{ text: " says ", match: false },
			{ text: "down", match: true },
		],
		kind: "troubleshooting",
		section: "Compare the status code",
		snippet: [
			{ text: "When a ", match: false },
			{ text: "monitor", match: true },
			{
				text: " reports a site that opens in your browser, compare the status code it returned with the one you expected.",
				match: false,
			},
		],
	},
	{
		href: "/docs/guides/add-a-monitor",
		path: "/docs/guides/add-a-monitor",
		title: [
			{ text: "Add a ", match: false },
			{ text: "monitor", match: true },
		],
		kind: "guide",
		section: null,
		snippet: [{ text: "Watch a URL from the region closest to your visitors.", match: false }],
	},
	{
		href: "/docs/concepts/statuses",
		path: "/docs/concepts/statuses",
		title: [
			{ text: "What up, degraded and ", match: false },
			{ text: "down", match: true },
			{ text: " mean", match: false },
		],
		kind: "concept",
		section: null,
		snippet: [{ text: "How each check is judged.", match: false }],
	},
	{
		href: "/docs/api/resources/monitors",
		path: "/docs/api/resources/monitors",
		title: [{ text: "Monitors", match: true }],
		kind: "reference",
		section: "Create a monitor",
		snippet: [{ text: "Create, read and run monitors over the API.", match: false }],
	},
];

export default {
	Answers: () => (
		<DocsPage>
			<DocsSearchView
				query="monitor down"
				results={RESULTS}
				popular={STORY_DOC_LIST.slice(0, 4)}
				t={STORY_T}
			/>
		</DocsPage>
	),
	"Nothing found": () => (
		<DocsPage>
			<DocsSearchView
				query="fax machine"
				results={[]}
				popular={STORY_DOC_LIST.slice(0, 4)}
				t={STORY_T}
			/>
		</DocsPage>
	),
	"No question": () => (
		<DocsPage>
			<DocsSearchView query="" results={[]} popular={STORY_DOC_LIST.slice(0, 4)} t={STORY_T} />
		</DocsPage>
	),
} satisfies Stories;
