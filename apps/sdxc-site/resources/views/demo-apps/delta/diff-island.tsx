/**
 * Client island for a page of diffs: an expand or "Load diff" link redraws `main` in place, with
 * no history entry and the scroll where the reader left it, and on a review page a line's `+` or
 * a drag over line numbers opens the inline comment form under those lines.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EntryComponent, VirtualRoot } from "remix/component";

import { hidden } from "@sdxc/u/layout";
import { DIFF_COMMENT_EVENT } from "@sdxc/ui/app/diff";
import { clientEntry, createMixin, createRoot } from "remix/component";

import type { RichTextFieldProps } from "~/resources/views/demo-apps/rich-text-field";

/** Links that change what a diff shows without moving to another place. */
const IN_PLACE_LINKS = 'a[data-slot="diff-expand"], a[data-delta-load]';

/**
 * Marks the template every inline comment form is cloned from, on a review page. A frame
 * navigation lifts any `<template id>` out of the response as streamed frame content, so the
 * template is found by this attribute and carries no id.
 */
const COMMENT_TEMPLATE_ATTRIBUTE = "data-delta-comment-template";

/**
 * The attribute on the template's empty slot where an opened form mounts its text box,
 * holding the field's props as JSON; a copied island would never hydrate, so each opened
 * form renders a live one.
 */
export const DRAFT_FIELD_ATTRIBUTE = "data-delta-draft-field";

/** The live text box in each open draft row, released when the row goes. */
const DRAFT_ROOTS = new WeakMap<Element, VirtualRoot>();

/** The pointer and key events a link is marked on before the runtime reads it. */
const MARK_ON = ["pointerdown", "keydown", "click", "focusin"] as const;

/** Marks an in-place link so the runtime replaces the entry and leaves the scroll alone. */
function markInPlace(event: Event): void {
	let link = event.target instanceof Element ? event.target.closest(IN_PLACE_LINKS) : null;
	if (link === null) return;
	link.setAttribute("data-rmx-history", "replace");
	link.setAttribute("data-rmx-reset-scroll", "manual");
}

/** Removes a draft row along with the text box rendered into it. */
function removeDraft(row: Element | null): void {
	if (row === null) return;
	DRAFT_ROOTS.get(row)?.dispose();
	DRAFT_ROOTS.delete(row);
	row.remove();
}

/**
 * Renders the rich-text box into a copied form's slot, from the props the slot carries, and
 * focuses it. The editor loads on the first opened form, so a page only reading diffs skips it.
 */
async function mountField(row: HTMLElement): Promise<void> {
	let slot = row.querySelector<HTMLElement>(`[${DRAFT_FIELD_ATTRIBUTE}]`);
	let json = slot?.getAttribute(DRAFT_FIELD_ATTRIBUTE);
	if (!slot || !json) return;
	let props = JSON.parse(json) as RichTextFieldProps;
	let { RichTextField } = await import("~/resources/views/demo-apps/rich-text-field");
	if (!row.isConnected) return;
	let root = createRoot(slot);
	root.render(<RichTextField {...props} />);
	root.flush();
	DRAFT_ROOTS.set(row, root);
	row.querySelector<HTMLElement>("[contenteditable=true]")?.focus();
}

/**
 * Opens the inline comment form under the lines a `DIFF_COMMENT_EVENT` names: a copy of the
 * page's template in a full-width row after the last line, its hidden fields set to the file,
 * the side and the range, and a live text box focused. A second gesture moves the form.
 */
function openCommentForm(event: Event): void {
	let detail = event as Event & { path: string; side: "L" | "R"; start: number; end: number };
	let card = event.target instanceof Element ? event.target.closest("[data-slot=diff-file]") : null;
	let template = document.querySelector(`template[${COMMENT_TEMPLATE_ATTRIBUTE}]`);
	if (card === null || !(template instanceof HTMLTemplateElement)) return;
	let anchor = card.querySelector(`a[data-comment="${detail.side}${detail.end}"]`)?.closest("tr");
	if (anchor === null || anchor === undefined) return;
	removeDraft(document.querySelector("tr[data-delta-draft]"));
	let row = document.createElement("tr");
	row.setAttribute("data-delta-draft", "");
	row.setAttribute("data-thread", "");
	let cell = document.createElement("td");
	cell.colSpan = anchor.children.length;
	let source: Node = template.content.hasChildNodes() ? template.content : template;
	for (let child of source.childNodes) cell.appendChild(child.cloneNode(true));
	row.appendChild(cell);
	anchor.insertAdjacentElement("afterend", row);
	let set = (name: string, value: string) => {
		let input = row.querySelector<HTMLInputElement>(`input[name="${name}"]`);
		if (input) input.value = value;
	};
	set("path", detail.path);
	set("side", detail.side);
	set("start", String(detail.start));
	set("end", String(detail.end));
	let range = detail.start === detail.end ? `${detail.start}` : `${detail.start}–${detail.end}`;
	let heading = row.querySelector("[data-delta-draft-lines]");
	if (heading) heading.textContent = `${detail.side === "L" ? "−" : "+"}${range}`;
	row.querySelector("[data-delta-draft-cancel]")?.addEventListener("click", () => removeDraft(row));
	void mountField(row);
}

/** Listens on the document for as long as the marker is in the page. */
const diffIsland = createMixin<HTMLElement, [comments: boolean]>((handle) => {
	let controller: AbortController | undefined;
	let comments = false;
	handle.addEventListener("insert", () => {
		controller?.abort();
		controller = new AbortController();
		let { signal } = controller;
		for (let type of MARK_ON) {
			window.addEventListener(type, markInPlace, { capture: true, signal });
		}
		document.addEventListener(
			DIFF_COMMENT_EVENT,
			(event) => {
				if (comments) openCommentForm(event);
			},
			{ signal },
		);
	});
	handle.addEventListener("remove", () => {
		controller?.abort();
		controller = undefined;
	});
	return (next) => {
		comments = next;
	};
});

/** Props the island serializes; a `type`, since serialized props reject an interface. */
export type DiffIslandProps = {
	/** The page takes review comments, so a line's `+` opens the inline form. */
	comments?: boolean;
};

/** Renders the hidden marker carrying the island's listeners. */
export const DiffIsland: EntryComponent<DiffIslandProps> = clientEntry(
	import.meta.url,
	function DiffIsland(handle) {
		return () => <span mix={[hidden(), diffIsland(handle.props.comments ?? false)]} />;
	},
);
