/**
 * Runs the shared zlib cases against every variant on Node, holds each backend to inflating
 * what the other wrote from the package's fixtures, checks the threads pool resolves the `node`
 * variant, and runs the cases under Bun in a child process, which must resolve the `bun` one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import platform from "#platform/zlib";

import { decode } from "../decode.js";

import type { ZlibPlatform } from "./types.js";
import type { ZlibComparison } from "./zlib.cases.js";

import bun from "./zlib.bun.js";
import { unread, ZLIB_CASES } from "./zlib.cases.js";
import node from "./zlib.node.js";
import web from "./zlib.web.js";

const execFileAsync = promisify(execFile);

/** The fixtures another encoder wrote, decoded to the pixels each variant compresses. */
const FIXTURES = ["gray-16bit.png", "gray-1bit.png", "palette-4bit-trns.png", "rgba-8bit.png"];

/** `bytes` through one of `platform`'s streams, whole. */
async function run(stream: ReturnType<ZlibPlatform["inflate"]>, bytes: Uint8Array) {
	let writer = stream.writable.getWriter();
	writer.write(bytes).catch(() => undefined);
	writer.close().catch(() => undefined);
	return new Uint8Array(await new Response(stream.readable).arrayBuffer());
}

describe.each([node, web, bun])("the $variant variant", (variant) => {
	test.each(ZLIB_CASES)("answers $name", async (check) => {
		let { actual, expected } = await check.run(variant);
		expect(actual).toEqual(expected);
	});
});

describe("the node variant", () => {
	test("holds back writes while its output goes unread", async () => {
		let { blocked, output } = await unread(node, 4 << 20);
		expect(blocked).toBe(true);
		expect(output.length).toBe(4 << 20);
	});
});

describe("both variants over the fixtures", () => {
	test.each(FIXTURES)("inflate what the other wrote from %s", async (name) => {
		let file = new Uint8Array(await readFile(new URL(`../fixtures/${name}`, import.meta.url)));
		let pixels = new Uint8Array(unwrap(await decode(file).image()).data.buffer);
		for (let [writer, reader] of [
			[node, web],
			[web, node],
		] as const) {
			for (let raw of [false, true]) {
				let data = await run(writer.deflate({ raw, level: 5 }), pixels);
				expect(await run(reader.inflate({ raw }), data)).toEqual(pixels);
			}
		}
	});
});

describe("#platform/zlib", () => {
	test("resolves the node variant in the threads pool", () => {
		expect(platform.variant).toBe("node");
	});

	test("resolves the bun variant under Bun, answering every case the same", async () => {
		let probe = fileURLToPath(new URL("./zlib.probe.ts", import.meta.url));
		let { stdout } = await execFileAsync("bun", [probe], { maxBuffer: 1 << 24 });
		let report = JSON.parse(stdout) as {
			variant: string;
			outcomes: (ZlibComparison & { name: string })[];
		};

		expect(report.variant).toBe("bun");
		expect(report.outcomes.map((outcome) => outcome.name)).toEqual(
			ZLIB_CASES.map((check) => check.name),
		);
		for (let outcome of report.outcomes) {
			expect(outcome.actual, outcome.name).toEqual(outcome.expected);
		}
	}, 30_000);
});
