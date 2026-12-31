/**
 * The filters beside a poster listing with some of them applied, and groups of many values and
 * folded groups with nothing chosen yet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { FacetFilters } from "./facet-filters.js";

/** The colors on offer and how many posters each has. */
const COLORS = [
	{ id: "blue", name: "Blue", hex: "#3b6fd8", count: 24, checked: true },
	{ id: "orange", name: "Orange", hex: "#e07b39", count: 17, checked: false },
	{ id: "green", name: "Green", hex: "#3e8e5e", count: 0, checked: false },
];

/** The sizes on offer and how many posters each has. */
const SIZES = [
	{ id: "a4", name: "A4 (21×29.7 cm)", count: 118 },
	{ id: "30x40", name: "30×40 cm", count: 204 },
	{ id: "50x70", name: "50×70 cm", count: 187 },
	{ id: "70x100", name: "70×100 cm, shipped rolled in a tube", count: 36 },
	{ id: "100x140", name: "100×140 cm", count: 0 },
];

export default {
	applied: () => (
		<div mix={css({ display: "grid", gap: "1rem", maxInlineSize: "16rem" })}>
			<FacetFilters.Applied aria-label="Applied filters">
				<FacetFilters.Chip href="/shop?in_stock=1">Blue</FacetFilters.Chip>
				<FacetFilters.Chip href="/shop?color=blue">In stock</FacetFilters.Chip>
				<FacetFilters.Clear href="/shop">Clear all</FacetFilters.Clear>
			</FacetFilters.Applied>
			<FacetFilters action="/shop">
				<FacetFilters.Group>
					<FacetFilters.Title>Color</FacetFilters.Title>
					<FacetFilters.Options>
						{COLORS.map((color) => (
							<FacetFilters.Check
								key={color.id}
								name="color"
								value={color.id}
								count={color.count}
								swatch={color.hex}
								checked={color.checked}
							>
								{color.name}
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
						<FacetFilters.Toggle name="sale" count={12}>
							On sale
						</FacetFilters.Toggle>
					</FacetFilters.Options>
				</FacetFilters.Group>
				<FacetFilters.Group>
					<FacetFilters.Title>Price</FacetFilters.Title>
					<FacetFilters.Options>
						<FacetFilters.Range>
							<FacetFilters.Bound name="min" value={25} prefix="$">
								Min
							</FacetFilters.Bound>
							<FacetFilters.Bound name="max" value={50} prefix="$">
								Max
							</FacetFilters.Bound>
							<FacetFilters.Buckets>
								<FacetFilters.Bucket href="/shop?max=25" count={12}>
									Under $25
								</FacetFilters.Bucket>
								<FacetFilters.Bucket href="/shop?min=25&max=50" count={31} selected>
									$25 to $50
								</FacetFilters.Bucket>
								<FacetFilters.Bucket href="/shop?min=50" count={8}>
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
	foldedGroups: () => (
		<div mix={css({ maxInlineSize: "16rem" })}>
			<FacetFilters action="/shop">
				<FacetFilters.Group>
					<FacetFilters.Title>Size</FacetFilters.Title>
					<FacetFilters.Options>
						{SIZES.map((size) => (
							<FacetFilters.Check key={size.id} name="size" value={size.id} count={size.count}>
								{size.name}
							</FacetFilters.Check>
						))}
					</FacetFilters.Options>
				</FacetFilters.Group>
				<FacetFilters.Group open={false}>
					<FacetFilters.Title>Color</FacetFilters.Title>
					<FacetFilters.Options>
						{COLORS.map((color) => (
							<FacetFilters.Check
								key={color.id}
								name="color"
								value={color.id}
								count={color.count}
								swatch={color.hex}
							>
								{color.name}
							</FacetFilters.Check>
						))}
					</FacetFilters.Options>
				</FacetFilters.Group>
				<FacetFilters.Group open={false}>
					<FacetFilters.Title>Availability</FacetFilters.Title>
					<FacetFilters.Options>
						<FacetFilters.Toggle name="in_stock" count={312}>
							In stock
						</FacetFilters.Toggle>
					</FacetFilters.Options>
				</FacetFilters.Group>
			</FacetFilters>
		</div>
	),
} satisfies Stories;
