/**
 * Tests for the auth module: the message each function sends, how replies map, and the
 * guard letting a request through only once the user passes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRouter } from "@remix-run/fetch-router";
import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

import * as auth from "./auth.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

describe("auth", () => {
	test("answers the sensor Swift reports", async () => {
		STUB.native = stubNative({ "auth.sensor": { value: "touchID" } });
		let result = await auth.sensor();

		expect(isSuccess(result) && result.data).toBe("touchID");
	});

	test("sends the reason as the scope when the check names none", async () => {
		let native = stubNative({ "auth.verify": {} });
		STUB.native = native;
		await auth.verify("unlock notes", { maxAge: 60_000 });

		expect(native.calls[0]?.args).toMatchObject({ reason: "unlock notes", scope: "unlock notes" });
	});

	test("sends the scope the check names", async () => {
		let native = stubNative({ "auth.verify": {} });
		STUB.native = native;
		await auth.verify("export your keys", { scope: "vault", maxAge: 60_000 });

		expect(native.calls[0]?.args).toMatchObject({ reason: "export your keys", scope: "vault" });
	});

	test("sends the reason, the password choice and maxAge", async () => {
		let native = stubNative({ "auth.verify": {} });
		STUB.native = native;
		let result = await auth.verify("unlock notes", { password: true, maxAge: 60_000 });

		expect(isSuccess(result)).toBe(true);
		expect(native.calls[0]?.args).toMatchObject({
			reason: "unlock notes",
			password: true,
			maxAge: 60_000,
		});
	});

	test("fails with aborted and cancels the prompt when the signal aborts", async () => {
		let native = stubNative({ "auth.verify": () => new Promise(() => {}), "auth.cancel": {} });
		STUB.native = native;
		let controller = new AbortController();
		let pending = auth.verify("unlock notes", { signal: controller.signal });
		controller.abort();
		let result = await pending;
		let callId = native.calls[0]?.args.callId;

		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(typeof callId).toBe("string");
		expect(native.calls[1]).toEqual({ module: "auth", method: "cancel", args: { callId } });
	});

	test("fails an already aborted check with aborted without prompting", async () => {
		let native = stubNative({ "auth.verify": {} });
		STUB.native = native;
		let result = await auth.verify("unlock notes", { signal: AbortSignal.abort() });

		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(native.calls).toEqual([]);
	});

	test("answers when a scope last passed as a Date", async () => {
		let native = stubNative({ "auth.verifiedAt": { value: 1700000000000 } });
		STUB.native = native;
		let at = await auth.verifiedAt("vault");

		expect(isSuccess(at) && at.data).toEqual(new Date(1700000000000));
		expect(native.calls[0]?.args).toEqual({ scope: "vault" });
	});

	test("answers null for a scope that never passed", async () => {
		STUB.native = stubNative({ "auth.verifiedAt": { value: null } });
		let at = await auth.verifiedAt("vault");

		expect(isSuccess(at) && at.data).toBeNull();
	});

	test("forgets one scope, or every pass without one", async () => {
		let native = stubNative({ "auth.forget": {} });
		STUB.native = native;
		await auth.forget("vault");
		await auth.forget();

		expect(native.calls.map((message) => message.args)).toEqual([{ scope: "vault" }, {}]);
	});

	test("reports whether the enrollment changed since the last pass", async () => {
		STUB.native = stubNative({ "auth.hasChanged": { value: true } });
		let changed = await auth.hasChanged();

		expect(isSuccess(changed) && changed.data).toBe(true);
	});
});

describe("guard()", () => {
	/** A router whose only route sits behind the middleware. */
	function guarded(options: auth.GuardOptions) {
		let router = createRouter({ middleware: [auth.guard(options)] });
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

	test("closes the prompt when the request is aborted, never calling onFailure", async () => {
		let native = stubNative({ "auth.verify": () => new Promise(() => {}), "auth.cancel": {} });
		STUB.native = native;
		let failures: string[] = [];
		let controller = new AbortController();
		let fetched = guarded({
			reason: "open the vault",
			onFailure: (_context, error) => {
				failures.push(error.code);
				return new Response(null, { status: 303 });
			},
		}).fetch(new Request("http://app.localhost/vault", { signal: controller.signal }));
		await Promise.resolve();
		controller.abort();
		let settled = await fetched.then(
			(response) => response.status,
			() => "rejected",
		);

		expect(settled).toBe("rejected");
		expect(failures).toEqual([]);
		expect(native.calls[1]).toEqual({
			module: "auth",
			method: "cancel",
			args: { callId: native.calls[0]?.args.callId },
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
