/**
 * Tests for the pdf wrappers: what `open()` reads, how a document sends its path and
 * password on every call, and how pages, matches, PNGs and data URLs come back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, expectTypeOf, test } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

import * as pdf from "./pdf.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

/** What Swift answers for a two-page report. */
const INFO = {
	path: "/Users/me/report.pdf",
	pages: [
		{ number: 1, label: "i", width: 612, height: 792 },
		{ number: 2, label: null, width: 792, height: 612 },
	],
	title: "Report",
	author: null,
	subject: null,
	creator: "Pages",
	producer: "macOS Quartz PDFContext",
	keywords: ["finance", "q3"],
	created: "2026-10-01T12:00:00Z",
	modified: null,
	encrypted: true,
};

afterEach(() => STUB.native?.restore());

/** Opens the report with `password` (`null` for none), later answers coming from `stubs`. */
async function openReport(
	stubs: Parameters<typeof stubNative>[0] = {},
	password: string | null = "pw",
): Promise<{ doc: pdf.PDFDocument; native: NativeStub }> {
	let native = stubNative({ "pdf.open": { value: INFO }, ...stubs });
	STUB.native = native;
	let opened = await pdf.open("~/report.pdf", password === null ? {} : { password });
	if (isFailure(opened)) throw opened.error;
	return { doc: opened.data, native };
}

describe("pdf.open", () => {
	test("reads the pages, metadata and dates", async () => {
		let { doc, native } = await openReport();

		expect(native.calls[0]?.args).toEqual({ path: "~/report.pdf", password: "pw" });
		expect(doc.path).toBe("/Users/me/report.pdf");
		expect(doc.pages[1]).toEqual({ number: 2, label: null, width: 792, height: 612 });
		expect(doc.keywords).toEqual(["finance", "q3"]);
		expect(doc.created?.toISOString()).toBe("2026-10-01T12:00:00.000Z");
		expect(doc.modified).toBeNull();
	});

	test("keeps the password out of the document's own fields", async () => {
		let { doc } = await openReport();

		expect(JSON.stringify(doc)).not.toContain("pw");
		expect(Object.values(doc)).not.toContain("pw");
	});

	test("answers locked for a protected file", async () => {
		STUB.native = stubNative({ "pdf.open": { error: { code: "locked" } } });
		let result = await pdf.open("~/secret.pdf");

		expect(isFailure(result) && result.error.code).toBe("locked");
	});
});

describe("PDFDocument", () => {
	test("sends the resolved path and password with every call", async () => {
		let { doc, native } = await openReport({ "pdf.outline": { value: [] } });
		await doc.outline();

		expect(native.calls[1]?.module).toBe("pdf");
		expect(native.calls[1]?.method).toBe("outline");
		expect(native.calls[1]?.args).toEqual({ path: "/Users/me/report.pdf", password: "pw" });
	});

	test("sends no password for a document opened without one", async () => {
		let { doc, native } = await openReport({ "pdf.outline": { value: [] } }, null);
		await doc.outline();

		expect(native.calls[1]?.args).toEqual({ path: "/Users/me/report.pdf" });
	});

	test("text sends the pages", async () => {
		let { doc, native } = await openReport({
			"pdf.text": { value: [{ page: 2, text: "Hello" }] },
		});
		let result = await doc.text({ pages: [2] });

		expect(isSuccess(result) && result.data).toEqual([{ page: 2, text: "Hello" }]);
		expect(native.calls[1]?.args).toMatchObject({ pages: [2] });
	});

	test("render takes the page first and answers PNG bytes", async () => {
		let { doc, native } = await openReport({ "pdf.render": { value: "iVBORw==" } });
		let result = await doc.render(2, { width: 320 });

		expect(native.calls[1]?.args).toMatchObject({ page: 2, width: 320 });
		expect(isSuccess(result) && [...result.data]).toEqual([0x89, 0x50, 0x4e, 0x47]);
	});

	test("render keeps out-of-range for page 0", async () => {
		let { doc, native } = await openReport({
			"pdf.render": (args) =>
				args.page === 0 ? { error: { code: "out-of-range" } } : { value: "iVBORw==" },
		});
		let result = await doc.render(0);

		expect(native.calls[1]?.args).toMatchObject({ page: 0 });
		expect(isFailure(result) && result.error.code).toBe("out-of-range");
	});

	test("search sends the query and options", async () => {
		let match = { page: 1, text: "Invoice", context: "… the Invoice total …" };
		let { doc, native } = await openReport({ "pdf.search": { value: [match] } });
		let result = await doc.search("invoice", { caseSensitive: false, limit: 5 });

		expect(isSuccess(result) && result.data).toEqual([match]);
		expect(native.calls[1]?.args).toMatchObject({
			query: "invoice",
			caseSensitive: false,
			limit: 5,
		});
	});

	test("search fails with aborted when its signal aborts first", async () => {
		let { doc } = await openReport();
		let controller = new AbortController();
		controller.abort();
		let result = await doc.search("invoice", { signal: controller.signal });

		expect(isFailure(result) && result.error.code).toBe("aborted");
	});

	test("extract opens the file it wrote", async () => {
		let written = { ...INFO, path: "/tmp/part.pdf", pages: [INFO.pages[0]], encrypted: false };
		let { doc, native } = await openReport({ "pdf.extract": { value: written } });
		let result = await doc.extract([1], "/tmp/part.pdf");

		expect(native.calls[1]?.args).toMatchObject({ pages: [1], out: "/tmp/part.pdf" });
		expect(isSuccess(result) && result.data.path).toBe("/tmp/part.pdf");
		expect(isSuccess(result) && result.data.pages.length).toBe(1);
	});

	test("dataURL answers a PDF data URL", async () => {
		let { doc } = await openReport({ "pdf.data": { value: "JVBERi0=" } });
		let result = await doc.dataURL();

		expect(isSuccess(result) && result.data).toBe("data:application/pdf;base64,JVBERi0=");
	});
});

describe("pdf.merge", () => {
	test("sends paths and opened documents with their passwords", async () => {
		let merged = { ...INFO, path: "/tmp/all.pdf", encrypted: false };
		let { doc, native } = await openReport({ "pdf.merge": { value: merged } });
		let result = await pdf.merge([doc, "/tmp/b.pdf"], "/tmp/all.pdf");

		expect(native.calls[1]?.args).toEqual({
			sources: [{ path: "/Users/me/report.pdf", password: "pw" }, { path: "/tmp/b.pdf" }],
			out: "/tmp/all.pdf",
		});
		expect(isSuccess(result) && result.data.path).toBe("/tmp/all.pdf");
	});

	test("answers locked for a protected path", async () => {
		STUB.native = stubNative({ "pdf.merge": { error: { code: "locked" } } });
		let result = await pdf.merge(["/tmp/secret.pdf"], "/tmp/all.pdf");

		expect(isFailure(result) && result.error.code).toBe("locked");
	});
});

test("render() answers PNG bytes Response and Blob accept", () => {
	type Render = Awaited<ReturnType<pdf.PDFDocument["render"]>>;
	type Png = Extract<Render, { status: "success" }>["data"];
	expectTypeOf<Png>().toEqualTypeOf<Uint8Array<ArrayBuffer>>();
	expectTypeOf<Png>().toExtend<BodyInit>();
	expectTypeOf<Png>().toExtend<BlobPart>();
});
