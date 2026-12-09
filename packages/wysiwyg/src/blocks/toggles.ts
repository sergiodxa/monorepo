/**
 * Toggles: a `<toggle summary="…">` tag whose blocks fold under a summary line, edited in place
 * as a native `<details>`. The open state belongs to the view, so folding one never changes the
 * document or its undo history.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Markdown } from "@sdxc/markdown";

import type { NodeView, NodeViewContext } from "../lib/dom.js";
import type { Extension } from "../lib/extension.js";
import type { SlashCommand } from "../lib/suggest.js";

import { wrapBlocks } from "../lib/format.js";
import { NO_POSITION } from "../lib/tree.js";

/** Registers the `toggle` tag and draws it as a `<details>` with its summary as a field. */
export function toggles(): Extension {
	return { markdown: { tags: { toggle: { content: "blocks" } } }, views: { toggle: toggleView } };
}

/** @returns The slash command that folds the blocks at the caret into a toggle */
export function toggleCommands(): SlashCommand[] {
	return [
		{
			label: "Toggle",
			keywords: ["details", "collapse", "fold"],
			run: (state) =>
				wrapBlocks(state, (children) => [
					{
						type: "tag",
						name: "toggle",
						attributes: { summary: "" },
						children,
						position: NO_POSITION,
					},
				]),
		},
	];
}

/** A toggle as an open `<details>` whose summary is a text field. */
function toggleView(node: Markdown.Block, context: NodeViewContext): NodeView {
	let current = node as Markdown.Tag;
	let dom = document.createElement("details");
	dom.open = true;
	let summary = document.createElement("summary");
	let field = document.createElement("input");
	field.setAttribute("aria-label", "Toggle summary");
	field.placeholder = "Summary";
	field.addEventListener("change", () => {
		context.replace({ ...current, attributes: { ...current.attributes, summary: field.value } });
	});
	summary.append(field);
	let content = document.createElement("div");
	dom.append(summary, content);
	let show = (tag: Markdown.Tag): void => {
		current = tag;
		let value = tag.attributes.summary;
		let text = typeof value === "string" ? value : "";
		if (field.value !== text) field.value = text;
	};
	show(current);
	return {
		dom,
		content,
		update(next) {
			if (next.type !== "tag" || next.name !== "toggle") return false;
			show(next);
			return true;
		},
	};
}
