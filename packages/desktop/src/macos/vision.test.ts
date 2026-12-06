/**
 * Tests for the vision wrappers: base64 and path images reach Swift as `image` and `path`,
 * and results come back as sent.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

import * as vision from "./vision.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

describe("vision", () => {
	test("recognizeText sends a base64 image with its options", async () => {
		let lines: vision.TextLine[] = [
			{ text: "Hello", confidence: 0.98, box: { x: 0.1, y: 0.2, width: 0.3, height: 0.05 } },
		];
		let native = stubNative({ "vision.recognizeText": { value: lines } });
		STUB.native = native;
		let result = await vision.recognizeText("aGVsbG8=", { languages: ["en-US"], level: "fast" });

		expect(isSuccess(result) && result.data).toEqual(lines);
		expect(native.calls[0]?.args).toEqual({
			image: "aGVsbG8=",
			languages: ["en-US"],
			level: "fast",
		});
	});

	test("a path image is sent as path", async () => {
		let native = stubNative({
			"vision.detectBarcodes": { value: [] },
			"vision.detectFaces": { value: [] },
		});
		STUB.native = native;
		await vision.detectBarcodes({ path: "~/Desktop/qr.png" });
		await vision.detectFaces({ path: "/tmp/team.jpg" });

		expect(native.calls.map((message) => message.args)).toEqual([
			{ path: "~/Desktop/qr.png" },
			{ path: "/tmp/team.jpg" },
		]);
	});

	test("classify sends its limits", async () => {
		let native = stubNative({ "vision.classify": { value: [{ label: "dog", confidence: 0.9 }] } });
		STUB.native = native;
		let result = await vision.classify("aW1n", { limit: 3, minimumConfidence: 0.5 });

		expect(isSuccess(result) && result.data[0]?.label).toBe("dog");
		expect(native.calls[0]?.args).toEqual({ image: "aW1n", limit: 3, minimumConfidence: 0.5 });
	});

	test("liftSubject answers a PNG and keeps not-found", async () => {
		STUB.native = stubNative({
			"vision.liftSubject": (args) =>
				args.crop === false ? { error: { code: "not-found" } } : { value: "iVBORw0KGgo=" },
		});
		let lifted = await vision.liftSubject("aW1n");
		let missing = await vision.liftSubject("aW1n", { crop: false });

		expect(isSuccess(lifted) && lifted.data).toBe("iVBORw0KGgo=");
		expect(isFailure(missing) && missing.error.code).toBe("not-found");
	});
});
