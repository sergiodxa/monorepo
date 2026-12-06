/**
 * Tests for the pdf wrappers: the arguments each sends and how info, text and merges
 * come back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

import * as pdf from "./pdf.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

describe("pdf", () => {
	test("info answers metadata and the outline", async () => {
		let info: pdf.PDFInfo = {
			pages: 3,
			title: "Report",
			author: null,
			subject: null,
			creator: "Pages",
			encrypted: false,
			outline: [{ title: "Intro", page: 1, children: [] }],
		};
		let native = stubNative({ "pdf.info": { value: info } });
		STUB.native = native;
		let result = await pdf.info("~/report.pdf");

		expect(isSuccess(result) && result.data).toEqual(info);
		expect(native.calls[0]?.args).toEqual({ path: "~/report.pdf" });
	});

	test("text sends the pages and a password", async () => {
		let native = stubNative({ "pdf.text": { value: [{ page: 2, text: "Hello" }] } });
		STUB.native = native;
		await pdf.text("/tmp/a.pdf", { pages: [2], password: "pw" });

		expect(native.calls[0]?.args).toEqual({ path: "/tmp/a.pdf", pages: [2], password: "pw" });
	});

	test("render answers base64 and keeps locked", async () => {
		STUB.native = stubNative({
			"pdf.render": (args) =>
				args.password === undefined ? { error: { code: "locked" } } : { value: "iVBORw0KGgo=" },
		});
		let locked = await pdf.render("/tmp/a.pdf", { page: 1 });
		let drawn = await pdf.render("/tmp/a.pdf", { page: 1, width: 200, password: "pw" });

		expect(isFailure(locked) && locked.error.code).toBe("locked");
		expect(isSuccess(drawn) && drawn.data).toBe("iVBORw0KGgo=");
	});

	test("merge sends the paths and the output", async () => {
		let native = stubNative({ "pdf.merge": { value: { path: "/tmp/all.pdf", pages: 5 } } });
		STUB.native = native;
		let result = await pdf.merge(["/tmp/a.pdf", "/tmp/b.pdf"], "/tmp/all.pdf");

		expect(isSuccess(result) && result.data.pages).toBe(5);
		expect(native.calls[0]?.args).toEqual({
			paths: ["/tmp/a.pdf", "/tmp/b.pdf"],
			out: "/tmp/all.pdf",
		});
	});
});
