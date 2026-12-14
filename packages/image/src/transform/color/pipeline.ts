/**
 * Chooses how a profile maps device values to the connection space, as lcms2 does for the
 * relative colorimetric intent: `A2B1`, else `A2B0`, else the matrix and tone curves (`kTRC` for
 * gray), adapting colorants that are not yet relative to D50 with `chad` or Bradford.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import type { ImageError } from "../../image.js";

import type { Curve } from "./curves.js";
import type { Profile } from "./icc.js";
import type { Lut } from "./lut.js";

import { readCurve } from "./curves.js";
import { corrupt, readMatrix, readXYZ, unsupported } from "./icc.js";
import { readLut } from "./lut.js";
import { D50, apply, bradford, invert, labToXYZ, multiply } from "./math.js";

/** Device channels per supported data color space. */
const CHANNELS: Record<string, number> = { "RGB ": 3, GRAY: 1, CMYK: 4 };

/** How far colorants may sum from D50 and still count as adapted to it. */
const ADAPTED_TOLERANCE = 0.02;

/**
 * A profile's device-to-PCS mapping: per-channel curves and a matrix to XYZ relative to D50, a
 * gray curve to luminance, or a LUT evaluated through its tables.
 */
export type Pipeline =
	| { kind: "matrix"; curves: Curve[]; matrix: number[] }
	| { kind: "gray"; curve: Curve; lab: boolean }
	| { kind: "lut"; channels: number; lut: Lut };

/**
 * The pipeline for `profile`. A data color space other than RGB, gray or CMYK, a connection
 * space other than XYZ or Lab, or a device link fails as `"unsupported"`; missing tags as
 * `"corrupt"`.
 */
export function buildPipeline(profile: Profile): Result<Pipeline, ImageError> {
	let channels = CHANNELS[profile.colorSpace];
	if (channels === undefined) {
		return unsupported(`Converting from the ICC color space "${profile.colorSpace}"`);
	}
	if (profile.pcs !== "XYZ " && profile.pcs !== "Lab ") {
		return unsupported(`The ICC connection space "${profile.pcs}"`);
	}
	if (profile.deviceClass === "link" || profile.deviceClass === "abst") {
		return unsupported(`ICC ${profile.deviceClass} profiles`);
	}
	let lut = profile.tags.get("A2B1") ?? profile.tags.get("A2B0");
	if (lut) {
		let read = readLut(lut, channels, profile.pcs);
		if (isFailure(read)) return read;
		return success({ kind: "lut", channels, lut: read.data });
	}
	if (channels === 1) return grayPipeline(profile);
	if (channels === 3) return matrixPipeline(profile);
	return corrupt("The CMYK ICC profile has no A2B0 or A2B1 table");
}

/** The tone curve stored under `tag`. */
function curveTag(profile: Profile, tag: string): Result<Curve, ImageError> {
	let bytes = profile.tags.get(tag);
	if (!bytes) return corrupt(`The ICC profile has no ${tag} tag`);
	let read = readCurve(bytes);
	if (isFailure(read)) return read;
	return success(read.data.curve);
}

/** `kTRC` to luminance; with a Lab connection space the curve gives L* instead. */
function grayPipeline(profile: Profile): Result<Pipeline, ImageError> {
	let curve = curveTag(profile, "kTRC");
	if (isFailure(curve)) return curve;
	return success({ kind: "gray", curve: curve.data, lab: profile.pcs === "Lab " });
}

/** The three tone curves and the colorant matrix, adapted to D50 when it is not already. */
function matrixPipeline(profile: Profile): Result<Pipeline, ImageError> {
	let curves: Curve[] = [];
	for (let tag of ["rTRC", "gTRC", "bTRC"]) {
		let curve = curveTag(profile, tag);
		if (isFailure(curve)) return curve;
		curves.push(curve.data);
	}
	let red = readXYZ(profile.tags.get("rXYZ"));
	let green = readXYZ(profile.tags.get("gXYZ"));
	let blue = readXYZ(profile.tags.get("bXYZ"));
	if (!red || !green || !blue) return corrupt("The RGB ICC profile lacks its colorant tags");
	let matrix = [
		red[0] ?? 0,
		green[0] ?? 0,
		blue[0] ?? 0,
		red[1] ?? 0,
		green[1] ?? 0,
		blue[1] ?? 0,
		red[2] ?? 0,
		green[2] ?? 0,
		blue[2] ?? 0,
	];
	if (!invert(matrix)) return corrupt("The ICC colorants are not independent");
	return success({ kind: "matrix", curves, matrix: adaptToD50(profile, matrix) });
}

/**
 * Colorants whose sum is the media white rather than D50 were stored without adaptation, as some
 * old v2 profiles do; they are adapted with the profile's `chad`, or Bradford without one.
 */
function adaptToD50(profile: Profile, matrix: number[]): number[] {
	let white = apply(matrix, [1, 1, 1]);
	if (distance(white, D50) <= ADAPTED_TOLERANCE) return matrix;
	let media = readXYZ(profile.tags.get("wtpt"));
	if (!media || distance(white, media) > ADAPTED_TOLERANCE) return matrix;
	let adaptation = readMatrix(profile.tags.get("chad")) ?? bradford(media, D50);
	return multiply(adaptation, matrix);
}

/** The largest component difference between two XYZ values. */
function distance(a: readonly number[], b: readonly number[]): number {
	return Math.max(...a.map((value, index) => Math.abs(value - (b[index] ?? 0))));
}

/** Luminance relative to the white for a gray pipeline's curve output. */
export function grayLuminance(pipeline: { curve: Curve; lab: boolean }, x: number): number {
	let value = pipeline.curve(x);
	return pipeline.lab ? (labToXYZ(value * 100, 0, 0)[1] ?? 0) : value;
}
