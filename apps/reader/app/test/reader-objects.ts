/**
 * Readers as the `USER` binding serves them: the shipped class over in-memory storage, one
 * object per name, built when something first addresses it. A test that sends whole requests
 * through the router uses it, and reads back what each object was left holding.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DurableObjectNamespaceMock, DurableObjectStateMock } from "@sdxc/cloudflare-mocks";

import { createDurableObjectNamespace, createDurableObjectState } from "@sdxc/cloudflare-mocks";
import { env } from "cloudflare:workers";

import { UserDO } from "~/app/models/user-store";

/** One reader's object and the storage under it. */
export interface ReaderObject {
	state: DurableObjectStateMock;
	user: UserDO;
}

/** The binding, and the way to the objects behind it. */
export interface ReaderObjects {
	namespace: DurableObjectNamespaceMock<UserDO>;
	/** The object of one reader, built here when nothing addressed it yet. */
	of(name: string): ReaderObject;
	/** Every row of every table an object holds, for asserting that nothing moved. */
	contents(name: string): Record<string, unknown[]>;
}

/**
 * Builds the binding.
 *
 * @example let readers = createReaderObjects(); bindings.USER = readers.namespace;
 */
export function createReaderObjects(): ReaderObjects {
	let objects = new Map<string, ReaderObject>();

	function of(name: string): ReaderObject {
		let existing = objects.get(name);
		if (existing !== undefined) return existing;

		let state = createDurableObjectState({ name });
		let built = { state, user: new UserDO(state, env) };
		objects.set(name, built);
		return built;
	}

	/** Every RPC method of the class, each one waiting for the object's boot as the platform does. */
	function stub(name: string): Record<string, unknown> {
		let methods = Object.getOwnPropertyNames(UserDO.prototype).filter(
			(method) => method !== "constructor",
		);

		return Object.fromEntries(
			methods.map((method) => [
				method,
				async (...args: unknown[]) => {
					let { state, user } = of(name);
					await state.blockConcurrencyWhile(async () => undefined);
					let called = Reflect.get(user, method) as (...rest: unknown[]) => unknown;
					return await called.call(user, ...args);
				},
			]),
		);
	}

	return {
		namespace: createDurableObjectNamespace<UserDO>(stub),
		of,
		contents(name) {
			let { sql } = of(name).state.storage;
			let tables = sql
				.exec<{ name: string }>("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
				.toArray()
				.map((table) => table.name)
				.filter((table) => !table.startsWith("feed_items_search") && !table.startsWith("sqlite_"));

			return Object.fromEntries(
				tables.map((table) => [table, sql.exec(`SELECT * FROM "${table}"`).toArray()]),
			);
		},
	};
}
