/**
 * Tests which way mail leaves the worker: printed by the development server, where a person
 * reads the code or link, and through the `EMAIL` binding everywhere else.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Mailer } from "@sdxc/mail";
import { isSuccess, success } from "@sdxc/result";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

/** Sends one message through a freshly loaded transport, as a new isolate would. */
async function send() {
	let { transport } = await import("~/app/initializers/mail-transport");
	let mailer = new Mailer({ transport, from: { email: "auth@example.com" } });
	return await mailer.send({
		to: { email: "ada@example.com" },
		subject: "Your code is 123456",
		text: "https://example.com/reset?token=abc",
	});
}

/** Watches what the binding's transport is handed, in the module instance {@link send} loads. */
async function watchBinding() {
	let { CloudflareTransport } = await import("@sdxc/mail/cloudflare");
	return vi
		.spyOn(CloudflareTransport.prototype, "send")
		.mockResolvedValue(success({ messageId: "sent-1" }));
}

beforeEach(() => {
	vi.resetModules();
});

afterEach(() => {
	vi.unstubAllEnvs();
	vi.restoreAllMocks();
});

test("prints the message in development and leaves the binding alone", async () => {
	vi.stubEnv("MODE", "development");
	let printed = vi.spyOn(process.stderr, "write").mockReturnValue(true);
	let delivered = await watchBinding();

	expect(isSuccess(await send())).toBe(true);

	let output = printed.mock.calls.map(([text]) => String(text)).join("");
	expect(output).toContain("To: ada@example.com");
	expect(output).toContain("Subject: Your code is 123456");
	expect(output).toContain("https://example.com/reset?token=abc");
	expect(delivered).not.toHaveBeenCalled();
});

test("delivers through the binding in production", async () => {
	vi.stubEnv("MODE", "production");
	let printed = vi.spyOn(process.stderr, "write").mockReturnValue(true);
	let delivered = await watchBinding();

	expect(isSuccess(await send())).toBe(true);

	expect(delivered).toHaveBeenCalledOnce();
	expect(printed).not.toHaveBeenCalled();
});
