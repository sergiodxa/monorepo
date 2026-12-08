/**
 * A menu or price list for a landing: named groups of items, each a name joined to its price
 * by a dotted leader, with a line of description under it. Groups flow into as many columns
 * as the band's width holds, so the same list reads as a board on a desk and a column on a phone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { mergeMix, raw } from "@sdxc/u/general";
import { when } from "@sdxc/u/state";

import { Heading } from "../components/heading.js";

/** Narrowest a group's column gets before the list drops to fewer columns. */
const DEFAULT_COLUMN_WIDTH = "18rem";

/** The marker attribute an item's layout selects its parts by. */
const PART = "data-price-list-part";

/**
 * Prop types for {@link PriceList}.
 */
export namespace PriceList {
	/**
	 * Props accepted by {@link PriceList}.
	 */
	export interface Props extends TagProps<"div"> {
		/**
		 * Narrowest a column gets, as a CSS length; the list fits as many columns as clear it.
		 *
		 * @default "18rem"
		 */
		columnWidth?: string;
		/** One or more {@link PriceList.Group} elements. */
		children: RemixNode;
	}

	/** Every native `<div>` attribute of a named group. */
	export interface GroupProps extends TagProps<"div"> {}

	/** Every native `<div>` attribute of the ruled block over a group's items. */
	export interface HeaderProps extends TagProps<"div"> {}

	/** Every native heading attribute of a group's name. */
	export interface TitleProps extends TagProps<"h3"> {}

	/** Every native `<p>` attribute of the line under a group's name. */
	export interface LeadProps extends TagProps<"p"> {}

	/** Every native `<ul>` attribute of a group's items. */
	export interface ItemsProps extends TagProps<"ul"> {}

	/** Every native `<li>` attribute of one item. */
	export interface ItemProps extends TagProps<"li"> {}

	/** Every native `<span>` attribute of an item's name, price or description. */
	export interface TextProps extends TagProps<"span"> {}
}

/**
 * Lays its groups into columns that each stay at least `columnWidth` wide, starting every
 * group at the top of its cell so a short group keeps its own height. Server markup and CSS
 * alone; group titles rule off in `--ui-landing-hairline`, set in `--ui-landing-display-weight`.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the list's markup.
 * @example
 * <PriceList>
 * 	<PriceList.Group>
 * 		<PriceList.Header><PriceList.Title>Bread</PriceList.Title></PriceList.Header>
 * 		<PriceList.Items>{items}</PriceList.Items>
 * 	</PriceList.Group>
 * </PriceList>
 */
export function PriceList(handle: Handle<PriceList.Props>) {
	return () => {
		let { columnWidth, mix, ...rest } = handle.props;
		let width = columnWidth ?? DEFAULT_COLUMN_WIDTH;

		return (
			<div
				data-slot="price-list"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "grid",
							gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${width}), 1fr))`,
							alignItems: "start",
							columnGap: "clamp(2rem, 5cqi, 4rem)",
							rowGap: "2.5rem",
						}),
					],
					mix,
				)}
			/>
		);
	};
}

/**
 * One named group: a {@link PriceList.Header} over its {@link PriceList.Items}, 1rem apart.
 *
 * @param handle Runtime handle carrying the group's props.
 * @returns The render function producing the group's markup.
 * @example
 * <PriceList.Group>
 * 	<PriceList.Header><PriceList.Title>Pastry</PriceList.Title><PriceList.Lead>From 7 am</PriceList.Lead></PriceList.Header>
 * 	<PriceList.Items>{items}</PriceList.Items>
 * </PriceList.Group>
 */
PriceList.Group = function PriceListGroup(handle: Handle<PriceList.GroupProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="price-list-group"
				{...rest}
				mix={mergeMix([raw({ display: "flex", flexDirection: "column", gap: "1rem" })], mix)}
			/>
		);
	};
};

/**
 * A group's {@link PriceList.Title} and {@link PriceList.Lead}, ruled off from the items in
 * `--ui-landing-hairline`.
 *
 * @param handle Runtime handle carrying the block's props.
 * @returns The render function producing the header.
 */
PriceList.Header = function PriceListHeader(handle: Handle<PriceList.HeaderProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="price-list-header"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "flex",
							flexDirection: "column",
							gap: "0.25rem",
							paddingBlockEnd: "0.625rem",
							borderBlockEnd: "1px solid var(--ui-landing-hairline, var(--ui-neutral-border))",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The group's name, a heading at the ambient level in the display face, set in
 * `--ui-landing-display-weight`.
 *
 * @param handle Runtime handle carrying the heading's props.
 * @returns The render function producing the title.
 */
PriceList.Title = function PriceListTitle(handle: Handle<PriceList.TitleProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<Heading
				data-slot="price-list-title"
				{...rest}
				mix={mergeMix(
					[
						raw({
							margin: "0",
							fontFamily: "var(--ui-font-display)",
							fontSize: "1.375rem",
							lineHeight: "1.2",
							fontWeight: "var(--ui-landing-display-weight, 700)",
							color: "var(--ui-neutral-fg-emphasis)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * A muted line under the group's name, such as when the group is served.
 *
 * @param handle Runtime handle carrying the paragraph's props.
 * @returns The render function producing the line.
 */
PriceList.Lead = function PriceListLead(handle: Handle<PriceList.LeadProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				data-slot="price-list-lead"
				{...rest}
				mix={mergeMix(
					[
						raw({
							margin: "0",
							fontSize: "0.875rem",
							lineHeight: "1.4",
							color: "var(--ui-neutral-fg-muted)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The group's items as an unmarked list, 1rem apart.
 *
 * @param handle Runtime handle carrying the list's props.
 * @returns The render function producing the list.
 */
PriceList.Items = function PriceListItems(handle: Handle<PriceList.ItemsProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<ul
				data-slot="price-list-items"
				{...rest}
				mix={mergeMix(
					[
						raw({
							listStyle: "none",
							margin: "0",
							padding: "0",
							display: "flex",
							flexDirection: "column",
							gap: "1rem",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * One item: the {@link PriceList.Name} and the {@link PriceList.Price} on a shared baseline
 * with a dotted leader filling the gap, and the {@link PriceList.Description} under them,
 * whatever order they are written in. A long name wraps before it pushes the price off the row.
 *
 * @param handle Runtime handle carrying the list item's props.
 * @returns The render function producing the item's markup.
 * @example
 * <PriceList.Item>
 * 	<PriceList.Name>Seeded rye</PriceList.Name>
 * 	<PriceList.Price>$10</PriceList.Price>
 * 	<PriceList.Description>Sunflower, flax and pumpkin seeds.</PriceList.Description>
 * </PriceList.Item>
 */
PriceList.Item = function PriceListItem(handle: Handle<PriceList.ItemProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<li
				data-slot="price-list-item"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "grid",
							gridTemplateColumns: "minmax(0, max-content) minmax(1.5rem, 1fr) auto",
							alignItems: "baseline",
							columnGap: "0.5rem",
							rowGap: "0.25rem",
						}),
						when(
							"&::before",
							raw({
								content: '""',
								gridRow: "1",
								gridColumn: "2",
								borderBlockEnd: "2px dotted var(--ui-neutral-border)",
								transform: "translateY(-0.25em)",
							}),
						),
						when(`& > [${PART}=name]`, raw({ gridRow: "1", gridColumn: "1" })),
						when(`& > [${PART}=price]`, raw({ gridRow: "1", gridColumn: "3" })),
						when(`& > [${PART}=description]`, raw({ gridColumn: "1 / -1" })),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * What the item is called, in the heading ink.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the name.
 */
PriceList.Name = function PriceListName(handle: Handle<PriceList.TextProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="price-list-name"
				{...rest}
				data-price-list-part="name"
				mix={mergeMix([itemLine()], mix)}
			/>
		);
	};
};

/**
 * The price as the reader should see it, currency included, in tabular figures on one line.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the price.
 */
PriceList.Price = function PriceListPrice(handle: Handle<PriceList.TextProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="price-list-price"
				{...rest}
				data-price-list-part="price"
				mix={mergeMix(
					[itemLine(), raw({ fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" })],
					mix,
				)}
			/>
		);
	};
};

/**
 * A short line under the name and price: what is in the item, or how it is sold.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the description.
 */
PriceList.Description = function PriceListDescription(handle: Handle<PriceList.TextProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="price-list-description"
				{...rest}
				data-price-list-part="description"
				mix={mergeMix(
					[
						raw({
							fontSize: "0.9375rem",
							lineHeight: "1.45",
							color: "var(--ui-neutral-fg)",
							textWrap: "pretty",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/** The name and price line's weight and ink. */
function itemLine() {
	return raw({ fontWeight: "600", color: "var(--ui-neutral-fg-emphasis)" });
}
