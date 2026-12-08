/**
 * A bundle's price beside what its parts cost apart, as composable parts: a line per part
 * (flight, stay, car) with its separate price struck through, then the bundled price large with
 * a "You save" badge. Prices arrive formatted; the bundle sits beside the parts once wide.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { BedDoubleIcon, CarIcon, PlaneIcon, TicketIcon } from "@sdxc/icons";
import { visuallyHidden } from "@sdxc/u/a11y";
import { bg, border, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { listStyle, raw, mergeMix } from "@sdxc/u/general";
import { container, flex, grid, inlineFlex, items, justify, vstack } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { bs, is, m, minIs, p } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { leading, tabularNums, text, weight } from "@sdxc/u/typography";

/** Container the summary names, so it lays out by its own width. */
const CONTAINER_NAME = "ui-package-savings";

/** Summary width from which the bundled price sits beside the parts. */
const SIDE_BY_SIDE_WIDTH = "32rem";

/** Selects the summary's title among the body's children, by the marker the summary owns. */
const TITLE = "[data-package-savings-part='title']";

/** Selects the summary's bundle among the body's children. */
const BUNDLE = "[data-package-savings-part='bundle']";

/** Selects a part's icon, its own or the caller's, among the part's children. */
const ICON = "[data-package-savings-part='icon']";

/** Selects a part's detail among its children. */
const DETAIL = "[data-package-savings-part='detail']";

/** Selects a struck price among a part's children. */
const SEPARATE = "[data-package-savings-part='separate']";

/** Selects a caller's own {@link PackageSavings.PartIcon} among a part's children. */
const PART_ICON = "[data-package-savings-part-icon]";

/** Selects the bundle's label among its children. */
const BUNDLE_LABEL = "[data-package-savings-part='bundle-label']";

/** Selects the bundle's saving badge among its children. */
const SAVINGS = "[data-package-savings-part='savings']";

/** The tinted square a part's icon sits in, its display set by each icon. */
const ICON_TILE = [
	items("center"),
	justify("center"),
	is("2rem"),
	bs("2rem"),
	rounded("md"),
	bg("neutral.tint"),
	fg("neutral.muted"),
];

/**
 * Prop types for {@link PackageSavings} and its compound parts.
 */
export namespace PackageSavings {
	/** What a part is, which picks its icon. */
	export type Kind = "flight" | "stay" | "car" | "activity";

	/** What {@link PackageSavings} shares with its parts. */
	export interface Context {
		separateLabel?: string;
	}

	/** Every native `<section>` attribute, plus the words read before every struck price. */
	export interface Props extends TagProps<"section"> {
		/**
		 * Read before every struck price, such as "Booked separately", since a strike-through
		 * is silent to most screen readers.
		 */
		separateLabel?: string;
	}

	/** Every native `<p>` attribute; what the bundle is, such as "Flight + Hotel + Car". */
	export interface TitleProps extends TagProps<"p"> {}

	/** Every native `<ul>` attribute; holds the {@link PackageSavings.Part} lines. */
	export interface PartsProps extends TagProps<"ul"> {}

	/** Every native `<li>` attribute, plus what the part is. */
	export interface PartProps extends TagProps<"li"> {
		kind: Kind;
	}

	/** Every native `<span>` attribute; a glyph in place of the kind's own. */
	export interface PartIconProps extends TagProps<"span"> {}

	/** Every native `<span>` attribute; what the part is, such as "Return flights MRW ⇄ VLS". */
	export interface PartLabelProps extends TagProps<"span"> {}

	/** Every native `<span>` attribute; a second line, such as "Larkwing Air · Economy". */
	export interface PartDetailProps extends TagProps<"span"> {}

	/** Every native `<s>` attribute; a price booked alone, formatted, such as "$684". */
	export interface SeparateProps extends TagProps<"s"> {}

	/** Every native `<div>` attribute; the tinted box holding the bundled price. */
	export interface BundleProps extends TagProps<"div"> {}

	/** Every native `<span>` attribute; what the bundled price is, such as "Package price". */
	export interface BundleLabelProps extends TagProps<"span"> {}

	/** Every native `<span>` attribute; the saving as a badge, such as "You save $212". */
	export interface SavingsProps extends TagProps<"span"> {}

	/** Every native `<p>` attribute; holds the struck total and the bundled amount. */
	export interface TotalProps extends TagProps<"p"> {}

	/** Every native `<output>` attribute; the bundled price, formatted, such as "$1,486". */
	export interface AmountProps extends TagProps<"output"> {}

	/** Every native `<span>` attribute; what the price covers, such as "2 travellers". */
	export interface BundleDetailProps extends TagProps<"span"> {}

	/** Every native `<div>` attribute; a booking button or link, stretched to the box's width. */
	export interface ActionProps extends TagProps<"div"> {}
}

/**
 * The glyph for a part of each kind.
 *
 * @param kind What the part is.
 * @returns A 16px icon for the kind.
 */
function kindIcon(kind: PackageSavings.Kind): RemixNode {
	if (kind === "flight") return <PlaneIcon size={16} />;
	if (kind === "stay") return <BedDoubleIcon size={16} />;
	if (kind === "car") return <CarIcon size={16} />;
	return <TicketIcon size={16} />;
}

/**
 * Renders the bundle as a `<section>` laying out the parts it is given: a
 * {@link PackageSavings.Title} and {@link PackageSavings.Parts} over the
 * {@link PackageSavings.Bundle} under 32rem, and the bundle beside them from there.
 *
 * @param handle Runtime handle carrying the section's props and sharing the struck-price words.
 * @returns The render function producing the bundle's markup.
 * @example
 * <PackageSavings separateLabel="Booked separately">
 * 	<PackageSavings.Title>Flight + Hotel</PackageSavings.Title>
 * 	<PackageSavings.Parts>
 * 		<PackageSavings.Part kind="flight">
 * 			<PackageSavings.PartLabel>Return flights MRW ⇄ VLS</PackageSavings.PartLabel>
 * 			<PackageSavings.Separate>$684</PackageSavings.Separate>
 * 		</PackageSavings.Part>
 * 	</PackageSavings.Parts>
 * 	<PackageSavings.Bundle>
 * 		<PackageSavings.BundleLabel>Package price</PackageSavings.BundleLabel>
 * 		<PackageSavings.Savings>You save $212</PackageSavings.Savings>
 * 		<PackageSavings.Total>
 * 			<PackageSavings.Separate>$1,698</PackageSavings.Separate>
 * 			<PackageSavings.Amount>$1,486</PackageSavings.Amount>
 * 		</PackageSavings.Total>
 * 	</PackageSavings.Bundle>
 * </PackageSavings>
 */
export function PackageSavings(handle: Handle<PackageSavings.Props, PackageSavings.Context>) {
	return () => {
		let { separateLabel, children, mix, ...rest } = handle.props;
		handle.context.set({ separateLabel });

		return (
			<section
				data-slot="package-savings"
				{...rest}
				mix={mergeMix([container(CONTAINER_NAME, "inline-size"), minIs(0), text("sm")], mix)}
			>
				<div
					data-slot="package-savings-body"
					mix={[
						grid(),
						raw({
							gridTemplateColumns: "minmax(0, 1fr)",
							rowGap: "0.75rem",
							[`& > ${BUNDLE}`]: { marginBlockStart: "0.25rem" },
						}),
						at(
							SIDE_BY_SIDE_WIDTH,
							CONTAINER_NAME,
							raw({
								gridTemplateColumns: "minmax(0, 1fr) minmax(11rem, auto)",
								columnGap: "1.5rem",
								alignItems: "start",
								"& > *": { gridColumn: "1" },
								[`& > ${BUNDLE}`]: {
									gridColumn: "2",
									gridRow: "1 / span 2",
									marginBlockStart: "0",
								},
								[`&:not(:has(> ${TITLE})) > ${BUNDLE}`]: { gridRow: "1" },
							}),
						),
					]}
				>
					{children}
				</div>
			</section>
		);
	};
}

/**
 * Renders what the bundle is in bold over the parts.
 *
 * @param handle Runtime handle carrying the paragraph's props.
 * @returns The render function producing the title's markup.
 * @example
 * <PackageSavings.Title>Your package</PackageSavings.Title>
 */
PackageSavings.Title = function PackageSavingsTitle(handle: Handle<PackageSavings.TitleProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				data-slot="package-savings-title"
				{...rest}
				data-package-savings-part="title"
				mix={mergeMix([m(0), weight("semibold"), fg("neutral.emphasis")], mix)}
			/>
		);
	};
};

/**
 * Renders the parts as a list, one {@link PackageSavings.Part} per line.
 *
 * @param handle Runtime handle carrying the list's props.
 * @returns The render function producing the list's markup.
 * @example
 * <PackageSavings.Parts>
 * 	<PackageSavings.Part kind="car">…</PackageSavings.Part>
 * </PackageSavings.Parts>
 */
PackageSavings.Parts = function PackageSavingsParts(handle: Handle<PackageSavings.PartsProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<ul
				data-slot="package-savings-parts"
				{...rest}
				mix={mergeMix([m(0), p(0), listStyle("none"), vstack({ gap: 3 })], mix)}
			/>
		);
	};
};

/**
 * Renders one part of the bundle: the kind's icon in a tinted square, the
 * {@link PackageSavings.PartLabel} with any {@link PackageSavings.PartDetail} under it, and a
 * {@link PackageSavings.Separate} price at the end. A {@link PackageSavings.PartIcon} replaces
 * the kind's icon.
 *
 * @param handle Runtime handle carrying the part's props.
 * @returns The render function producing the part's list item.
 * @example
 * <PackageSavings.Part kind="car">
 * 	<PackageSavings.PartLabel>Compact car, 5 days</PackageSavings.PartLabel>
 * 	<PackageSavings.PartDetail>Tallow Rent</PackageSavings.PartDetail>
 * 	<PackageSavings.Separate>$190</PackageSavings.Separate>
 * </PackageSavings.Part>
 */
PackageSavings.Part = function PackageSavingsPart(handle: Handle<PackageSavings.PartProps>) {
	return () => {
		let { kind, children, mix, ...rest } = handle.props;

		return (
			<li
				data-slot="package-savings-part"
				data-kind={kind}
				{...rest}
				mix={mergeMix(
					[
						grid(),
						raw({
							gridTemplateColumns: "2rem minmax(0, 1fr) auto",
							columnGap: "0.75rem",
							rowGap: "0.125rem",
							alignItems: "center",
							"& > *": { gridColumn: "2" },
							[`& > ${ICON}`]: { gridColumn: "1", gridRow: "1 / span 2" },
							[`& > ${SEPARATE}`]: {
								gridColumn: "3",
								gridRow: "1 / span 2",
								whiteSpace: "nowrap",
								textAlign: "end",
							},
							[`&:not(:has(> ${DETAIL})) > :is(${ICON}, ${SEPARATE})`]: { gridRow: "1" },
						}),
					],
					mix,
				)}
			>
				<span
					aria-hidden="true"
					data-package-savings-part="icon"
					mix={[
						ICON_TILE,
						raw({
							display: "inline-flex",
							[`[data-kind]:has(> ${PART_ICON}) > &`]: { display: "none" },
						}),
					]}
				>
					{kindIcon(kind)}
				</span>
				{children}
			</li>
		);
	};
};

/**
 * Renders a glyph in place of the part kind's own, in the same tinted square.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the glyph's markup.
 * @example
 * <PackageSavings.PartIcon><AirlineMark /></PackageSavings.PartIcon>
 */
PackageSavings.PartIcon = function PackageSavingsPartIcon(
	handle: Handle<PackageSavings.PartIconProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="package-savings-part-icon"
				aria-hidden="true"
				{...rest}
				data-package-savings-part="icon"
				data-package-savings-part-icon=""
				mix={mergeMix([inlineFlex(), ...ICON_TILE], mix)}
			/>
		);
	};
};

/**
 * Renders what the part is in medium weight, breaking long words to fit.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the label's markup.
 * @example
 * <PackageSavings.PartLabel>5 nights at Hotel Saltmarsh</PackageSavings.PartLabel>
 */
PackageSavings.PartLabel = function PackageSavingsPartLabel(
	handle: Handle<PackageSavings.PartLabelProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="package-savings-part-label"
				{...rest}
				data-package-savings-part="label"
				mix={mergeMix(
					[weight("medium"), fg("neutral.emphasis"), raw({ overflowWrap: "anywhere" })],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders a second line under the part's label in small muted type.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the detail's markup.
 * @example
 * <PackageSavings.PartDetail>Double room · breakfast</PackageSavings.PartDetail>
 */
PackageSavings.PartDetail = function PackageSavingsPartDetail(
	handle: Handle<PackageSavings.PartDetailProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="package-savings-part-detail"
				{...rest}
				data-package-savings-part="detail"
				mix={mergeMix([text("xs"), fg("neutral.muted")], mix)}
			/>
		);
	};
};

/**
 * Renders a price as it would cost apart: muted and struck through, led by the summary's
 * `separateLabel` for a screen reader. It sits at a part's end, or before the bundled amount.
 *
 * @param handle Runtime handle carrying the strike's props.
 * @returns The render function producing the struck price.
 * @example
 * <PackageSavings.Separate>$1,698</PackageSavings.Separate>
 */
PackageSavings.Separate = function PackageSavingsSeparate(
	handle: Handle<PackageSavings.SeparateProps>,
) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let summary = handle.context.get(PackageSavings) as PackageSavings.Context | undefined;
		let label = summary?.separateLabel;
		return (
			<s
				data-slot="package-savings-separate"
				{...rest}
				data-package-savings-part="separate"
				mix={mergeMix([fg("neutral.muted"), tabularNums(), weight("normal")], mix)}
			>
				{label === undefined ? null : <span mix={[visuallyHidden()]}>{`${label}: `}</span>}
				{children}
			</s>
		);
	};
};

/**
 * Renders the success-tinted box holding the bundled price: the {@link PackageSavings.BundleLabel}
 * and {@link PackageSavings.Savings} share its first line, and every other part takes a line of
 * its own under them.
 *
 * @param handle Runtime handle carrying the box's props.
 * @returns The render function producing the bundle's markup.
 * @example
 * <PackageSavings.Bundle>
 * 	<PackageSavings.Savings>You save $212</PackageSavings.Savings>
 * 	<PackageSavings.Total><PackageSavings.Amount>$1,486</PackageSavings.Amount></PackageSavings.Total>
 * </PackageSavings.Bundle>
 */
PackageSavings.Bundle = function PackageSavingsBundle(handle: Handle<PackageSavings.BundleProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="package-savings-bundle"
				{...rest}
				data-package-savings-part="bundle"
				mix={mergeMix(
					[
						grid(),
						raw({
							gridTemplateColumns: "minmax(0, 1fr) auto",
							columnGap: "0.5rem",
							rowGap: "0.5rem",
							alignItems: "center",
							"& > *": { gridColumn: "1 / -1" },
							[`& > ${BUNDLE_LABEL}`]: { gridColumn: "1" },
							[`& > ${SAVINGS}`]: { gridColumn: "2", justifySelf: "end" },
						}),
						p(4),
						rounded("lg"),
						bg("success.tint"),
						border({ color: "success.border", width: 1 }),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders what the bundled price is in small medium-weight type.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the label's markup.
 * @example
 * <PackageSavings.BundleLabel>Package price</PackageSavings.BundleLabel>
 */
PackageSavings.BundleLabel = function PackageSavingsBundleLabel(
	handle: Handle<PackageSavings.BundleLabelProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="package-savings-bundle-label"
				{...rest}
				data-package-savings-part="bundle-label"
				mix={mergeMix([text("xs"), weight("medium"), fg("neutral.emphasis")], mix)}
			/>
		);
	};
};

/**
 * Renders the saving as a success-toned pill.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the badge's markup.
 * @example
 * <PackageSavings.Savings>You save $212</PackageSavings.Savings>
 */
PackageSavings.Savings = function PackageSavingsSavings(
	handle: Handle<PackageSavings.SavingsProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="package-savings-badge"
				{...rest}
				data-package-savings-part="savings"
				mix={mergeMix(
					[
						inlineFlex(),
						raw({ paddingInline: "0.5rem", paddingBlock: "0.125rem" }),
						rounded("full"),
						bg("success.solid"),
						fg("success.onSolid"),
						text("xs"),
						weight("semibold"),
						leading(1.4),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders the bundle's price line: any {@link PackageSavings.Separate} total struck through
 * before the {@link PackageSavings.Amount}, on one baseline.
 *
 * @param handle Runtime handle carrying the paragraph's props.
 * @returns The render function producing the price line's markup.
 * @example
 * <PackageSavings.Total>
 * 	<PackageSavings.Separate>$1,698</PackageSavings.Separate>
 * 	<PackageSavings.Amount>$1,486</PackageSavings.Amount>
 * </PackageSavings.Total>
 */
PackageSavings.Total = function PackageSavingsTotal(handle: Handle<PackageSavings.TotalProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				data-slot="package-savings-total"
				{...rest}
				mix={mergeMix(
					[m(0), flex(), items("baseline"), raw({ flexWrap: "wrap", gap: "0.5rem" })],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders the bundled price large in an `<output>`, so a script can update it in place.
 *
 * @param handle Runtime handle carrying the output's props.
 * @returns The render function producing the amount's markup.
 * @example
 * <PackageSavings.Amount name="package-price">$1,486</PackageSavings.Amount>
 */
PackageSavings.Amount = function PackageSavingsAmount(handle: Handle<PackageSavings.AmountProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<output
				data-slot="package-savings-price"
				{...rest}
				mix={mergeMix(
					[text("2xl"), weight("semibold"), leading(1.1), tabularNums(), fg("neutral.emphasis")],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders what the bundled price covers in small muted type.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the detail's markup.
 * @example
 * <PackageSavings.BundleDetail>2 travellers · taxes included</PackageSavings.BundleDetail>
 */
PackageSavings.BundleDetail = function PackageSavingsBundleDetail(
	handle: Handle<PackageSavings.BundleDetailProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="package-savings-bundle-detail"
				{...rest}
				mix={mergeMix([text("xs"), fg("neutral.muted")], mix)}
			/>
		);
	};
};

/**
 * Renders a booking button or link under the bundled price, stretched to the box's width.
 *
 * @param handle Runtime handle carrying the wrapper's props.
 * @returns The render function producing the action's markup.
 * @example
 * <PackageSavings.Action><Button>Book package</Button></PackageSavings.Action>
 */
PackageSavings.Action = function PackageSavingsAction(handle: Handle<PackageSavings.ActionProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="package-savings-action"
				{...rest}
				mix={mergeMix(
					[flex(), raw({ marginBlockStart: "0.25rem" }), when("& > *", raw({ flex: "1 1 auto" }))],
					mix,
				)}
			/>
		);
	};
};
