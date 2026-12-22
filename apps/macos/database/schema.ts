/**
 * The notes database's tables, as the migrations leave them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { column as c, table } from "remix/data-table";

/** One row per note. SQLite numbers them and never hands out a used id again. */
export const notes = table({
	name: "notes",
	columns: { id: c.integer().primaryKey(), body: c.text() },
});
