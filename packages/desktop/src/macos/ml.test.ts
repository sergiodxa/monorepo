/**
 * Tests for the ml wrappers: the model path and inputs each sends, and how outputs and
 * input failures come back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

import * as ml from "./ml.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

describe("ml", () => {
	test("predict sends the model and inputs and answers outputs", async () => {
		let native = stubNative({
			"ml.predict": { value: { label: "spam", probabilities: { spam: 0.9, ham: 0.1 } } },
		});
		STUB.native = native;
		let result = await ml.predict("~/Models/Spam.mlmodel", {
			text: "WIN NOW",
			features: [
				[1, 2],
				[3, 4],
			],
		});

		expect(isSuccess(result) && result.data.label).toBe("spam");
		expect(native.calls[0]?.args).toEqual({
			model: "~/Models/Spam.mlmodel",
			inputs: {
				text: "WIN NOW",
				features: [
					[1, 2],
					[3, 4],
				],
			},
		});
	});

	test("predict keeps invalid for an input the model cannot take", async () => {
		STUB.native = stubNative({
			"ml.predict": { error: { code: "invalid", message: "The model needs the input text." } },
		});
		let result = await ml.predict("/m.mlmodelc", {});

		expect(isFailure(result) && result.error.code).toBe("invalid");
	});

	test("describe and unload send the model path", async () => {
		let description: ml.ModelDescription = {
			inputs: [{ name: "text", type: "string", optional: false }],
			outputs: [{ name: "label", type: "string", optional: false }],
			description: null,
			author: null,
		};
		let native = stubNative({ "ml.describe": { value: description }, "ml.unload": {} });
		STUB.native = native;
		let described = await ml.describe("/m.mlmodelc");
		await ml.unload("/m.mlmodelc");

		expect(isSuccess(described) && described.data).toEqual(description);
		expect(native.calls.map((message) => message.args)).toEqual([
			{ model: "/m.mlmodelc" },
			{ model: "/m.mlmodelc" },
		]);
	});
});
