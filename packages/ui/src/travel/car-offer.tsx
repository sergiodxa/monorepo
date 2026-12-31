/**
 * A rental car result as composable parts: the car's picture, its class and example model, spec
 * chips with an icon each, perks, the rental company and its rating, the pickup point, and the
 * daily and total price over the caller's actions. The picture heads a narrow card, leads a wide one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import {
	CarFrontIcon,
	CheckIcon,
	CogIcon,
	FuelIcon,
	GaugeIcon,
	LuggageIcon,
	MapPinIcon,
	SnowflakeIcon,
	StarIcon,
	UsersIcon,
	ZapIcon,
} from "@sdxc/icons";
import { bg, border, fg } from "@sdxc/u/color";
import { rounded, shadow } from "@sdxc/u/effects";
import { listStyle, raw, mergeMix } from "@sdxc/u/general";
import { container, flex, gap, grid, inlineFlex, items, vstack } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { m, minIs, p, pi } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { leading, tabularNums, text, truncate, weight } from "@sdxc/u/typography";

import type { HeadingLevel } from "../components/heading-scope.js";

import {
	readAmbientLevel,
	resolveHeadingLevel,
	TAG_BY_LEVEL,
} from "../components/heading-scope.js";

/** Container the card names, so it lays out by the width of the results column. */
const CONTAINER_NAME = "ui-car-offer";

/** Card width from which the picture and the price each take a column. */
const ROW_WIDTH = "38rem";

/** Heading level the class and model take where nothing sets one. */
const DEFAULT_LEVEL: HeadingLevel = 3;

/** Selects the card's picture among the body's children, by the marker the card owns. */
const ART = "[data-car-offer-part='art']";

/** Selects the card's details column among the body's children. */
const DETAILS = "[data-car-offer-part='details']";

/** Selects the card's price column among the body's children. */
const PRICE = "[data-car-offer-part='price']";

/** Selects the price column's actions among its children. */
const ACTIONS = "[data-car-offer-part='actions']";

/** Selects the price column's total among its children. */
const TOTAL = "[data-car-offer-part='total']";

/** Selects a caller's own {@link CarOffer.SpecIcon} among a chip's children. */
const SPEC_ICON = "[data-car-offer-part='spec-icon']";

/**
 * Prop types for {@link CarOffer} and its compound parts.
 */
export namespace CarOffer {
	/** What a spec chip states, which picks its icon. */
	export type SpecKind =
		| "seats"
		| "bags"
		| "doors"
		| "transmission"
		| "fuel"
		| "electric"
		| "ac"
		| "mileage";

	/** Every native `<article>` attribute; holds the picture, details and price columns. */
	export interface Props extends TagProps<"article"> {}

	/** Every native `<div>` attribute; the car's picture, such as an `<img>` or SVG. */
	export interface ArtProps extends TagProps<"div"> {}

	/** Every native `<div>` attribute; the middle column of badges, title, specs and company. */
	export interface DetailsProps extends TagProps<"div"> {}

	/** Every native `<div>` attribute; labels such as a `<Badge>` reading "Great value". */
	export interface BadgesProps extends TagProps<"div"> {}

	/** Every native heading attribute, plus its level; the car class, such as "Compact". */
	export interface TitleProps extends TagProps<"h3"> {
		/** The heading level; the ambient level, then 3, when left out. */
		level?: HeadingLevel;
	}

	/** Every native `<span>` attribute; the example model, such as "Velo C3 or similar". */
	export interface ModelProps extends TagProps<"span"> {}

	/** Every native `<ul>` attribute; holds the {@link CarOffer.Spec} chips. */
	export interface SpecsProps extends TagProps<"ul"> {}

	/** Every native `<li>` attribute, plus what the chip states; its children are the words. */
	export interface SpecProps extends TagProps<"li"> {
		kind: SpecKind;
	}

	/** Every native `<span>` attribute; a glyph in place of the spec kind's own. */
	export interface SpecIconProps extends TagProps<"span"> {}

	/** Every native `<ul>` attribute; holds the {@link CarOffer.Perk} lines. */
	export interface PerksProps extends TagProps<"ul"> {}

	/** Every native `<li>` attribute; a short benefit, such as "Free cancellation". */
	export interface PerkProps extends TagProps<"li"> {}

	/** Every native `<div>` attribute; holds the company line and the pickup point. */
	export interface VendorProps extends TagProps<"div"> {}

	/** Every native `<span>` attribute; holds the company's logo, name and rating. */
	export interface CompanyProps extends TagProps<"span"> {}

	/** Every native `<span>` attribute; the company's logo, drawn 1.5rem tall. */
	export interface CompanyLogoProps extends TagProps<"span"> {}

	/** Every native `<span>` attribute; the company's name, such as "Tallow Rent". */
	export interface CompanyNameProps extends TagProps<"span"> {}

	/** Every native `<span>` attribute; the rating as shown, such as "8.6 · Excellent". */
	export interface RatingProps extends TagProps<"span"> {}

	/** Every native `<span>` attribute; where the car is collected, such as "In terminal". */
	export interface PickupProps extends TagProps<"span"> {}

	/** Every native `<div>` attribute; holds the amount, the total and the actions. */
	export interface PriceProps extends TagProps<"div"> {}

	/** Every native `<span>` attribute; the daily price, such as "$38", and its unit. */
	export interface AmountProps extends TagProps<"span"> {}

	/** Every native `<span>` attribute; what the price is per, such as "/ day". */
	export interface UnitProps extends TagProps<"span"> {}

	/** Every native `<span>` attribute; the total for the rental, such as "$266 total". */
	export interface TotalProps extends TagProps<"span"> {}

	/** Every native `<div>` attribute; the select link or button. */
	export interface ActionsProps extends TagProps<"div"> {}
}

/**
 * The glyph for a spec chip of each kind.
 *
 * @param kind What the chip states.
 * @returns A 16px icon for the kind.
 */
function specIcon(kind: CarOffer.SpecKind): RemixNode {
	if (kind === "seats") return <UsersIcon size={16} />;
	if (kind === "bags") return <LuggageIcon size={16} />;
	if (kind === "doors") return <CarFrontIcon size={16} />;
	if (kind === "transmission") return <CogIcon size={16} />;
	if (kind === "fuel") return <FuelIcon size={16} />;
	if (kind === "electric") return <ZapIcon size={16} />;
	if (kind === "ac") return <SnowflakeIcon size={16} />;
	return <GaugeIcon size={16} />;
}

/** A top border closing off what sits above a part. */
const RULE_ABOVE = [
	border({ color: "neutral.border", width: 0 }),
	raw({ borderBlockStartWidth: "1px", borderBlockStartStyle: "solid" }),
];

/**
 * Renders the card as an `<article>` laying out the parts it is given: under 38rem the
 * {@link CarOffer.Art}, {@link CarOffer.Details} and {@link CarOffer.Price} stack in order; wider,
 * they take three columns, or two when the picture is left out.
 *
 * @param handle Runtime handle carrying the card's props.
 * @returns The render function producing the card's markup.
 * @example
 * <CarOffer>
 * 	<CarOffer.Art><img src="/cars/c3.png" alt="" /></CarOffer.Art>
 * 	<CarOffer.Details>
 * 		<CarOffer.Title>Compact<CarOffer.Model>Velo C3 or similar</CarOffer.Model></CarOffer.Title>
 * 		<CarOffer.Specs><CarOffer.Spec kind="seats">5 seats</CarOffer.Spec></CarOffer.Specs>
 * 	</CarOffer.Details>
 * 	<CarOffer.Price>
 * 		<CarOffer.Amount>$38<CarOffer.Unit>/ day</CarOffer.Unit></CarOffer.Amount>
 * 		<CarOffer.Actions><Button>View deal</Button></CarOffer.Actions>
 * 	</CarOffer.Price>
 * </CarOffer>
 */
export function CarOffer(handle: Handle<CarOffer.Props>) {
	return () => {
		let { children, mix, ...rest } = handle.props;

		return (
			<article
				data-slot="car-offer"
				{...rest}
				mix={mergeMix(
					[
						container(CONTAINER_NAME, "inline-size"),
						minIs(0),
						rounded("lg"),
						bg("var(--ui-surface-raised, var(--ui-bg, Canvas))"),
						border({ color: "neutral.border", width: 1 }),
						shadow("xs"),
						raw({ overflow: "clip" }),
						text("sm"),
					],
					mix,
				)}
			>
				<div
					data-slot="car-offer-body"
					mix={[
						grid(),
						raw({ gridTemplateColumns: "minmax(0, 1fr)" }),
						at(
							ROW_WIDTH,
							CONTAINER_NAME,
							raw({
								gridTemplateColumns: "minmax(9rem, 13rem) minmax(0, 1fr) minmax(9rem, auto)",
								[`& > ${ART}`]: { gridColumn: "1", gridRow: "1" },
								[`& > ${DETAILS}`]: { gridColumn: "2", gridRow: "1" },
								[`& > ${PRICE}`]: { gridColumn: "3", gridRow: "1" },
								[`&:not(:has(> ${ART}))`]: {
									gridTemplateColumns: "minmax(0, 1fr) minmax(9rem, auto)",
								},
								[`&:not(:has(> ${ART})) > ${DETAILS}`]: { gridColumn: "1" },
								[`&:not(:has(> ${ART})) > ${PRICE}`]: { gridColumn: "2" },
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
 * Renders the car's picture filling a tinted 16:10 frame at the card's head, or the full
 * height of the first column of a wide card.
 *
 * @param handle Runtime handle carrying the frame's props.
 * @returns The render function producing the picture's markup.
 * @example
 * <CarOffer.Art><img src="/cars/c3.png" alt="Velo C3" /></CarOffer.Art>
 */
CarOffer.Art = function CarOfferArt(handle: Handle<CarOffer.ArtProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="car-offer-art"
				{...rest}
				data-car-offer-part="art"
				mix={mergeMix(
					[
						raw({
							inlineSize: "100%",
							aspectRatio: "16 / 10",
							maxBlockSize: "11rem",
							alignSelf: "center",
						}),
						flex(),
						items("center"),
						raw({ justifyContent: "center" }),
						p(4),
						bg("neutral.tint"),
						when(
							"& > :is(img, svg)",
							raw({ inlineSize: "100%", blockSize: "100%", objectFit: "contain" }),
						),
						at(
							ROW_WIDTH,
							CONTAINER_NAME,
							raw({ alignSelf: "stretch", aspectRatio: "auto", maxBlockSize: "none" }),
						),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders the middle column, stacking its children: usually badges, the title, specs, perks
 * and the vendor.
 *
 * @param handle Runtime handle carrying the column's props.
 * @returns The render function producing the details' markup.
 * @example
 * <CarOffer.Details><CarOffer.Title>Compact</CarOffer.Title></CarOffer.Details>
 */
CarOffer.Details = function CarOfferDetails(handle: Handle<CarOffer.DetailsProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="car-offer-details"
				{...rest}
				data-car-offer-part="details"
				mix={mergeMix([vstack({ gap: 3 }), minIs(0), p(4)], mix)}
			/>
		);
	};
};

/**
 * Renders labels over the title, such as a `<Badge>` reading "Great value", wrapping as needed.
 *
 * @param handle Runtime handle carrying the wrapper's props.
 * @returns The render function producing the badges' markup.
 * @example
 * <CarOffer.Badges><Badge color="success">Great value</Badge></CarOffer.Badges>
 */
CarOffer.Badges = function CarOfferBadges(handle: Handle<CarOffer.BadgesProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="car-offer-badges"
				{...rest}
				mix={mergeMix([flex(), raw({ flexWrap: "wrap" }), gap(1.5)], mix)}
			/>
		);
	};
};

/**
 * Renders the car class in bold as a heading at the ambient level, then 3, with any
 * {@link CarOffer.Model} written inside it after the class.
 *
 * @param handle Runtime handle carrying the heading's props.
 * @returns The render function producing the title's markup.
 * @example
 * <CarOffer.Title level={2}>Compact<CarOffer.Model>Velo C3 or similar</CarOffer.Model></CarOffer.Title>
 */
CarOffer.Title = function CarOfferTitle(handle: Handle<CarOffer.TitleProps>) {
	return () => {
		let { level, mix, ...rest } = handle.props;
		let Heading =
			TAG_BY_LEVEL[resolveHeadingLevel(handle, level ?? readAmbientLevel(handle) ?? DEFAULT_LEVEL)];
		return (
			<Heading
				data-slot="car-offer-title"
				{...rest}
				mix={mergeMix(
					[m(0), text("base"), leading(1.3), weight("semibold"), fg("neutral.emphasis")],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders the example model in regular muted type after a middot.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the model's markup.
 * @example
 * <CarOffer.Model>Velo C3 or similar</CarOffer.Model>
 */
CarOffer.Model = function CarOfferModel(handle: Handle<CarOffer.ModelProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<span
				data-slot="car-offer-model"
				{...rest}
				mix={mergeMix([weight("normal"), fg("neutral.muted")], mix)}
			>
				{" · "}
				{children}
			</span>
		);
	};
};

/**
 * Renders the spec chips as a wrapping list.
 *
 * @param handle Runtime handle carrying the list's props.
 * @returns The render function producing the list's markup.
 * @example
 * <CarOffer.Specs><CarOffer.Spec kind="ac">A/C</CarOffer.Spec></CarOffer.Specs>
 */
CarOffer.Specs = function CarOfferSpecs(handle: Handle<CarOffer.SpecsProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<ul
				data-slot="car-offer-specs"
				{...rest}
				mix={mergeMix(
					[m(0), p(0), listStyle("none"), flex(), raw({ flexWrap: "wrap" }), gap(1.5)],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders one spec chip: the kind's icon, hidden as decoration, beside its children. A
 * {@link CarOffer.SpecIcon} written inside replaces the kind's icon.
 *
 * @param handle Runtime handle carrying the chip's props.
 * @returns The render function producing the chip's markup.
 * @example
 * <CarOffer.Spec kind="seats">5 seats</CarOffer.Spec>
 */
CarOffer.Spec = function CarOfferSpec(handle: Handle<CarOffer.SpecProps>) {
	return () => {
		let { kind, children, mix, ...rest } = handle.props;
		return (
			<li
				data-slot="car-offer-spec"
				data-kind={kind}
				{...rest}
				mix={mergeMix(
					[
						inlineFlex(),
						items("center"),
						gap(1.5),
						pi(2),
						raw({ paddingBlock: "0.1875rem" }),
						rounded("md"),
						bg("neutral.tint"),
						border({ color: "neutral.border", width: 1 }),
						text("xs"),
						fg("neutral.emphasis"),
					],
					mix,
				)}
			>
				<span
					aria-hidden="true"
					mix={[
						fg("neutral.muted"),
						raw({
							display: "inline-flex",
							"& > svg": { inlineSize: "0.875rem", blockSize: "0.875rem" },
							[`[data-kind]:has(> ${SPEC_ICON}) > &`]: { display: "none" },
						}),
					]}
				>
					{specIcon(kind)}
				</span>
				{children}
			</li>
		);
	};
};

/**
 * Renders a glyph in place of the spec kind's own, muted and hidden as decoration.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the glyph's markup.
 * @example
 * <CarOffer.SpecIcon><PlugIcon size={16} /></CarOffer.SpecIcon>
 */
CarOffer.SpecIcon = function CarOfferSpecIcon(handle: Handle<CarOffer.SpecIconProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="car-offer-spec-icon"
				aria-hidden="true"
				{...rest}
				data-car-offer-part="spec-icon"
				mix={mergeMix(
					[
						inlineFlex(),
						fg("neutral.muted"),
						when("& > svg", raw({ inlineSize: "0.875rem", blockSize: "0.875rem" })),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders the perks as a small list in the success tone.
 *
 * @param handle Runtime handle carrying the list's props.
 * @returns The render function producing the list's markup.
 * @example
 * <CarOffer.Perks><CarOffer.Perk>Free cancellation</CarOffer.Perk></CarOffer.Perks>
 */
CarOffer.Perks = function CarOfferPerks(handle: Handle<CarOffer.PerksProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<ul
				data-slot="car-offer-perks"
				{...rest}
				mix={mergeMix([m(0), p(0), listStyle("none"), vstack({ gap: 1 }), text("xs")], mix)}
			/>
		);
	};
};

/**
 * Renders one benefit after a check.
 *
 * @param handle Runtime handle carrying the item's props.
 * @returns The render function producing the perk's markup.
 * @example
 * <CarOffer.Perk>Unlimited mileage</CarOffer.Perk>
 */
CarOffer.Perk = function CarOfferPerk(handle: Handle<CarOffer.PerkProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<li
				data-slot="car-offer-perk"
				{...rest}
				mix={mergeMix([flex(), items("start"), gap(1.5), fg("success.emphasis")], mix)}
			>
				<span aria-hidden="true" mix={[inlineFlex(), fg("success")]}>
					<CheckIcon size={14} />
				</span>
				{children}
			</li>
		);
	};
};

/**
 * Renders who rents the car in small muted type: a {@link CarOffer.Company} line over the
 * {@link CarOffer.Pickup} point.
 *
 * @param handle Runtime handle carrying the wrapper's props.
 * @returns The render function producing the vendor's markup.
 * @example
 * <CarOffer.Vendor>
 * 	<CarOffer.Company><CarOffer.CompanyName>Tallow Rent</CarOffer.CompanyName></CarOffer.Company>
 * 	<CarOffer.Pickup>In terminal</CarOffer.Pickup>
 * </CarOffer.Vendor>
 */
CarOffer.Vendor = function CarOfferVendor(handle: Handle<CarOffer.VendorProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="car-offer-vendor"
				{...rest}
				mix={mergeMix([vstack({ gap: 1.5 }), text("xs"), fg("neutral.muted")], mix)}
			/>
		);
	};
};

/**
 * Renders the company's logo, name and rating on one wrapping line.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the company line's markup.
 * @example
 * <CarOffer.Company>
 * 	<CarOffer.CompanyName>Tallow Rent</CarOffer.CompanyName>
 * 	<CarOffer.Rating>8.6</CarOffer.Rating>
 * </CarOffer.Company>
 */
CarOffer.Company = function CarOfferCompany(handle: Handle<CarOffer.CompanyProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="car-offer-company"
				{...rest}
				mix={mergeMix([flex(), items("center"), raw({ flexWrap: "wrap" }), gap(2)], mix)}
			/>
		);
	};
};

/**
 * Renders the company's logo in a 1.5rem-tall box, hidden since its name follows.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the logo's markup.
 * @example
 * <CarOffer.CompanyLogo><img src="/tallow.svg" alt="" /></CarOffer.CompanyLogo>
 */
CarOffer.CompanyLogo = function CarOfferCompanyLogo(handle: Handle<CarOffer.CompanyLogoProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="car-offer-company-logo"
				aria-hidden="true"
				{...rest}
				mix={mergeMix(
					[
						inlineFlex(),
						raw({ blockSize: "1.5rem", maxInlineSize: "5rem" }),
						when("& > :is(svg, img)", raw({ blockSize: "100%", inlineSize: "auto" })),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders the company's name in medium weight.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the name's markup.
 * @example
 * <CarOffer.CompanyName>Tallow Rent</CarOffer.CompanyName>
 */
CarOffer.CompanyName = function CarOfferCompanyName(handle: Handle<CarOffer.CompanyNameProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="car-offer-vendor-name"
				{...rest}
				mix={mergeMix([weight("medium"), fg("neutral.emphasis")], mix)}
			/>
		);
	};
};

/**
 * Renders the company's rating as shown after a star.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the rating's markup.
 * @example
 * <CarOffer.Rating>8.6 · Excellent</CarOffer.Rating>
 */
CarOffer.Rating = function CarOfferRating(handle: Handle<CarOffer.RatingProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<span
				data-slot="car-offer-rating"
				{...rest}
				mix={mergeMix([inlineFlex(), items("center"), gap(1)], mix)}
			>
				<span aria-hidden="true" mix={[inlineFlex(), fg("warning")]}>
					<StarIcon size={12} fill="currentColor" stroke-width={0} />
				</span>
				{children}
			</span>
		);
	};
};

/**
 * Renders where the car is collected after a map pin.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the pickup's markup.
 * @example
 * <CarOffer.Pickup>In terminal · Merrow Airport</CarOffer.Pickup>
 */
CarOffer.Pickup = function CarOfferPickup(handle: Handle<CarOffer.PickupProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<span
				data-slot="car-offer-pickup"
				{...rest}
				mix={mergeMix([flex(), items("start"), gap(1.5)], mix)}
			>
				<span aria-hidden="true" mix={[inlineFlex(), raw({ flexShrink: 0 })]}>
					<MapPinIcon size={14} />
				</span>
				<span mix={[minIs(0)]}>{children}</span>
			</span>
		);
	};
};

/**
 * Renders the price column under a rule: the {@link CarOffer.Amount} and {@link CarOffer.Total}
 * at the start with the {@link CarOffer.Actions} at the end when narrow, and all of them stacked
 * end-aligned at the foot of their own column in a wide card.
 *
 * @param handle Runtime handle carrying the column's props.
 * @returns The render function producing the price column's markup.
 * @example
 * <CarOffer.Price>
 * 	<CarOffer.Amount>$38</CarOffer.Amount>
 * 	<CarOffer.Total>$266 total</CarOffer.Total>
 * </CarOffer.Price>
 */
CarOffer.Price = function CarOfferPrice(handle: Handle<CarOffer.PriceProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="car-offer-price"
				{...rest}
				data-car-offer-part="price"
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
							[`& > ${ACTIONS}`]: { gridColumn: "2", gridRow: "1 / span 2" },
							[`&:not(:has(> ${TOTAL})) > ${ACTIONS}`]: { gridRow: "1" },
						}),
						p(4),
						RULE_ABOVE,
						at(
							ROW_WIDTH,
							CONTAINER_NAME,
							raw({
								gridTemplateColumns: "minmax(0, 1fr)",
								alignContent: "end",
								textAlign: "end",
								borderBlockStartWidth: "0",
								borderInlineStartWidth: "1px",
								borderInlineStartStyle: "solid",
								[`& > ${ACTIONS}`]: {
									gridColumn: "1",
									gridRow: "auto",
									marginBlockStart: "0.625rem",
								},
								[`&:not(:has(> ${TOTAL})) > ${ACTIONS}`]: { gridRow: "auto" },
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
 * Renders the daily price large in tabular figures on one line, with any {@link CarOffer.Unit}
 * written inside it after the figure.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the amount's markup.
 * @example
 * <CarOffer.Amount>$38<CarOffer.Unit>/ day</CarOffer.Unit></CarOffer.Amount>
 */
CarOffer.Amount = function CarOfferAmount(handle: Handle<CarOffer.AmountProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="car-offer-amount"
				{...rest}
				mix={mergeMix(
					[
						text("xl"),
						weight("semibold"),
						tabularNums(),
						fg("neutral.emphasis"),
						raw({ whiteSpace: "nowrap" }),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders what the price is per in small muted type, a word's space after the figure.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the unit's markup.
 * @example
 * <CarOffer.Unit>/ day</CarOffer.Unit>
 */
CarOffer.Unit = function CarOfferUnit(handle: Handle<CarOffer.UnitProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="car-offer-unit"
				{...rest}
				mix={mergeMix(
					[text("xs"), weight("normal"), fg("neutral.muted"), raw({ marginInlineStart: "0.25em" })],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders the total for the rental in small muted tabular figures on one truncated line.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the total's markup.
 * @example
 * <CarOffer.Total>$266 total for 7 days</CarOffer.Total>
 */
CarOffer.Total = function CarOfferTotal(handle: Handle<CarOffer.TotalProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="car-offer-total"
				{...rest}
				data-car-offer-part="total"
				mix={mergeMix([text("xs"), fg("neutral.muted"), tabularNums(), truncate()], mix)}
			/>
		);
	};
};

/**
 * Renders the select link or button under the price, end-aligned.
 *
 * @param handle Runtime handle carrying the wrapper's props.
 * @returns The render function producing the actions' markup.
 * @example
 * <CarOffer.Actions><a href="/cars/c3">View deal</a></CarOffer.Actions>
 */
CarOffer.Actions = function CarOfferActions(handle: Handle<CarOffer.ActionsProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="car-offer-actions"
				{...rest}
				data-car-offer-part="actions"
				mix={mergeMix([flex(), raw({ flexWrap: "wrap", justifyContent: "end" }), gap(2)], mix)}
			/>
		);
	};
};
