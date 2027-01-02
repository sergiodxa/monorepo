/**
 * The filter links the demo blogs draw from a computed list: each entry becomes a
 * `FilterLinks.Link` with its count, so every blog narrows its feed, archive and search the
 * same way while each keeps the helper that builds its own entries.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "remix/component";

import { FilterLinks } from "@sdxc/ui";

/** One filter a blog computes: where it leads, what it says, and how many posts it keeps. */
export interface FilterItem {
	/** What the link says; a node may lead with a mark of its own. */
	label: RemixNode;
	href: string;
	count?: number;
	/** The filter the page is showing. */
	current?: boolean;
	/** Styles for this one link, such as a heavier weight on the current one. */
	mix?: TagProps<"a">["mix"];
}

/** Props {@link FilterItems} reads. */
export interface FilterItemsProps {
	items: FilterItem[];
}

/**
 * Draws each entry as a filter link inside a `FilterLinks`, its count after the label.
 *
 * @param handle Runtime handle carrying the entries.
 * @returns The render function producing the links.
 * @example <FilterLinks aria-label="Filter by type"><FilterItems items={items} /></FilterLinks>
 */
export function FilterItems(handle: Handle<FilterItemsProps>) {
	return () => (
		<>
			{handle.props.items.map((item) => (
				<FilterLinks.Link href={item.href} current={item.current} mix={item.mix}>
					{item.label}
					{item.count === undefined ? null : <FilterLinks.Count>{item.count}</FilterLinks.Count>}
				</FilterLinks.Link>
			))}
		</>
	);
}
