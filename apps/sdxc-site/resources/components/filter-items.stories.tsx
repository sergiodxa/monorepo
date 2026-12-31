/**
 * A row of filters, one of them current, with and without how many each one finds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { FilterLinks } from "@sdxc/ui";

import { FilterItems } from "~/resources/components/filter-items";

export default {
	counted: () => (
		<FilterLinks aria-label="Filter by type">
			<FilterItems
				items={[
					{ label: "Everything", href: "?", count: 128, current: true },
					{ label: "Essays", href: "?type=essay", count: 12 },
					{ label: "Notes", href: "?type=note", count: 0 },
				]}
			/>
		</FilterLinks>
	),
	plain: () => (
		<FilterLinks aria-label="Filter by type">
			<FilterItems
				items={[
					{ label: "Everything", href: "?" },
					{ label: "Essays", href: "?type=essay", current: true },
					{ label: "Notes", href: "?type=note" },
				]}
			/>
		</FilterLinks>
	),
} satisfies Stories;
