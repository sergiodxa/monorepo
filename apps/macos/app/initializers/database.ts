/**
 * The notes database: a SQLite file the macOS host keeps in the app's Application Support
 * folder, used through `remix/data-table` and migrated before the first request.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createSqliteDatabaseAdapter } from "@sdxc/desktop/data-table";
import { Database } from "remix/data-table";

import { MIGRATIONS } from "~/database/migrations";

/** The database file's name, `notes.sqlite`. */
export const DATABASE_NAME = "notes";

/** The database `name`, with every pending migration applied. */
export async function openDatabase(name = DATABASE_NAME): Promise<Database> {
	let db = new Database(createSqliteDatabaseAdapter(name));
	await db.migrate(MIGRATIONS);
	return db;
}
