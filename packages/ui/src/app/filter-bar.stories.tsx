/**
 * A monitors list's bar with every part in place, and an issues list's bar in a narrow pane, where
 * the facets move behind one Filters button.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { is, maxIs } from "@sdxc/u/size";

import { StatusDot } from "../components/status-dot.js";

import { AutoRefresh } from "./auto-refresh.js";
import { FilterBar } from "./filter-bar.js";
import { ViewOptions } from "./view-options.js";

/** The page the bar reads its applied values from. */
const MONITORS_URL = "/monitors?state=active&status=down&status=degraded&region=fra";

/** The facets a monitors list offers, counted over the active monitors. */
const MONITOR_FACETS: {
	name: string;
	label: string;
	options: { value: string; label: string; count: number; icon?: RemixNode }[];
}[] = [
	{
		name: "status",
		label: "Status",
		options: [
			{ value: "up", label: "Up", count: 1204, icon: <StatusDot color="success" /> },
			{ value: "degraded", label: "Degraded", count: 7, icon: <StatusDot color="warning" /> },
			{ value: "down", label: "Down", count: 2, icon: <StatusDot color="danger" /> },
		],
	},
	{
		name: "region",
		label: "Region",
		options: [
			{ value: "fra", label: "Frankfurt", count: 410 },
			{ value: "iad", label: "Virginia", count: 512 },
			{ value: "sin", label: "Singapore", count: 291 },
		],
	},
	{
		name: "tag",
		label: "Tags",
		options: [
			{ value: "api", label: "api", count: 88 },
			{ value: "checkout", label: "checkout", count: 12 },
			{ value: "marketing", label: "marketing", count: 31 },
		],
	},
];

/** The auto-refresh control's shared settings, drawn twice: its intervals in the View menu, its time as status. */
const REFRESH = {
	id: "monitors-refresh",
	url: MONITORS_URL,
	defaultValue: 30,
	frame: "monitor-list",
	refreshedAt: new Date("2026-11-01T12:46:00Z"),
	locale: "en-US",
	timeZone: "UTC",
};

/** The facets an issues list offers, each with its values and counts. */
const ISSUE_FACETS = [
	{
		name: "label",
		label: "Labels",
		options: [
			{ value: "bug", label: "bug", count: 9 },
			{ value: "docs", label: "docs", count: 4 },
			{ value: "good-first-issue", label: "good first issue", count: 3 },
		],
	},
	{
		name: "assignee",
		label: "Assignee",
		options: [
			{ value: "none", label: "Unassigned", count: 17 },
			{ value: "ana", label: "Ana Ruiz", count: 5 },
			{ value: "kenji", label: "Kenji Mori", count: 4 },
		],
	},
];

export default {
	monitors: () => (
		<FilterBar id="monitors" url={MONITORS_URL} locale="en-US">
			<FilterBar.Toolbar aria-label="Filter monitors">
				<FilterBar.Tabs aria-label="Monitor states">
					<FilterBar.Tab href="/monitors?state=active" count={1213} current>
						Active
					</FilterBar.Tab>
					<FilterBar.Tab href="/monitors?state=paused" count={41}>
						Paused
					</FilterBar.Tab>
					<FilterBar.Tab href="/monitors?state=archived" count={0}>
						Archived
					</FilterBar.Tab>
				</FilterBar.Tabs>
				<FilterBar.Search aria-label="Search monitors" placeholder="Search monitors…" />
				<FilterBar.Facets>
					{MONITOR_FACETS.map((facet) => (
						<FilterBar.Facet name={facet.name} label={facet.label}>
							{facet.options.map((option) => (
								<FilterBar.Option value={option.value} count={option.count} icon={option.icon}>
									{option.label}
								</FilterBar.Option>
							))}
							<FilterBar.Apply>Apply</FilterBar.Apply>
						</FilterBar.Facet>
					))}
				</FilterBar.Facets>
				<FilterBar.Status>
					<AutoRefresh {...REFRESH}>
						<AutoRefresh.Status label="Updated {time}" />
					</AutoRefresh>
				</FilterBar.Status>
				<FilterBar.ViewTrigger>View</FilterBar.ViewTrigger>
				<FilterBar.ViewMenu aria-label="View">
					<FilterBar.Sort defaultValue="name">
						<FilterBar.SortLabel>Sort by</FilterBar.SortLabel>
						<FilterBar.SortOption value="name">Name</FilterBar.SortOption>
						<FilterBar.SortOption value="-checked">Last checked</FilterBar.SortOption>
						<FilterBar.SortOption value="-incidents">Most incidents</FilterBar.SortOption>
					</FilterBar.Sort>
					<ViewOptions id="monitors-view" url={MONITORS_URL} aria-label="Display">
						<ViewOptions.Field>
							<ViewOptions.Label>Density</ViewOptions.Label>
							<ViewOptions.Segmented name="density" defaultValue="compact">
								<ViewOptions.Option value="compact">Compact</ViewOptions.Option>
								<ViewOptions.Option value="comfortable">Comfortable</ViewOptions.Option>
							</ViewOptions.Segmented>
						</ViewOptions.Field>
						<ViewOptions.Actions>
							<ViewOptions.Apply>Apply</ViewOptions.Apply>
						</ViewOptions.Actions>
					</ViewOptions>
					<AutoRefresh {...REFRESH}>
						<AutoRefresh.Choices>
							<AutoRefresh.Label>Auto-refresh</AutoRefresh.Label>
							<AutoRefresh.Option value={0}>Off</AutoRefresh.Option>
							<AutoRefresh.Option value={30}>30s</AutoRefresh.Option>
							<AutoRefresh.Option value={60}>1m</AutoRefresh.Option>
						</AutoRefresh.Choices>
					</AutoRefresh>
				</FilterBar.ViewMenu>
			</FilterBar.Toolbar>
			<FilterBar.Chips isLabel="is" isAnyOfLabel="is any of" removeLabel="Remove">
				<FilterBar.Clear>Clear filters</FilterBar.Clear>
			</FilterBar.Chips>
		</FilterBar>
	),
	narrowPane: () => (
		<div mix={[is("100%"), maxIs("26rem")]}>
			<FilterBar id="issues" url="/issues?state=open&label=bug&q=hydration" locale="en-US">
				<FilterBar.Toolbar aria-label="Filter issues">
					<FilterBar.Tabs aria-label="Issue states">
						<FilterBar.Tab href="/issues?state=open" count={26} current>
							Open
						</FilterBar.Tab>
						<FilterBar.Tab href="/issues?state=closed" count={2828}>
							Closed
						</FilterBar.Tab>
					</FilterBar.Tabs>
					<FilterBar.Search aria-label="Search issues" placeholder="Search…" />
					<FilterBar.Facets collapse>
						<FilterBar.FacetsTrigger>Filters</FilterBar.FacetsTrigger>
						{ISSUE_FACETS.map((facet) => (
							<FilterBar.Facet name={facet.name} label={facet.label}>
								{facet.options.map((option) => (
									<FilterBar.Option value={option.value} count={option.count}>
										{option.label}
									</FilterBar.Option>
								))}
								<FilterBar.Apply>Apply</FilterBar.Apply>
							</FilterBar.Facet>
						))}
					</FilterBar.Facets>
				</FilterBar.Toolbar>
				<FilterBar.Chips isLabel="is" isAnyOfLabel="is any of" removeLabel="Remove">
					<FilterBar.Clear>Clear filters</FilterBar.Clear>
				</FilterBar.Chips>
			</FilterBar>
		</div>
	),
} satisfies Stories;
