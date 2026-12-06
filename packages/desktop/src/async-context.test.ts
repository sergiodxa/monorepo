/**
 * The async context runtime on its own: stores through nested and concurrent runs, the
 * scheduling APIs it patches, `enterWith`/`exit`/`disable`, snapshots and resources, and
 * the helpers the build rewrite calls at every resumed `await`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { afterAll, beforeAll, describe, expect, test } from "vitest";

import {
	asyncContextHelpers,
	AsyncLocalStorage,
	AsyncResource,
	installAsyncContext,
} from "./async-context.js";

/** Removes the patches once the file is done, leaving Node's globals as they were. */
const INSTALL: { undo: () => void } = { undo: () => {} };

beforeAll(() => {
	INSTALL.undo = installAsyncContext();
});

afterAll(() => INSTALL.undo());

/** Resolves on a later task, after every pending microtask. */
function nextTask(): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, 0));
}

describe("AsyncLocalStorage", () => {
	test("answers the innermost run's store, and nothing outside", () => {
		let storage = new AsyncLocalStorage<string>();
		let seen = storage.run("outer", () => {
			let inner = storage.run("inner", () => storage.getStore());
			return [inner, storage.getStore()];
		});
		expect(seen).toEqual(["inner", "outer"]);
		expect(storage.getStore()).toBeUndefined();
	});

	test("passes arguments, answers the callback's value and restores after a throw", () => {
		let storage = new AsyncLocalStorage<number>();
		expect(storage.run(1, (a: number, b: number) => a + b, 2, 3)).toBe(5);
		expect(() =>
			storage.run(1, () => {
				throw new Error("boom");
			}),
		).toThrow("boom");
		expect(storage.getStore()).toBeUndefined();
	});

	test("keeps each storage's store apart", () => {
		let user = new AsyncLocalStorage<string>();
		let request = new AsyncLocalStorage<number>();
		let seen = user.run("ada", () => request.run(7, () => [user.getStore(), request.getStore()]));
		expect(seen).toEqual(["ada", 7]);
	});

	test("answers the default value outside every run", () => {
		let storage = new AsyncLocalStorage({ defaultValue: "none", name: "locale" });
		expect(storage.getStore()).toBe("none");
		expect(storage.run("es", () => storage.getStore())).toBe("es");
		expect(storage.name).toBe("locale");
	});

	test("enterWith holds for the rest of the run, and exit leaves only this storage", () => {
		let storage = new AsyncLocalStorage<string>();
		let other = new AsyncLocalStorage<string>();
		let seen = other.run("kept", () =>
			storage.run("first", () => {
				storage.enterWith("second");
				let exited = storage.exit(() => [storage.getStore(), other.getStore()]);
				return [storage.getStore(), ...exited];
			}),
		);
		expect(seen).toEqual(["second", undefined, "kept"]);
		expect(storage.getStore()).toBeUndefined();
	});

	test("disable answers undefined until the next run", () => {
		let storage = new AsyncLocalStorage<number>();
		let seen = storage.run(1, () => {
			storage.disable();
			return [storage.getStore(), storage.run(2, () => storage.getStore())];
		});
		expect(seen).toEqual([undefined, 2]);
	});

	test("bind and snapshot run later calls in the stores current when they were made", () => {
		let storage = new AsyncLocalStorage<string>();
		let bound = storage.run("bound", () => AsyncLocalStorage.bind(() => storage.getStore()));
		let snapshot = storage.run("snap", () => AsyncLocalStorage.snapshot());
		expect(bound()).toBe("bound");
		expect(snapshot((suffix: string) => `${storage.getStore()}${suffix}`, "!")).toBe("snap!");
		expect(storage.run("other", () => bound())).toBe("bound");
	});
});

describe("scheduled callbacks", () => {
	test("then, catch and finally run in the stores of whoever attached them", async () => {
		let storage = new AsyncLocalStorage<string>();
		let seen: unknown[] = [];
		let settled = Promise.resolve();
		let failed = Promise.reject(new Error("no"));
		let chains = storage.run("chain", () => [
			settled.then(() => seen.push(["then", storage.getStore()])),
			failed.catch(() => seen.push(["catch", storage.getStore()])),
			settled.finally(() => seen.push(["finally", storage.getStore()])),
		]);
		await Promise.all(chains);
		expect(seen).toEqual([
			["then", "chain"],
			["catch", "chain"],
			["finally", "chain"],
		]);
	});

	test("timers and microtasks run in the stores they were scheduled in", async () => {
		let storage = new AsyncLocalStorage<number>();
		let seen = await Promise.all(
			[1, 2].map((id) =>
				storage.run(
					id,
					() =>
						new Promise<number[]>((resolve) => {
							let found: number[] = [];
							let interval = setInterval(() => {
								found.push(storage.getStore() ?? 0);
								clearInterval(interval);
								queueMicrotask(() => {
									found.push(storage.getStore() ?? 0);
									setTimeout(() => resolve([...found, storage.getStore() ?? 0]), 3 - id);
								});
							}, 1);
						}),
				),
			),
		);
		expect(seen).toEqual([
			[1, 1, 1],
			[2, 2, 2],
		]);
	});

	test("event listeners run in the stores they were added in and still remove", () => {
		let storage = new AsyncLocalStorage<string>();
		let target = new EventTarget();
		let seen: unknown[] = [];
		let listener = () => seen.push(storage.getStore());
		let handler = { handleEvent: () => seen.push(`object ${storage.getStore()}`) };
		storage.run("added", () => {
			target.addEventListener("ping", listener);
			target.addEventListener("ping", handler);
		});
		storage.run("dispatched", () => target.dispatchEvent(new Event("ping")));
		target.removeEventListener("ping", listener);
		target.removeEventListener("ping", handler);
		target.dispatchEvent(new Event("ping"));
		expect(seen).toEqual(["added", "object added"]);
	});

	test("on… handler properties run in the stores they were set in", async () => {
		let storage = new AsyncLocalStorage<string>();
		let { port1, port2 } = new MessageChannel();
		let handler = () => {};
		let heard = new Promise<unknown>((resolve) => {
			storage.run("set", () => {
				port1.onmessage = () => resolve(storage.getStore());
			});
		});
		storage.run("posted", () => port2.postMessage("hi"));
		expect(await heard).toBe("set");
		port2.onmessage = handler;
		expect(port2.onmessage).toBe(handler);
		port1.close();
		port2.close();
	});
});

describe("AsyncResource", () => {
	test("runs callbacks in the stores current when it was created", () => {
		let storage = new AsyncLocalStorage<string>();
		let resource = storage.run("queued", () => new AsyncResource("queue"));
		let bound = storage.run("bound", () => AsyncResource.bind(() => storage.getStore()));
		expect(resource.runInAsyncScope(() => storage.getStore())).toBe("queued");
		expect(
			resource.bind(function (this: unknown) {
				return [storage.getStore(), this];
			}, "self")(),
		).toEqual(["queued", "self"]);
		expect(bound()).toBe("bound");
		expect(resource.asyncId()).toBeGreaterThan(1);
		expect(resource.emitDestroy()).toBe(resource);
	});
});

describe("rewrite helpers", () => {
	test("restore the saved frame on fulfilment and rethrow a rejection", async () => {
		let storage = new AsyncLocalStorage<string>();
		let saved = storage.run("saved", () => asyncContextHelpers.c());
		let value = asyncContextHelpers.r(saved, await asyncContextHelpers.b(Promise.resolve(42)));
		expect([value, storage.getStore()]).toEqual([42, "saved"]);
		let error = new Error("rejected");
		let outcome = await asyncContextHelpers.b(Promise.reject(error));
		expect(() => asyncContextHelpers.r(saved, outcome)).toThrow(error);
	});

	test("a resumed frame ends with the microtasks, so the next task starts empty", async () => {
		let storage = new AsyncLocalStorage<string>();
		let saved = storage.run("leaked", () => asyncContextHelpers.c());
		asyncContextHelpers.e(saved);
		expect(storage.getStore()).toBe("leaked");
		await nextTask();
		expect(storage.getStore()).toBeUndefined();
	});

	test("installing twice keeps one set of patches", () => {
		let then: unknown = Reflect.get(Promise.prototype, "then");
		installAsyncContext();
		expect(Reflect.get(Promise.prototype, "then")).toBe(then);
	});
});
