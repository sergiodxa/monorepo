/**
 * Filters with their counts in the default look, restyled as outlined and as joined links, and
 * wrapped onto more lines where the others scroll sideways.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";
import { maxIs } from "@sdxc/u/size";

import { FilterLinks } from "./filter-links.js";

/** One filter per kind of entry, after the one that shows everything. */
const FILTERS = [
	{ label: "Everything", href: "/library", count: 86, current: true },
	{ label: "Essays", href: "/library?type=essays", count: 24 },
	{ label: "Guides", href: "/library?type=guides", count: 15 },
	{ label: "Notes", href: "/library?type=notes", count: 31 },
	{ label: "Links", href: "/library?type=links", count: 16 },
];

/** The links every story shows inside its own row. */
function Filters() {
	return () => (
		<>
			{FILTERS.map((filter) => (
				<FilterLinks.Link key={filter.href} href={filter.href} current={filter.current}>
					{filter.label} <FilterLinks.Count>{filter.count}</FilterLinks.Count>
				</FilterLinks.Link>
			))}
		</>
	);
}

export default {
	pills: () => (
		<FilterLinks aria-label="Filter by type">
			<Filters />
		</FilterLinks>
	),
	outlined: () => (
		<FilterLinks
			aria-label="Filter by type"
			mix={css({
				"--ui-filter-links-link-radius": "0.25rem",
				"--ui-filter-links-link-border-width": "1px",
				"--ui-filter-links-link-border-color": "var(--ui-neutral-border)",
				"--ui-filter-links-link-text-transform": "uppercase",
				"--ui-filter-links-link-letter-spacing": "0.06em",
				"--ui-filter-links-link-font-size": "0.75rem",
			})}
		>
			<Filters />
		</FilterLinks>
	),
	joined: () => (
		<FilterLinks
			aria-label="Filter by type"
			mix={css({
				"--ui-filter-links-gap": "0",
				"--ui-filter-links-link-overlap": "-1px",
				"--ui-filter-links-link-radius": "0",
				"--ui-filter-links-link-border-width": "1px",
				"--ui-filter-links-link-border-color": "var(--ui-neutral-border)",
			})}
		>
			<Filters />
		</FilterLinks>
	),
	wrapped: () => (
		<FilterLinks aria-label="Filter by type" wrap mix={maxIs("20rem")}>
			<Filters />
		</FilterLinks>
	),
} satisfies Stories;
