/**
 * Callouts: GitHub alerts (`> [!TIP]`) edited in place, with a picker for their kind, and the
 * slash commands that wrap blocks in one. They save as plain alert syntax, so every Markdown
 * renderer that knows alerts shows them.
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

/** A callout's kind with the name it is offered under. */
const CALLOUT_KINDS: readonly { kind: Markdown.Alert["kind"]; label: string }[] = [
	{ kind: "note", label: "Note" },
	{ kind: "tip", label: "Tip" },
	{ kind: "important", label: "Important" },
	{ kind: "warning", label: "Warning" },
	{ kind: "caution", label: "Caution" },
];

/**
 * Draws alerts as callouts: an `aside[data-kind]` with a picker for the kind above the
 * editable blocks. Style them by `[data-view=alert][data-kind=tip]`.
 */
export function callouts(): Extension {
	return { views: { alert: calloutView } };
}

/** @returns A slash command per kind, each wrapping the blocks at the caret in a callout */
export function calloutCommands(): SlashCommand[] {
	return CALLOUT_KINDS.map(({ kind, label }) => ({
		label,
		keywords: ["callout", "alert", kind],
		run: (state) =>
			wrapBlocks(state, (children) => [
				{ type: "alert", kind, attributes: {}, children, position: NO_POSITION },
			]),
	}));
}

/** An alert's frame, kept while its text changes and told its new kind. */
function calloutView(node: Markdown.Block, context: NodeViewContext): NodeView {
	let current = node as Markdown.Alert;
	let dom = document.createElement("aside");
	let picker = document.createElement("select");
	picker.setAttribute("aria-label", "Callout kind");
	for (let { kind, label } of CALLOUT_KINDS) picker.add(new Option(label, kind));
	picker.addEventListener("change", () => {
		context.replace({ ...current, kind: picker.value as Markdown.Alert["kind"] });
	});
	let content = document.createElement("div");
	dom.append(picker, content);
	let show = (alert: Markdown.Alert): void => {
		current = alert;
		dom.setAttribute("data-kind", alert.kind);
		picker.value = alert.kind;
	};
	show(current);
	return {
		dom,
		content,
		update(next) {
			if (next.type !== "alert") return false;
			show(next);
			return true;
		},
	};
}
