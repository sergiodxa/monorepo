/**
 * The bars a demo app sets over a list: filters with tabs, chips and a view menu, the selection
 * bar with and without actions, and the refresh control's two halves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { ArchiveIcon } from "@sdxc/icons";

import { StoryBlock } from "~/app/test/stories";
import {
	DemoAutoRefresh,
	DemoFilterBar,
	DemoSelectionBar,
	DemoViewOptions,
} from "~/resources/components/demo-list-bars";

/** The list's own address, which every filter is written to. */
const LIST = "https://example.com/issues";

/** What the filter bar says. */
const FILTER_LABELS: DemoFilterBar.Labels = {
	toolbar: "Filter the issues",
	tabs: "Saved views",
	filters: "Filter",
	options: "View",
	apply: "Apply",
	is: "is",
	isAnyOf: "is any of",
	clear: "Clear filters",
	remove: "Remove",
};

/** What the view menu says. */
const VIEW_LABELS: DemoViewOptions.Labels = {
	trigger: "View",
	layout: "Layout",
	grouping: "Group by",
	ordering: "Order by",
	density: "Density",
	properties: "Show",
	apply: "Apply",
	setDefault: "Set as default",
};

/** Two fields to filter by, one of them with counts. */
const FACETS: DemoFilterBar.Facet[] = [
	{
		name: "status",
		label: "Status",
		options: [
			{ value: "open", label: "Open", count: 12 },
			{ value: "waiting", label: "Waiting on somebody else", count: 3 },
			{ value: "done", label: "Done", count: 140 },
		],
	},
	{
		name: "assignee",
		label: "Assignee",
		options: [
			{ value: "ada", label: "Ada" },
			{ value: "grace", label: "Grace" },
		],
	},
];

/** The list's saved slices, the first one open. */
const TABS: DemoFilterBar.Tab[] = [
	{ label: "All", count: 155, href: "#all", current: true },
	{ label: "Mine", count: 4, href: "#mine" },
	{ label: "Unassigned", count: 0, href: "#unassigned" },
];

/** The view menu a list offers, as the bar's options hold it. */
const VIEW_OPTIONS = (
	<DemoViewOptions
		id="story-view"
		url={LIST}
		grouping={{
			defaultValue: "status",
			options: [
				{ value: "status", label: "Status" },
				{ value: "assignee", label: "Assignee" },
				{ value: "none", label: "No grouping" },
			],
		}}
		density={{
			defaultValue: "compact",
			options: [
				{ value: "compact", label: "Compact" },
				{ value: "comfortable", label: "Comfortable" },
			],
		}}
		labels={VIEW_LABELS}
	/>
);

/** A list that reloads itself every half a minute, last read at a fixed time. */
const AUTO_REFRESH: DemoAutoRefresh.Props = {
	id: "story-refresh",
	url: LIST,
	value: 30,
	defaultValue: 30,
	options: [
		{ value: 0, label: "Off" },
		{ value: 30, label: "Every 30 seconds" },
		{ value: 60, label: "Every minute" },
	],
	refreshedAt: new Date("2026-03-02T09:30:00Z"),
	locale: "en",
	labels: { trigger: "Refresh", updated: "Updated" },
};

export default {
	autoRefresh: () => <DemoAutoRefresh {...AUTO_REFRESH} />,
	autoRefreshStatus: () => <DemoAutoRefresh {...AUTO_REFRESH} show="status" />,
	filterBar: () => (
		<StoryBlock>
			<DemoFilterBar
				id="story-filters"
				url={LIST}
				locale="en"
				tabs={TABS}
				facets={FACETS}
				search={{ label: "Search issues", placeholder: "Search by title" }}
				options={VIEW_OPTIONS}
				labels={FILTER_LABELS}
			/>
		</StoryBlock>
	),
	filterBarNarrowed: () => (
		<StoryBlock>
			<DemoFilterBar
				id="story-filters"
				url={`${LIST}?status=open&status=waiting&assignee=ada&q=cookie`}
				locale="en"
				facets={FACETS}
				search={{ label: "Search issues", placeholder: "Search by title" }}
				status="Updated a minute ago"
				collapse
				labels={FILTER_LABELS}
			/>
		</StoryBlock>
	),
	selectionBar: () => (
		<StoryBlock press='input[value="2"]'>
			<ul id="story-rows">
				<li>
					<label>
						<input type="checkbox" data-selection-item name="id" value="1" checked /> Rotate the
						signing key
					</label>
				</li>
				<li>
					<label>
						<input type="checkbox" data-selection-item name="id" value="2" /> Answer the webhook in
						time
					</label>
				</li>
			</ul>
			<DemoSelectionBar
				target="story-rows"
				locale="en"
				pagination={{ summary: "1–2 of 40", next: "#next" }}
				actions={[
					{ label: "Archive", icon: <ArchiveIcon size={16} />, name: "intent", value: "archive" },
					{ label: "Delete", name: "intent", value: "delete", danger: true },
				]}
				labels={{
					selected: "{count} selected",
					clear: "Clear selection",
					cleared: "Selection cleared",
					toolbar: "Selected issues",
					previous: "Previous page",
					next: "Next page",
				}}
			/>
		</StoryBlock>
	),
} satisfies Stories;
