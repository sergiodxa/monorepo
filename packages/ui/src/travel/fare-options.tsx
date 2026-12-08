/**
 * Fare classes as composable cards in a `<fieldset>`, each a native radio sharing one `name`, so
 * the choice posts with its form and needs no script. Each card lists what the fare includes with
 * a check, cross or coin, and the cards sit side by side once their container is wide.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { CheckIcon, CoinsIcon, XIcon } from "@sdxc/icons";
import { visuallyHidden as hiddenVisually } from "@sdxc/u/a11y";
import { bg, border, fg, outline } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { cursor, listStyle, raw, mergeMix } from "@sdxc/u/general";
import { container, flex, gap, grid, inlineFlex, items, relative, vstack } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { m, minIs, p } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { leading, tabularNums, text, weight } from "@sdxc/u/typography";

/** Container the fieldset names, so the cards follow the width they are given. */
const CONTAINER_NAME = "ui-fare-options";

/** Fieldset width from which the cards sit side by side. */
const ROW_WIDTH = "36rem";

/** Room the title leaves at its end for the radio drawn in the card's corner. */
const RADIO_ROOM = "1.875rem";

/**
 * Prop types for {@link FareOptions} and its compound parts.
 */
export namespace FareOptions {
	/** Whether a fare includes a feature, leaves it out, or offers it for a fee. */
	export type Included = "yes" | "no" | "fee";

	/** The words a screen reader hears before each feature in place of its icon. */
	export interface StatusLabels {
		/** Such as "Included". */
		yes: string;
		/** Such as "Not included". */
		no: string;
		/** Such as "Available for a fee". */
		fee: string;
	}

	/** What {@link FareOptions} shares with its cards. */
	export interface Context {
		name: string;
		statusLabels: StatusLabels;
	}

	/** What a {@link FareOptions.Option} shares with its parts: the ids its radio points at. */
	export interface OptionContext {
		titleId: string;
		priceId: string;
		featuresId: string;
	}

	/** Every native `<fieldset>` attribute, plus the group's name and status words. */
	export interface Props extends TagProps<"fieldset"> {
		/** The radio name every card shares; the chosen card's `value` posts under it. */
		name: string;
		statusLabels: StatusLabels;
	}

	/** Every native `<legend>` attribute, plus whether it shows; it names the group. */
	export interface LegendProps extends TagProps<"legend"> {
		/** Hides the legend visually while it still names the group. */
		visuallyHidden?: boolean;
	}

	/** Every native `<div>` attribute; holds the {@link FareOptions.Option} cards. */
	export interface ListProps extends TagProps<"div"> {}

	/** Every native `<label>` attribute, plus the radio's value and state. */
	export interface OptionProps extends TagProps<"label"> {
		/** What the form posts when this fare is chosen, such as "standard". */
		value: string;
		/** Starts chosen. */
		checked?: boolean;
		disabled?: boolean;
		/** Makes a choice required before the form submits; set it on one card of the group. */
		required?: boolean;
	}

	/** Every native `<span>` attribute; a ribbon over the card, such as "Recommended". */
	export interface RibbonProps extends TagProps<"span"> {}

	/** Every native `<span>` attribute; the fare's name, such as "Standard". */
	export interface TitleProps extends TagProps<"span"> {}

	/** Every native `<span>` attribute; the price, formatted by the caller, such as "$468". */
	export interface PriceProps extends TagProps<"span"> {}

	/** Every native `<span>` attribute; what the price covers, such as "+$56". */
	export interface PriceDetailProps extends TagProps<"span"> {}

	/** Every native `<ul>` attribute; holds the {@link FareOptions.Feature} lines. */
	export interface FeaturesProps extends TagProps<"ul"> {}

	/** Every native `<li>` attribute, plus the feature's status; its children are what it is. */
	export interface FeatureProps extends TagProps<"li"> {
		included: Included;
	}
}

/** Status words a feature reads when it sits outside a {@link FareOptions}. */
const NO_STATUS_LABELS: FareOptions.StatusLabels = { yes: "", no: "", fee: "" };

/**
 * Renders the group as a `<fieldset>`, usually holding a {@link FareOptions.Legend} and a
 * {@link FareOptions.List}, and shares its radio `name` and status words with every card.
 *
 * @param handle Runtime handle carrying the fieldset's props and providing name and words to the cards.
 * @returns The render function producing the group's markup.
 * @example
 * <FareOptions name="fare" statusLabels={{ yes: "Included", no: "Not included", fee: "For a fee" }}>
 * 	<FareOptions.Legend>Choose your fare</FareOptions.Legend>
 * 	<FareOptions.List>
 * 		<FareOptions.Option value="basic">
 * 			<FareOptions.Title>Basic</FareOptions.Title>
 * 			<FareOptions.Price>$412</FareOptions.Price>
 * 		</FareOptions.Option>
 * 	</FareOptions.List>
 * </FareOptions>
 */
export function FareOptions(handle: Handle<FareOptions.Props, FareOptions.Context>) {
	return () => {
		let { name, statusLabels, mix, ...rest } = handle.props;
		handle.context.set({ name, statusLabels });

		return (
			<fieldset
				data-slot="fare-options"
				{...rest}
				mix={mergeMix(
					[
						container(CONTAINER_NAME, "inline-size"),
						m(0),
						p(0),
						raw({ border: 0, minInlineSize: 0 }),
						text("sm"),
					],
					mix,
				)}
			/>
		);
	};
}

/**
 * Renders the group's `<legend>` in bold, or hidden visually while it still names the group.
 *
 * @param handle Runtime handle carrying the legend's props.
 * @returns The render function producing the legend's markup.
 * @example
 * <FareOptions.Legend visuallyHidden>Fare</FareOptions.Legend>
 */
FareOptions.Legend = function FareOptionsLegend(handle: Handle<FareOptions.LegendProps>) {
	return () => {
		let { visuallyHidden, mix, ...rest } = handle.props;
		return (
			<legend
				data-slot="fare-options-legend"
				{...rest}
				mix={mergeMix(
					[
						p(0),
						visuallyHidden
							? hiddenVisually()
							: [weight("semibold"), fg("neutral.emphasis"), raw({ marginBlockEnd: "0.75rem" })],
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders the cards stacked under 36rem and side by side, equal width, from there. Arrow keys
 * move between the cards and the chosen one posts its `value`, both native radio behaviour.
 *
 * @param handle Runtime handle carrying the list's props.
 * @returns The render function producing the list's markup.
 * @example
 * <FareOptions.List>
 * 	<FareOptions.Option value="flex">…</FareOptions.Option>
 * </FareOptions.List>
 */
FareOptions.List = function FareOptionsList(handle: Handle<FareOptions.ListProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="fare-options-list"
				{...rest}
				mix={mergeMix(
					[
						grid(),
						gap(3),
						raw({ paddingBlockStart: "0.75rem" }),
						at(
							ROW_WIDTH,
							CONTAINER_NAME,
							raw({ gridAutoFlow: "column", gridAutoColumns: "minmax(0, 1fr)" }),
						),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders one fare as a `<label>` card around its radio, drawn in the card's top corner, and
 * the parts it is given stacked. A chosen card gains a brand border twice as thick; the radio is
 * named by the {@link FareOptions.Title} and described by the price and features.
 *
 * @param handle Runtime handle carrying the card's props and providing its ids to the parts.
 * @returns The render function producing the card's markup.
 * @example
 * <FareOptions.Option value="flex">
 * 	<FareOptions.Title>Flex</FareOptions.Title>
 * 	<FareOptions.Price>$544<FareOptions.PriceDetail>+$132</FareOptions.PriceDetail></FareOptions.Price>
 * 	<FareOptions.Features>
 * 		<FareOptions.Feature included="yes">Free changes</FareOptions.Feature>
 * 	</FareOptions.Features>
 * </FareOptions.Option>
 */
FareOptions.Option = function FareOptionsOption(
	handle: Handle<FareOptions.OptionProps, FareOptions.OptionContext>,
) {
	return () => {
		let { value, checked, disabled, required, children, mix, ...rest } = handle.props;
		let group = handle.context.get(FareOptions) as FareOptions.Context | undefined;
		let ids: FareOptions.OptionContext = {
			titleId: `${handle.id}-title`,
			priceId: `${handle.id}-price`,
			featuresId: `${handle.id}-features`,
		};
		handle.context.set(ids);

		return (
			<label
				data-slot="fare-option"
				{...rest}
				mix={mergeMix(
					[
						relative(),
						vstack({ gap: 3 }),
						minIs(0),
						p(4),
						rounded("lg"),
						bg("var(--ui-surface-raised, var(--ui-bg, Canvas))"),
						border({ color: "neutral.border", width: 1 }),
						raw({ boxShadow: "inset 0 0 0 1px transparent" }),
						cursor("pointer"),
						when("&:has(input:checked)", [
							border({ color: "brand.strong", width: 1 }),
							raw({ boxShadow: "inset 0 0 0 1px var(--ui-brand-border-strong)" }),
							bg("brand.tint"),
						]),
						when(
							"&:has(input:focus-visible)",
							outline({ color: "brand.ring", width: 2, offset: 2 }),
						),
						when("&:has(input:disabled)", raw({ cursor: "not-allowed", opacity: 0.55 })),
						when(
							"&:hover:not(:has(input:disabled, input:checked))",
							border({ color: "neutral.strong", width: 1 }),
						),
					],
					mix,
				)}
			>
				<input
					type="radio"
					name={group?.name}
					value={value}
					checked={checked}
					disabled={disabled}
					required={required}
					aria-labelledby={ids.titleId}
					aria-describedby={`${ids.priceId} ${ids.featuresId}`}
					mix={[
						m(0),
						raw({
							position: "absolute",
							insetBlockStart: "1rem",
							insetInlineEnd: "1rem",
							inlineSize: "1.125rem",
							blockSize: "1.125rem",
							accentColor: "var(--ui-brand-bg-solid)",
							outline: "none",
						}),
					]}
				/>
				{children}
			</label>
		);
	};
};

/**
 * Renders a ribbon across the card's top edge, such as "Recommended".
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the ribbon's markup.
 * @example
 * <FareOptions.Ribbon>Recommended</FareOptions.Ribbon>
 */
FareOptions.Ribbon = function FareOptionsRibbon(handle: Handle<FareOptions.RibbonProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="fare-option-ribbon"
				{...rest}
				mix={mergeMix(
					[
						raw({
							position: "absolute",
							insetBlockStart: 0,
							insetInlineStart: "1rem",
							translate: "0 -50%",
							paddingInline: "0.5rem",
							paddingBlock: "0.125rem",
						}),
						rounded("full"),
						bg("brand.solid"),
						fg("brand.onSolid"),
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
 * Renders the fare's name in bold, clear of the radio; it names the card's radio.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the title's markup.
 * @example
 * <FareOptions.Title>Standard</FareOptions.Title>
 */
FareOptions.Title = function FareOptionsTitle(handle: Handle<FareOptions.TitleProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let option = handle.context.get(FareOptions.Option) as FareOptions.OptionContext | undefined;
		return (
			<span
				id={option?.titleId}
				data-slot="fare-option-title"
				{...rest}
				mix={mergeMix(
					[
						text("base"),
						weight("semibold"),
						fg("neutral.emphasis"),
						minIs(0),
						raw({ paddingInlineEnd: RADIO_ROOM }),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders the price large in tabular figures, with any {@link FareOptions.PriceDetail} written
 * inside it on a small line beneath; it describes the card's radio.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the price's markup.
 * @example
 * <FareOptions.Price>$468<FareOptions.PriceDetail>+$56</FareOptions.PriceDetail></FareOptions.Price>
 */
FareOptions.Price = function FareOptionsPrice(handle: Handle<FareOptions.PriceProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let option = handle.context.get(FareOptions.Option) as FareOptions.OptionContext | undefined;
		return (
			<span
				id={option?.priceId}
				data-slot="fare-option-price"
				{...rest}
				mix={mergeMix(
					[
						vstack({ gap: 0.5 }),
						text("2xl"),
						weight("semibold"),
						leading(1.1),
						tabularNums(),
						fg("neutral.emphasis"),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders what the price covers, or the difference from the cheapest fare, in small muted type.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the detail's markup.
 * @example
 * <FareOptions.PriceDetail>per adult</FareOptions.PriceDetail>
 */
FareOptions.PriceDetail = function FareOptionsPriceDetail(
	handle: Handle<FareOptions.PriceDetailProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="fare-option-price-detail"
				{...rest}
				mix={mergeMix([text("xs"), weight("normal"), leading("normal"), fg("neutral.muted")], mix)}
			/>
		);
	};
};

/**
 * Renders what the fare includes as a list of {@link FareOptions.Feature} lines; it describes
 * the card's radio.
 *
 * @param handle Runtime handle carrying the list's props.
 * @returns The render function producing the list's markup.
 * @example
 * <FareOptions.Features>
 * 	<FareOptions.Feature included="fee">Carry-on bag</FareOptions.Feature>
 * </FareOptions.Features>
 */
FareOptions.Features = function FareOptionsFeatures(handle: Handle<FareOptions.FeaturesProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let option = handle.context.get(FareOptions.Option) as FareOptions.OptionContext | undefined;
		return (
			<ul
				id={option?.featuresId}
				data-slot="fare-option-features"
				{...rest}
				mix={mergeMix([m(0), p(0), listStyle("none"), vstack({ gap: 2 })], mix)}
			/>
		);
	};
};

/**
 * Renders one feature: a check, cross or coin in its tone, the group's status words for a screen
 * reader, then its children. A left-out feature is muted and struck through, so its status reads
 * by shape too.
 *
 * @param handle Runtime handle carrying the feature's props.
 * @returns The render function producing the feature's list item.
 * @example
 * <FareOptions.Feature included="no">Changes</FareOptions.Feature>
 */
FareOptions.Feature = function FareOptionsFeature(handle: Handle<FareOptions.FeatureProps>) {
	return () => {
		let { included, children, mix, ...rest } = handle.props;
		let group = handle.context.get(FareOptions) as FareOptions.Context | undefined;
		let status = (group?.statusLabels ?? NO_STATUS_LABELS)[included];

		return (
			<li
				data-slot="fare-option-feature"
				data-included={included}
				{...rest}
				mix={mergeMix(
					[
						flex(),
						items("start"),
						gap(2),
						leading(1.35),
						included === "no" ? fg("neutral.muted") : fg("neutral.emphasis"),
					],
					mix,
				)}
			>
				<span
					aria-hidden="true"
					mix={[
						inlineFlex(),
						raw({ flexShrink: 0, marginBlockStart: "0.0625rem" }),
						included === "yes" ? fg("success") : null,
						included === "fee" ? fg("warning.emphasis") : null,
						when("& > svg", raw({ inlineSize: "1rem", blockSize: "1rem" })),
					]}
				>
					{included === "yes" ? <CheckIcon size={16} /> : null}
					{included === "no" ? <XIcon size={16} /> : null}
					{included === "fee" ? <CoinsIcon size={16} /> : null}
				</span>
				<span
					mix={[minIs(0), included === "no" ? raw({ textDecorationLine: "line-through" }) : null]}
				>
					{status === "" ? null : <span mix={[hiddenVisually()]}>{`${status}: `}</span>}
					{children}
				</span>
			</li>
		);
	};
};
