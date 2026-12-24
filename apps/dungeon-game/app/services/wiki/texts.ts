/**
 * The texts of the wiki, one Markdown file for each page and language under `wiki/content/`, with the numbers
 * and tables they ask for already in place. It bundles them all, so only the pages import it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Language } from "~/app/services/play/language";

import { filled } from "./placeholders";

/** Where the texts are, from this file. */
const FOLDER = "../../../wiki/content/";

/** The text of every file, by its path. */
const FILES = import.meta.glob<string>("../../../wiki/content/**/*.md", {
	query: "?raw",
	import: "default",
	eager: true,
});

/** The file of a page, from the folder of the texts. */
export function fileOf(slug: string, language: Language): string {
	return `${language === "en" ? "" : `${language}/`}${slug}.md`;
}

/** The text of a page with its placeholders filled; one without its file is empty, and a test names it. */
export function textOf(slug: string, language: Language): string {
	return filled(FILES[FOLDER + fileOf(slug, language)] ?? "", language);
}

/** Every file with a text, from the folder of the texts. */
export function writtenFiles(): string[] {
	return Object.keys(FILES).map((path) => path.slice(FOLDER.length));
}

/** The addresses of the pages with a text in a folder, by the files in English. */
export function slugsIn(folder: string): string[] {
	return writtenFiles()
		.filter((file) => file.startsWith(`${folder}/`))
		.map((file) => file.slice(0, -".md".length));
}
