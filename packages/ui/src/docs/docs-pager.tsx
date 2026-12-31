/**
 * The previous and next links closing a docs page, each a whole-card link naming its
 * destination, with the section shown when the step crosses into another one. Pair it
 * with `findNeighbours` from `@sdxc/ui/utils`, which reads the same sidebar tree.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { ArrowLeftIcon, ArrowRightIcon } from "@sdxc/icons";
import { bg, border, fg, outline } from "@sdxc/u/color";
import { rounded, transition } from "@sdxc/u/effects";
import { mergeMix } from "@sdxc/u/general";
import { raw } from "@sdxc/u/general";
import { container, gap, grid, hstack, vstack } from "@sdxc/u/layout";
import { motionSafe } from "@sdxc/u/responsive";
import { is, minIs, p } from "@sdxc/u/size";
import { hover, when } from "@sdxc/u/state";
import { translateProperty } from "@sdxc/u/transform";
import { overflowWrap, text, textAlign, textDecoration, weight } from "@sdxc/u/typography";

import { mirrorInRtl } from "../styles/mirror-in-rtl.js";

/** Container the pager measures; at 36rem of its own width a pair of cards sits side by side. */
const PAGER_CONTAINER = "ui-docs-pager";

/** Selector for a card's arrow, which hover and focus nudge toward the destination. */
const ARROW = '& [data-slot="docs-pager-arrow"]';

/** The marker each card carries, so the grid pairs them whatever else the caller writes. */
const CARD = "[data-docs-pager-card]";

/**
 * Prop types for {@link DocsPager} and its parts.
 */
export namespace DocsPager {
	/** When the pager's links prefetch their page, as `LinkButton` does. */
	export type Prefetch = "intent" | "viewport";

	/** Which way a card points. */
	export type Direction = "previous" | "next";

	/** What the pager shares with its cards. */
	export interface Context {
		prefetch?: Prefetch;
	}

	/** What a card shares with its label. */
	export interface LinkContext {
		direction: Direction;
	}

	/** Native `<nav>` attributes; `aria-label` names the landmark, such as "Pagination". */
	export interface Props extends TagProps<"nav"> {
		/** Prefetches each neighbour's page; unset prefetches none. */
		prefetch?: Prefetch;
	}

	/** Native `<a>` attributes plus the way the card points, with a `.Label` and `.Title`. */
	export type LinkProps = TagProps<"a"> & {
		direction: Direction;
	};

	/** Native `<span>` attributes, with the card's word ("Previous", "Next") as children. */
	export interface LabelProps extends TagProps<"span"> {}

	/** Native `<span>` attributes, with the destination's section as children. */
	export interface SectionProps extends TagProps<"span"> {}

	/** Native `<span>` attributes, with the destination's title as children. */
	export interface TitleProps extends TagProps<"span"> {}
}

/**
 * Renders the pager landmark around the cards it is given. A card with no partner fills the
 * row on its own, and a pair stacks when the pager is under 36rem wide. Pass the neighbours
 * `findNeighbours` returns, and leave the pager out when the page has neither.
 *
 * @param handle Runtime handle carrying the pager's props and providing the context.
 * @returns The render function producing the pager's markup.
 * @example
 * <DocsPager aria-label="Pagination" prefetch="intent">
 * 	<DocsPager.Link direction="next" href={next.href}>
 * 		<DocsPager.Label>Next</DocsPager.Label>
 * 		<DocsPager.Title>{next.title}</DocsPager.Title>
 * 	</DocsPager.Link>
 * </DocsPager>
 */
export function DocsPager(handle: Handle<DocsPager.Props, DocsPager.Context>) {
	return () => {
		let { children, prefetch, mix, ...rest } = handle.props;
		handle.context.set({ prefetch });

		return (
			<nav
				{...rest}
				data-slot="docs-pager"
				mix={mergeMix([is("100%"), container(PAGER_CONTAINER)], mix)}
			>
				<div
					mix={[
						grid(),
						gap(3),
						/**
						 * Both column counts live in one rule, so the wide layout always wins at its
						 * width whatever order the stylesheet layers land in.
						 */
						raw({
							gridTemplateColumns: "minmax(0, 1fr)",
							[`@container ${PAGER_CONTAINER} (min-width: 36rem)`]: {
								[`&:has(> ${CARD} ~ ${CARD})`]: {
									gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
								},
							},
						}),
					]}
				>
					{children}
				</div>
			</nav>
		);
	};
}

/**
 * One neighbour as a single `<a>`, so every pixel of the card follows the link. The previous
 * card reads from the start edge and the next from the end edge, so each points the way it
 * goes, and its `rel` says which neighbour it is.
 *
 * @param handle Runtime handle carrying the card's props and providing its direction.
 * @returns The render function producing the card.
 */
DocsPager.Link = function DocsPagerLink(
	handle: Handle<DocsPager.LinkProps, DocsPager.LinkContext>,
) {
	return () => {
		let { direction, mix, ...rest } = handle.props;
		let { prefetch } = (handle.context.get(DocsPager) as DocsPager.Context | undefined) ?? {};
		handle.context.set({ direction });
		let isNext = direction === "next";

		return (
			<a
				data-rmx-prefetch={prefetch}
				rel={isNext ? "next" : "prev"}
				{...rest}
				data-slot="docs-pager-card"
				data-docs-pager-card=""
				data-direction={direction}
				mix={mergeMix(
					[
						vstack({ gap: 1, align: isNext ? "end" : "start" }),
						minIs(0),
						p(4, 5),
						rounded("lg"),
						border({ color: "neutral.border", width: 1, style: "solid" }),
						textAlign(isNext ? "end" : "start"),
						overflowWrap("anywhere"),
						textDecoration("none"),
						transition("border-color, background-color"),
						hover([border("brand.border"), bg("neutral.bg-tint")]),
						when("&:focus-visible", outline({ color: "brand.ring", offset: 2 })),
						motionSafe(
							when(
								"&:hover, &:focus-visible",
								when(ARROW, translateProperty(isNext ? "2px 0" : "-2px 0")),
							),
						),
						motionSafe(
							when(
								"&:dir(rtl):hover, &:dir(rtl):focus-visible",
								when(ARROW, translateProperty(isNext ? "-2px 0" : "2px 0")),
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
 * The card's small muted line: its word, then a `.Section` when written, with the arrow on
 * the side the card points to.
 *
 * @param handle Runtime handle carrying the line's props.
 * @returns The render function producing the line.
 */
DocsPager.Label = function DocsPagerLabel(handle: Handle<DocsPager.LabelProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let { direction } = (handle.context.get(DocsPager.Link) as
			| DocsPager.LinkContext
			| undefined) ?? {
			direction: "next",
		};
		let isNext = direction === "next";
		let Arrow = isNext ? ArrowRightIcon : ArrowLeftIcon;
		let arrow = (
			<Arrow
				size={14}
				aria-hidden="true"
				data-slot="docs-pager-arrow"
				mix={[mirrorInRtl(), transition("translate")]}
			/>
		);

		return (
			<span
				{...rest}
				data-slot="docs-pager-label"
				mix={mergeMix(
					[hstack({ gap: 1.5, align: "center" }), text("xs"), fg("neutral.muted")],
					mix,
				)}
			>
				{isNext ? null : arrow}
				{children}
				{isNext ? arrow : null}
			</span>
		);
	};
};

/**
 * The destination's section, after a dot, for a page in another section than the one read.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the section.
 */
DocsPager.Section = function DocsPagerSection(handle: Handle<DocsPager.SectionProps>) {
	return () => (
		<>
			<span aria-hidden="true">·</span>
			<span {...handle.props} data-slot="docs-pager-section" />
		</>
	);
};

/**
 * The destination's title in the brand colour.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the title.
 */
DocsPager.Title = function DocsPagerTitle(handle: Handle<DocsPager.TitleProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				{...rest}
				data-slot="docs-pager-title"
				mix={mergeMix([text("base"), weight("medium"), fg("brand")], mix)}
			/>
		);
	};
};
