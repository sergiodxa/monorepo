/**
 * Live preview for `FacetFilters`: a poster shop's sidebar with the applied filters as
 * chips, colours with counts, an in-stock switch and a price range with buckets.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { FacetFilters } from "@sdxc/ui/commerce/facet-filters";

/** The source the page shows. */
const CODE = `<FacetFilters.Applied aria-label="Applied filters">
	{applied.map((filter) => <FacetFilters.Chip href={without(filter)}>{filter.label}</FacetFilters.Chip>)}
	<FacetFilters.Clear href="/shop">Clear all</FacetFilters.Clear>
</FacetFilters.Applied>
<FacetFilters action="/shop" keep={{ q, sort }}>
	<FacetFilters.Group>
		<FacetFilters.Title>Colour</FacetFilters.Title>
		<FacetFilters.Options>
			{colours.map((colour) => (
				<FacetFilters.Check name="colour" value={colour.id} count={colour.count} swatch={colour.hex} checked={selected.has(colour.id)}>
					{colour.name}
				</FacetFilters.Check>
			))}
		</FacetFilters.Options>
	</FacetFilters.Group>
	<FacetFilters.Group>
		<FacetFilters.Title>Availability</FacetFilters.Title>
		<FacetFilters.Options>
			<FacetFilters.Toggle name="in_stock" count={inStock} checked={onlyInStock}>In stock</FacetFilters.Toggle>
		</FacetFilters.Options>
	</FacetFilters.Group>
	<FacetFilters.Group>
		<FacetFilters.Title>Price</FacetFilters.Title>
		<FacetFilters.Options>
			<FacetFilters.Range>
				<FacetFilters.Bound name="min" value={min} prefix="$">Min</FacetFilters.Bound>
				<FacetFilters.Bound name="max" value={max} prefix="$">Max</FacetFilters.Bound>
				<FacetFilters.Buckets>
					{buckets.map((bucket) => (
						<FacetFilters.Bucket href={bucket.href} count={bucket.count} selected={bucket.selected}>{bucket.label}</FacetFilters.Bucket>
					))}
				</FacetFilters.Buckets>
			</FacetFilters.Range>
		</FacetFilters.Options>
	</FacetFilters.Group>
	<FacetFilters.Apply>Apply</FacetFilters.Apply>
</FacetFilters>`;

/** The colours on offer and how many posters each has. */
const COLOURS = [
	{ id: "blue", name: "Blue", hex: "#3b6fd8", count: 24, checked: true },
	{ id: "orange", name: "Orange", hex: "#e07b39", count: 17, checked: false },
	{ id: "green", name: "Green", hex: "#3e8e5e", count: 0, checked: false },
];

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div
			mix={[
				raw({
					display: "grid",
					gap: "1rem",
					inlineSize: "100%",
					maxInlineSize: "16rem",
					paddingBlock: "1rem",
				}),
			]}
		>
			<FacetFilters.Applied aria-label="Applied filters">
				<FacetFilters.Chip href="/examples/shop?remove-blue">Blue</FacetFilters.Chip>
				<FacetFilters.Chip href="/examples/shop?remove-stock">In stock</FacetFilters.Chip>
				<FacetFilters.Clear href="/examples/shop?clear">Clear all</FacetFilters.Clear>
			</FacetFilters.Applied>
			<FacetFilters action="/examples/shop">
				<FacetFilters.Group>
					<FacetFilters.Title>Colour</FacetFilters.Title>
					<FacetFilters.Options>
						{COLOURS.map((colour) => (
							<FacetFilters.Check
								name="colour"
								value={colour.id}
								count={colour.count}
								swatch={colour.hex}
								checked={colour.checked}
							>
								{colour.name}
							</FacetFilters.Check>
						))}
					</FacetFilters.Options>
				</FacetFilters.Group>
				<FacetFilters.Group>
					<FacetFilters.Title>Availability</FacetFilters.Title>
					<FacetFilters.Options>
						<FacetFilters.Toggle name="in_stock" count={84} checked>
							In stock
						</FacetFilters.Toggle>
					</FacetFilters.Options>
				</FacetFilters.Group>
				<FacetFilters.Group>
					<FacetFilters.Title>Price</FacetFilters.Title>
					<FacetFilters.Options>
						<FacetFilters.Range>
							<FacetFilters.Bound name="min" value={null} prefix="$">
								Min
							</FacetFilters.Bound>
							<FacetFilters.Bound name="max" value={null} prefix="$">
								Max
							</FacetFilters.Bound>
							<FacetFilters.Buckets>
								<FacetFilters.Bucket href="/examples/shop?under-25" count={12}>
									Under $25
								</FacetFilters.Bucket>
								<FacetFilters.Bucket href="/examples/shop?25-50" count={31} selected>
									$25 to $50
								</FacetFilters.Bucket>
								<FacetFilters.Bucket href="/examples/shop?over-50" count={8}>
									Over $50
								</FacetFilters.Bucket>
							</FacetFilters.Buckets>
						</FacetFilters.Range>
					</FacetFilters.Options>
				</FacetFilters.Group>
				<FacetFilters.Apply>Apply</FacetFilters.Apply>
			</FacetFilters>
		</div>
	),
};
