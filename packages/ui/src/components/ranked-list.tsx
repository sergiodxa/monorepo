/**
 * A numbered list of things ranked by a figure, such as the most read posts, the top pages
 * or a leaderboard: each row its rank, a label that may wrap, and the figure held to the end.
 * The ranks are the list's own counter, so `start` and `reversed` on the list renumber them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { fg, outline } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { listStyle, mergeMix, raw } from "@sdxc/u/general";
import { m, p } from "@sdxc/u/size";
import { before, focusVisible, hover } from "@sdxc/u/state";
import { nowrap, pretty, tabularNums, textDecoration } from "@sdxc/u/typography";

/** Prop types for {@link RankedList} and its parts. */
export namespace RankedList {
	/** What the list resolves once for every row. */
	export interface Context {
		numbered: boolean;
	}

	/**
	 * The custom properties the rows read, set on the list through `mix` or `style`; each
	 * falls back to the default look.
	 */
	export interface CustomProperties {
		/** The rank's colour. */
		"--ui-ranked-list-number-fg"?: string;
		/** The narrowest the rank's column gets, so one- and two-digit ranks line up. */
		"--ui-ranked-list-number-width"?: string;
		/** The figure's colour. */
		"--ui-ranked-list-value-fg"?: string;
		/** The space between two rows. */
		"--ui-ranked-list-row-gap"?: string;
	}

	/** Every native `<ol>` attribute, plus whether the rows show their rank. */
	export interface Props extends TagProps<"ol"> {
		/** Draws each row's rank before its label; `false` keeps the order and drops the numbers. */
		numbered?: boolean;
	}

	/** Every native `<li>` attribute. */
	export interface ItemProps extends TagProps<"li"> {}

	/**
	 * Every native `<a>` attribute; `href` is the ranked thing's page, and without one the
	 * label renders as a `<span>`.
	 */
	export type LabelProps = TagProps<"a"> & { href?: string };

	/** Every native `<span>` attribute. */
	export interface ValueProps extends TagProps<"span"> {}
}

/**
 * Renders the list: an `<ol>` of {@link RankedList.Item}s with the markers drawn by each row,
 * so the rank, label and figure line up in columns. Restyle the rows through
 * {@link RankedList.CustomProperties} on the list.
 *
 * @param handle Runtime handle carrying the `<ol>`'s props and providing the context.
 * @returns The render function producing the list.
 * @example
 * <RankedList>
 * 	<RankedList.Item>
 * 		<RankedList.Label href="/posts/caching">Caching, briefly</RankedList.Label>
 * 		<RankedList.Value>775</RankedList.Value>
 * 	</RankedList.Item>
 * </RankedList>
 * @example <RankedList numbered={false}>…</RankedList>
 */
export function RankedList(handle: Handle<RankedList.Props, RankedList.Context>) {
	return () => {
		let { mix, numbered = true, ...rest } = handle.props;
		handle.context.set({ numbered });
		return (
			<ol
				data-slot="ranked-list"
				{...rest}
				mix={mergeMix(
					[
						m(0),
						p(0),
						listStyle(),
						raw({
							display: "flex",
							flexDirection: "column",
							gap: "var(--ui-ranked-list-row-gap, 0.625rem)",
							minInlineSize: 0,
						}),
					],
					mix,
				)}
			/>
		);
	};
}

/**
 * One row: its rank from the list's counter in muted tabular numerals, then the
 * {@link RankedList.Label} and the {@link RankedList.Value} at the end, in whichever order
 * they are written. A row without a value gives its label the whole width.
 *
 * @param handle Runtime handle carrying the `<li>`'s props.
 * @returns The render function producing the row.
 */
RankedList.Item = function RankedListItem(handle: Handle<RankedList.ItemProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let list = handle.context.get(RankedList) as RankedList.Context | undefined;
		let numbered = list?.numbered ?? true;
		return (
			<li
				data-slot="ranked-list-item"
				{...rest}
				data-ranked-list-part="item"
				mix={mergeMix(
					[
						raw({
							display: "grid",
							gridTemplateColumns: "auto minmax(0, 1fr) auto",
							alignItems: "baseline",
							counterIncrement: "list-item",
						}),
						numbered
							? before(
									raw({
										content: 'counter(list-item) / ""',
										gridColumn: "1",
										gridRow: "1",
										minInlineSize: "var(--ui-ranked-list-number-width, 2ch)",
										marginInlineEnd: "0.75rem",
										textAlign: "end",
										fontVariantNumeric: "tabular-nums",
										color: "var(--ui-ranked-list-number-fg, var(--ui-neutral-fg-muted))",
									}),
								)
							: null,
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * What is ranked, a link to it when given an `href`; it wraps onto as many lines as it needs
 * beside the figure, never pushing it out of the row.
 *
 * @param handle Runtime handle carrying the label's props.
 * @returns The render function producing the label.
 * @example <RankedList.Label href="/posts/caching">Caching, briefly</RankedList.Label>
 */
RankedList.Label = function RankedListLabel(handle: Handle<RankedList.LabelProps>) {
	return () => {
		let { href, mix, ...rest } = handle.props;
		let place = [
			pretty(),
			raw({ gridColumn: "2", gridRow: "1", minInlineSize: 0, overflowWrap: "anywhere" }),
		];
		if (href === undefined) {
			return (
				<span
					data-slot="ranked-list-label"
					{...(rest as TagProps<"span">)}
					data-ranked-list-part="label"
					mix={mergeMix(place, mix as TagProps<"span">["mix"])}
				/>
			);
		}
		return (
			<a
				data-slot="ranked-list-label"
				{...(rest as Extract<TagProps<"a">, { href: string }>)}
				href={href}
				data-ranked-list-part="label"
				mix={mergeMix(
					[
						...place,
						fg("neutral.emphasis"),
						textDecoration("none"),
						rounded("sm"),
						hover(textDecoration("underline")),
						focusVisible(outline({ color: "brand.ring", offset: 2 })),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The figure the row is ranked by, held to the row's end on one line in muted tabular
 * numerals, so figures of one magnitude line up down the list.
 *
 * @param handle Runtime handle carrying the `<span>`'s props.
 * @returns The render function producing the figure.
 * @example <RankedList.Value>775</RankedList.Value>
 */
RankedList.Value = function RankedListValue(handle: Handle<RankedList.ValueProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="ranked-list-value"
				{...rest}
				data-ranked-list-part="value"
				mix={mergeMix(
					[
						nowrap(),
						tabularNums(),
						raw({
							gridColumn: "3",
							gridRow: "1",
							justifySelf: "end",
							marginInlineStart: "0.75rem",
							color: "var(--ui-ranked-list-value-fg, var(--ui-neutral-fg-muted))",
						}),
					],
					mix,
				)}
			/>
		);
	};
};
