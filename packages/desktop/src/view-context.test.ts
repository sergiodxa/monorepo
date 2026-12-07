/**
 * Tests for request view tagging: the host's header leaves the request, and every native call
 * made while the request runs, across awaits, names the view that sent it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "./test.js";

import { call } from "./macos/call.js";
import { stubNative } from "./test.js";
import { VIEW_HEADER, runInView, takeView } from "./view-context.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

describe("view context", () => {
	test("takes the view header off the request and answers it", () => {
		let headers = new Headers({ [VIEW_HEADER]: "v1", accept: "text/html" });

		expect(takeView(headers)).toBe("v1");
		expect(headers.has(VIEW_HEADER)).toBe(false);
		expect(takeView(new Headers())).toBeNull();
	});

	test("names the request's view on every native call it makes, after awaits too", async () => {
		let native = stubNative({ "app.info": { value: null } });
		STUB.native = native;
		await runInView("v1", async () => {
			await call("app", "info", {});
			await new Promise((resolve) => setTimeout(resolve, 1));
			await call("app", "info", {});
		});

		expect(native.calls.map((message) => message.view)).toEqual(["v1", "v1"]);
	});

	test("keeps concurrent requests' views apart and leaves calls outside a request untagged", async () => {
		let native = stubNative({ "app.info": { value: null } });
		STUB.native = native;
		await Promise.all([
			runInView("a", async () => {
				await new Promise((resolve) => setTimeout(resolve, 2));
				await call("app", "info", { from: "a" });
			}),
			runInView("b", async () => call("app", "info", { from: "b" })),
			runInView(null, async () => call("app", "info", { from: "none" })),
		]);

		let views = Object.fromEntries(
			native.calls.map((message) => [message.args.from, message.view]),
		);
		expect(views).toEqual({ a: "a", b: "b", none: undefined });
	});
});
