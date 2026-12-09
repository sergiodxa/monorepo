/**
 * A demo's rich-text field value in tests: the document tree as JSON without positions, built
 * from Markdown so a form test posts what a writer's browser posts, and read back as Markdown.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Markdown } from "@sdxc/markdown";

/** @returns The JSON tree a rich-text field holding `markdown` posts */
export function richText(markdown: string): string {
	let parsed = Markdown.parse(markdown);
	if (parsed.status !== "success") throw parsed.error;
	return JSON.stringify(parsed.data.document, (key, value: unknown) =>
		key === "position" ? undefined : value,
	);
}

/** @returns The JSON tree a rich-text field holds, written as the Markdown a server stores */
export function fieldMarkdown(json: string): string {
	let written = Markdown.stringify(JSON.parse(json) as Markdown.Document);
	if (written.status !== "success") throw written.error;
	return written.data;
}
