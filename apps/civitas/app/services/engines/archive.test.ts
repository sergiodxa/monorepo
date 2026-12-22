/**
 * Tests for freezing an engine and telling whether one is needed: the fingerprint, the comparison
 * with the archive, version names, and a real frozen bundle that reports its version, refuses to
 * be frozen twice and is never overwritten.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { existsSync } from "node:fs";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import { isFailure } from "@sdxc/result";
import { afterAll, beforeAll, describe, expect, test } from "vitest";

import type { ReadyMessage } from "~/app/services/simulation/handshake";

import { PROTOCOL_VERSION } from "~/app/services/simulation/protocol";

import type { ArchivedEngine } from "./catalog";
import type { EngineIdentity } from "./fingerprint";

import { checkRelease, freezeEngine, nextVersion, readArchive } from "./archive";
import { canonicalJson, compareWithArchive, currentIdentity } from "./fingerprint";

/** The app's root, where the worker's source lives. */
const SOURCE = join(import.meta.dirname, "../../..");

/** An identity standing in for the working tree's, so freezing needs no canonical runs. */
const IDENTITY: EngineIdentity = { protocol: 1, fingerprint: "f1", features: ["diagnostics"] };

/** An archived engine with `identity`. */
function archived(version: string, identity: EngineIdentity): ArchivedEngine {
	return {
		version,
		...identity,
		worker: `/engines/${version}/worker.js`,
		frozen: "2026-12-01",
	};
}

describe("the engine's identity", () => {
	test("is the same on every run of the same working tree", async () => {
		let [first, second] = await Promise.all([currentIdentity(), currentIdentity()]);

		expect(first).toEqual(second);
		expect(first.fingerprint).toMatch(/^[0-9a-f]{64}$/);
		expect(first.features).toEqual([...first.features].sort());
	});

	test("serializes states with sorted keys at every depth", () => {
		expect(canonicalJson({ b: 1, a: { d: [{ z: 1, y: 2 }], c: null } })).toBe(
			'{"a":{"c":null,"d":[{"y":2,"z":1}]},"b":1}',
		);
	});

	test("compares with the newest archived engine", () => {
		let older = archived("2026.12.1", { ...IDENTITY, fingerprint: "f0" });

		expect(compareWithArchive([], IDENTITY).status).toBe("unarchived");
		expect(compareWithArchive([older, archived("2026.12.2", IDENTITY)], IDENTITY).status).toBe(
			"current",
		);
		expect(compareWithArchive([older], { ...IDENTITY, protocol: 2 })).toEqual({
			status: "changed",
			newest: older,
			changes: ["its results changed", "its protocol went from 1 to 2"],
		});
		expect(
			compareWithArchive([archived("x", IDENTITY)], { ...IDENTITY, features: [] }).changes,
		).toEqual(["its features went from [diagnostics] to []"]);
	});
});

describe("nextVersion", () => {
	test("names a version after the UTC day, numbering later freezes the same day", () => {
		let today = new Date("2026-12-20T23:30:00Z");

		expect(nextVersion([], today)).toBe("2026.12.20");
		expect(nextVersion([archived("2026.12.20", IDENTITY)], today)).toBe("2026.12.20.2");
		expect(
			nextVersion([archived("2026.12.20", IDENTITY), archived("2026.12.20.2", IDENTITY)], today),
		).toBe("2026.12.20.3");
	});
});

describe("freezeEngine", () => {
	let root = "";
	let today = new Date("2026-12-20T12:00:00Z");

	beforeAll(async () => {
		root = await mkdtemp(join(tmpdir(), "civitas-engines-"));
		await mkdir(join(root, "config"));
		await writeFile(join(root, "config/engines.json"), '{ "engines": [] }\n');
	});

	afterAll(async () => {
		await rm(root, { recursive: true, force: true });
	});

	test("builds one bundle at the version's path and lists it", async () => {
		let frozen = await freezeEngine({ source: SOURCE, archive: root, identity: IDENTITY, today });
		if (isFailure(frozen)) return expect.fail(frozen.error.message);

		expect(frozen.data).toEqual({ ...archived("2026.12.20", IDENTITY), frozen: "2026-12-20" });
		expect(await readArchive(root)).toEqual([frozen.data]);
		expect(existsSync(join(root, "public/engines/2026.12.20/worker.js"))).toBe(true);
		expect(await readFile(join(root, "config/engines.json"), "utf8")).toMatch(/^\{\n\t"engines"/);
	});

	test("the bundle answers hello with the version it was frozen as", async () => {
		let posted: unknown[] = [];
		let scope = {
			postMessage: (message: unknown) => posted.push(message),
			onmessage: null as ((event: { data: unknown }) => void) | null,
		};
		let global = globalThis as { self?: unknown };
		let previous = global.self;
		global.self = scope;
		try {
			await import(pathToFileURL(join(root, "public/engines/2026.12.20/worker.js")).href);
		} finally {
			global.self = previous;
		}
		scope.onmessage?.({ data: { type: "hello" } });

		expect(posted).toEqual([
			{
				type: "ready",
				engine: "2026.12.20",
				protocol: PROTOCOL_VERSION,
				features: ["diagnostics", "history", "flood-risk", "save-bytes", "land-value"],
			},
		] satisfies ReadyMessage[]);
	});

	test("refuses to freeze a working tree the newest engine already matches", async () => {
		let again = await freezeEngine({ source: SOURCE, archive: root, identity: IDENTITY, today });

		expect(isFailure(again) && again.error.message).toBe(
			"The working tree's engine is already archived as 2026.12.20",
		);
	});

	test("never writes over a bundle that exists", async () => {
		await mkdir(join(root, "public/engines/2026.12.20.2"), { recursive: true });
		let changed = { ...IDENTITY, fingerprint: "f2" };

		let refused = await freezeEngine({ source: SOURCE, archive: root, identity: changed, today });

		expect(isFailure(refused) && refused.error.message).toMatch(/never changes/);
		expect(await readArchive(root)).toHaveLength(1);
	});
});

describe("checkRelease", () => {
	let root = "";

	beforeAll(async () => {
		root = await mkdtemp(join(tmpdir(), "civitas-release-"));
		await mkdir(join(root, "config"));
	});

	afterAll(async () => {
		await rm(root, { recursive: true, force: true });
	});

	/** Lists `engines` as the archive at `root`. */
	async function list(engines: ArchivedEngine[]) {
		await writeFile(join(root, "config/engines.json"), JSON.stringify({ engines }));
	}

	test("ships before any engine is archived, noting saves are not kept", async () => {
		await list([]);

		let release = await checkRelease(root);

		expect(isFailure(release) ? release.error.message : release.data).toMatch(/not kept/);
	});

	test("ships a working tree that matches the newest archived engine", async () => {
		await list([archived("2026.12.20", await currentIdentity())]);

		let release = await checkRelease(root);

		expect(isFailure(release) ? release.error.message : release.data).toBe(
			"New games run on engine 2026.12.20.",
		);
	});

	test("refuses a working tree whose engine changed since the newest archived one", async () => {
		await list([archived("2026.12.20", { ...(await currentIdentity()), fingerprint: "old" })]);

		let release = await checkRelease(root);

		expect(isFailure(release) && release.error.message).toMatch(
			/differs from the archived 2026\.12\.20 \(its results changed\); run `sdxc run engine freeze`/,
		);
	});
});
