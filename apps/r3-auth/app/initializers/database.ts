/**
 * Opens the app's D1 connection, once per isolate, for every request, job and queue
 * message that reads or writes a row.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { D1ReadLimits } from "@sdxc/data-table-d1";

import { createD1DatabaseAdapter } from "@sdxc/data-table-d1";
import { currentLog } from "@sdxc/logger";
import { env } from "cloudflare:workers";
import { Database } from "remix/data-table";

/**
 * A read normally answers within a few hundred milliseconds from anywhere, and somebody is
 * waiting to sign in. The second attempt goes out early enough to answer inside the two
 * seconds `/health` gives the database.
 */
const READS: D1ReadLimits = {
	retryAfterMs: 1000,
	timeoutMs: 8000,
	onStalledRead({ kind, table, elapsedMs, attempts, error }) {
		currentLog()?.warn("database.read_stalled", { kind, table, elapsedMs, attempts, error });
	},
};

/** The isolate's connection, opened by whichever unit of work reaches it first. */
let database: Database | undefined;

/**
 * Opens a connection to the app's D1 database. `now` is overridden to epoch-ms because
 * the timestamp columns are `c.integer()` holding milliseconds since the epoch, matching
 * the rows already in the database: D1 binds an integer, and integers sort and compare
 *
 * @returns A database bound to the `DB` binding, shared by everything this isolate serves.
 * @example
 * let middleware = [database(openDatabase())];
 */
export function openDatabase(): Database {
	return (database ??= new Database(createD1DatabaseAdapter(env.DB, { reads: READS }), {
		now: () => Date.now(),
	}));
}
