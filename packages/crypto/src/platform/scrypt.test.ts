/**
 * Runs the RFC 7914 vectors against both scrypt variants on Node, checks the threads pool
 * resolves the `node` variant, and runs the vectors under Bun in a child process, which must
 * resolve the same file and derive the same bytes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { execFile, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { isFailure, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import platform from "#platform/scrypt";

import { Hex } from "../encoding.js";
import { toBytes } from "../lib/bytes.js";

import { SCRYPT_VECTORS } from "./scrypt.cases.js";
import node from "./scrypt.node.js";
import web from "./scrypt.web.js";

const execFileAsync = promisify(execFile);

/** Whether a `bun` executable is on PATH, so the Bun half of the tests can run. */
const BUN_AVAILABLE = spawnSync("bun", ["--version"], { encoding: "utf8" }).status === 0;

describe.each([node, web])("the $variant variant", (variant) => {
	test.each(SCRYPT_VECTORS)("derives $name", async (vector) => {
		let derived = await variant.scrypt(
			toBytes(vector.secret),
			toBytes(vector.salt),
			vector.length,
			vector.cost,
		);
		expect(Hex.encode(unwrap(derived))).toBe(vector.expected);
	});

	test("refuses a cost that is not a power of two", async () => {
		let cost = { N: 1000, r: 8, p: 1, maxmem: 32 * 1024 * 1024 };
		let derived = await variant.scrypt(toBytes("a"), toBytes("b"), 32, cost);
		expect(isFailure(derived)).toBe(true);
	});
});

describe("#platform/scrypt", () => {
	test("resolves the node variant in the threads pool", () => {
		expect(platform.variant).toBe("node");
	});

	test.skipIf(!BUN_AVAILABLE)(
		"resolves the node variant under Bun, deriving every vector",
		async () => {
			let probe = fileURLToPath(new URL("./scrypt.probe.ts", import.meta.url));
			let { stdout } = await execFileAsync("bun", [probe]);
			let report = JSON.parse(stdout) as { variant: string; derived: string[] };
			expect(report.variant).toBe("node");
			expect(report.derived).toEqual(SCRYPT_VECTORS.map((vector) => vector.expected));
		},
		30_000,
	);
});
