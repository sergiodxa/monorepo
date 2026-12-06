/**
 * `remix/data-table` over the SQLite databases the macOS host keeps: a driver that compiles
 * queries to SQLite SQL and runs them through the `sqlite` native module, so models,
 * queries and migrations written for data-table run inside the app.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DatabaseDriver } from "remix/data-table";

import { createD1DatabaseAdapter } from "@sdxc/data-table-d1";

import { open } from "./native/sqlite.js";

/**
 * A `remix/data-table` driver for the database `name`, a file in the app's Application
 * Support folder. Each statement commits on its own, and a transaction scope groups
 * statements without rolling them back, so write multi-step changes to be safe to repeat.
 *
 * @example let db = new Database(createSqliteDatabaseAdapter("notes")); await db.migrate(MIGRATIONS);
 */
export function createSqliteDatabaseAdapter(name: string): DatabaseDriver {
	return createD1DatabaseAdapter(open(name));
}
