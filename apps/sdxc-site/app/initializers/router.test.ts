/**
 * Tests that the router gives every request a trace (the wide event carries `trace_id` and
 * `span_id`, and a caller's `traceparent` is continued), that a trailing slash redirects to the
 * bare path, and that a URL no route matches answers with the site's own not-found document.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { createLogger } from "@sdxc/logger";
import { beforeEach, describe, expect, test, vi } from "vitest";

import routes from "~/routes/web";

const TRACE_ID = "4bf92f3577b34da6a3ce929d0e0e4736";
const PARENT_ID = "00f067aa0ba902b7";

/** The records the router's logger wrote during the current test. */
let records: Record<string, unknown>[] = [];

/** Replaces the worker's console logger with one whose records the test reads. */
vi.doMock("./logger", () => ({
	logger: createLogger({ service: "sdxc", sink: (record) => void records.push(record) }),
}));

let { fetchApp } = await import("~/app/test/router");

beforeEach(() => {
	records = [];
});

describe("request tracing", () => {
	test("stamps a new trace on the request's log when the caller sends none", async () => {
		let response = await fetchApp("/llms.txt");

		expect(response.status).toBe(200);
		expect(records).toHaveLength(1);
		expect(records[0]).toMatchObject({
			kind: "request",
			trace_id: expect.stringMatching(/^[0-9a-f]{32}$/),
			span_id: expect.stringMatching(/^[0-9a-f]{16}$/),
		});
		expect(records[0]).not.toHaveProperty("parent_span_id");
	});

	test("continues the caller's traceparent", async () => {
		await fetchApp("/llms.txt", { headers: { traceparent: `00-${TRACE_ID}-${PARENT_ID}-01` } });

		expect(records[0]).toMatchObject({
			trace_id: TRACE_ID,
			parent_span_id: PARENT_ID,
			trace_flags: "01",
		});
		expect(records[0]?.span_id).not.toBe(PARENT_ID);
	});
});

describe("unmatched requests", () => {
	test("answer with the site's not-found document", async () => {
		let response = await fetchApp("/no/such/page");

		expect(response.status).toBe(404);
		expect(await response.text()).toContain("The requested page does not exist.");
	});
});

describe("trailing slashes", () => {
	test("redirect a page with a trailing slash to the same page without one", async () => {
		let response = await fetchApp("https://sdxc.dev/demo/?tab=apps");

		expect(response.status).toBe(308);
		expect(response.headers.get("location")).toBe("https://sdxc.dev/demo?tab=apps");
	});

	test("serve the home page at the bare root", async () => {
		let response = await fetchApp("https://sdxc.dev/");

		expect(response.status).toBe(200);
	});
});

describe("request bodies", () => {
	test("refuses one over the limit, ahead of the form it carries", async () => {
		let response = await fetchApp(routes.docsFeedback.href(), {
			method: "POST",
			headers: { "content-type": "application/x-www-form-urlencoded" },
			body: `comment=${"a".repeat(1024 * 1024)}`,
		});

		expect(response.status).toBe(413);
	});
});
