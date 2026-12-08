/**
 * Tests for the `services` runner: the replies it sends Swift for handler answers, Results
 * and throws, middleware order and published values, the run's signal, `invoke()`, and
 * runs of a service nothing maps.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createContextKey } from "@remix-run/fetch-router";
import { failure, success } from "@sdxc/result";
import { afterEach, describe, expect, expectTypeOf, test, vi } from "vitest";

import type { NativeStub } from "../test.js";

import { sendEvent, stubNative } from "../test.js";

import type { ServiceMiddleware } from "./services.js";

import { createService, createServices, define } from "./services.js";

/** The stubs and listeners each test installs, removed after it. */
const CLEANUP: (NativeStub | AbortController)[] = [];

afterEach(() => {
	for (let item of CLEANUP.splice(0)) {
		if (item instanceof AbortController) item.abort();
		else item.restore();
	}
});

/** The catalog every test maps from. */
const SERVICESET = define({
	saveAsNote: { label: "New Note From Selection", sendTypes: ["text"] },
	titleCase: { label: "Title Case", sendTypes: ["text"], returnTypes: ["text"] },
	share: { label: "Share", sendTypes: ["url", "files"], returnTypes: ["text"] },
});

/** Installs the native stub and a listening controller, both removed after the test. */
function setup(): { native: NativeStub; signal: AbortSignal } {
	let native = stubNative({ "services.reply": {} });
	let controller = new AbortController();
	CLEANUP.push(native, controller);
	return { native, signal: controller.signal };
}

describe("services", () => {
	test("define names every entry after its key and keeps the spec for config.services", () => {
		expect(SERVICESET.titleCase).toEqual({
			name: "titleCase",
			label: "Title Case",
			sendTypes: ["text"],
			returnTypes: ["text"],
		});
	});

	test("types the selection and the answer from the declaration", () => {
		createService(SERVICESET.titleCase, ({ selection }) => {
			expectTypeOf(selection.text).toEqualTypeOf<string>();
			return selection.text;
		});
		createService(SERVICESET.share, ({ selection }) => {
			expectTypeOf(selection.urls).toEqualTypeOf<string[] | undefined>();
			expectTypeOf(selection.files).toEqualTypeOf<string[] | undefined>();
			return success("ok");
		});
		createService(SERVICESET.saveAsNote, () => {});
		// @ts-expect-error A service without return types answers nothing.
		createService(SERVICESET.saveAsNote, () => "text");
	});

	test("rejects mapping one service twice", () => {
		let titleCase = createService(SERVICESET.titleCase, () => "x");
		let runner = createServices(SERVICESET).map(SERVICESET.titleCase, titleCase);
		// @ts-expect-error titleCase is already mapped.
		runner.map(SERVICESET.titleCase, titleCase);
	});

	test("replies with the handler's text, a Result's text, or a failure's message", async () => {
		let { native, signal } = setup();
		createServices(SERVICESET)
			.map(
				SERVICESET.titleCase,
				createService(SERVICESET.titleCase, ({ selection }) => selection.text.toUpperCase()),
			)
			.map(
				SERVICESET.share,
				createService(SERVICESET.share, ({ selection }) =>
					selection.urls ? success(selection.urls.join(" ")) : failure(new Error("No links")),
				),
			)
			.listen({ signal });
		sendEvent("service", { id: "s-1", service: "titleCase", returns: true, text: "hi" });
		sendEvent("service", { id: "s-2", service: "share", returns: true, urls: ["https://a.dev"] });
		sendEvent("service", { id: "s-3", service: "share", returns: true, files: ["/a"] });

		await vi.waitFor(() => expect(native.calls).toHaveLength(3));
		expect(native.calls.map((message) => message.args)).toEqual(
			expect.arrayContaining([
				{ id: "s-1", text: "HI" },
				{ id: "s-2", text: "https://a.dev" },
				{ id: "s-3", error: "No links" },
			]),
		);
	});

	test("fails a run whose handler throws, and sends nothing for a service without return types", async () => {
		let { native, signal } = setup();
		let saved = vi.fn();
		createServices(SERVICESET)
			.map(SERVICESET.saveAsNote, createService(SERVICESET.saveAsNote, saved))
			.map(
				SERVICESET.titleCase,
				createService(SERVICESET.titleCase, () => {
					throw new Error("No notes folder");
				}),
			)
			.listen({ signal });
		sendEvent("service", { id: "s-1", service: "saveAsNote", returns: false, text: "x" });
		sendEvent("service", { id: "s-2", service: "titleCase", returns: true, text: "x" });

		await vi.waitFor(() => expect(native.calls).toHaveLength(1));
		expect(saved).toHaveBeenCalledOnce();
		expect(native.calls[0]?.args).toEqual({ id: "s-2", error: "No notes folder" });
	});

	test("fails a run of a service with no handler at once", async () => {
		let { native, signal } = setup();
		createServices(SERVICESET).listen({ signal });
		sendEvent("service", { id: "s-1", service: "titleCase", returns: true, text: "x" });

		await vi.waitFor(() => expect(native.calls).toHaveLength(1));
		expect(native.calls[0]?.args).toEqual({
			id: "s-1",
			error: 'No handler is mapped to the service "titleCase".',
		});
	});

	test("runs the runner's middleware, then the service's, sharing values with the handler", async () => {
		let prefix = createContextKey<string>();
		let order: string[] = [];
		let publish: ServiceMiddleware<{ key: typeof prefix; value: string }> = async (
			context,
			next,
		) => {
			order.push("runner");
			context.set(prefix, ">");
			return next();
		};
		let exclaim: ServiceMiddleware = async (_context, next) => {
			order.push("service");
			let outcome = await next();
			return outcome.status === "success" ? success(`${outcome.data ?? ""}!`) : outcome;
		};
		let runner = createServices(SERVICESET, { middleware: [publish] }).map(
			SERVICESET.titleCase,
			createService(SERVICESET.titleCase, {
				middleware: [exclaim],
				handler: (context) => `${context.get(prefix) ?? ""}${context.selection.text}`,
			}),
		);

		let outcome = await runner.invoke(SERVICESET.titleCase, { text: "hi" });

		expect(order).toEqual(["runner", "service"]);
		expect(outcome).toEqual(success(">hi!"));
	});

	test("middleware ends a run early with a failure", async () => {
		let handler = vi.fn(() => "x");
		let runner = createServices(SERVICESET, {
			middleware: [async () => failure(new Error("Unlock your notes first."))],
		}).map(SERVICESET.titleCase, createService(SERVICESET.titleCase, handler));

		let outcome = await runner.invoke(SERVICESET.titleCase, { text: "hi" });

		expect(handler).not.toHaveBeenCalled();
		expect(outcome).toEqual(failure(new Error("Unlock your notes first.")));
	});

	test("aborts the run's signal at the host's deadline and sends no late reply", async () => {
		let { native, signal } = setup();
		let aborted = Promise.withResolvers<void>();
		createServices(SERVICESET)
			.map(
				SERVICESET.titleCase,
				createService(SERVICESET.titleCase, async ({ signal: run }) => {
					await new Promise((resolve) => run.addEventListener("abort", resolve));
					aborted.resolve();
					return "late";
				}),
			)
			.listen({ signal });
		sendEvent("service", {
			id: "s-1",
			service: "titleCase",
			returns: true,
			deadline: Date.now() + 10,
			text: "x",
		});

		await aborted.promise;
		await new Promise((resolve) => setTimeout(resolve, 10));
		expect(native.calls).toHaveLength(0);
	});

	test("stops answering once the listen signal aborts", async () => {
		let { native } = setup();
		let controller = new AbortController();
		let handler = vi.fn(() => "x");
		createServices(SERVICESET)
			.map(SERVICESET.titleCase, createService(SERVICESET.titleCase, handler))
			.listen({ signal: controller.signal });
		controller.abort();
		sendEvent("service", { id: "s-1", service: "titleCase", returns: true, text: "x" });

		await new Promise((resolve) => setTimeout(resolve, 10));
		expect(handler).not.toHaveBeenCalled();
		expect(native.calls).toHaveLength(0);
	});
});
