/**
 * The hand-written "Next steps" block that ends a guide, as pieces a caller arranges: a
 * heading, then two to four links, each with one line on what it gets the reader, drawn as
 * cards or as a ruled list. The block is named by its heading.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { ArrowRightIcon } from "@sdxc/icons";
import { bg, border, borderEdge, fg, outline } from "@sdxc/u/color";
import { rounded, transition } from "@sdxc/u/effects";
import { listStyle, mergeMix } from "@sdxc/u/general";
import { gap, grid, gridTemplate, hstack, vstack } from "@sdxc/u/layout";
import { motionSafe } from "@sdxc/u/responsive";
import { m, minIs, p, pb } from "@sdxc/u/size";
import { hover, when } from "@sdxc/u/state";
import { translateProperty } from "@sdxc/u/transform";
import { leading, overflowWrap, pretty, text, textDecoration, weight } from "@sdxc/u/typography";

import type { HeadingLevel } from "../components/heading-scope.js";

import { readAmbientLevel, TAG_BY_LEVEL } from "../components/heading-scope.js";
import { mirrorInRtl } from "../styles/mirror-in-rtl.js";

/** Look {@link NextSteps} draws when `variant` is omitted. */
const DEFAULT_VARIANT: NextSteps.Variant = "cards";

/** Heading level with no `level` prop and no `HeadingScope` around the block: a section of the page. */
const DEFAULT_LEVEL: HeadingLevel = 2;

/** Selector for a link's arrow, which hover and focus nudge forward. */
const ARROW = '& [data-slot="next-steps-arrow"]';

/** The hairline that rules the list variant. */
const RULE = { color: "neutral.border", width: 1, style: "solid" } as const;

/**
 * Prop types for {@link NextSteps} and its parts.
 */
export namespace NextSteps {
	/** `cards` tiles the links in an auto-fitting grid; `list` runs them down a ruled list. */
	export type Variant = "cards" | "list";

	/** What the block resolves once for its parts. */
	export interface Context {
		variant: Variant;
		/** The id `.Title` takes unless it is given one, which names the block. */
		titleId: string;
	}

	/**
	 * Native `<section>` attributes plus the look. The block is named by the id in
	 * `aria-labelledby`, a generated one `.Title` also takes unless both are written.
	 */
	export interface Props extends TagProps<"section"> {
		/** Defaults to {@link DEFAULT_VARIANT}. */
		variant?: Variant;
	}

	/** Native heading attributes plus the level; an `id` lets a table of contents link the block. */
	export interface TitleProps extends TagProps<"h2"> {
		/** Heading level; defaults to the ambient `HeadingScope` level, else {@link DEFAULT_LEVEL}. */
		level?: HeadingLevel;
	}

	/** Native `<ul>` attributes, with {@link NextSteps.Item} children in reading order. */
	export interface ListProps extends TagProps<"ul"> {}

	/** Native `<li>` attributes, with one {@link NextSteps.Link} as the child. */
	export interface ItemProps extends TagProps<"li"> {}

	/** Native `<a>` attributes, with a `.LinkTitle` and a `.Description` as children. */
	export type LinkProps = TagProps<"a">;

	/** Native `<span>` attributes, with the destination's name as children. */
	export interface LinkTitleProps extends TagProps<"span"> {}

	/** Native `<span>` attributes, with the one line on what the destination gets the reader. */
	export interface DescriptionProps extends TagProps<"span"> {}
}

/**
 * Renders the block as a `<section>` stacking what it holds 1rem apart, and shares the
 * variant and the title's id with its parts.
 *
 * @param handle Runtime handle carrying the block's props and providing the context.
 * @returns The render function producing the block's markup.
 * @example
 * <NextSteps aria-labelledby="next-steps">
 * 	<NextSteps.Title id="next-steps">Next steps</NextSteps.Title>
 * 	<NextSteps.List>
 * 		<NextSteps.Item>
 * 			<NextSteps.Link href="/docs/alerts">
 * 				<NextSteps.LinkTitle>Add alerts</NextSteps.LinkTitle>
 * 				<NextSteps.Description>Page the right person.</NextSteps.Description>
 * 			</NextSteps.Link>
 * 		</NextSteps.Item>
 * 	</NextSteps.List>
 * </NextSteps>
 */
export function NextSteps(handle: Handle<NextSteps.Props, NextSteps.Context>) {
	let titleId = `${handle.id}-title`;
	return () => {
		let { variant = DEFAULT_VARIANT, "aria-labelledby": labelledBy, mix, ...rest } = handle.props;
		handle.context.set({ variant, titleId });

		return (
			<section
				{...rest}
				aria-labelledby={labelledBy ?? titleId}
				data-slot="next-steps"
				data-variant={variant}
				mix={mergeMix([vstack({ gap: 4, align: "stretch" }), minIs(0)], mix)}
			/>
		);
	};
}

/**
 * Reads the block's context, falling back to the defaults the block uses so a part drawn
 * alone still renders.
 *
 * @param handle The part's handle.
 * @returns The variant and the title id.
 */
function readContext<P>(handle: Handle<P>): NextSteps.Context {
	let context = handle.context.get(NextSteps) as NextSteps.Context | undefined;
	return context ?? { variant: DEFAULT_VARIANT, titleId: `${handle.id}-title` };
}

/**
 * The block's heading at `level`, else the ambient `HeadingScope` level, else `<h2>`. It
 * takes the id that names the block unless it is given its own.
 *
 * @param handle Runtime handle carrying the heading's props.
 * @returns The render function producing the heading.
 * @example <NextSteps.Title id="up-next" level={2}>Up next</NextSteps.Title>
 */
NextSteps.Title = function NextStepsTitle(handle: Handle<NextSteps.TitleProps>) {
	return () => {
		let { id, level, mix, ...rest } = handle.props;
		let { titleId } = readContext(handle);
		let Tag = TAG_BY_LEVEL[level ?? readAmbientLevel(handle) ?? DEFAULT_LEVEL];

		return (
			<Tag
				{...rest}
				id={id ?? titleId}
				data-slot="next-steps-title"
				mix={mergeMix(
					[m(0), text("lg"), weight("semibold"), fg("neutral.emphasis"), leading("snug")],
					mix,
				)}
			/>
		);
	};
};

/**
 * The destinations as a grid of cards that fits as many 14rem columns as the width holds,
 * or as a list ruled above and below every row. Prose rules stay off it inside `Typeset`.
 *
 * @param handle Runtime handle carrying the list's props.
 * @returns The render function producing the list.
 */
NextSteps.List = function NextStepsList(handle: Handle<NextSteps.ListProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let { variant } = readContext(handle);

		return (
			<ul
				{...rest}
				data-slot="next-steps-list"
				data-not-typeset=""
				mix={mergeMix(
					[
						m(0),
						p(0),
						listStyle(),
						variant === "cards"
							? [
									grid(),
									gap(3),
									gridTemplate({ columns: "repeat(auto-fit, minmax(min(100%, 14rem), 1fr))" }),
								]
							: [vstack({ gap: 0, align: "stretch" }), borderEdge("block-start", RULE)],
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * One destination's slot in the list. Its card fills the slot, so the cards of a row are as
 * tall as each other; the list variant rules a line below it.
 *
 * @param handle Runtime handle carrying the item's props.
 * @returns The render function producing the item.
 */
NextSteps.Item = function NextStepsItem(handle: Handle<NextSteps.ItemProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let { variant } = readContext(handle);

		return (
			<li
				{...rest}
				data-slot="next-steps-item"
				mix={mergeMix(
					[minIs(0), variant === "cards" ? grid() : borderEdge("block-end", RULE)],
					mix,
				)}
			/>
		);
	};
};

/**
 * One destination as a single `<a>` holding its title and line, so the whole card or row
 * follows the link and its accessible name reads title then description. Hover and focus
 * nudge the title's arrow forward where motion is allowed.
 *
 * @param handle Runtime handle carrying the link's props.
 * @returns The render function producing the link.
 */
NextSteps.Link = function NextStepsLink(handle: Handle<NextSteps.LinkProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let { variant } = readContext(handle);

		return (
			<a
				{...rest}
				data-slot="next-steps-link"
				mix={mergeMix(
					[
						vstack({ gap: 1, align: "stretch" }),
						overflowWrap("anywhere"),
						textDecoration("none"),
						variant === "cards"
							? [
									p(4),
									rounded("lg"),
									border({ color: "neutral.border", width: 1, style: "solid" }),
									transition("border-color, background-color"),
									hover([border("brand.border"), bg("neutral.bg-tint")]),
								]
							: [pb(3), transition("color")],
						when("&:focus-visible", outline({ color: "brand.ring", offset: 2 })),
						motionSafe(when("&:hover, &:focus-visible", when(ARROW, translateProperty("2px 0")))),
						motionSafe(
							when(
								"&:dir(rtl):hover, &:dir(rtl):focus-visible",
								when(ARROW, translateProperty("-2px 0")),
							),
						),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The destination's name in the brand colour, followed by the arrow that hover nudges.
 *
 * @param handle Runtime handle carrying the title's props.
 * @returns The render function producing the title.
 */
NextSteps.LinkTitle = function NextStepsLinkTitle(handle: Handle<NextSteps.LinkTitleProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;

		return (
			<span
				{...rest}
				data-slot="next-steps-link-title"
				mix={mergeMix(
					[hstack({ gap: 1.5, align: "center" }), text("base"), weight("medium"), fg("brand")],
					mix,
				)}
			>
				{children}
				<ArrowRightIcon
					size={14}
					aria-hidden="true"
					data-slot="next-steps-arrow"
					mix={[mirrorInRtl(), transition("translate")]}
				/>
			</span>
		);
	};
};

/**
 * The muted line under a destination's name saying what it gets the reader.
 *
 * @param handle Runtime handle carrying the line's props.
 * @returns The render function producing the line.
 */
NextSteps.Description = function NextStepsDescription(handle: Handle<NextSteps.DescriptionProps>) {
	return () => {
		let { mix, ...rest } = handle.props;

		return (
			<span
				{...rest}
				data-slot="next-steps-description"
				mix={mergeMix([text("sm"), fg("neutral.muted"), pretty()], mix)}
			/>
		);
	};
};
