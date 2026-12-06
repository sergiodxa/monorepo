/**
 * The notes database's migrations, applied in order when the server starts. They are
 * plain SQL in the bundle, because the server runs in WebKit and reads no files.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { MigrationDescriptor } from "remix/data-table";

/** Every migration, oldest first; a new one is appended with a later id. */
export const MIGRATIONS: MigrationDescriptor[] = [
	{
		id: "20261206000000",
		name: "create_notes",
		up: "create table notes (id integer primary key autoincrement, body text not null);",
		down: "drop table notes;",
	},
];
