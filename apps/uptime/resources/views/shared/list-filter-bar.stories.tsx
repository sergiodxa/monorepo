/**
 * The filter bar every signed-in list shares: with nothing applied, with filters applied as chips,
 * with a facet open, and folded behind one button on a narrow screen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_INTL, STORY_LOCALE } from "~/app/test/stories";
import { ListFilterBar } from "~/resources/views/shared/list-filter-bar";

const { t } = STORY_INTL;

/** What every state of the bar is shown with. */
const BAR = {
	id: "monitors",
	url: new URL("https://uptime.example.com/app/acme/monitors"),
	locale: STORY_LOCALE,
	toolbar: "Filter monitors",
	search: { label: "Name", placeholder: "Search monitors" },
	facets: [
		{
			name: "status",
			label: "Status",
			options: [
				{ value: "up", label: "Up", count: 12 },
				{ value: "degraded", label: "Degraded", count: 1 },
				{ value: "down", label: "Down", count: 0 },
			],
		},
		{
			name: "method",
			label: "Method",
			options: [
				{ value: "GET", label: "GET" },
				{ value: "POST", label: "POST" },
			],
		},
	],
	collapse: true,
	t,
};

export default {
	nothingApplied: () => <ListFilterBar {...BAR} />,
	applied: () => (
		<ListFilterBar
			{...BAR}
			url={
				new URL(
					"https://uptime.example.com/app/acme/monitors?q=checkout&status=up&status=down&method=GET",
				)
			}
		/>
	),
	facetOpen: () => (
		<div data-story-press="button[popovertarget], button[commandfor]">
			<ListFilterBar {...BAR} collapse={false} />
		</div>
	),
	searchless: () => <ListFilterBar {...BAR} search={undefined} />,
} satisfies Stories;
