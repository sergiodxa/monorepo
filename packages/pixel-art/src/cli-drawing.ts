/**
 * Finds the drawing a file holds: the JSON of a bitmap or a sprite, or what a module exports. A
 * module may load a copy of this package other than the one the command line runs on, so a drawing is
 * known by what it can do and only its own methods are used on it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { readFile } from "node:fs/promises";
import { extname, resolve } from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";

import type { AnyCommandContext, ExitError, UsageError } from "@sdxc/cli";
import type { Result } from "@sdxc/result";

import { exit, usage } from "@sdxc/cli";
import { isFailure, success, wrap } from "@sdxc/result";

import type { Font } from "./font.js";
import type { Sheet } from "./sheet.js";

import { Bitmap } from "./bitmap.js";
import { Sprite } from "./sprite.js";
import { isRecord } from "./stored.js";

/** What `render` can draw, with the word its messages use. */
export type Drawing =
	| { kind: "bitmap"; value: Bitmap }
	| { kind: "sprite"; value: Sprite }
	| { kind: "sheet"; value: Sheet }
	| { kind: "font"; value: Font };

/** Files that are run to read what they export. Any other is read as JSON. */
const MODULES = new Set([".ts", ".mts", ".cts", ".tsx", ".js", ".mjs", ".cjs", ".jsx"]);

/** The methods that tell each kind apart, the first that matches being the one. */
const METHODS = {
	sprite: ["frameAt", "recolor"],
	font: ["write", "measure"],
	sheet: ["region", "toImage"],
	bitmap: ["recolor", "toImage"],
} as const;

/** What Node answers for code that Bun runs, such as an import by a `paths` alias. */
const BUN_ONLY = new Set([
	"ERR_MODULE_NOT_FOUND",
	"ERR_UNKNOWN_FILE_EXTENSION",
	"ERR_UNSUPPORTED_DIR_IMPORT",
	"ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX",
]);

/** A value as a drawing, or `null` for anything else. */
function drawingOf(value: unknown): Drawing | null {
	if (typeof value !== "object" || value === null) return null;
	let methods = value as Record<string, unknown>;
	for (let [kind, names] of Object.entries(METHODS))
		if (names.every((name) => typeof methods[name] === "function"))
			return { kind, value } as Drawing;
	return null;
}

/** A mistake in a module, with its place when the runtime gives one, as Bun does. */
interface Mistake extends Error {
	position?: { line?: number } | null;
}

/** Why a module did not load: a line for each mistake. */
function reasonOf(error: Error & { errors?: Mistake[] }): string {
	let mistakes: Mistake[] = error.errors?.length ? error.errors : [error];
	return mistakes
		.map(({ message, position }) =>
			position?.line ? `line ${position.line}, ${message}` : message,
		)
		.join("\n");
}

/** Whether an export is a function that makes a drawing without being told anything. */
function isMaker(value: unknown): value is () => unknown {
	return typeof value === "function" && value.length === 0;
}

/** A failure that names the file it is about. */
function flaw(name: string, message: string): Result<never, ExitError> {
	return exit(2, `${name}: ${message}`);
}

/**
 * One of several drawings: the one asked for, `default`, or the only one.
 *
 * @param isDrawing - Whether an item can be picked when none is asked for
 */
function pick<Item>(
	file: string,
	items: Readonly<Record<string, Item>>,
	asked: string | undefined,
	isDrawing: (item: Item) => boolean,
): Result<Item, ExitError> {
	let names = Object.keys(items).filter((name) => isDrawing(items[name] as Item));
	let has = names.length === 0 ? "it has no drawing" : `it has ${names.join(", ")}`;
	if (asked !== undefined) {
		if (Object.hasOwn(items, asked)) return success(items[asked] as Item);
		return flaw(file, `there is no ${asked}; ${has}`);
	}
	if (Object.hasOwn(items, "default")) return success(items.default as Item);
	if (names.length === 1) return success(items[names[0] as string] as Item);
	return flaw(file, names.length === 0 ? has : `${has}; choose one with --export`);
}

/** Runs a module and takes a drawing from its exports, or from what an exported function answers. */
async function fromModule(
	path: string,
	file: string,
	asked: string | undefined,
): Promise<Result<Drawing, ExitError>> {
	let loaded = await wrap(
		async () => (await import(pathToFileURL(path).href)) as Record<string, unknown>,
	);
	if (isFailure(loaded)) {
		let { code } = loaded.error as NodeJS.ErrnoException;
		let isNode = process.versions.bun === undefined;
		let hint =
			isNode && BUN_ONLY.has(code ?? "")
				? "\nBun runs import aliases and TypeScript that Node cannot, and sdxc pkg uses it once installed."
				: "";
		return flaw(file, `${reasonOf(loaded.error)}${hint}`);
	}
	let found = pick(file, loaded.data, asked, (item) => drawingOf(item) !== null || isMaker(item));
	if (isFailure(found)) return found;
	let made = await wrap(async () => (isMaker(found.data) ? await found.data() : found.data));
	if (isFailure(made)) return flaw(file, made.error.message);
	let drawing = drawingOf(made.data);
	if (drawing !== null) return success(drawing);
	return flaw(
		file,
		`${asked ?? "the default export"} is not a Bitmap, a Sprite, a Sheet or a Font; put an Autotile in a Sheet`,
	);
}

/** Reads the JSON of a drawing, or of a collection of them. */
function fromJSON(
	text: string,
	file: string,
	asked: string | undefined,
): Result<Drawing, ExitError> {
	let parsed: unknown;
	try {
		parsed = JSON.parse(text);
	} catch (error) {
		return flaw(file, `it is not JSON: ${(error as Error).message}`);
	}
	if (isRecord(parsed) && (asked !== undefined || !Object.hasOwn(parsed, "version"))) {
		let found = pick(file, parsed, asked, isRecord);
		if (isFailure(found)) return found;
		parsed = found.data;
	}
	if (isRecord(parsed) && Object.hasOwn(parsed, "frames")) {
		let sprite = Sprite.fromJSON(parsed);
		if (isFailure(sprite)) return flaw(file, sprite.error.message);
		return success({ kind: "sprite", value: sprite.data });
	}
	let bitmap = Bitmap.fromJSON(parsed);
	if (isFailure(bitmap)) return flaw(file, bitmap.error.message);
	return success({ kind: "bitmap", value: bitmap.data });
}

/**
 * The drawing of a file, or of the JSON in stdin for `-`.
 *
 * @param ctx - The running command, for its directory and stdin
 * @param file - The path as typed
 * @param asked - The name of the export, or of the drawing in a collection
 */
export async function readDrawing(
	ctx: Pick<AnyCommandContext, "cwd" | "stdin">,
	file: string,
	asked: string | undefined,
): Promise<Result<Drawing, ExitError | UsageError>> {
	if (file === "-") {
		if (ctx.stdin.isTTY) return usage("Pass a file to draw, or pipe JSON to stdin");
		return fromJSON(await ctx.stdin.text(), "<stdin>", asked);
	}
	let path = resolve(ctx.cwd, file);
	let read = await wrap(() => readFile(path, "utf8"));
	if (isFailure(read)) return exit(2, `Cannot read ${file}: ${read.error.message}`);
	if (MODULES.has(extname(path).toLowerCase())) return await fromModule(path, file, asked);
	return fromJSON(read.data, file, asked);
}
