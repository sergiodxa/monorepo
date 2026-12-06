/**
 * Tests for the host's `NativeImage` helpers, compiled with `swiftc` beside a probe that
 * encodes test images and prints what `decodeSized` reports as JSON. They run on a Mac with
 * Xcode's tools and are skipped elsewhere.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { afterAll, beforeAll, describe, expect, test } from "vitest";

/** The helpers under test, as the host template ships them. */
const NATIVE_IMAGES = fileURLToPath(
	new URL("../templates/host/NativeImages.swift", import.meta.url),
);

/** Whether this machine can compile and run the probe. */
const CAN_RUN_SWIFT =
	process.platform === "darwin" && spawnSync("xcrun", ["--find", "swiftc"]).status === 0;

/** The pieces of the host's `Native.swift` and `NativeFiles.swift` that the helpers use. */
const SHIM = `
import Foundation

typealias NativeArgs = [String: Any]

extension Dictionary where Key == String, Value == Any {
	func string(_ key: String) -> String? { self[key] as? String }
}

func expandedFileURL(_ path: String) -> URL {
	URL(fileURLWithPath: (path as NSString).expandingTildeInPath)
}
`;

/**
 * Encodes a filled image of the given stored size and EXIF orientation, decodes it with
 * `NativeImage.decodeSized`, and prints the reported and decoded sizes per case.
 */
const PROBE = `
import AppKit
import ImageIO
import UniformTypeIdentifiers

func encoded(width: Int, height: Int, type: UTType, orientation: Int) -> Data {
	let context = CGContext(
		data: nil, width: width, height: height, bitsPerComponent: 8, bytesPerRow: 0,
		space: CGColorSpace(name: CGColorSpace.sRGB)!,
		bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
	context.setFillColor(red: 1, green: 0, blue: 0, alpha: 1)
	context.fill(CGRect(x: 0, y: 0, width: width, height: height))
	let data = NSMutableData()
	let destination = CGImageDestinationCreateWithData(data, type.identifier as CFString, 1, nil)!
	CGImageDestinationAddImage(
		destination, context.makeImage()!, [kCGImagePropertyOrientation: orientation] as CFDictionary)
	CGImageDestinationFinalize(destination)
	return data as Data
}

func report(_ data: Data) -> [String: Int] {
	guard let loaded = NativeImage.decodeSized(data) else { return [:] }
	return [
		"width": loaded.width, "height": loaded.height,
		"decodedWidth": loaded.image.width, "decodedHeight": loaded.image.height,
	]
}

let results: [String: Any] = [
	"large": report(encoded(width: 9000, height: 10, type: .png, orientation: 1)),
	"rotated": report(encoded(width: 30, height: 20, type: .jpeg, orientation: 6)),
]
FileHandle.standardOutput.write(try! JSONSerialization.data(withJSONObject: results))
`;

/** The sizes the probe reports for one image. */
interface ProbedSize {
	width: number;
	height: number;
	decodedWidth: number;
	decodedHeight: number;
}

/** The temporary build folder and what the probe printed. */
const PROBE_RUN: { dir?: string; results?: Record<string, ProbedSize> } = {};

beforeAll(() => {
	if (!CAN_RUN_SWIFT) return;
	let dir = mkdtempSync(join(tmpdir(), "native-images-"));
	PROBE_RUN.dir = dir;
	writeFileSync(join(dir, "Shim.swift"), SHIM);
	writeFileSync(join(dir, "main.swift"), PROBE);
	let sdk = spawnSync("xcrun", ["--sdk", "macosx", "--show-sdk-path"], { encoding: "utf8" });
	let binary = join(dir, "probe");
	let build = spawnSync(
		"xcrun",
		[
			"swiftc",
			"-target",
			`${process.arch === "arm64" ? "arm64" : "x86_64"}-apple-macosx14.0`,
			"-sdk",
			sdk.stdout.trim(),
			join(dir, "main.swift"),
			join(dir, "Shim.swift"),
			NATIVE_IMAGES,
			"-o",
			binary,
		],
		{ encoding: "utf8" },
	);
	if (build.status !== 0) throw new Error(`swiftc failed:\n${build.stderr}`);
	let run = spawnSync(binary, { encoding: "utf8" });
	if (run.status !== 0) throw new Error(`The probe failed:\n${run.stderr}`);
	PROBE_RUN.results = JSON.parse(run.stdout) as Record<string, ProbedSize>;
}, 180_000);

afterAll(() => {
	if (PROBE_RUN.dir !== undefined) rmSync(PROBE_RUN.dir, { recursive: true, force: true });
});

describe.skipIf(!CAN_RUN_SWIFT)("NativeImage.decodeSized", () => {
	test("reports the original size of an image scaled down to 8192 pixels", () => {
		expect(PROBE_RUN.results?.large).toMatchObject({
			width: 9000,
			height: 10,
			decodedWidth: 8192,
		});
	});

	test("reports a rotated photo's upright size", () => {
		expect(PROBE_RUN.results?.rotated).toEqual({
			width: 20,
			height: 30,
			decodedWidth: 20,
			decodedHeight: 30,
		});
	});
});
