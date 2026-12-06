/**
 * Tests for the auth module: the message each function sends, how replies map, and the
 * middleware letting a request through only once the user passes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { createRouter } from "remix/router";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

import * as auth from "./auth.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

describe("auth", () => {
	test("answers the sensor Swift reports", async () => {
		STUB.native = stubNative({ "auth.available": { value: { sensor: "touchID" } } });
		let result = await auth.available();

		expect(isSuccess(result) && result.data).toEqual({ sensor: "touchID" });
	});

	test("sends the reason, the password choice, maxAge and an id to cancel by", async () => {
		let native = stubNative({ "auth.verify": {} });
		STUB.native = native;
		let result = await auth.verify("unlock notes", { password: true, maxAge: 60_000 });

		expect(isSuccess(result)).toBe(true);
		expect(native.calls[0]?.args).toMatchObject({
			reason: "unlock notes",
			password: true,
			maxAge: 60_000,
		});
		expect(native.calls[0]?.args.id).toMatch(/^[\da-f-]{36}$/);
	});

	test("cancels the prompt by its id when the signal aborts", async () => {
		let controller = new AbortController();
		let native = stubNative({
			"auth.verify": () => {
				controller.abort();
				return { error: { code: "cancelled", message: "Cancelled" } };
			},
			"auth.cancel": {},
		});
		STUB.native = native;
		let result = await auth.verify("unlock notes", { signal: controller.signal });

		expect(isFailure(result) && result.error.code).toBe("cancelled");
		expect(native.calls[1]).toEqual({
			module: "auth",
			method: "cancel",
			args: { id: native.calls[0]?.args.id },
		});
	});

	test("fails an already aborted check without prompting", async () => {
		let native = stubNative({ "auth.verify": {} });
		STUB.native = native;
		let result = await auth.verify("unlock notes", { signal: AbortSignal.abort() });

		expect(isFailure(result) && result.error.code).toBe("cancelled");
		expect(native.calls).toEqual([]);
	});

	test("reads and forgets the last passed check, and reports enrollment changes", async () => {
		let native = stubNative({
			"auth.verifiedAt": { value: 1700000000000 },
			"auth.forget": {},
			"auth.changed": { value: true },
		});
		STUB.native = native;
		let at = await auth.verifiedAt();
		await auth.forget();
		let changed = await auth.changed();

		expect([isSuccess(at) && at.data, isSuccess(changed) && changed.data]).toEqual([
			1700000000000,
			true,
		]);
		expect(native.calls.map((message) => message.method)).toEqual([
			"verifiedAt",
			"forget",
			"changed",
		]);
	});
});

describe("auth()", () => {
	/** A router whose only route sits behind the middleware. */
	function guarded(options: auth.AuthMiddlewareOptions) {
		let router = createRouter({ middleware: [auth.auth(options)] });
		router.get("/vault", () => new Response("secret"));
		return router;
	}

	test("lets a request through once the user passes", async () => {
		let native = stubNative({ "auth.verify": {} });
		STUB.native = native;
		let response = await guarded({ reason: "open the vault", maxAge: 1000 }).fetch(
			"http://app.localhost/vault",
		);

		expect([response.status, await response.text()]).toEqual([200, "secret"]);
		expect(native.calls[0]?.args).toMatchObject({ reason: "open the vault", maxAge: 1000 });
	});

	test("answers 401 with the failure, never reaching the handler", async () => {
		STUB.native = stubNative({
			"auth.verify": { error: { code: "cancelled", message: "You cancelled." } },
		});
		let response = await guarded({ reason: "open the vault" }).fetch("http://app.localhost/vault");

		expect([response.status, await response.text()]).toEqual([401, "cancelled: You cancelled."]);
	});

	test("closes the prompt when the request is aborted, never answering it", async () => {
		let controller = new AbortController();
		let native = stubNative({
			"auth.verify": () => {
				controller.abort();
				return { error: { code: "cancelled", message: "Cancelled" } };
			},
			"auth.cancel": {},
		});
		STUB.native = native;
		let fetched = guarded({ reason: "open the vault" }).fetch(
			new Request("http://app.localhost/vault", { signal: controller.signal }),
		);

		await expect(fetched).rejects.toThrow("aborted");
		expect(native.calls[1]).toEqual({
			module: "auth",
			method: "cancel",
			args: { id: native.calls[0]?.args.id },
		});
	});

	test("answers what onFailure returns", async () => {
		STUB.native = stubNative({
			"auth.verify": { error: { code: "failed", message: "No match." } },
		});
		let response = await guarded({
			reason: "open the vault",
			onFailure: (_context, error) =>
				Response.redirect(`http://app.localhost/?denied=${error.code}`),
		}).fetch("http://app.localhost/vault");

		expect(response.headers.get("Location")).toBe("http://app.localhost/?denied=failed");
	});
});
