/**
 * Live preview for `FilterLinks`: a journal's type filter with "Everything" current, the same
 * row outlined through its custom properties, and outlined links joined into one segmented
 * line by a negative overlap. Drawn in a narrow frame, each row scrolls sideways as on a phone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { FilterLinks } from "@sdxc/ui";

/** The source the page shows, matching the markup below. */
const CODE = `<FilterLinks aria-label="Filter by type">
	<FilterLinks.Link href="?type=all" current>
		Everything <FilterLinks.Count>86</FilterLinks.Count>
	</FilterLinks.Link>
	<FilterLinks.Link href="?type=essays">
		Essays <FilterLinks.Count>24</FilterLinks.Count>
	</FilterLinks.Link>
	…
</FilterLinks>

<FilterLinks
	aria-label="Filter by type, outlined"
	mix={[
		raw({
			"--ui-filter-links-link-radius": "0.25rem",
			"--ui-filter-links-link-border-width": "1px",
			"--ui-filter-links-link-border-color": "var(--ui-neutral-border)",
			"--ui-filter-links-link-text-transform": "uppercase",
			"--ui-filter-links-link-letter-spacing": "0.06em",
			"--ui-filter-links-link-font-size": "0.75rem",
		}),
	]}
>
	…
</FilterLinks>

<FilterLinks
	aria-label="Filter by type, joined"
	mix={[
		raw({
			"--ui-filter-links-gap": "0",
			"--ui-filter-links-link-overlap": "-1px",
			"--ui-filter-links-link-radius": "0",
			"--ui-filter-links-link-border-width": "1px",
			"--ui-filter-links-link-border-color": "var(--ui-neutral-border)",
		}),
	]}
>
	…
</FilterLinks>`;

/** The filters the preview draws, one per kind of entry plus everything. */
const ITEMS = [
	{ label: "Everything", href: "?type=all", count: 86, current: true },
	{ label: "Essays", href: "?type=essays", count: 24 },
	{ label: "Guides", href: "?type=guides", count: 15 },
	{ label: "Notes", href: "?type=notes", count: 31 },
	{ label: "Links", href: "?type=links", count: 16 },
];

/** The preview's filter links, each with its count. */
function Links() {
	return () => (
		<>
			{ITEMS.map((item) => (
				<FilterLinks.Link href={item.href} current={item.current}>
					{item.label}
					<FilterLinks.Count>{item.count}</FilterLinks.Count>
				</FilterLinks.Link>
			))}
		</>
	);
}

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div
			mix={[
				raw({
					display: "grid",
					gap: "1.25rem",
					inlineSize: "100%",
					maxInlineSize: "28rem",
					paddingBlock: "1.5rem",
				}),
			]}
		>
			<FilterLinks aria-label="Filter by type">
				<Links />
			</FilterLinks>
			<FilterLinks
				aria-label="Filter by type, outlined"
				mix={[
					raw({
						"--ui-filter-links-link-radius": "0.25rem",
						"--ui-filter-links-link-border-width": "1px",
						"--ui-filter-links-link-border-color": "var(--ui-neutral-border)",
						"--ui-filter-links-link-text-transform": "uppercase",
						"--ui-filter-links-link-letter-spacing": "0.06em",
						"--ui-filter-links-link-font-size": "0.75rem",
					}),
				]}
			>
				<Links />
			</FilterLinks>
			<FilterLinks
				aria-label="Filter by type, joined"
				mix={[
					raw({
						"--ui-filter-links-gap": "0",
						"--ui-filter-links-link-overlap": "-1px",
						"--ui-filter-links-link-radius": "0",
						"--ui-filter-links-link-border-width": "1px",
						"--ui-filter-links-link-border-color": "var(--ui-neutral-border)",
					}),
				]}
			>
				<Links />
			</FilterLinks>
		</div>
	),
};
