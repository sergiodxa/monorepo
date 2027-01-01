/**
 * Tells which workspaces have a story that a set of changed files can redraw, by following the
 * imports of each `*.stories.tsx` across packages. Depending on a package is a coarse answer for
 * stories: most apps depend on `@sdxc/ui`, and few draw any one of its components.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
/// <reference types="bun" />
import { existsSync, globSync, readFileSync, realpathSync } from "node:fs";
import { basename, dirname, extname, join, relative } from "node:path";

import type { Workspace } from "@sdxc/ci";

import { isFailure, wrap } from "@sdxc/result";

/** The workspace whose command draws the stories, so its own code reaches every one. */
const STORIES_TOOL = "packages/stories";

/** What a story file is named. */
const STORY_SUFFIX = ".stories.tsx";

/** Files that are only ever run by a test or a benchmark, or read by a person. */
const UNDRAWN = /\.(?:test|cases)\.tsx?$|\/bench\/|^[^/]+\/[^/]+\/[^/]+\.md$/;

/** The extensions whose imports are followed; any other file is the end of its branch. */
const SCRIPTS = new Set([".ts", ".tsx", ".js", ".jsx", ".mts", ".mjs"]);

/** A `@import` of a stylesheet, as CSS writes it. */
const CSS_IMPORT = /@import\s+(?:url\(\s*)?["']([^"']+)["']/g;

/** A call to `import.meta.glob` up to the end of its patterns: one text, or a list of them. */
const GLOB_CALL = /\bimport\.meta\.glob(?:<[^(]*>)?\(\s*("[^"\n]*"|'[^'\n]*'|\[[^\]]*\])?/g;

/** A file a module names beside itself. */
const FILE_URL = /\bnew URL\(\s*["'](\.[^"'\n]+)["']\s*,\s*import\.meta\.url/g;

/** What a file leads to: other files, and the specifiers of this repository nothing answers. */
interface Links {
	files: string[];
	unknown: string[];
}

/** The workspaces whose stories have to be compared, with why each one is kept. */
export type StoryReasons = Map<string, string>;

/** Follows imports from file to file, reading each file once however many stories reach it. */
class ImportGraph {
	#root: string;
	#links = new Map<string, Links>();
	#scripts = {
		ts: new Bun.Transpiler({ loader: "ts" }),
		tsx: new Bun.Transpiler({ loader: "tsx" }),
	};

	/** @param root - Absolute path of the repository. */
	constructor(root: string) {
		this.#root = realpathSync(root);
	}

	/** Every file `entries` lead to, themselves included, relative to the root. */
	reach(entries: readonly string[]): Links {
		let files = new Set(entries);
		let unknown: string[] = [];
		for (let file of files) {
			let links = this.#read(file);
			for (let next of links.files) files.add(next);
			unknown.push(...links.unknown.map((specifier) => `${specifier} in ${file}`));
		}
		return { files: [...files], unknown };
	}

	#read(file: string): Links {
		let known = this.#links.get(file);
		if (known !== undefined) return known;
		let links = this.#scan(file);
		this.#links.set(file, links);
		return links;
	}

	#scan(file: string): Links {
		let extension = extname(file);
		let links: Links = { files: [], unknown: [] };
		if (extension !== ".css" && !SCRIPTS.has(extension)) return links;
		let text = readFileSync(join(this.#root, file), "utf8").replace(/^#!.*/, "");
		let folder = join(this.#root, dirname(file));
		for (let specifier of this.#specifiers(text, extension)) {
			let found = this.#resolve(specifier, folder);
			if (found === null) links.unknown.push(specifier);
			else links.files.push(...found);
		}
		if (extension === ".css") return links;
		for (let [call, patterns] of text.matchAll(GLOB_CALL)) {
			let found = patterns === undefined ? null : this.#expand(patterns, folder);
			if (found === null) links.unknown.push(`import.meta.glob(${patterns ?? call})`);
			else links.files.push(...found);
		}
		return links;
	}

	#specifiers(text: string, extension: string): string[] {
		if (extension === ".css") return [...text.matchAll(CSS_IMPORT)].map((match) => match[1] ?? "");
		let script =
			extension === ".tsx" || extension === ".jsx" ? this.#scripts.tsx : this.#scripts.ts;
		return [
			...script.scanImports(text).map((found) => found.path),
			...[...text.matchAll(FILE_URL)].map((match) => match[1] ?? ""),
		];
	}

	/**
	 * The files of this repository a specifier names, none for an installed package, or `null` for
	 * one that should name a file here and does not.
	 */
	#resolve(specifier: string, folder: string): string[] | null {
		let path = specifier.replace(/\?.*$/, "");
		if (path.startsWith("#")) return this.#variants(path, folder);
		let found = wrap(() => realpathSync(Bun.resolveSync(path, folder)));
		if (isFailure(found)) return /^(?:\.|~\/|@sdxc\/)/.test(path) ? null : [];
		return this.#own([found.data]);
	}

	/**
	 * Every file a `#name` of the package's `imports` can stand for, since the server that renders a
	 * story and the browser that hydrates it each pick their own.
	 */
	#variants(name: string, folder: string): string[] | null {
		let at = folder;
		while (!existsSync(join(at, "package.json"))) at = dirname(at);
		let { imports = {} } = JSON.parse(readFileSync(join(at, "package.json"), "utf8"));
		let paths = leaves(imports[name]).map((path) => join(at, path));
		return paths.length > 0 && paths.every((path) => existsSync(path)) ? this.#own(paths) : null;
	}

	/**
	 * The files relative patterns match; `null` for a pattern written any other way, and for one
	 * that matches nothing, which names files a build writes and a fresh checkout lacks.
	 */
	#expand(patterns: string, folder: string): string[] | null {
		let named = [...patterns.matchAll(/(["'])(.*?)\1/g)].map((match) => match[2] ?? "");
		let wanted = named.filter((pattern) => !pattern.startsWith("!"));
		if (wanted.length === 0 || !wanted.every((pattern) => /^\.\.?\//.test(pattern))) return null;
		let found = wanted.map((pattern) =>
			globSync(pattern, { cwd: folder, exclude: (path) => path === "node_modules" }),
		);
		if (found.some((paths) => paths.length === 0)) return null;
		return this.#own(found.flat().map((path) => join(folder, path)));
	}

	/** Absolute paths as paths from the root, without what a package manager installed. */
	#own(paths: readonly string[]): string[] {
		return paths
			.map((path) => relative(this.#root, path))
			.filter((path) => !path.startsWith("..") && !path.split("/").includes("node_modules"));
	}
}

/** Every text inside a value of a manifest's `imports`, whatever conditions it nests. */
function leaves(value: unknown): string[] {
	if (typeof value === "string") return [value];
	if (typeof value !== "object" || value === null) return [];
	return Object.values(value).flatMap(leaves);
}

/**
 * Why a change to `file` can redraw a story of `workspace`, whose stories lead to `reached`, or
 * `null` when it cannot. What a story may read without importing it counts as well: the app's own
 * assets and data, and the settings that decide how a workspace's imports resolve.
 */
function reasonOf(file: string, workspace: string, reached: ReadonlySet<string>): string | null {
	if (UNDRAWN.test(file)) return null;
	if (reached.has(file)) return `a story loads ${file}`;
	let isOwn = file.startsWith(`${workspace}/`);
	if (isOwn && (file.endsWith(STORY_SUFFIX) || !SCRIPTS.has(extname(file)))) return file;
	if (!["package.json", "tsconfig.json"].includes(basename(file))) return null;
	let prefix = `${dirname(file)}/`;
	return [...reached].some((path) => path.startsWith(prefix)) ? file : null;
}

/**
 * The workspaces among `workspaces` with a story that a change to `files` can redraw. One whose
 * imports cannot all be followed is kept, so a story is never left out for want of an answer.
 *
 * @param root - Absolute path of the repository
 */
export async function storiesReachedBy(
	root: string,
	files: readonly string[],
	workspaces: readonly Pick<Workspace, "path" | "files">[],
): Promise<StoryReasons> {
	let graph = new ImportGraph(root);
	let reasons: StoryReasons = new Map();
	let tool = globSync(`${STORIES_TOOL}/src/**/*.{ts,tsx}`, { cwd: root });
	let drawing = tool.filter((file) => !UNDRAWN.test(file));
	for (let workspace of workspaces) {
		let own = (await workspace.files()).filter(
			(file) => file.endsWith(STORY_SUFFIX) || file === `${workspace.path}/.config/stories.tsx`,
		);
		let entries = [...own, ...drawing].filter((file) => existsSync(join(root, file)));
		let { files: reached, unknown } = graph.reach(entries);
		let set = new Set(reached);
		let reason =
			files.map((file) => reasonOf(file, workspace.path, set)).find((found) => found !== null) ??
			(unknown[0] === undefined ? undefined : `cannot follow ${unknown[0]}`);
		if (reason !== undefined) reasons.set(workspace.path, reason);
	}
	return reasons;
}
