/**
 * Predictions from a Core ML model the app ships or downloads, with inputs and outputs as
 * JSON. `load` compiles a source model once per launch and answers a handle whose `predict`
 * reuses the loaded model until `close`, `await using` scope exit, or quit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import { base64ToBuffer } from "../base64.js";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/**
 * One input: a number, a string, a multi-array as a (nested) number array or
 * `{ shape, data }`, an image as base64 or `{ path }`, or an object of numbers.
 */
export type FeatureInput =
	| number
	| string
	| NestedNumbers
	| { shape: number[]; data: number[] }
	| { path: string }
	| Record<string, number>;

/** Numbers nested to any depth, read in row-major order. */
export type NestedNumbers = (number | NestedNumbers)[];

/** A multi-array output: its elements in row-major order, as 32-bit floats. */
export interface MultiArray {
	shape: number[];
	data: Float32Array;
}

/**
 * One output: a number, a string, a multi-array, an image as base64 PNG, or an object of
 * class probabilities.
 */
export type FeatureOutput = number | string | MultiArray | Record<string, number> | null;

/** A feature the model takes or gives. */
export interface FeatureDescription {
	name: string;
	type:
		| "double"
		| "int64"
		| "string"
		| "multiArray"
		| "image"
		| "dictionary"
		| "sequence"
		| "unknown";
	optional: boolean;
	/** A multi-array's shape; inputs given as a flat or nested array take this shape. */
	shape?: number[];
	/** A multi-array's element type; numbers convert to it on the way in. */
	dataType?: "float16" | "float32" | "double" | "int32";
	width?: number;
	height?: number;
}

/** What the model's author wrote about it, `null` where they left a field out. */
export interface ModelMetadata {
	description: string | null;
	author: string | null;
	version: string | null;
	license: string | null;
}

/** How a classifier answers: its labels and which outputs carry the pick and the scores. */
export interface ClassifierDescription {
	labels: (string | number)[];
	/** The output holding the predicted label. */
	predictedFeature: string | null;
	/** The output holding every label's probability. */
	probabilitiesFeature: string | null;
}

/** Hardware Core ML may run the model on; `"all"` lets it choose. */
export type ComputeUnits = "all" | "cpuOnly" | "cpuAndGPU" | "cpuAndNeuralEngine";

/** How to load a model. */
export interface LoadOptions {
	/** @default "all" */
	computeUnits?: ComputeUnits;
	/** Lets the GPU compute in 16-bit floats, faster with results that may differ slightly. */
	allowLowPrecisionGpu?: boolean;
	/** Gives up compiling and loading; the call fails with `aborted`. */
	signal?: AbortSignal;
}

/** How to run one prediction. */
export interface PredictOptions {
	/** Gives up the prediction; the call fails with `aborted`. */
	signal?: AbortSignal;
}

/** A loaded model: its features to build inputs from, and predictions against it. */
export interface Model extends AsyncDisposable {
	/** The path it was loaded from. */
	readonly path: string;
	readonly inputs: FeatureDescription[];
	readonly outputs: FeatureDescription[];
	readonly metadata: ModelMetadata;
	/** How the model classifies, or `null` for a model that is not a classifier. */
	readonly classifier: ClassifierDescription | null;
	/**
	 * Runs the model on `inputs`, keyed by feature name. Fails with `invalid` for an input the
	 * model cannot take, and `not-found` once the model is closed.
	 *
	 * @template Outputs The outputs' shape, to read them without narrowing each one.
	 * @example let result = await model.predict<{ label: string }>({ text: "WIN NOW" });
	 */
	predict<Outputs extends Record<string, FeatureOutput> = Record<string, FeatureOutput>>(
		inputs: Record<string, FeatureInput>,
		options?: PredictOptions,
	): Promise<Result<Outputs, NativeError>>;
	/** Frees the model; later predictions fail with `not-found`. */
	close(): Promise<Result<void, NativeError>>;
}

/** A loaded model as Swift answers it. */
interface WireModel {
	id: string;
	inputs: FeatureDescription[];
	outputs: FeatureDescription[];
	metadata: ModelMetadata;
	classifier: ClassifierDescription | null;
}

/** A multi-array as Swift sends it: its floats as little-endian bytes in base64. */
interface WireMultiArray {
	shape: number[];
	float32: string;
}

/** Whether `value` is a multi-array in its wire form. */
function isWireMultiArray(value: unknown): value is WireMultiArray {
	return (
		typeof value === "object" &&
		value !== null &&
		Array.isArray(Reflect.get(value, "shape")) &&
		typeof Reflect.get(value, "float32") === "string"
	);
}

/** Outputs with every multi-array read into a `Float32Array`; other values pass through. */
function decodeOutputs(outputs: Record<string, unknown>): Record<string, FeatureOutput> {
	let decoded: Record<string, FeatureOutput> = {};
	for (let [name, value] of Object.entries(outputs)) {
		decoded[name] = isWireMultiArray(value)
			? { shape: value.shape, data: new Float32Array(base64ToBuffer(value.float32)) }
			: (value as FeatureOutput);
	}
	return decoded;
}

/**
 * Loads the model at `path`: a `.mlmodelc`, or an `.mlmodel` or `.mlpackage` compiled once
 * per launch. A relative path names a file in the app's `--public` folder. Fails with
 * `not-found` for a missing model and `failed` for one that will not compile.
 *
 * @example let loaded = await ml.load("models/Spam.mlmodelc"); if (isSuccess(loaded)) { await using model = loaded.data; }
 */
export async function load(
	path: string,
	options: LoadOptions = {},
): Promise<Result<Model, NativeError>> {
	let { signal, ...configuration } = options;
	let loaded = await call<WireModel>("ml", "load", { path, ...configuration }, { signal });
	if (isFailure(loaded)) return loaded;
	let { id, ...description } = loaded.data;
	let close = () => call("ml", "close", { id });
	return success({
		path,
		...description,
		async predict<Outputs extends Record<string, FeatureOutput>>(
			inputs: Record<string, FeatureInput>,
			predictOptions: PredictOptions = {},
		) {
			let outputs = await call<Record<string, unknown>>(
				"ml",
				"predict",
				{ id, inputs },
				{ signal: predictOptions.signal },
			);
			if (isFailure(outputs)) return outputs;
			return success(decodeOutputs(outputs.data) as Outputs);
		},
		close,
		async [Symbol.asyncDispose]() {
			await close();
		},
	});
}
