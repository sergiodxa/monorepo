/**
 * The share of a `bun.lock` that a set of workspaces installs: their entries, every package they
 * resolve to through Bun's nested keys, the root workspace's tooling and the lockfile-wide
 * settings. A cache key hashes that share, so a dependency bump elsewhere keeps the entry cached.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success, wrap } from "@sdxc/result";

/** The lockfile Bun writes at the project root, the one a cache key slices. */
export const BUN_LOCKFILE = "bun.lock";

/** The dependency maps a workspace or package entry declares. */
interface Dependencies {
	dependencies?: Record<string, string>;
	devDependencies?: Record<string, string>;
	optionalDependencies?: Record<string, string>;
	peerDependencies?: Record<string, string>;
}

/** A workspace as `bun.lock` records it, keyed by its path (`""` for the root). */
interface WorkspaceEntry extends Dependencies {
	name?: string;
}

/** The parts of a parsed `bun.lock` a slice reads; every other top-level field is a setting. */
export interface BunLockfile {
	workspaces?: Record<string, WorkspaceEntry>;
	packages?: Record<string, unknown[]>;
	[setting: string]: unknown;
}

/**
 * `bun.lock` parsed. Bun writes it as JSON with trailing commas, which are dropped before
 * parsing; anything else that is not JSON is a failure.
 */
export function parseBunLockfile(text: string): Result<BunLockfile, Error> {
	let parsed = wrap((): unknown => JSON.parse(withoutTrailingCommas(text)));
	if (isFailure(parsed)) return failure(new Error(`${BUN_LOCKFILE} is not valid JSON`));
	if (typeof parsed.data !== "object" || parsed.data === null || Array.isArray(parsed.data)) {
		return failure(new Error(`${BUN_LOCKFILE} holds no object`));
	}
	return success(parsed.data as BunLockfile);
}

/** `text` with every comma that directly precedes a closing `}` or `]` removed, strings kept. */
function withoutTrailingCommas(text: string): string {
	let kept: string[] = [];
	let start = 0;
	let inString = false;
	for (let index = 0; index < text.length; index++) {
		let char = text[index];
		if (inString) {
			if (char === "\\") index++;
			else if (char === '"') inString = false;
			continue;
		}
		if (char === '"') inString = true;
		if (char !== ",") continue;
		let next = index + 1;
		while (next < text.length && /\s/.test(text[next] ?? "")) next++;
		if (text[next] === "}" || text[next] === "]") {
			kept.push(text.slice(start, index));
			start = index + 1;
		}
	}
	kept.push(text.slice(start));
	return kept.join("");
}

/**
 * The package names a nested `packages` key walks through: `"@scope/site/@cloudflare/vite-plugin"`
 * is `["@scope/site", "@cloudflare/vite-plugin"]`, since a scoped name spans two segments.
 */
function keyChain(key: string): string[] {
	if (key === "") return [];
	let names: string[] = [];
	let segments = key.split("/");
	for (let index = 0; index < segments.length; index++) {
		let segment = segments[index] ?? "";
		if (segment.startsWith("@")) {
			names.push(`${segment}/${segments[index + 1] ?? ""}`);
			index++;
		} else names.push(segment);
	}
	return names;
}

/**
 * The `packages` key `name` resolves to when the package at `from` asks for it: the nearest
 * nested copy, as Node walks up `node_modules`, or `null` when nothing installs it.
 */
function resolveKey(
	packages: Readonly<Record<string, unknown[]>>,
	from: string,
	name: string,
): string | null {
	let chain = keyChain(from);
	for (let depth = chain.length; depth >= 0; depth--) {
		let key = [...chain.slice(0, depth), name].join("/");
		if (Object.hasOwn(packages, key)) return key;
	}
	return null;
}

/** Every dependency an entry declares, by name and requested range. */
function declared(entry: Dependencies | undefined): [string, string][] {
	if (entry === undefined) return [];
	return [
		entry.dependencies,
		entry.devDependencies,
		entry.optionalDependencies,
		entry.peerDependencies,
	].flatMap((map) => Object.entries(map ?? {}));
}

/** The workspace path a `packages` entry links to, or `null` for a registry or other package. */
function linkedWorkspace(entry: readonly unknown[] | undefined): string | null {
	let ident = entry?.[0];
	if (typeof ident !== "string") return null;
	return /@workspace:(.*)$/.exec(ident)?.[1] ?? null;
}

/** The dependency maps in a registry entry's metadata, the third item of its tuple. */
function packageDependencies(entry: readonly unknown[] | undefined): Dependencies | undefined {
	let info = entry?.[2];
	return typeof info === "object" && info !== null ? (info as Dependencies) : undefined;
}

/**
 * The share of `lockfile` that `workspaces` (paths, as the `workspaces` field keys them) install,
 * as canonical JSON: the same share always prints the same text. It holds those workspaces and
 * every workspace they link to, each package any of them resolves to with that package's own
 * dependencies, the root workspace's packages (the tooling every workspace runs under, without
 * the workspaces it links to), and every top-level setting such as overrides and patches.
 *
 * @example lockfileSlice(parsed, ["packages/jwt"])
 */
export function lockfileSlice(lockfile: BunLockfile, workspaces: readonly string[]): string {
	let { workspaces: entries = {}, packages = {}, ...settings } = lockfile;
	let keptWorkspaces = new Set<string>();
	let keptPackages = new Set<string>();
	let pending: { from: string; names: string[] }[] = [];

	let addWorkspace = (path: string) => {
		if (keptWorkspaces.has(path)) return;
		keptWorkspaces.add(path);
		let entry = entries[path];
		let names = declared(entry)
			.filter(([, range]) => path !== "" || !range.startsWith("workspace:"))
			.map(([name]) => name);
		pending.push({ from: path === "" ? "" : (entry?.name ?? path), names });
	};

	addWorkspace("");
	for (let path of workspaces) addWorkspace(path);

	while (pending.length > 0) {
		let { from, names } = pending.pop() ?? { from: "", names: [] };
		for (let name of names) {
			let key = resolveKey(packages, from, name);
			if (key === null || keptPackages.has(key)) continue;
			keptPackages.add(key);
			let workspace = linkedWorkspace(packages[key]);
			if (workspace !== null) {
				addWorkspace(workspace);
				continue;
			}
			let dependencies = declared(packageDependencies(packages[key])).map(
				([dependency]) => dependency,
			);
			pending.push({ from: key, names: dependencies });
		}
	}

	return JSON.stringify({
		settings: Object.fromEntries(Object.entries(settings).sort(([a], [b]) => a.localeCompare(b))),
		workspaces: [...keptWorkspaces].sort().map((path) => [path, entries[path] ?? null]),
		packages: [...keptPackages].sort().map((key) => [key, packages[key]]),
	});
}
