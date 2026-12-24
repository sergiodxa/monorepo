/**
 * What a part of the wiki works out from the engine for its own texts, when no exported number says it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Writing } from "../words";

/** The numbers and the tables of a part of the wiki. */
export interface Area {
	/** Under a name of its own, so a text says where a number comes from: `{{water.yearly}}`. */
	numbers: Readonly<Record<string, object>>;
	/** A text asks for one with `{{table name}}`. */
	tables: Readonly<Record<string, (writing: Writing) => string>>;
}
