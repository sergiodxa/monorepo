/**
 * One row of flight search results as composable parts: badges such as "Cheapest", a line per
 * journey with its airline and route, the price with a select action, and fuller details under
 * the row. Under 36rem the price sits under the journeys; wider, it takes a column beside them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { bg, border, fg } from "@sdxc/u/color";
import { rounded, shadow } from "@sdxc/u/effects";
import { listStyle, raw, mergeMix } from "@sdxc/u/general";
import { container, flex, gap, grid, inlineFlex, items, vstack } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { bs, is, m, minIs, p } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { leading, tabularNums, text, truncate, weight } from "@sdxc/u/typography";

/** Container the row names, so it lays out by the width of the results column. */
const CONTAINER_NAME = "ui-flight-option";

/** Row width from which the price moves into a column beside the journeys. */
const PRICE_COLUMN_WIDTH = "36rem";

/** Selects the row's badges among the body's children, by the marker the row owns. */
const BADGES = "[data-flight-option-part='badges']";

/** Selects the row's price column among the body's children. */
const PRICE = "[data-flight-option-part='price']";

/** Selects the row's details among the body's children. */
const DETAILS = "[data-flight-option-part='details']";

/** Selects the price column's action among its children. */
const ACTION = "[data-flight-option-part='action']";

/** Selects the price column's detail among its children. */
const PRICE_DETAIL = "[data-flight-option-part='price-detail']";

/** A top border closing off what sits above a part. */
const RULE_ABOVE = [
	border({ color: "neutral.border", width: 0 }),
	raw({ borderBlockStartWidth: "1px", borderBlockStartStyle: "solid" }),
];

/**
 * Prop types for {@link FlightOption} and its compound parts.
 */
export namespace FlightOption {
	/** Every native `<article>` attribute, plus the recommended look. */
	export interface Props extends TagProps<"article"> {
		/** Rings the row in the brand colour, for the option a page recommends. */
		featured?: boolean;
	}

	/** Every native `<div>` attribute; labels such as `<Badge>` elements reading "Cheapest". */
	export interface BadgesProps extends TagProps<"div"> {}

	/** Every native `<ul>` attribute; holds the {@link FlightOption.Journey} lines. */
	export interface JourneysProps extends TagProps<"ul"> {}

	/** Every native `<li>` attribute; holds a carrier over a `FlightRoute`. */
	export interface JourneyProps extends TagProps<"li"> {}

	/** Every native `<span>` attribute; holds the mark and the airline. */
	export interface CarrierProps extends TagProps<"span"> {}

	/** Every native `<span>` attribute; the airline's mark, such as a small SVG or `<img>`. */
	export interface MarkProps extends TagProps<"span"> {}

	/** Every native `<span>` attribute; the airline or airlines, such as "Larkwing Air". */
	export interface AirlineProps extends TagProps<"span"> {}

	/** Every native `<div>` attribute; holds the amount, what it covers and the action. */
	export interface PriceProps extends TagProps<"div"> {}

	/** Every native `<span>` attribute; the fare, formatted by the caller, such as "$412". */
	export interface AmountProps extends TagProps<"span"> {}

	/** Every native `<span>` attribute; what the fare covers, such as "Round trip per person". */
	export interface PriceDetailProps extends TagProps<"span"> {}

	/** Every native `<div>` attribute; the select link or submit button. */
	export interface ActionProps extends TagProps<"div"> {}

	/** Every native `<div>` attribute; full detail under the row, such as a `FlightItinerary`. */
	export interface DetailsProps extends TagProps<"div"> {}
}

/**
 * Renders the row as an `<article>` laying out the parts it is given: {@link FlightOption.Badges},
 * {@link FlightOption.Journeys} and {@link FlightOption.Price} in one column under 36rem, the
 * price in a column of its own from there, and any {@link FlightOption.Details} across the foot.
 * Name each row with `aria-label` (such as "Larkwing Air, $412") so a list reads at a glance.
 *
 * @param handle Runtime handle carrying the row's props.
 * @returns The render function producing the row's markup.
 * @example
 * <FlightOption aria-label="Larkwing Air, $412">
 * 	<FlightOption.Badges><Badge>Cheapest</Badge></FlightOption.Badges>
 * 	<FlightOption.Journeys>
 * 		<FlightOption.Journey>
 * 			<FlightOption.Carrier><FlightOption.Airline>Larkwing Air</FlightOption.Airline></FlightOption.Carrier>
 * 			<FlightRoute>…</FlightRoute>
 * 		</FlightOption.Journey>
 * 	</FlightOption.Journeys>
 * 	<FlightOption.Price>
 * 		<FlightOption.Amount>$412</FlightOption.Amount>
 * 		<FlightOption.PriceDetail>Round trip</FlightOption.PriceDetail>
 * 		<FlightOption.Action><Button>Select</Button></FlightOption.Action>
 * 	</FlightOption.Price>
 * </FlightOption>
 */
export function FlightOption(handle: Handle<FlightOption.Props>) {
	return () => {
		let { featured, children, mix, ...rest } = handle.props;

		return (
			<article
				data-slot="flight-option"
				data-featured={featured ? "" : undefined}
				{...rest}
				mix={mergeMix(
					[
						container(CONTAINER_NAME, "inline-size"),
						minIs(0),
						rounded("lg"),
						bg("var(--ui-surface-raised, var(--ui-bg, Canvas))"),
						border({ color: "neutral.border", width: 1 }),
						shadow("xs"),
						text("sm"),
						when("&[data-featured]", [
							border({ color: "brand.strong", width: 1 }),
							raw({ boxShadow: "0 0 0 1px var(--ui-brand-border-strong)" }),
						]),
					],
					mix,
				)}
			>
				<div
					data-slot="flight-option-body"
					mix={[
						grid(),
						raw({ gridTemplateColumns: "minmax(0, 1fr)" }),
						at(
							PRICE_COLUMN_WIDTH,
							CONTAINER_NAME,
							raw({
								gridTemplateColumns: "minmax(0, 1fr) minmax(9rem, auto)",
								"& > *": { gridColumn: "1" },
								[`& > ${PRICE}`]: { gridColumn: "2", gridRow: "1 / span 2" },
								[`&:not(:has(> ${BADGES})) > ${PRICE}`]: { gridRow: "1" },
								[`& > ${DETAILS}`]: { gridColumn: "1 / -1" },
							}),
						),
					]}
				>
					{children}
				</div>
			</article>
		);
	};
}

/**
 * Renders labels over the journeys, such as `<Badge>` elements reading "Cheapest" or "Fastest",
 * wrapping onto more lines when they run out of room.
 *
 * @param handle Runtime handle carrying the wrapper's props.
 * @returns The render function producing the badges' markup.
 * @example
 * <FlightOption.Badges><Badge color="success">Cheapest</Badge></FlightOption.Badges>
 */
FlightOption.Badges = function FlightOptionBadges(handle: Handle<FlightOption.BadgesProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="flight-option-badges"
				{...rest}
				data-flight-option-part="badges"
				mix={mergeMix(
					[
						flex(),
						raw({ flexWrap: "wrap" }),
						gap(1.5),
						raw({ paddingInline: "1rem", paddingBlockStart: "1rem" }),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders the journeys as a list, one {@link FlightOption.Journey} per direction, stacked so
 * outbound and return routes line up.
 *
 * @param handle Runtime handle carrying the list's props.
 * @returns The render function producing the list's markup.
 * @example
 * <FlightOption.Journeys>
 * 	<FlightOption.Journey>…</FlightOption.Journey>
 * </FlightOption.Journeys>
 */
FlightOption.Journeys = function FlightOptionJourneys(handle: Handle<FlightOption.JourneysProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<ul
				data-slot="flight-option-journeys"
				{...rest}
				mix={mergeMix([m(0), p(4), listStyle("none"), vstack({ gap: 4 })], mix)}
			/>
		);
	};
};

/**
 * Renders one direction of the trip as a list item: a {@link FlightOption.Carrier} over a
 * `FlightRoute`, stacked.
 *
 * @param handle Runtime handle carrying the item's props.
 * @returns The render function producing the journey's list item.
 * @example
 * <FlightOption.Journey>
 * 	<FlightOption.Carrier><FlightOption.Airline>Larkwing Air</FlightOption.Airline></FlightOption.Carrier>
 * 	<FlightRoute>…</FlightRoute>
 * </FlightOption.Journey>
 */
FlightOption.Journey = function FlightOptionJourney(handle: Handle<FlightOption.JourneyProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<li
				data-slot="flight-option-journey"
				{...rest}
				mix={mergeMix([vstack({ gap: 2 }), minIs(0)], mix)}
			/>
		);
	};
};

/**
 * Renders who flies a journey on one small muted line: a {@link FlightOption.Mark} and the
 * {@link FlightOption.Airline}.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the carrier's markup.
 * @example
 * <FlightOption.Carrier>
 * 	<FlightOption.Mark><LarkwingMark /></FlightOption.Mark>
 * 	<FlightOption.Airline>Larkwing Air</FlightOption.Airline>
 * </FlightOption.Carrier>
 */
FlightOption.Carrier = function FlightOptionCarrier(handle: Handle<FlightOption.CarrierProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="flight-option-carrier"
				{...rest}
				mix={mergeMix(
					[flex(), items("center"), gap(2), minIs(0), text("xs"), fg("neutral.muted")],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders the airline's mark in a 1.75rem square, hidden from assistive technology since the
 * airline's name beside it says the same.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the mark's markup.
 * @example
 * <FlightOption.Mark><img src="/airlines/lw.svg" alt="" /></FlightOption.Mark>
 */
FlightOption.Mark = function FlightOptionMark(handle: Handle<FlightOption.MarkProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="flight-option-mark"
				aria-hidden="true"
				{...rest}
				mix={mergeMix(
					[
						inlineFlex(),
						is("1.75rem"),
						bs("1.75rem"),
						rounded("md"),
						raw({ flexShrink: 0, overflow: "hidden" }),
						when("& > :is(svg, img)", raw({ inlineSize: "100%", blockSize: "100%" })),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders the airline's name on one truncated line.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the name's markup.
 * @example
 * <FlightOption.Airline>Larkwing Air</FlightOption.Airline>
 */
FlightOption.Airline = function FlightOptionAirline(handle: Handle<FlightOption.AirlineProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return <span data-slot="flight-option-airline" {...rest} mix={mergeMix([truncate()], mix)} />;
	};
};

/**
 * Renders the price column under a rule: the {@link FlightOption.Amount} and
 * {@link FlightOption.PriceDetail} at the start with the {@link FlightOption.Action} at the end
 * when narrow, and all three stacked end-aligned beside the journeys from 36rem.
 *
 * @param handle Runtime handle carrying the column's props.
 * @returns The render function producing the price column's markup.
 * @example
 * <FlightOption.Price>
 * 	<FlightOption.Amount>$412</FlightOption.Amount>
 * 	<FlightOption.Action><Button>Select</Button></FlightOption.Action>
 * </FlightOption.Price>
 */
FlightOption.Price = function FlightOptionPrice(handle: Handle<FlightOption.PriceProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="flight-option-price"
				{...rest}
				data-flight-option-part="price"
				mix={mergeMix(
					[
						grid(),
						raw({
							gridTemplateColumns: "minmax(0, 1fr) auto",
							columnGap: "0.75rem",
							rowGap: "0.125rem",
							alignItems: "center",
							alignContent: "center",
							"& > *": { gridColumn: "1" },
							[`& > ${ACTION}`]: { gridColumn: "2", gridRow: "1 / span 2" },
							[`&:not(:has(> ${PRICE_DETAIL})) > ${ACTION}`]: { gridRow: "1" },
						}),
						p(4),
						RULE_ABOVE,
						at(
							PRICE_COLUMN_WIDTH,
							CONTAINER_NAME,
							raw({
								gridTemplateColumns: "minmax(0, 1fr)",
								textAlign: "end",
								borderBlockStartWidth: "0",
								borderInlineStartWidth: "1px",
								borderInlineStartStyle: "solid",
								[`& > ${ACTION}`]: {
									gridColumn: "1",
									gridRow: "auto",
									marginBlockStart: "0.625rem",
								},
								[`&:not(:has(> ${PRICE_DETAIL})) > ${ACTION}`]: { gridRow: "auto" },
							}),
						),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders the fare large in tabular figures.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the amount's markup.
 * @example
 * <FlightOption.Amount>$412</FlightOption.Amount>
 */
FlightOption.Amount = function FlightOptionAmount(handle: Handle<FlightOption.AmountProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="flight-option-amount"
				{...rest}
				mix={mergeMix(
					[text("xl"), weight("semibold"), leading(1.1), tabularNums(), fg("neutral.emphasis")],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders what the fare covers in small muted type under the amount.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the detail's markup.
 * @example
 * <FlightOption.PriceDetail>Round trip per person</FlightOption.PriceDetail>
 */
FlightOption.PriceDetail = function FlightOptionPriceDetail(
	handle: Handle<FlightOption.PriceDetailProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="flight-option-price-detail"
				{...rest}
				data-flight-option-part="price-detail"
				mix={mergeMix([text("xs"), fg("neutral.muted")], mix)}
			/>
		);
	};
};

/**
 * Renders the select link or submit button at the price's end.
 *
 * @param handle Runtime handle carrying the wrapper's props.
 * @returns The render function producing the action's markup.
 * @example
 * <FlightOption.Action><button type="submit" name="option" value="lw-214">Select</button></FlightOption.Action>
 */
FlightOption.Action = function FlightOptionAction(handle: Handle<FlightOption.ActionProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="flight-option-action"
				{...rest}
				data-flight-option-part="action"
				mix={mergeMix([flex(), raw({ justifyContent: "end" })], mix)}
			/>
		);
	};
};

/**
 * Renders full detail across the foot of the row under a rule, such as a `FlightItinerary`
 * per journey.
 *
 * @param handle Runtime handle carrying the wrapper's props.
 * @returns The render function producing the details' markup.
 * @example
 * <FlightOption.Details><FlightItinerary>…</FlightItinerary></FlightOption.Details>
 */
FlightOption.Details = function FlightOptionDetails(handle: Handle<FlightOption.DetailsProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="flight-option-details"
				{...rest}
				data-flight-option-part="details"
				mix={mergeMix([p(4), vstack({ gap: 4 }), RULE_ABOVE], mix)}
			/>
		);
	};
};
