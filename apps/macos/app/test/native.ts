/**
 * Native stubs for the app's tests: the `sqlite` module over fresh in-memory databases,
 * so routes run their real queries and migrations, plus whatever a test adds. Installing
 * again starts over with empty databases.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { NativeStub, NativeStubs } from "@sdxc/desktop/test";

import { stubNative } from "@sdxc/desktop/test";
import { sqliteStubs } from "@sdxc/desktop/test/sqlite";

import { openDatabase } from "~/app/initializers/database";
import { createWebRouter } from "~/app/initializers/router";

/** The stub installed last, restored by {@link restoreNative}. */
const INSTALLED: { stub?: NativeStub } = {};

/** Installs empty SQLite databases and `stubs`, answering the stub so a test reads its calls. */
export function installNative(stubs: NativeStubs = {}): NativeStub {
	INSTALLED.stub?.restore();
	INSTALLED.stub = stubNative({ ...sqliteStubs(), ...stubs });
	return INSTALLED.stub;
}

/** Puts back what was there before the last {@link installNative}. */
export function restoreNative(): void {
	INSTALLED.stub?.restore();
	delete INSTALLED.stub;
}

/** A router over the migrated database `name`, in the databases {@link installNative} made. */
export async function testRouter(name?: string) {
	return createWebRouter({ database: await openDatabase(name) });
}
