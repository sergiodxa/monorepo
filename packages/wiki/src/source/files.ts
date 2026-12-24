/**
 * A wiki source over a folder of Markdown files. A deployed Worker cannot read the repository, so the
 * files are bundled through `import.meta.glob` and their paths say each page's address and language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success, wrap } from "@sdxc/result";

import type { Page, WikiSource } from "../types.js";

import { WikiContentError } from "../errors.js";

import type { PageAddress } from "./parse-page.js";

import { fromPages } from "./from-pages.js";
import { parsePage } from "./parse-page.js";

/** The folder pages live in, whose name marks where addresses begin. */
const CONTENT = "content";

/**
 * Files by path, as `import.meta.glob` returns them with `query: "?raw"` and `import: "default"`: the
 * text of each with `eager: true`, or a function loading it.
 */
export type WikiFiles = Record<string, unknown>;

/** The languages a folder of pages is written in. */
export interface FilesOptions {
	/** The code of the fallback language, which pages outside a language's folder are written in. */
	language: string;
	/** The codes of the others, each a folder of the content folder's root. */
	translations?: readonly string[];
	/** Changes each file's text before it is read as a page, such as `textFiller()` does. */
	fill?: (text: string, language: string) => string;
}

/**
 * Reads pages from bundled Markdown files, all of them on the first question. Addresses begin after the
 * folder named `content`, or else after the folder every file shares. A page to correct fails the whole
 * source, in an error naming every such page, so it is noticed before the wiki is deployed.
 *
 * @param modules - What `import.meta.glob` returned
 * @param options - The wiki's languages; a folder named as any other code is part of the address
 * @example files(MARKDOWN_FILES, { language: "en", translations: ["es"] })
 */
export function files(modules: WikiFiles, options: FilesOptions): WikiSource {
	return fromPages(() => readPages(modules, options), options);
}

/**
 * Reads the pages {@link files} answers with, for a source that joins them with pages the app writes itself.
 *
 * @param modules - What `import.meta.glob` returned
 * @param options - The wiki's languages, and how to fill in each text
 * @returns Every page, or one error with the message of each file that has to be corrected
 */
export async function readPages(
	modules: WikiFiles,
	options: FilesOptions,
): Promise<Result<Page[], WikiContentError>> {
	let languages = new Set([options.language, ...(options.translations ?? [])]);
	let entries = Object.entries(modules);
	let root = rootOf(
		entries.map(([path]) => path),
		languages,
	);
	let results = await Promise.all(
		entries.map(([path, module]) =>
			readFile(
				path,
				module,
				addressOf(path.split("/").slice(root), languages, options.language),
				options.fill,
			),
		),
	);

	let pages: Page[] = [];
	let errors: WikiContentError[] = [];
	for (let result of results) {
		if (isFailure(result)) errors.push(result.error);
		else pages.push(result.data);
	}

	let [first] = errors;
	if (first === undefined) return success(pages);
	if (errors.length === 1) return failure(first);
	return failure(
		new WikiContentError(errors.map((error) => error.message).join("\n"), { cause: errors }),
	);
}

/** Loads a file when it is a loader, and parses its text. */
async function readFile(
	path: string,
	module: unknown,
	address: PageAddress,
	fill: FilesOptions["fill"],
): Promise<Result<Page, WikiContentError>> {
	let text = await wrap(async (): Promise<unknown> =>
		typeof module === "function" ? module() : module,
	);
	if (isFailure(text)) {
		let reason = text.error instanceof Error ? text.error.message : String(text.error);
		return failure(
			new WikiContentError(`The file "${path}" could not be loaded: ${reason}`, {
				cause: text.error,
			}),
		);
	}
	if (typeof text.data !== "string") {
		return failure(
			new WikiContentError(
				`The file "${path}" is not text; pass { query: "?raw", import: "default" } to import.meta.glob`,
			),
		);
	}
	return parsePage(fill?.(text.data, address.language) ?? text.data, address);
}

/**
 * How many leading parts of every path come before the addresses. Without a folder named `content`, the
 * folder all files share is the root, or its parent when the files are all in one language's folder.
 */
function rootOf(paths: string[], languages: ReadonlySet<string>): number {
	let shared = paths[0]?.split("/").slice(0, -1) ?? [];
	for (let path of paths) {
		let parts = path.split("/");
		let different = shared.findIndex((part, index) => part !== parts[index]);
		if (different !== -1) shared = shared.slice(0, different);
	}

	let content = shared.lastIndexOf(CONTENT);
	if (content !== -1) return content + 1;
	return languages.has(shared.at(-1) ?? "") ? shared.length - 1 : shared.length;
}

/** The page a file below the root holds. */
function addressOf(parts: string[], languages: ReadonlySet<string>, fallback: string): PageAddress {
	let [folder = "", ...rest] = parts;
	let translated = rest.length > 0 && languages.has(folder);
	let slug = (translated ? rest : parts).join("/").replace(/\.md$/iu, "").normalize();
	return { slug, language: translated ? folder : fallback };
}
