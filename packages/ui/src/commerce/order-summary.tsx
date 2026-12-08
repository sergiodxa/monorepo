/**
 * What a checkout is buying, as parts: the lines and the price breakdown. On a phone it folds
 * behind a "Show order summary · €48.00" row so the form leads; from 56rem it is always open
 * beside the form. Both come from one `<details>`, so the fold works without script.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { ChevronDownIcon } from "@sdxc/icons";
import { mergeMix, raw } from "@sdxc/u/general";
import { motionReduce } from "@sdxc/u/responsive";

/** From this width the summary sits open beside the form. */
const WIDE = "(min-width: 56rem)";

/** The marker attribute the summary spaces its body parts by. */
const PART = "data-order-summary-part";

/** What a part reads when no summary surrounds it. */
const DEFAULT_CONTEXT: OrderSummary.Context = { headingId: "order-summary-heading" };

/** Prop types for {@link OrderSummary} and its parts. */
export namespace OrderSummary {
	/** Props accepted by {@link OrderSummary}; the host is a `<details>` or a `<section>`. */
	export interface Props extends TagProps<"section"> {
		/** Folds the summary below 56rem behind its `.Toggle`. @default false */
		collapsible?: boolean;
		/** Starts a collapsible summary unfolded on a phone. @default false */
		open?: boolean;
	}

	/** What the summary shares with its parts. */
	export interface Context {
		/** The id `.Heading` takes, which names the summary. */
		headingId: string;
	}

	/** Every native `<summary>` attribute; the children are its words, then a `.Total`. */
	export interface ToggleProps extends TagProps<"summary"> {}

	/** Every native `<span>` attribute. */
	export interface TotalProps extends TagProps<"span"> {}

	/** Every native `<p>` attribute. */
	export interface HeadingProps extends TagProps<"p"> {}

	/** Every native `<div>` attribute. */
	export interface DivProps extends TagProps<"div"> {}
}

/**
 * Renders the parts a summary is given a rem apart, named by its `.Heading`. A collapsible
 * summary is a `<details>` whose `.Toggle` shows on narrow screens only; from 56rem the
 * toggle hides and the content shows whether or not it is open, through `::details-content`.
 *
 * @example
 * <OrderSummary collapsible>
 * 	<OrderSummary.Toggle>Show order summary<OrderSummary.Total>€48.00</OrderSummary.Total></OrderSummary.Toggle>
 * 	<OrderSummary.Heading>Order summary</OrderSummary.Heading>
 * 	<OrderSummary.Lines><ul>…</ul></OrderSummary.Lines>
 * 	<OrderSummary.Breakdown><PriceBreakdown>…</PriceBreakdown></OrderSummary.Breakdown>
 * </OrderSummary>
 */
export function OrderSummary(handle: Handle<OrderSummary.Props, OrderSummary.Context>) {
	return () => {
		let { collapsible = false, id, mix, open, ...rest } = handle.props;
		let headingId = `${id ?? handle.id}-heading`;
		handle.context.set({ headingId });
		let spacing = {
			[`& > [${PART}=body]`]: { marginBlockStart: "0" },
			[`& > [${PART}=body] ~ [${PART}=body]`]: { marginBlockStart: "1rem" },
		};
		if (!collapsible) {
			return (
				<section
					aria-labelledby={headingId}
					data-slot="order-summary"
					{...rest}
					id={id}
					mix={mergeMix([raw({ display: "block", ...spacing })], mix)}
				/>
			);
		}
		return (
			<details
				data-slot="order-summary"
				{...(rest as TagProps<"details">)}
				id={id}
				open={open}
				data-collapsible=""
				mix={mergeMix(
					[
						raw({
							display: "block",
							...spacing,
							"&[open] > summary [data-chevron]": { rotate: "180deg" },
							"&[open] > summary": { marginBlockEnd: "1rem" },
							[`@media ${WIDE}`]: {
								"&::details-content": {
									contentVisibility: "visible",
									display: "contents",
								},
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
 * The folded row of a collapsible summary, first inside it: its words, a chevron, and a
 * `.Total` at the end so a phone sees the total before unfolding. It hides from 56rem.
 */
OrderSummary.Toggle = function OrderSummaryToggle(handle: Handle<OrderSummary.ToggleProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<summary
				data-slot="order-summary-toggle"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "flex",
							alignItems: "center",
							gap: "0.5rem",
							minBlockSize: "2.75rem",
							fontSize: "0.9375rem",
							fontWeight: "600",
							color: "var(--ui-brand-fg)",
							cursor: "pointer",
							listStyle: "none",
							"&::-webkit-details-marker": { display: "none" },
							"& [data-chevron]": {
								order: "1",
								inlineSize: "1rem",
								blockSize: "1rem",
								transition: "rotate 160ms ease",
							},
							"&:focus-visible": {
								outline: "2px solid var(--ui-brand-ring)",
								outlineOffset: "2px",
								borderRadius: "0.25rem",
							},
							[`@media ${WIDE}`]: { display: "none" },
						}),
						motionReduce(raw({ "& [data-chevron]": { transition: "none" } })),
					],
					mix,
				)}
			>
				{children}
				<ChevronDownIcon aria-hidden="true" data-chevron="" />
			</summary>
		);
	};
};

/** The order total on the folded row, after the chevron at the row's end. */
OrderSummary.Total = function OrderSummaryTotal(handle: Handle<OrderSummary.TotalProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="order-summary-total"
				{...rest}
				mix={mergeMix(
					[
						raw({
							order: "2",
							marginInlineStart: "auto",
							fontSize: "1rem",
							fontWeight: "700",
							fontVariantNumeric: "tabular-nums",
							color: "var(--ui-neutral-fg-emphasis)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/** The summary's heading, such as "Order summary", which names it. */
OrderSummary.Heading = function OrderSummaryHeading(handle: Handle<OrderSummary.HeadingProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let context =
			(handle.context.get(OrderSummary) as OrderSummary.Context | undefined) ?? DEFAULT_CONTEXT;
		return (
			<p
				id={context.headingId}
				data-slot="order-summary-heading"
				{...rest}
				data-order-summary-part="body"
				mix={mergeMix(
					[
						raw({
							marginInline: "0",
							marginBlockEnd: "0",
							fontSize: "1rem",
							fontWeight: "650",
							color: "var(--ui-neutral-fg-emphasis)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/** The lines, usually a `<ul>` of `CartLine`, with the list's own spacing reset. */
OrderSummary.Lines = function OrderSummaryLines(handle: Handle<OrderSummary.DivProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="order-summary-lines"
				{...rest}
				data-order-summary-part="body"
				mix={mergeMix([raw({ "& > ul": { margin: "0", padding: "0", listStyle: "none" } })], mix)}
			/>
		);
	};
};

/** The charges, usually a `PriceBreakdown` ending in its total. */
OrderSummary.Breakdown = function OrderSummaryBreakdown(handle: Handle<OrderSummary.DivProps>) {
	return () => (
		<div data-slot="order-summary-breakdown" {...handle.props} data-order-summary-part="body" />
	);
};
