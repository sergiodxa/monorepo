/**
 * How a list gives up columns on a phone: the ones a record's own page repeats step aside, so the
 * column a person opens the list for, such as whether a monitor is up, sits beside the name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";

/** The table's box at the width where its row actions fold into one button. */
export const NARROW_TABLE = "@container ui-table (max-width: 40rem)";

/**
 * Leaves a column out of a narrow table. It goes on the header and on every cell of a column whose
 * value the row's own page shows, so nothing is out of a phone's reach.
 */
export function wideOnly() {
	return raw({ [NARROW_TABLE]: { display: "none" } });
}

/**
 * Holds a column to the width of its content in a narrow table, which leaves the rest of the row to
 * the name before it. It goes on the header and on every cell of the column the list is opened for.
 */
export function hugWhenNarrow() {
	return raw({ [NARROW_TABLE]: { "&:not(#\\#)": { inlineSize: "1%", paddingInlineStart: 0 } } });
}

/** Lets what follows a name, such as a "Disabled" badge, drop under it in a narrow table. */
export function wrapWhenNarrow() {
	return raw({ [NARROW_TABLE]: { "&:not(#\\#)": { flexWrap: "wrap", whiteSpace: "normal" } } });
}
