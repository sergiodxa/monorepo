/**
 * A product's price as a shop shows it, as pieces a caller arranges: the amount with any
 * words before it, the compare-at price struck through, how much is saved, and the cost of
 * each instalment. Every figure comes from integer minor units, so it never rounds twice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { allocate } from "@sdxc/money";
import { visuallyHidden } from "@sdxc/u/a11y";
import { mergeMix, raw } from "@sdxc/u/general";

import { Amount } from "../components/amount.js";

/** The font size of the current amount at each size. */
const SIZES = { sm: "0.875rem", md: "1rem", lg: "1.5rem" } as const;

/** What a part reads when no price surrounds it: nothing on sale and no instalments. */
const DEFAULT_CONTEXT: Price.Context = {
	amount: 0,
	currency: "USD",
	locale: undefined,
	size: "md",
	was: undefined,
	percent: 0,
	installments: 0,
	share: 0,
};

/** Prop types for {@link Price} and its parts. */
export namespace Price {
	/** Props accepted by {@link Price}. */
	export interface Props {
		/** The price in the currency's minor units. */
		amount: number;
		/** The ISO 4217 code, such as `USD`. */
		currency: string;
		/** @default "en-US" */
		locale?: string;
		/** The earlier price in minor units; `.Compare` and `.Save` draw only when it is above `amount`. */
		compareAt?: number;
		/** Splits the price into this many payments; `.Installments` draws when it is 2 or more. */
		installments?: number;
		/** @default "md" */
		size?: "sm" | "md" | "lg";
		/** Draws the price as a `<span>`, for a price inside a line of text. @default false */
		inline?: boolean;
		id?: string;
		/** The parts; `.Current`, `.Compare`, `.Save` and `.Installments` in that order when unset. */
		children?: RemixNode;
	}

	/** What the price resolves once for its parts. */
	export interface Context {
		amount: number;
		currency: string;
		locale: string | undefined;
		size: "sm" | "md" | "lg";
		/** The earlier price, set only when it is above `amount`. */
		was: number | undefined;
		/** The whole percent saved, rounded down. */
		percent: number;
		/** How many payments, or `0` for none. */
		installments: number;
		/** The first payment's share in minor units. */
		share: number;
	}

	/** Every native `<span>` attribute; the children are words before the figure. */
	export interface PartProps extends TagProps<"span"> {}
}

/**
 * The whole percent saved going from `compareAt` to `amount`, rounded down so the tag
 * never promises more than the shopper saves.
 */
function savedPercent(amount: number, compareAt: number): number {
	if (compareAt <= 0 || amount >= compareAt) return 0;
	return Math.floor(((compareAt - amount) / compareAt) * 100);
}

/**
 * Reads the nearest price's resolved figures, or a plain price of nothing when a part
 * renders alone.
 */
function readPrice(handle: Handle<unknown, any>): Price.Context {
	return (handle.context.get(Price) as Price.Context | undefined) ?? DEFAULT_CONTEXT;
}

/**
 * Renders the price as a wrapping baseline row of its parts. A compare-at price at or below
 * `amount` is ignored, so a stale sale price never shows a negative saving.
 *
 * @example <Price amount={4500} currency="USD" compareAt={6000} />
 * @example
 * <Price amount={2900} currency="EUR" locale="de-DE" installments={4}>
 * 	<Price.Current>Ab</Price.Current>
 * 	<Price.Installments>oder</Price.Installments>
 * </Price>
 */
export function Price(handle: Handle<Price.Props, Price.Context>) {
	return () => {
		let {
			amount,
			children,
			compareAt,
			currency,
			id,
			inline = false,
			installments,
			locale,
			size = "md",
		} = handle.props;
		let percent = compareAt === undefined ? 0 : savedPercent(amount, compareAt);
		let was = compareAt !== undefined && compareAt > amount ? compareAt : undefined;
		let parts = installments !== undefined && installments >= 2 ? installments : 0;
		let share = parts === 0 ? 0 : (allocate(amount, parts)[0] ?? 0);
		handle.context.set({
			amount,
			currency,
			locale,
			size,
			was,
			percent,
			installments: parts,
			share,
		});

		let content = children ?? [
			<Price.Current />,
			<Price.Compare />,
			<Price.Save />,
			<Price.Installments />,
		];

		let styles = [
			raw({
				display: inline ? "inline-flex" : "flex",
				flexWrap: "wrap",
				alignItems: "baseline",
				columnGap: "0.5rem",
				rowGap: "0.125rem",
				margin: "0",
				fontVariantNumeric: "tabular-nums",
			}),
		];

		return inline ? (
			<span id={id} data-slot="price" data-size={size} mix={styles}>
				{content}
			</span>
		) : (
			<p id={id} data-slot="price" data-size={size} mix={styles}>
				{content}
			</p>
		);
	};
}

/**
 * The amount now, set at the price's size and tinted while on sale. Its children lead the
 * amount, such as "From" for the lowest of several prices.
 *
 * @example <Price.Current>From</Price.Current>
 */
Price.Current = function PriceCurrent(handle: Handle<Price.PartProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let price = readPrice(handle);
		return (
			<span
				data-slot="price-current"
				{...rest}
				mix={mergeMix(
					[
						raw({
							fontSize: SIZES[price.size],
							fontWeight: "650",
							color:
								price.was === undefined
									? "var(--ui-neutral-fg-emphasis)"
									: "var(--ui-danger-fg, var(--ui-neutral-fg-emphasis))",
						}),
					],
					mix,
				)}
			>
				{children === undefined ? null : <span data-slot="price-lead">{children} </span>}
				<Amount value={price.amount} currency={price.currency} locale={price.locale} />
			</span>
		);
	};
};

/**
 * The earlier price struck through, drawn only while on sale. Its children are read before
 * it by assistive tech and hidden from sight.
 *
 * @example <Price.Compare>Antes</Price.Compare>
 */
Price.Compare = function PriceCompare(handle: Handle<Price.PartProps>) {
	return () => {
		let { children = "Was", mix, ...rest } = handle.props;
		let price = readPrice(handle);
		if (price.was === undefined) return null;
		return (
			<s
				data-slot="price-compare"
				{...(rest as TagProps<"s">)}
				mix={mergeMix(
					[
						raw({
							fontSize: price.size === "lg" ? "1rem" : "0.875em",
							color: "var(--ui-neutral-fg-muted)",
						}),
					],
					mix,
				)}
			>
				<span mix={[visuallyHidden()]}>{children} </span>
				<Amount value={price.was} currency={price.currency} locale={price.locale} />
			</s>
		);
	};
};

/**
 * The saving as a small tag, its children before the percent, drawn only while something
 * is saved.
 *
 * @example <Price.Save>Ahorra</Price.Save>
 */
Price.Save = function PriceSave(handle: Handle<Price.PartProps>) {
	return () => {
		let { children = "Save", mix, ...rest } = handle.props;
		let price = readPrice(handle);
		if (price.percent === 0) return null;
		return (
			<span
				data-slot="price-save"
				{...rest}
				mix={mergeMix(
					[
						raw({
							alignSelf: "center",
							paddingInline: "0.4375rem",
							paddingBlock: "0.0625rem",
							borderRadius: "999px",
							fontSize: "0.75rem",
							fontWeight: "650",
							lineHeight: "1.4",
							color: "var(--ui-success-fg, var(--ui-neutral-fg-emphasis))",
							backgroundColor: "var(--ui-success-bg-tint, var(--ui-neutral-bg-tint))",
						}),
					],
					mix,
				)}
			>
				{children} {`${price.percent}%`}
			</span>
		);
	};
};

/**
 * The first instalment, "or 4 × $11.25", on its own line, its children before the count.
 * It draws only when the price splits into two or more payments.
 *
 * @example <Price.Installments>oder</Price.Installments>
 */
Price.Installments = function PriceInstallments(handle: Handle<Price.PartProps>) {
	return () => {
		let { children = "or", mix, ...rest } = handle.props;
		let price = readPrice(handle);
		if (price.installments === 0) return null;
		return (
			<span
				data-slot="price-installments"
				{...rest}
				mix={mergeMix(
					[
						raw({
							flexBasis: "100%",
							fontSize: "0.8125rem",
							color: "var(--ui-neutral-fg-muted)",
						}),
					],
					mix,
				)}
			>
				{children} {`${price.installments} × `}
				<Amount value={price.share} currency={price.currency} locale={price.locale} />
			</span>
		);
	};
};
