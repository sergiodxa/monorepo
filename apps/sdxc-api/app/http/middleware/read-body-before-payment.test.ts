/**
 * Router-level tests that a paid request whose body cannot be accepted is refused
 * before the facilitator settles, on the HTTP operations and on the MCP endpoint.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { PaymentRequired } from "@sdxc/x402";
import type { MockInstance } from "vitest";

import { unwrap } from "@sdxc/result";
import {
	MemoryFacilitator,
	PAYMENT_REQUIRED,
	PAYMENT_RESPONSE,
	PAYMENT_SIGNATURE,
	decodeHeader,
} from "@sdxc/x402";
import { memoryPaymentSignature } from "@sdxc/x402/testing";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { createWebRouter } from "~/app/initializers/router";

/** One chunk of the oversized body. */
const MEBIBYTE = new Uint8Array(1024 * 1024).fill(0x20);

/** One way of calling a priced operation. */
interface Surface {
	name: string;
	url: string;
	/** Headers that select the operation when the URL alone does not. */
	headers: Record<string, string>;
}

/** The same priced operation on each surface that charges for it. */
const SURFACES: Surface[] = [
	{ name: "HTTP", url: "https://api.sdxc.dev/v1/semver.satisfies", headers: {} },
	{
		name: "MCP",
		url: "https://api.sdxc.dev/mcp",
		headers: { "mcp-method": "tools/call", "mcp-name": "semver.satisfies" },
	},
];

/** A body of `chunks` MiB that streams without declaring its length. */
function streamOf(chunks: number): ReadableStream<Uint8Array<ArrayBuffer>> {
	let sent = 0;
	return new ReadableStream({
		pull(controller) {
			if (sent++ < chunks) controller.enqueue(MEBIBYTE.slice());
			else controller.close();
		},
	});
}

describe("readBodyBeforePayment", () => {
	let router: ReturnType<typeof createWebRouter>;
	let settle: MockInstance<MemoryFacilitator["settle"]>;

	beforeEach(() => {
		router = createWebRouter();
		settle = vi.spyOn(MemoryFacilitator.prototype, "settle");
	});

	afterEach(() => {
		settle.mockRestore();
	});

	/** Asks for the price, then sends `body` with a signature that settles. */
	async function pay(surface: Surface, body: BodyInit): Promise<Response> {
		let headers = { "content-type": "application/json", ...surface.headers };
		let challenge = await router.fetch(
			new Request(surface.url, { method: "POST", headers, body: "{}" }),
		);
		expect(challenge.status).toBe(402);

		let required = unwrap(
			decodeHeader(challenge.headers.get(PAYMENT_REQUIRED) ?? ""),
		) as PaymentRequired;
		let signature = memoryPaymentSignature(required.accepts[0]!);

		return router.fetch(
			new Request(surface.url, {
				method: "POST",
				headers: { ...headers, [PAYMENT_SIGNATURE]: signature },
				body,
				duplex: "half",
			} as RequestInit),
		);
	}

	describe.each(SURFACES)("$name", (surface) => {
		test("refuses an undeclared oversized body without charging", async () => {
			let response = await pay(surface, streamOf(9));

			expect(response.status).toBe(413);
			expect(await response.json()).toEqual({ error: "too_large" });
			expect(response.headers.get(PAYMENT_RESPONSE)).toBeNull();
			expect(settle).not.toHaveBeenCalled();
		});

		test("refuses a body that breaks off without charging", async () => {
			let broken = new ReadableStream({
				pull(controller) {
					controller.error(new Error("connection lost"));
				},
			});

			let response = await pay(surface, broken);

			expect(response.status).toBe(400);
			expect(await response.json()).toEqual({ error: "unreadable_body" });
			expect(settle).not.toHaveBeenCalled();
		});
	});

	test("charges once and runs the operation for a streamed body within the limit", async () => {
		let input = JSON.stringify({ version: "1.2.3", comparison: "^", against: "1.0.0" });

		let response = await pay(SURFACES[0]!, new Blob([input]).stream());

		expect(response.status).toBe(200);
		expect(await response.json()).toMatchObject({ result: { satisfies: true } });
		expect(settle).toHaveBeenCalledTimes(1);
	});
});
