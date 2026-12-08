/**
 * Tests for the `intents` runner: it answers each run with its mapped handler through the
 * runner's and the intent's middleware, fails runs nothing answers, and aborts at the deadline.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createContextKey } from "@remix-run/fetch-router";
import { failure, isFailure, isSuccess, success } from "@sdxc/result";
import { afterEach, describe, expect, expectTypeOf, test, vi } from "vitest";

import type { AppConfig } from "../config.js";
import type { NativeStub } from "../test.js";

import { sendEvent, stubNative } from "../test.js";

import type { IntentMiddleware } from "./intents.js";

import { on } from "./events.js";
import { createIntent, createIntents, define } from "./intents.js";

/** The stubs and listeners each test installs, removed after it. */
const CLEANUP: (NativeStub | { restore(): void })[] = [];

afterEach(() => {
	for (let item of CLEANUP.splice(0)) item.restore();
});

/** A catalog with one intent taking parameters and one taking none. */
const INTENTSET = define({
	addNote: {
		title: "Add Note",
		parameters: {
			text: { title: "Text", type: "string" },
			pinned: { title: "Pinned", type: "boolean", optional: true },
		},
		symbol: "note.text.badge.plus",
	},
	countNotes: { title: "Count Notes" },
});

/** A key middleware publishes the note count under. */
const COUNT = createContextKey<number>();

/** Publishes {@link COUNT} for every run. */
function counted(count: number): IntentMiddleware<{ key: typeof COUNT; value: number }> {
	return async (context, next) => {
		context.set(COUNT, count);
		return next();
	};
}

/** Listens on a runner until the test ends. */
function listen(runner: { listen(options: { signal: AbortSignal }): void }): void {
	let controller = new AbortController();
	runner.listen({ signal: controller.signal });
	CLEANUP.push({ restore: () => controller.abort() });
}

/** Sends an `intent` event that has `ms` left before the host gives up. */
function run(id: string, intent: string, parameters: Record<string, unknown> = {}, ms = 25_000) {
	sendEvent("intent", { id, intent, parameters, deadline: Date.now() + ms });
}

describe("intents", () => {
	test("define rejects a symbol macOS does not ship", () => {
		// @ts-expect-error not an SF Symbol name
		define({ broken: { title: "Broken", symbol: "note.txt" } });
	});

	test("define names every intent after its key", () => {
		expect(INTENTSET.countNotes.name).toBe("countNotes");
		expectTypeOf(INTENTSET.addNote.name).toEqualTypeOf<"addNote">();
	});

	test("mapping an intent twice is a type error", () => {
		let countNotes = createIntent(INTENTSET.countNotes, () => "None");
		let runner = createIntents(INTENTSET).map(INTENTSET.countNotes, countNotes);
		// @ts-expect-error countNotes is already mapped
		runner.map(INTENTSET.countNotes, countNotes);
	});

	test("a catalog is the app config's intents", () => {
		expectTypeOf(INTENTSET).toExtend<NonNullable<AppConfig["intents"]>>();
	});

	test("a handler reads its params typed from the catalog in one context", () => {
		createIntent(INTENTSET.addNote, ({ params, signal, intent }) => {
			expectTypeOf(params.text).toEqualTypeOf<string>();
			expectTypeOf(params.pinned).toEqualTypeOf<boolean | null>();
			expectTypeOf(signal).toEqualTypeOf<AbortSignal>();
			expectTypeOf(intent).toEqualTypeOf<string>();
		});
	});

	test("the runner replies with the mapped handler's text", async () => {
		let native = stubNative({ "intents.reply": {} });
		CLEANUP.push(native);
		let addNote = createIntent(INTENTSET.addNote, async ({ params }) => `Added ${params.text}`);
		listen(createIntents(INTENTSET).map(INTENTSET.addNote, addNote));
		run("i-1", "addNote", { text: "Milk", pinned: null });

		await vi.waitFor(() => expect(native.calls).toHaveLength(1));
		expect(native.calls[0]?.args).toEqual({ id: "i-1", text: "Added Milk" });
	});

	test("a failed Result fails the run instead of reporting its message as the result", async () => {
		let native = stubNative({ "intents.reply": {} });
		CLEANUP.push(native);
		let addNote = createIntent(INTENTSET.addNote, () => failure(new Error("The note is empty")));
		listen(createIntents(INTENTSET).map(INTENTSET.addNote, addNote));
		run("i-1", "addNote", { text: "" });

		await vi.waitFor(() => expect(native.calls).toHaveLength(1));
		expect(native.calls[0]?.args).toEqual({ id: "i-1", error: "The note is empty" });
	});

	test("a thrown error fails the run, and an empty result replies without text", async () => {
		let native = stubNative({ "intents.reply": {} });
		CLEANUP.push(native);
		let runner = createIntents(INTENTSET)
			.map(
				INTENTSET.addNote,
				createIntent(INTENTSET.addNote, () => {
					throw new Error("Disk full");
				}),
			)
			.map(
				INTENTSET.countNotes,
				createIntent(INTENTSET.countNotes, () => success(undefined)),
			);
		listen(runner);
		run("i-1", "addNote", { text: "Milk" });
		run("i-2", "countNotes");

		await vi.waitFor(() => expect(native.calls).toHaveLength(2));
		expect(native.calls.map((message) => message.args)).toEqual(
			expect.arrayContaining([{ id: "i-1", error: "Disk full" }, { id: "i-2" }]),
		);
	});

	test("a run of an intent nothing is mapped to fails right away", async () => {
		let native = stubNative({ "intents.reply": {} });
		CLEANUP.push(native);
		listen(createIntents(INTENTSET));
		run("i-1", "countNotes");

		await vi.waitFor(() => expect(native.calls).toHaveLength(1));
		expect(native.calls[0]?.args).toEqual({
			id: "i-1",
			error: 'No handler is mapped to the intent "countNotes".',
		});
	});

	test("the runner's then the intent's middleware publish values the handler reads", async () => {
		let order: string[] = [];
		let trace =
			(name: string): IntentMiddleware =>
			async (_context, next) => {
				order.push(name);
				return next();
			};
		let countNotes = createIntent(INTENTSET.countNotes, {
			middleware: [trace("intent"), counted(3)],
			handler: ({ get }) => {
				expectTypeOf(get(COUNT)).toEqualTypeOf<number>();
				return `You have ${get(COUNT)} notes.`;
			},
		});
		let runner = createIntents(INTENTSET, { middleware: [trace("runner")] });
		runner.map(INTENTSET.countNotes, countNotes);
		let outcome = await runner.invoke(INTENTSET.countNotes, {});

		expect(order).toEqual(["runner", "intent"]);
		expect(isSuccess(outcome) && outcome.data).toBe("You have 3 notes.");
	});

	test("middleware ends a run early with its own outcome", async () => {
		let handler = vi.fn(() => "Added");
		let locked: IntentMiddleware = async () => failure(new Error("Unlock your notes first."));
		let runner = createIntents(INTENTSET, { middleware: [locked] });
		runner.map(INTENTSET.addNote, createIntent(INTENTSET.addNote, handler));
		let outcome = await runner.invoke(INTENTSET.addNote, { text: "Milk", pinned: true });

		expect(handler).not.toHaveBeenCalled();
		expect(isFailure(outcome) && outcome.error.message).toBe("Unlock your notes first.");
	});

	test("the handler's signal aborts at the host's deadline", async () => {
		CLEANUP.push(stubNative({ "intents.reply": {} }));
		let aborted = vi.fn();
		let addNote = createIntent(INTENTSET.addNote, async ({ signal }) => {
			signal.addEventListener("abort", aborted);
			await new Promise((resolve) => setTimeout(resolve, 50));
			return "Late";
		});
		listen(createIntents(INTENTSET).map(INTENTSET.addNote, addNote));
		run("i-1", "addNote", { text: "Milk" }, 10);

		await vi.waitFor(() => expect(aborted).toHaveBeenCalledOnce());
	});

	test("stopping the runner aborts the runs in flight and sends them no reply", async () => {
		let native = stubNative({ "intents.reply": {} });
		CLEANUP.push(native);
		let started = Promise.withResolvers<AbortSignal>();
		let addNote = createIntent(INTENTSET.addNote, async ({ signal }) => {
			started.resolve(signal);
			await new Promise((resolve) => signal.addEventListener("abort", resolve));
			return "Added";
		});
		let controller = new AbortController();
		createIntents(INTENTSET).map(INTENTSET.addNote, addNote).listen({ signal: controller.signal });
		run("i-1", "addNote", { text: "Milk" });
		let signal = await started.promise;
		controller.abort();

		expect(signal.aborted).toBe(true);
		await new Promise((resolve) => setTimeout(resolve, 10));
		expect(native.calls).toEqual([]);
	});

	test("a run's signal works on WebKit without AbortSignal.any, as macOS 14.0 ships it", async () => {
		let native = stubNative({ "intents.reply": {} });
		CLEANUP.push(native);
		let any = vi.spyOn(AbortSignal, "any").mockImplementation(() => {
			throw new TypeError("AbortSignal.any is not a function");
		});
		CLEANUP.push({ restore: () => any.mockRestore() });
		let addNote = createIntent(INTENTSET.addNote, () => "Added");
		listen(createIntents(INTENTSET).map(INTENTSET.addNote, addNote));
		run("i-1", "addNote", { text: "Milk" });

		await vi.waitFor(() => expect(native.calls).toHaveLength(1));
		expect(native.calls[0]?.args).toEqual({ id: "i-1", text: "Added" });
	});

	test("other listeners still see every run", async () => {
		CLEANUP.push(stubNative({ "intents.reply": {} }));
		let seen = vi.fn();
		CLEANUP.push({ restore: on("intent", ({ intent }) => seen(intent)) });
		listen(createIntents(INTENTSET));
		run("i-1", "countNotes");

		await vi.waitFor(() => expect(seen).toHaveBeenCalledWith("countNotes"));
	});
});
