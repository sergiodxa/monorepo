/**
 * Freezes the working tree's engine as a new archived version: builds its worker into one
 * immutable bundle under `public/engines/<version>/` and appends it to `config/engines.json`, so
 * every later deploy keeps serving it to the saves that name it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";
import { build } from "vite";

import type { ArchivedEngine } from "./catalog";
import type { EngineIdentity } from "./fingerprint";

import { compareWithArchive, currentIdentity } from "./fingerprint";

/** Where a freeze reads the engine's source and writes the archive. */
export interface FreezeOptions {
	/** The app's root, holding the worker's source and its tsconfig. */
	source: string;
	/** The root holding `config/engines.json` and `public/`; the app's own root in a real freeze. */
	archive: string;
	/** The working tree's identity, from `currentIdentity()`. */
	identity: EngineIdentity;
	/** The day the version is named after. */
	today: Date;
}

/** The worker entry every engine bundle is built from. */
const WORKER_ENTRY = "app/services/simulation/worker.ts";

/** The archive listing every frozen engine. */
const MANIFEST = "config/engines.json";

/** The archive's engines, read from disk so a freeze always sees the latest listing. */
export async function readArchive(root: string): Promise<ArchivedEngine[]> {
	let text = await readFile(join(root, MANIFEST), "utf8");
	return (JSON.parse(text) as { engines: ArchivedEngine[] }).engines;
}

/**
 * The next free version for `today`: `YYYY.M.D`, then `YYYY.M.D.2` and on for later freezes
 * the same UTC day.
 */
export function nextVersion(archive: ReadonlyArray<ArchivedEngine>, today: Date): string {
	let day = `${today.getUTCFullYear()}.${today.getUTCMonth() + 1}.${today.getUTCDate()}`;
	let taken = new Set(archive.map((engine) => engine.version));
	if (!taken.has(day)) return day;
	let count = 2;
	while (taken.has(`${day}.${count}`)) count += 1;
	return `${day}.${count}`;
}

/**
 * Builds and lists a new engine. Refuses when the newest archived engine already matches the
 * working tree, and never overwrites a bundle, since saves already played on it.
 */
export async function freezeEngine(options: FreezeOptions): Promise<Result<ArchivedEngine, Error>> {
	let archive = await readArchive(options.archive);
	let comparison = compareWithArchive(archive, options.identity);
	if (comparison.status === "current") {
		let version = comparison.newest?.version ?? "";
		return failure(new Error(`The working tree's engine is already archived as ${version}`));
	}
	let version = nextVersion(archive, options.today);
	let directory = join(options.archive, "public", "engines", version);
	if (existsSync(directory)) {
		return failure(new Error(`public/engines/${version} exists; an archived engine never changes`));
	}
	await mkdir(directory, { recursive: true });
	await build({
		configFile: false,
		root: options.source,
		logLevel: "warn",
		resolve: { tsconfigPaths: true },
		define: { "import.meta.env.CIVITAS_ENGINE": JSON.stringify(version) },
		build: {
			outDir: directory,
			emptyOutDir: false,
			copyPublicDir: false,
			minify: true,
			lib: {
				entry: join(options.source, WORKER_ENTRY),
				formats: ["es"],
				fileName: () => "worker.js",
			},
			rolldownOptions: { output: { codeSplitting: false } },
		},
	});
	let engine: ArchivedEngine = {
		version,
		protocol: options.identity.protocol,
		fingerprint: options.identity.fingerprint,
		features: options.identity.features,
		worker: `/engines/${version}/worker.js`,
		frozen: options.today.toISOString().slice(0, 10),
	};
	let listing = { engines: [...archive, engine] };
	await writeFile(join(options.archive, MANIFEST), `${JSON.stringify(listing, null, "\t")}\n`);
	return success(engine);
}

/**
 * Whether the working tree may ship. New games run on the newest archived engine, so once one is
 * archived an engine that differs from it is refused until frozen, or its changes would never
 * reach a game. Before the first freeze it ships with a note that saves are not kept.
 */
export async function checkRelease(root: string): Promise<Result<string, Error>> {
	let archive = await readArchive(root);
	if (archive.length === 0) {
		return success("No engine is archived yet, so saves are not kept across this release.");
	}
	let comparison = compareWithArchive(archive, await currentIdentity());
	let version = comparison.newest?.version ?? "";
	if (comparison.status === "current") return success(`New games run on engine ${version}.`);
	let changes = comparison.changes.join("; ");
	return failure(
		new Error(
			`The engine differs from the archived ${version} (${changes}); run \`sdxc run engine freeze\` and commit it first`,
		),
	);
}
