/**
 * One line of a cart or an order as pieces a caller arranges: a small picture, the item's
 * name, the picks that made it and its price, and a control at the end such as a quantity
 * stepper. Lines sit in a list separated by hairlines.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { mergeMix, raw } from "@sdxc/u/general";

/** The marker attribute the line's layout selects its parts by. */
const PART = "data-cart-line-part";

/** Prop types for {@link CartLine} and its parts. */
export namespace CartLine {
	/** Every native `<li>` attribute. */
	export interface Props extends TagProps<"li"> {}

	/** Every native `<span>` attribute, plus the colour behind the picture. */
	export interface MediaProps extends TagProps<"span"> {
		/** Any CSS colour behind the picture. */
		background?: string;
	}

	/** Every native `<span>` attribute. */
	export interface TextProps extends TagProps<"span"> {}
}

/**
 * Renders the line inside a list the caller draws. The picture takes the start column, the
 * `.Action` the end column, both centred against the text parts, which stack between them
 * in the order written; a line without a picture or an action has no column for it.
 *
 * @example
 * <ul>
 * 	<CartLine>
 * 		<CartLine.Media><img src="/tacos.svg" alt="" /></CartLine.Media>
 * 		<CartLine.Name>Al pastor trio</CartLine.Name>
 * 		<CartLine.Details>Blue corn · Verde</CartLine.Details>
 * 		<CartLine.Price>$11.50</CartLine.Price>
 * 		<CartLine.Action><QuantityStepper … /></CartLine.Action>
 * 	</CartLine>
 * </ul>
 */
export function CartLine(handle: Handle<CartLine.Props>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<li
				data-slot="cart-line"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "grid",
							gridTemplateColumns: "[media] auto [text] minmax(0, 1fr) [action] auto",
							gridTemplateRows: "1fr auto auto auto 1fr",
							alignItems: "center",
							paddingBlock: "0.75rem",
							borderBlockEnd: "1px solid var(--ui-neutral-border)",
							"&::before": { content: '""', gridColumn: "text", gridRow: "1" },
							[`& > [${PART}=text]`]: { gridColumn: "text" },
							[`& > [${PART}=text] ~ [${PART}=text]`]: { marginBlockStart: "0.125rem" },
							[`& > [${PART}=media]`]: {
								gridColumn: "media",
								gridRow: "1 / -1",
								marginInlineEnd: "0.75rem",
							},
							[`& > [${PART}=action]`]: {
								gridColumn: "action",
								gridRow: "1 / -1",
								marginInlineStart: "0.75rem",
							},
						}),
					],
					mix,
				)}
			/>
		);
	};
}

/**
 * The item's picture in a 3rem rounded tile, on `background` or the neutral tint.
 *
 * @example <CartLine.Media background="oklch(0.9 0.07 75)"><img src="/tacos.svg" alt="" /></CartLine.Media>
 */
CartLine.Media = function CartLineMedia(handle: Handle<CartLine.MediaProps>) {
	return () => {
		let { background, mix, ...rest } = handle.props;
		return (
			<span
				data-slot="cart-line-media"
				{...rest}
				data-cart-line-part="media"
				mix={mergeMix(
					[
						raw({
							display: "grid",
							placeItems: "center",
							inlineSize: "3rem",
							blockSize: "3rem",
							padding: "0.25rem",
							boxSizing: "border-box",
							borderRadius: "0.75rem",
							overflow: "clip",
							backgroundColor: background ?? "var(--ui-neutral-bg-tint)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/** The item's name, in the line's emphasis colour. */
CartLine.Name = function CartLineName(handle: Handle<CartLine.TextProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="cart-line-name"
				{...rest}
				data-cart-line-part="text"
				mix={mergeMix(
					[raw({ fontWeight: "650", color: "var(--ui-neutral-fg-emphasis)", minInlineSize: "0" })],
					mix,
				)}
			/>
		);
	};
};

/**
 * The picks that made the item, such as "Blue corn · Guacamole", or a `FulfilmentNote`, in
 * small muted type.
 */
CartLine.Details = function CartLineDetails(handle: Handle<CartLine.TextProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="cart-line-details"
				{...rest}
				data-cart-line-part="text"
				mix={mergeMix(
					[
						raw({
							minInlineSize: "0",
							fontSize: "0.8125rem",
							lineHeight: "1.35",
							color: "var(--ui-neutral-fg-muted)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/** The line's price as the reader sees it, in tabular figures. */
CartLine.Price = function CartLinePrice(handle: Handle<CartLine.TextProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="cart-line-price"
				{...rest}
				data-cart-line-part="text"
				mix={mergeMix(
					[raw({ fontSize: "0.875rem", fontWeight: "600", fontVariantNumeric: "tabular-nums" })],
					mix,
				)}
			/>
		);
	};
};

/** A control at the line's end, such as a `QuantityStepper`. */
CartLine.Action = function CartLineAction(handle: Handle<CartLine.TextProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="cart-line-action"
				{...rest}
				data-cart-line-part="action"
				mix={mergeMix([raw({ display: "flex" })], mix)}
			/>
		);
	};
};
