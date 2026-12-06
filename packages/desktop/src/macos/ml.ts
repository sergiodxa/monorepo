/**
 * Predictions from a Core ML model the app ships or downloads, with inputs and outputs as
 * JSON. A source model (`.mlmodel`, `.mlpackage`) compiles on first use and stays loaded
 * until `unload` or quit; a compiled `.mlmodelc` loads directly.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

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

/**
 * One output: a number, a string, a multi-array as `{ shape, data }`, an image as base64
 * PNG, or an object of class probabilities.
 */
export type FeatureOutput =
	| number
	| string
	| { shape: number[]; data: number[] }
	| Record<string, number>
	| null;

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
	shape?: number[];
	width?: number;
	height?: number;
}

/** A model's inputs, outputs and metadata. */
export interface ModelDescription {
	inputs: FeatureDescription[];
	outputs: FeatureDescription[];
	description: string | null;
	author: string | null;
}

/**
 * Runs the model at `model` on `inputs`, keyed by feature name. Fails with `invalid` for an
 * input the model cannot take and `not-found` for a missing model.
 */
export async function predict(
	model: string,
	inputs: Record<string, FeatureInput>,
): Promise<Result<Record<string, FeatureOutput>, NativeError>> {
	return call<Record<string, FeatureOutput>>("ml", "predict", { model, inputs });
}

/** The features the model takes and gives, to build its inputs. */
export async function describe(model: string): Promise<Result<ModelDescription, NativeError>> {
	return call<ModelDescription>("ml", "describe", { model });
}

/** Frees a loaded model; the next prediction loads it again. */
export async function unload(model: string): Promise<Result<void, NativeError>> {
	return call("ml", "unload", { model });
}
