/**
 * Live example for `FilterBar` in a narrow pane: an issues list beside a detail view, its
 * facets behind one "Filters (n)" popover while the pane is under 32rem, with a search query
 * applied as a chip.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { is, maxIs } from "@sdxc/u/size";
import { FilterBar } from "@sdxc/ui/app/filter-bar";

/** The source the page shows, matching the markup below. */
const CODE = `<FilterBar id="issues" url={request.url}>
	<FilterBar.Toolbar aria-label="Filter issues">
		<FilterBar.Tabs aria-label="Issue states">
			<FilterBar.Tab href="?state=open" count={26} current>Open</FilterBar.Tab>
			<FilterBar.Tab href="?state=closed" count={2828}>Closed</FilterBar.Tab>
		</FilterBar.Tabs>
		<FilterBar.Search aria-label="Search issues" placeholder="Search…" />
		<FilterBar.Facets collapse>
			<FilterBar.FacetsTrigger>Filters</FilterBar.FacetsTrigger>
			<FilterBar.Facet name="label" label="Labels">{labelOptions}<FilterBar.Apply>Apply</FilterBar.Apply></FilterBar.Facet>
			<FilterBar.Facet name="assignee" label="Assignee">{assigneeOptions}<FilterBar.Apply>Apply</FilterBar.Apply></FilterBar.Facet>
		</FilterBar.Facets>
	</FilterBar.Toolbar>
	<FilterBar.Chips isLabel="is" isAnyOfLabel="is any of" removeLabel="Remove">
		<FilterBar.Clear>Clear filters</FilterBar.Clear>
	</FilterBar.Chips>
</FilterBar>`;

/** The facets an issues list offers, each with its values and counts. */
const FACETS = [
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

/** What the preview registry reads: the title, the source to show, and the markup to draw. */
export default {
	title: "Facets collapsed behind Filters in a narrow pane",
	code: CODE,
	render: () => (
		<div mix={[is("100%"), maxIs("26rem")]}>
			<FilterBar
				id="preview-issues"
				url="/examples/issues?state=open&label=bug&q=hydration"
				locale="en-US"
			>
				<FilterBar.Toolbar aria-label="Filter issues">
					<FilterBar.Tabs aria-label="Issue states">
						<FilterBar.Tab href="/examples/issues?state=open" count={26} current>
							Open
						</FilterBar.Tab>
						<FilterBar.Tab href="/examples/issues?state=closed" count={2828}>
							Closed
						</FilterBar.Tab>
					</FilterBar.Tabs>
					<FilterBar.Search aria-label="Search issues" placeholder="Search…" />
					<FilterBar.Facets collapse>
						<FilterBar.FacetsTrigger>Filters</FilterBar.FacetsTrigger>
						{FACETS.map((facet) => (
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
};
