/**
 * Tests for the vision wrappers: byte images reach Swift as base64 `image` and paths as
 * `path`, options and signals travel as documented, and a lifted subject comes back as bytes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, expectTypeOf, test } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

import * as vision from "./vision.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

/** The bytes of "hello", whose base64 is `aGVsbG8=`. */
const HELLO = new TextEncoder().encode("hello");

afterEach(() => STUB.native?.restore());

describe("vision", () => {
	test("detectText sends bytes as base64 with its options and answers the image size", async () => {
		let detection: vision.TextDetection = {
			width: 640,
			height: 480,
			lines: [
				{ text: "Hello", confidence: 0.98, box: { x: 0.1, y: 0.2, width: 0.3, height: 0.05 } },
			],
		};
		let native = stubNative({ "vision.detectText": { value: detection } });
		STUB.native = native;
		let result = await vision.detectText(HELLO, {
			languages: ["en-US"],
			accuracy: "fast",
			customWords: ["sdxc"],
			languageCorrection: false,
		});

		expect(isSuccess(result) && result.data).toEqual(detection);
		expect(native.calls[0]?.args).toEqual({
			image: "aGVsbG8=",
			languages: ["en-US"],
			accuracy: "fast",
			customWords: ["sdxc"],
			languageCorrection: false,
		});
	});

	test("a string image is sent as path", async () => {
		let native = stubNative({
			"vision.detectBarcodes": { value: { width: 1, height: 1, barcodes: [] } },
			"vision.detectFaces": { value: { width: 1, height: 1, faces: [] } },
		});
		STUB.native = native;
		await vision.detectBarcodes("~/Desktop/qr.png");
		await vision.detectFaces("/tmp/team.jpg");

		expect(native.calls.map((message) => message.args)).toEqual([
			{ path: "~/Desktop/qr.png" },
			{ path: "/tmp/team.jpg" },
		]);
	});

	test("classify sends its limits and keeps the signal off the arguments", async () => {
		let native = stubNative({ "vision.classify": { value: [{ label: "dog", confidence: 0.9 }] } });
		STUB.native = native;
		let result = await vision.classify(HELLO, {
			limit: 3,
			minimumConfidence: 0.5,
			signal: new AbortController().signal,
		});

		expect(isSuccess(result) && result.data[0]?.label).toBe("dog");
		expect(native.calls[0]?.args).toMatchObject({
			image: "aGVsbG8=",
			limit: 3,
			minimumConfidence: 0.5,
		});
		expect(native.calls[0]?.args).not.toHaveProperty("signal");
	});

	test("an aborted signal fails with aborted before reaching Swift", async () => {
		let native = stubNative({
			"vision.detectFaces": { value: { width: 1, height: 1, faces: [] } },
		});
		STUB.native = native;
		let controller = new AbortController();
		controller.abort();
		let result = await vision.detectFaces(HELLO, { signal: controller.signal });

		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(native.calls).toEqual([]);
	});

	test("aborting mid-call cancels it by its callId", async () => {
		let controller = new AbortController();
		let native = stubNative({
			"vision.detectText": () => new Promise(() => controller.abort()),
			"vision.cancel": { value: null },
		});
		STUB.native = native;
		let result = await vision.detectText(HELLO, { signal: controller.signal });

		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(native.calls[1]?.method).toBe("cancel");
		expect(native.calls[1]?.args.callId).toBe(native.calls[0]?.args.callId);
	});

	test("analyze sends each detection turned on as an object and drops the rest", async () => {
		let analysis = {
			width: 10,
			height: 10,
			text: [{ text: "Hi", confidence: 1, box: { x: 0, y: 0, width: 1, height: 1 } }],
			barcodes: [],
		};
		let native = stubNative({ "vision.analyze": { value: analysis } });
		STUB.native = native;
		let result = await vision.analyze("~/scan.png", {
			text: { accuracy: "fast" },
			barcodes: true,
			faces: false,
			signal: new AbortController().signal,
		});

		expect(isSuccess(result) && result.data.text[0]?.text).toBe("Hi");
		expect(native.calls[0]?.args).toMatchObject({
			path: "~/scan.png",
			text: { accuracy: "fast" },
			barcodes: {},
		});
		expect(native.calls[0]?.args).not.toHaveProperty("faces");
		expect(native.calls[0]?.args).not.toHaveProperty("signal");
	});

	test("analyze types only the detections turned on", () => {
		expectTypeOf<vision.Analysis<{ text: true; faces: false }>>().toEqualTypeOf<
			vision.ImageSize & { text: vision.TextLine[] }
		>();
	});

	test("liftSubject answers the PNG as bytes with its box, and null without a subject", async () => {
		let box = { x: 0.25, y: 0.1, width: 0.5, height: 0.8 };
		STUB.native = stubNative({
			"vision.liftSubject": (args) =>
				args.crop === false ? { value: null } : { value: { png: "aGVsbG8=", box } },
		});
		let lifted = await vision.liftSubject(HELLO);
		let missing = await vision.liftSubject(HELLO, { crop: false });

		expect(isSuccess(lifted) && lifted.data).toEqual({ png: HELLO, box });
		expect(isSuccess(missing) && missing.data).toBeNull();
	});
});

test("a lifted subject's PNG is bytes Response and Blob accept", () => {
	expectTypeOf<vision.Subject["png"]>().toEqualTypeOf<Uint8Array<ArrayBuffer>>();
	expectTypeOf<vision.Subject["png"]>().toExtend<BodyInit>();
	expectTypeOf<vision.Subject["png"]>().toExtend<BlobPart>();
});
