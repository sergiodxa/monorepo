/**
 * Opens a reader's storage the way their first sign-in does, for a test that builds the object
 * over a fake state: the schema is there before the object is, and no settings row is, so each
 * test writes the row it is about.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createSQLStorageDatabaseAdapter } from "@sdxc/data-table-sqlstorage";

import { runMigrations } from "~/database/migrations";

/**
 * Builds the reader's schema in one object's storage.
 *
 * @param state - The state the object is constructed over next.
 * @example await openReaderStorage(state); let user = new UserDO(state, env);
 */
export async function openReaderStorage(state: DurableObjectState): Promise<void> {
	await runMigrations(createSQLStorageDatabaseAdapter(state.storage.sql));
}
