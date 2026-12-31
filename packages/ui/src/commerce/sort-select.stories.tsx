/**
 * The order of a product listing, sent as soon as one is picked.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { Select } from "../components/select.js";

import { SortSelect } from "./sort-select.js";

/** The orders the listing offers. */
const ORDERS = [
	{ value: "featured", label: "Featured" },
	{ value: "new", label: "Newest" },
	{ value: "price-asc", label: "Price: low to high" },
	{ value: "price-desc", label: "Price: high to low" },
];

export default {
	listing: () => (
		<form method="get" action="/prints">
			<SortSelect>
				<SortSelect.Label>Sort by</SortSelect.Label>
				<SortSelect.Select name="sort">
					{ORDERS.map((order) => (
						<Select.Option key={order.value} value={order.value} selected={order.value === "new"}>
							{order.label}
						</Select.Option>
					))}
				</SortSelect.Select>
				<SortSelect.Submit>Apply</SortSelect.Submit>
			</SortSelect>
		</form>
	),
} satisfies Stories;
