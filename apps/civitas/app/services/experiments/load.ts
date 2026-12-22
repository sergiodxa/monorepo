/**
 * Finds an experiment definition by an example's name or a file's path: a JSON file is read and
 * checked against the definition schema, and a TypeScript or JavaScript module's default export
 * is checked against the rules its types leave open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { readFile } from "node:fs/promises";
import { dirname, extname, resolve } from "node:path";
import { pathToFileURL } from "node:url";

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { ExperimentDefinition } from "./definition";

import { checkDefinition, parseDefinition } from "./definition";
import { isExperimentExample, loadExample } from "./examples";

/** The definition `reference` names, a path resolved against `cwd`. */
export async function loadDefinition(
	reference: string,
	cwd: string,
): Promise<Result<ExperimentDefinition, Error>> {
	if (isExperimentExample(reference)) return checkDefinition(await loadExample(reference));
	let path = resolve(cwd, reference);
	let extension = extname(path);
	if (extension === ".json") {
		let text = await readFile(path, "utf8").catch(() => null);
		if (text === null) return failure(new Error(`No experiment file at ${path}`));
		let json = parseJSON(text);
		if (json === undefined) return failure(new Error(`${path} is not valid JSON`));
		return relativeTo(dirname(path), await parseDefinition(json));
	}
	if ([".ts", ".js", ".mts", ".mjs"].includes(extension)) {
		let module = (await import(pathToFileURL(path).href).catch(() => null)) as {
			default?: ExperimentDefinition;
		} | null;
		if (module?.default === undefined) {
			return failure(new Error(`${path} has no experiment as its default export`));
		}
		return relativeTo(dirname(path), checkDefinition(module.default));
	}
	return failure(
		new Error(`"${reference}" is neither an example nor a .json, .ts or .js experiment file`),
	);
}

/** The definition with its content and scenario files resolved against its own directory. */
function relativeTo(
	directory: string,
	definition: Result<ExperimentDefinition, Error>,
): Result<ExperimentDefinition, Error> {
	if (isFailure(definition)) return definition;
	let { base } = definition.data;
	let scenario = base.scenario?.endsWith(".json")
		? resolve(directory, base.scenario)
		: base.scenario;
	let content = base.content?.map((path) => resolve(directory, path));
	return success({
		...definition.data,
		base: {
			...base,
			...(scenario === undefined ? {} : { scenario }),
			...(content === undefined ? {} : { content }),
		},
	});
}

/** `text` parsed as JSON, or undefined when it is not JSON. */
function parseJSON(text: string): unknown {
	try {
		return JSON.parse(text) as unknown;
	} catch {
		return undefined;
	}
}
