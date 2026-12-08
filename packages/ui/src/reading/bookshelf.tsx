/**
 * Books standing spine-out on a shelf, built from parts: the shelf is a list whose rows wrap
 * on a narrow screen, and every row stands on a ledge of its own, because the ledge is painted
 * on a background repeating at the row's height. Each spine is a cloth, a height and a width.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { listStyle, mergeMix, raw } from "@sdxc/u/general";
import { m } from "@sdxc/u/size";

import { mergeStyle } from "../utils/merge-style.js";

/** The height of a row, ledge included; every spine stands shorter. */
const ROW = "var(--ui-bookshelf-row, 14.25rem)";

/** The ledge's thickness under each row. */
const LEDGE = "var(--ui-bookshelf-ledge, 0.5625rem)";

/** A cloth's readable ink: near-white on a dark cloth, near-black on a light one. */
const INK =
	"oklch(from var(--ui-bookshelf-cloth) clamp(0.22, calc((0.66 - l) * 1000), 0.96) 0.015 85)";

/**
 * Prop types for {@link Bookshelf} and its compound parts.
 */
export namespace Bookshelf {
	/**
	 * The custom properties the shelf reads, set on the root through `mix` or `style`; each
	 * falls back to the default look.
	 */
	export interface CustomProperties {
		/** A row's height, ledge included; 14.25rem by default, taller than any spine. */
		"--ui-bookshelf-row"?: string;
		/** The ledge's thickness; 0.5625rem by default. */
		"--ui-bookshelf-ledge"?: string;
		/** The ledge's face. */
		"--ui-bookshelf-ledge-color"?: string;
		/** The ledge's lower lip, a shade under its face. */
		"--ui-bookshelf-ledge-edge"?: string;
		/** The space between spines; 3px by default. */
		"--ui-bookshelf-gap"?: string;
		/** A spine's text colour, worked out from its cloth by default. */
		"--ui-bookshelf-ink"?: string;
	}

	/** Every native `<ul>` attribute; `aria-label` names the shelf. */
	export interface Props extends TagProps<"ul"> {}

	/** Every native `<li>` attribute. */
	export interface BookProps extends TagProps<"li"> {}

	/** Every native `<a>` attribute, plus the spine's cloth and size; without `href` it is text. */
	export type SpineProps = TagProps<"a"> & {
		/**
		 * The binding's colour, any CSS colour; the spine's ink follows its lightness.
		 *
		 * @default "var(--ui-neutral-bg-solid)"
		 */
		cloth?: string;
		/**
		 * How tall the book stands, as a CSS length, shorter than the row.
		 *
		 * @default "12rem"
		 */
		height?: string;
		/**
		 * How thick the book is, as a CSS length, such as one that follows its page count.
		 *
		 * @default "2.25rem"
		 */
		thickness?: string;
	};
}

/**
 * Renders the shelf as a wrapping list of {@link Bookshelf.Book}s standing on their ledges.
 *
 * @param handle Runtime handle carrying the list's props.
 * @returns The render function producing the shelf.
 * @example
 * <Bookshelf aria-label="On the nightstand">
 * 	<Bookshelf.Book>
 * 		<Bookshelf.Spine href="/books/weir" cloth="oklch(0.42 0.08 160)" height="11rem">
 * 			<span>The Weir at Hollin</span>
 * 			<span>Vane</span>
 * 		</Bookshelf.Spine>
 * 	</Bookshelf.Book>
 * </Bookshelf>
 */
export function Bookshelf(handle: Handle<Bookshelf.Props>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<ul
				data-slot="bookshelf"
				{...rest}
				mix={mergeMix(
					[
						m(0),
						listStyle(),
						raw({
							display: "flex",
							flexWrap: "wrap",
							alignItems: "flex-end",
							columnGap: "var(--ui-bookshelf-gap, 3px)",
							rowGap: "0",
							paddingBlock: "0",
							paddingInline: "0.75rem",
							backgroundImage: `repeating-linear-gradient(to bottom, transparent 0 calc(${ROW} - ${LEDGE}), var(--ui-bookshelf-ledge-color, oklch(0.45 0.07 55)) calc(${ROW} - ${LEDGE}) calc(${ROW} - 2px), var(--ui-bookshelf-ledge-edge, oklch(0.32 0.05 50)) calc(${ROW} - 2px) ${ROW})`,
						}),
					],
					mix,
				)}
			/>
		);
	};
}

/**
 * One standing place, as tall as a row so the next row lands on its own ledge, holding a
 * {@link Bookshelf.Spine} or anything else that stands, such as a cover face out.
 *
 * @param handle Runtime handle carrying the list item's props.
 * @returns The render function producing the place.
 * @example <Bookshelf.Book><Bookshelf.Spine>…</Bookshelf.Spine></Bookshelf.Book>
 */
Bookshelf.Book = function BookshelfBook(handle: Handle<Bookshelf.BookProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<li
				data-slot="bookshelf-book"
				{...rest}
				mix={mergeMix(
					[
						raw({
							boxSizing: "border-box",
							blockSize: ROW,
							display: "flex",
							alignItems: "flex-end",
							paddingBlockEnd: LEDGE,
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * A book's spine: its children run up it, the first (a title) cut short with an ellipsis and
 * the last (an author) set small; a linked spine lifts off the ledge on hover and focus.
 *
 * @param handle Runtime handle carrying the link's props.
 * @returns The render function producing the spine.
 * @example
 * <Bookshelf.Spine href="/books/weir" cloth="#2f5d50" height="11rem" thickness="2.5rem">
 * 	<span>The Weir at Hollin</span>
 * 	<span>Vane</span>
 * </Bookshelf.Spine>
 */
Bookshelf.Spine = function BookshelfSpine(handle: Handle<Bookshelf.SpineProps>) {
	return () => {
		let { cloth, height, mix, style, thickness, ...rest } = handle.props;
		let sized = mergeStyle(style, {
			"--ui-bookshelf-cloth": cloth ?? "var(--ui-neutral-bg-solid)",
			"--ui-bookshelf-height": height ?? "12rem",
			"--ui-bookshelf-thickness": thickness ?? "2.25rem",
		});
		let look = [
			raw({
				boxSizing: "border-box",
				display: "flex",
				alignItems: "center",
				justifyContent: "space-between",
				gap: "0.75rem",
				writingMode: "vertical-rl",
				inlineSize: "var(--ui-bookshelf-height)",
				blockSize: "var(--ui-bookshelf-thickness)",
				paddingBlock: "0.25rem",
				paddingInline: "0.875rem 0.625rem",
				backgroundColor: "var(--ui-bookshelf-cloth)",
				backgroundImage:
					"linear-gradient(90deg, oklch(1 0 0 / 0.08), transparent 22%, transparent 78%, oklch(0 0 0 / 0.16))",
				color: `var(--ui-bookshelf-ink, ${INK})`,
				borderRadius: "2px 2px 1px 1px",
				boxShadow: "inset 0 0 0 1px oklch(0 0 0 / 0.08)",
				fontSize: "0.8125rem",
				lineHeight: "1.1",
				whiteSpace: "nowrap",
				overflow: "hidden",
				textDecoration: "none",
				"& > :first-child": { overflow: "hidden", textOverflow: "ellipsis", minInlineSize: "0" },
				"& > :last-child:not(:first-child)": {
					flexShrink: "0",
					fontSize: "0.625rem",
					letterSpacing: "0.12em",
					textTransform: "uppercase",
					opacity: "0.8",
				},
			}),
		];
		if (rest.href === undefined) {
			return (
				<span
					data-slot="bookshelf-spine"
					{...(rest as TagProps<"span">)}
					style={sized}
					mix={mergeMix(look, mix as TagProps<"span">["mix"])}
				/>
			);
		}
		return (
			<a
				data-slot="bookshelf-spine"
				{...rest}
				style={sized}
				mix={mergeMix(
					[
						...look,
						raw({
							transition: "translate 160ms ease-out",
							"&:hover": { translate: "0 -6px" },
							"&:focus-visible": {
								outline: "2px solid var(--ui-brand-ring)",
								outlineOffset: "3px",
								translate: "0 -6px",
							},
							"@media (prefers-reduced-motion: reduce)": { transition: "none" },
						}),
					],
					mix,
				)}
			/>
		);
	};
};
