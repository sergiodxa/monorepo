/**
 * Live preview for `SortSelect`: a listing's order as a labelled select that submits the
 * filters form it names the moment a new order is picked.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { Select } from "@sdxc/ui";
import { SortSelect } from "@sdxc/ui/commerce/sort-select";

/** The source the page shows. */
const CODE = `<SortSelect form="filters">
	<SortSelect.Label>Sort by</SortSelect.Label>
	<SortSelect.Select name="sort">
		{orders.map((order) => (
			<Select.Option value={order.value} selected={order.value === sort}>{order.label}</Select.Option>
		))}
	</SortSelect.Select>
	<SortSelect.Submit>Apply</SortSelect.Submit>
</SortSelect>`;

/** The orders the preview's listing offers. */
const ORDERS = [
	{ value: "featured", label: "Featured" },
	{ value: "new", label: "Newest" },
	{ value: "price-asc", label: "Price: low to high" },
	{ value: "price-desc", label: "Price: high to low" },
];

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[raw({ paddingBlock: "1.5rem" })]}>
			<SortSelect>
				<SortSelect.Label>Sort by</SortSelect.Label>
				<SortSelect.Select name="sort">
					{ORDERS.map((order) => (
						<Select.Option value={order.value} selected={order.value === "new"}>
							{order.label}
						</Select.Option>
					))}
				</SortSelect.Select>
				<SortSelect.Submit>Apply</SortSelect.Submit>
			</SortSelect>
		</div>
	),
};
