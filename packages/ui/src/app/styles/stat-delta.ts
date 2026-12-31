/**
 * Where a stat's delta sits as the group around it changes layout, shared by the delta and
 * every placeholder standing in for it, so a loading card moves its delta by the same
 * container queries the resolved card does and keeps the card's height.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ElementProps, MixinDescriptor } from "@remix-run/component";

import { raw } from "@sdxc/u/general";

import type { CSSStyles } from "../../utils/css-styles.js";

/** Container a stat group measures, so its columns follow the pane it sits in. */
export const STAT_GROUP_CONTAINER = "ui-stat-group";

/**
 * A group from 18rem up to 28rem wide: two columns of compact cards, so a phone shows four
 * stats in two rows. Narrower than 18rem, a group keeps one column of full-size cards.
 */
export const STAT_COMPACT = `@container ${STAT_GROUP_CONTAINER} (min-width: 18rem) and (max-width: 27.9375rem)`;

/** Narrowest card, in rem, whose first line holds a label beside a delta with its comparison. */
const INLINE_DELTA_REM = 18;

/** Space between two cards of a `cards` group, in rem. */
export const STAT_CARDS_GAP_REM = 1;

/** Where a delta sits under the value, at the start of a line of its own. */
const DELTA_UNDER_VALUE = {
	order: 3,
	gridColumn: "1 / -1",
	justifySelf: "start",
	flexWrap: "wrap",
};

/** Width, in rem, below which a `cards` group of `columns` has cards too narrow for the line. */
function narrowBelow(columns: number): number {
	return columns * INLINE_DELTA_REM + (columns - 1) * STAT_CARDS_GAP_REM;
}

/**
 * Moves every delta of a `cards` group under the value while its cards are too narrow for one
 * beside a label, so the row's labels keep one line and its values line up.
 *
 * @param middle Columns from 18rem up to 52rem.
 * @param wide Columns from 52rem.
 * @returns Rules for the group's grid element.
 * @example raw({ display: "grid", ...statNarrowCards(2, 4) })
 */
export function statNarrowCards(
	middle: number,
	wide: number,
): Record<string, Record<string, typeof DELTA_UNDER_VALUE>> {
	let ranges = [
		`((width >= 18rem) and (width < 52rem) and (width < ${narrowBelow(middle)}rem))`,
		`((width >= 52rem) and (width < ${narrowBelow(wide)}rem))`,
	];
	return {
		[`@container ${STAT_GROUP_CONTAINER} ${ranges.join(" or ")}`]: {
			'& > * > [data-slot="stat-card-delta"]': DELTA_UNDER_VALUE,
		},
	};
}

/**
 * Places the delta at the end of the label's line in a card, and on its own line under the
 * value in ruled columns, tabs and compact cards, where its comparison wraps under the pill
 * before it overflows. {@link statNarrowCards} does the same for a group of narrow cards.
 *
 * @returns A mixin for the delta's host element.
 * @example
 * <span mix={[statDeltaPlacement()]}>{pill}{comparison}</span>
 */
export function statDeltaPlacement<Node extends Element = Element>(): MixinDescriptor<
	Node,
	[styles: CSSStyles],
	ElementProps
> {
	return raw<Node>({
		order: 1,
		justifySelf: "end",
		'[data-stat-group="ruled"] > * > &, [data-stat-group="tabs"] > * > &': {
			order: 3,
			gridColumn: "1 / -1",
			justifySelf: "start",
		},
		[STAT_COMPACT]: {
			"[data-stat-split] > * > &": DELTA_UNDER_VALUE,
		},
	});
}
