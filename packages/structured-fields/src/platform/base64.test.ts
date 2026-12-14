/**
 * Runs the shared base64 cases against the Node variant, the portable variant and the
 * portable `atob` and `btoa` path, holds the three to the same bytes and the same refusals,
 * checks the threads pool resolves the `node` variant, and runs the cases under Bun.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { execFile, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { describe, expect, test } from "vitest";

import platform from "#platform/base64";

import { BASE64_CASES } from "./base64.cases.js";
import node from "./base64.node.js";
import web, { decodeBinary, encodeBinary } from "./base64.web.js";

const execFileAsync = promisify(execFile);

/** Whether a `bun` executable is on PATH, so the Bun half of the tests can run. */
const BUN_AVAILABLE = spawnSync("bun", ["--version"], { encoding: "utf8" }).status === 0;

/** The portable path runtimes without `Uint8Array` base64 methods take. */
const BINARY = { decode: decodeBinary, encode: encodeBinary };

/**
 * Every Byte Sequence in the vendored httpwg suite whose text the parser hands to a codec:
 * the ones restricted to the base64 alphabet and `=`.
 */
const FIXTURE_TEXTS: string[] = [
	...readFileSync(new URL("../fixtures/httpwg/binary.json", import.meta.url), "utf8").matchAll(
		/:([^:"]*):/g,
	),
].flatMap((match) => (/^[A-Za-z0-9+/=]*$/.test(match[1] ?? "") ? [match[1] ?? ""] : []));

describe.each([
	["the node variant", node],
	["the web variant", web],
	["the atob and btoa path", BINARY],
])("%s", (_name, codec) => {
	test.each(BASE64_CASES)("$name", ({ run }) => {
		let { actual, expected } = run(codec);
		expect(actual).toEqual(expected);
	});

	test("decodes every httpwg Byte Sequence as atob and btoa do", () => {
		for (let text of FIXTURE_TEXTS) expect(codec.decode(text)).toEqual(BINARY.decode(text));
	});
});

describe("#platform/base64", () => {
	test("resolves the node variant in the threads pool", () => {
		expect(platform.variant).toBe("node");
	});

	test.skipIf(!BUN_AVAILABLE)(
		"resolves the web variant under Bun, holding every case",
		async () => {
			let probe = fileURLToPath(new URL("./base64.probe.ts", import.meta.url));
			let { stdout } = await execFileAsync("bun", [probe]);
			let report = JSON.parse(stdout) as { variant: string; observed: unknown[] };
			expect(report.variant).toBe("web");
			expect(report.observed).toEqual(BASE64_CASES.map((entry) => entry.run(web).expected));
		},
		30_000,
	);
});
