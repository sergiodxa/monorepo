/**
 * Tests for the ml wrappers: what loading a model sends and answers, and how a model's
 * predictions, close and disposal reach Swift through its id.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { bytesToBase64 } from "../base64.js";
import { stubNative } from "../test.js";

import * as ml from "./ml.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

/** What Swift answers for a loaded spam classifier. */
const LOADED = {
	id: "ml1",
	inputs: [{ name: "text", type: "string", optional: false }],
	outputs: [
		{ name: "label", type: "string", optional: false },
		{ name: "probabilities", type: "dictionary", optional: false },
	],
	metadata: { description: "Spam or ham", author: null, version: "2", license: null },
	classifier: {
		labels: ["spam", "ham"],
		predictedFeature: "label",
		probabilitiesFeature: "probabilities",
	},
};

afterEach(() => STUB.native?.restore());

/** Loads the spam model against a stub that also answers `predict` and `close`. */
async function loadSpam(): Promise<{ native: NativeStub; model: ml.Model }> {
	let native = stubNative({
		"ml.load": { value: LOADED },
		"ml.predict": { value: { label: "spam", probabilities: { spam: 0.9, ham: 0.1 } } },
		"ml.close": {},
	});
	STUB.native = native;
	let result = await ml.load("models/Spam.mlmodelc", { computeUnits: "cpuOnly" });
	if (isFailure(result)) throw result.error;
	return { native, model: result.data };
}

describe("ml", () => {
	test("load sends the path and configuration and answers the model's features", async () => {
		let { native, model } = await loadSpam();

		expect(native.calls[0]?.args).toEqual({
			path: "models/Spam.mlmodelc",
			computeUnits: "cpuOnly",
		});
		expect(model.path).toBe("models/Spam.mlmodelc");
		expect(model.inputs).toEqual(LOADED.inputs);
		expect(model.metadata.version).toBe("2");
		expect(model.classifier?.labels).toEqual(["spam", "ham"]);
		expect("id" in model).toBe(false);
	});

	test("load keeps not-found for a missing model", async () => {
		STUB.native = stubNative({
			"ml.load": { error: { code: "not-found", message: "There is no model." } },
		});
		let result = await ml.load("/missing.mlmodelc");

		expect(isFailure(result) && result.error.code).toBe("not-found");
	});

	test("load fails with aborted for an aborted signal without calling Swift", async () => {
		let native = stubNative({ "ml.load": { value: LOADED } });
		STUB.native = native;
		let result = await ml.load("/m.mlmodelc", { signal: AbortSignal.abort() });

		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(native.calls).toEqual([]);
	});

	test("predict sends the model id and inputs and answers typed outputs", async () => {
		let { native, model } = await loadSpam();
		let result = await model.predict<{ label: string }>({
			text: "WIN NOW",
			features: [
				[1, 2],
				[3, 4],
			],
		});

		expect(isSuccess(result) && result.data.label).toBe("spam");
		expect(native.calls[1]?.args).toEqual({
			id: "ml1",
			inputs: {
				text: "WIN NOW",
				features: [
					[1, 2],
					[3, 4],
				],
			},
		});
	});

	test("predict reads multi-array outputs into a Float32Array", async () => {
		let floats = new Float32Array([0.5, -1.25, 3, 8]);
		let float32 = bytesToBase64(new Uint8Array(floats.buffer));
		let { native, model } = await loadSpam();
		native.restore();
		STUB.native = stubNative({
			"ml.predict": {
				value: { embedding: { shape: [2, 2], float32 }, scores: { shape: 1, ham: 2 } },
			},
		});
		let result = await model.predict<{ embedding: ml.MultiArray; scores: Record<string, number> }>({
			text: "hi",
		});

		expect(isSuccess(result) && result.data.embedding.shape).toEqual([2, 2]);
		expect(isSuccess(result) && result.data.embedding.data).toEqual(floats);
		expect(isSuccess(result) && result.data.embedding.data).toBeInstanceOf(Float32Array);
		expect(isSuccess(result) && result.data.scores).toEqual({ shape: 1, ham: 2 });
	});

	test("predict keeps invalid for an input the model cannot take", async () => {
		let { native, model } = await loadSpam();
		native.restore();
		STUB.native = stubNative({
			"ml.predict": { error: { code: "invalid", message: "The model needs the input text." } },
		});
		let result = await model.predict({});

		expect(isFailure(result) && result.error.code).toBe("invalid");
	});

	test("close and disposal both close the model by id", async () => {
		let { native, model } = await loadSpam();
		await model.close();
		await model[Symbol.asyncDispose]();

		expect(native.calls.slice(1).map((message) => [message.method, message.args])).toEqual([
			["close", { id: "ml1" }],
			["close", { id: "ml1" }],
		]);
	});
});
