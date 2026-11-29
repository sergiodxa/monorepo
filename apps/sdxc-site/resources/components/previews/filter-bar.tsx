/**
 * Live preview for `FilterBar` with every part in place: count tabs (one empty), search, status,
 * region and tag facets, the View menu holding sort, density and auto-refresh, the last-updated
 * time as status, and the applied filters as chips with Clear filters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "remix/component";

import { AutoRefresh } from "@sdxc/ui/app/auto-refresh";
import { FilterBar } from "@sdxc/ui/app/filter-bar";
import { ViewOptions } from "@sdxc/ui/app/view-options";
import { StatusDot } from "@sdxc/ui/status-dot";

/** The page the bar reads its applied values from. */
const URL_NOW = "/examples/monitors?state=active&status=down&status=degraded&region=fra";

/** The facets a monitors list offers, counted over the active monitors. */
const FACETS: {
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

/** The source the page shows, matching the markup below. */
const CODE = `<FilterBar id="monitors" url={request.url}>
	<FilterBar.Toolbar aria-label="Filter monitors">
		<FilterBar.Tabs aria-label="Monitor states">
			<FilterBar.Tab href="?state=active" count={1213} current>Active</FilterBar.Tab>
			<FilterBar.Tab href="?state=paused" count={41}>Paused</FilterBar.Tab>
			<FilterBar.Tab href="?state=archived" count={0}>Archived</FilterBar.Tab>
		</FilterBar.Tabs>
		<FilterBar.Search aria-label="Search monitors" placeholder="Search monitors…" />
		<FilterBar.Facets>
			{facets.map((facet) => (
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
			<AutoRefresh {...refresh}><AutoRefresh.Status label="Updated {time}" /></AutoRefresh>
		</FilterBar.Status>
		<FilterBar.ViewTrigger>View</FilterBar.ViewTrigger>
		<FilterBar.ViewMenu aria-label="View">
			<FilterBar.Sort defaultValue="name">
				<FilterBar.SortLabel>Sort by</FilterBar.SortLabel>
				<FilterBar.SortOption value="name">Name</FilterBar.SortOption>
				<FilterBar.SortOption value="-checked">Last checked</FilterBar.SortOption>
				<FilterBar.SortOption value="-incidents">Most incidents</FilterBar.SortOption>
			</FilterBar.Sort>
			<ViewOptions id="monitors-view" url={request.url} aria-label="Display">
				<ViewOptions.Field>
					<ViewOptions.Label>Density</ViewOptions.Label>
					<ViewOptions.Segmented name="density" defaultValue="compact">
						<ViewOptions.Option value="compact">Compact</ViewOptions.Option>
						<ViewOptions.Option value="comfortable">Comfortable</ViewOptions.Option>
					</ViewOptions.Segmented>
				</ViewOptions.Field>
				<ViewOptions.Actions><ViewOptions.Apply>Apply</ViewOptions.Apply></ViewOptions.Actions>
			</ViewOptions>
			<AutoRefresh {...refresh}>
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
</FilterBar>`;

/** The auto-refresh control's shared settings, drawn twice: its intervals in the View menu, its time as status. */
const REFRESH = {
	id: "preview-monitors-refresh",
	url: URL_NOW,
	defaultValue: 30,
	refreshedAt: new Date("2026-11-01T12:46:00Z"),
	locale: "en-US",
	timeZone: "UTC",
};

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<FilterBar id="preview-monitors" url={URL_NOW} locale="en-US">
			<FilterBar.Toolbar aria-label="Filter monitors">
				<FilterBar.Tabs aria-label="Monitor states">
					<FilterBar.Tab href="/examples/monitors?state=active" count={1213} current>
						Active
					</FilterBar.Tab>
					<FilterBar.Tab href="/examples/monitors?state=paused" count={41}>
						Paused
					</FilterBar.Tab>
					<FilterBar.Tab href="/examples/monitors?state=archived" count={0}>
						Archived
					</FilterBar.Tab>
				</FilterBar.Tabs>
				<FilterBar.Search aria-label="Search monitors" placeholder="Search monitors…" />
				<FilterBar.Facets>
					{FACETS.map((facet) => (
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
					<ViewOptions id="preview-monitors-view" url={URL_NOW} aria-label="Display">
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
};
