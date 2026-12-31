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
 * What the row's main column and its actions button leave the first column of a narrow table, and
 * never less than a recognizable start of a name.
 */
export const NARROW_TEXT_WIDTH = "max(12ch, 100cqi - 15rem)";

/**
 * Leaves a column out of a narrow table. It goes on the header and on every cell of a column whose
 * value the row's own page shows, so nothing is out of a phone's reach.
 */
export function wideOnly() {
	return raw({ [NARROW_TABLE]: { display: "none" } });
}

/** Lets what follows a name, such as a "Disabled" badge, drop under it in a narrow table. */
export function wrapWhenNarrow() {
	return raw({ [NARROW_TABLE]: { "&:not(#\\#)": { flexWrap: "wrap", whiteSpace: "normal" } } });
}
