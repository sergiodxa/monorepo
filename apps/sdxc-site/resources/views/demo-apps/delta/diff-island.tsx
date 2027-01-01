/**
 * Client island for a page of diffs: it reads the address, paints highlight, line numbers,
 * split view, expanded context and loaded large files from the payload the server sent, and
 * on a review page a line's `+`, a drag, or `?comment=` opens the inline comment form.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Hunk } from "@sdxc/diff";
import type { Diff } from "@sdxc/ui/app/diff";
import type { EntryComponent, VirtualRoot } from "remix/component";

import { hidden } from "@sdxc/u/layout";
import { DIFF_COMMENT_EVENT, Diff as DiffView } from "@sdxc/ui/app/diff";
import { clientEntry, createMixin, createRoot } from "remix/component";

import type { RichTextFieldProps } from "~/resources/views/demo-apps/rich-text-field";

import { EXPAND_STEP, expandHunks, hasHiddenLines } from "~/app/services/delta/hunks";

import type { DiffFilePayload } from "./diff-query";

import { expandedBy, local, readView, withExpansion, withLoaded } from "./diff-query";
import { COPY, DIFF_FILE_LABELS } from "./labels";

/** Links that change what a diff shows without moving to another place. */
const IN_PLACE_LINKS =
	'a[data-slot="diff-expand"], a[data-delta-load], [data-slot="diff-toolbar"] a';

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

/** The painted hunk tables, released when a file is painted again. */
const PAINT_ROOTS = new WeakMap<Element, VirtualRoot>();

/** The pointer and key events a link is marked on before the runtime reads it. */
const MARK_ON = ["pointerdown", "keydown", "click", "focusin"] as const;

/** The lines `?comment=path:R12` asks the island to open the comment form under. */
function readCommentParam(
	url: URL,
): { path: string; side: "L" | "R"; start: number; end: number } | undefined {
	let value = url.searchParams.get("comment");
	let match = value === null ? null : /^(.+):([LR])(\d+)$/.exec(value);
	if (match === null) return undefined;
	let line = Number(match[3]);
	return { path: match[1]!, side: match[2] as "L" | "R", start: line, end: line };
}

/** Marks an in-place link so the runtime leaves the scroll alone if it still navigates. */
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

/** Reads one file's payload from the JSON the server wrote on its card. */
function readPayload(card: Element): DiffFilePayload | undefined {
	let script = card.querySelector("[data-delta-diff-data]");
	let text = script?.textContent?.trim();
	if (text === undefined || text === "") return undefined;
	return JSON.parse(text) as DiffFilePayload;
}

/** The hunks a file shows for the address: default context, widened by `expand`. */
function shownHunks(payload: DiffFilePayload, url: URL): Hunk[] {
	let extra = expandedBy(url, payload.path);
	if (payload.lines === undefined) return payload.hunks;
	return expandHunks(payload.hunks, payload.lines, extra);
}

/** Where a line's `+` goes, keeping the rest of the address. */
function commentHref(path: string, side: "L" | "R", line: number): string {
	let next = new URL(location.href);
	next.searchParams.set("comment", `${path}:${side}${line}`);
	next.searchParams.delete("toast");
	next.hash = "comment-form";
	return `${next.pathname}${next.search}${next.hash}`;
}

/**
 * Moves each server-rendered thread into the painted table, after the line it cites, so a
 * review still reads in place once the island has drawn the rows.
 */
function placeThreads(card: Element, table: Element): void {
	let columns = table.querySelectorAll("thead th").length;
	for (let thread of card.querySelectorAll<HTMLElement>("[data-delta-thread]")) {
		let side = thread.dataset.side;
		let line = thread.dataset.line;
		if (side === undefined || line === undefined) continue;
		let anchor = card.querySelector(`a[id$="${side}${line}"]`)?.closest("tr");
		if (anchor === null || anchor === undefined) {
			thread.hidden = false;
			continue;
		}
		let row = document.createElement("tr");
		row.setAttribute("data-thread", "");
		let cell = document.createElement("td");
		cell.colSpan = columns;
		cell.appendChild(thread);
		row.appendChild(cell);
		anchor.insertAdjacentElement("afterend", row);
		thread.hidden = false;
	}
}

/** Releases a previous paint of `slot` so a new view can draw in its place. */
function clearPaint(slot: Element): void {
	PAINT_ROOTS.get(slot)?.dispose();
	PAINT_ROOTS.delete(slot);
	slot.replaceChildren();
}

/**
 * Puts server-rendered threads back on the fallback before a new paint, so clearing the slot
 * cannot drop a review that the previous paint had moved into the table.
 */
function rescueThreads(card: Element): void {
	let fallback = card.querySelector("[data-delta-diff-fallback]");
	if (fallback === null) return;
	for (let thread of card.querySelectorAll("[data-delta-thread]")) {
		fallback.appendChild(thread);
	}
}

/**
 * Paints one file's table from its payload and the address: unified or split, widened
 * context, line numbers, highlight and the per-line `+`.
 */
function paintFile(card: HTMLElement, url: URL, comments: boolean): void {
	let payload = readPayload(card);
	if (payload === undefined) return;
	let loaded =
		!payload.lazy ||
		url.searchParams.getAll("load").includes(payload.path) ||
		card.hasAttribute("data-delta-diff-loaded");
	if (!loaded) return;
	let fallback = card.querySelector<HTMLElement>("[data-delta-diff-fallback]");
	let slot =
		fallback?.querySelector<HTMLElement>("[data-delta-diff-paint]") ??
		card.querySelector<HTMLElement>("[data-delta-diff-paint]");
	if (slot === null) return;
	for (let other of card.querySelectorAll<HTMLElement>("[data-delta-diff-paint]")) {
		if (other === slot) continue;
		clearPaint(other);
		other.hidden = true;
	}
	rescueThreads(card);
	let hunks = shownHunks(payload, url);
	let view = readView(url);
	let more =
		payload.lines !== undefined && hasHiddenLines(hunks, payload.lines)
			? local(
					withExpansion(url, payload.path, expandedBy(url, payload.path) + EXPAND_STEP),
					payload.id,
				)
			: undefined;
	let labels: Diff.FileLabels =
		payload.comments || comments
			? { ...DIFF_FILE_LABELS, addComment: COPY.review.addComment }
			: DIFF_FILE_LABELS;
	clearPaint(slot);
	slot.hidden = false;
	let root = createRoot(slot);
	root.render(
		<DiffView.Hunks
			path={payload.path}
			hunks={hunks}
			language={payload.language}
			view={view}
			fileId={payload.id}
			commentHref={payload.comments || comments ? commentHref : undefined}
			expandHref={more === undefined ? undefined : () => more}
			labels={labels}
		/>,
	);
	root.flush();
	PAINT_ROOTS.set(slot, root);
	for (let plain of card.querySelectorAll<HTMLElement>("[data-delta-diff-plain]")) {
		plain.hidden = true;
	}
	let table = slot.querySelector("[data-slot='diff-hunks']");
	if (table !== null) placeThreads(card, table);
	if (payload.lazy) {
		card.setAttribute("data-delta-diff-loaded", "");
		card.querySelector("details")?.setAttribute("open", "");
	}
}

/** Marks the toolbar's current view from the address. */
function paintToolbar(url: URL): void {
	let view = readView(url);
	for (let link of document.querySelectorAll<HTMLAnchorElement>('[data-slot="diff-toolbar"] a')) {
		let href = new URL(link.href, location.href);
		let named = href.searchParams.get("diff") === "split" ? "split" : "unified";
		if (named === view) link.setAttribute("aria-current", "page");
		else link.removeAttribute("aria-current");
	}
}

/** Carries the address's view queries on files-page forms, so a post lands on the same view. */
function carryForms(url: URL): void {
	for (let form of document.querySelectorAll<HTMLFormElement>(
		"[data-slot='diff'] form[method=post], [data-slot='delta-review-bar'] form[method=post]",
	)) {
		let action = new URL(form.action, location.href);
		for (let name of ["diff", "expand", "load", "comment"]) action.searchParams.delete(name);
		for (let name of ["diff", "expand", "load"]) {
			for (let value of url.searchParams.getAll(name)) action.searchParams.append(name, value);
		}
		form.action = `${action.pathname}${action.search}`;
	}
}

/** Paints every file on the page from `location.search`. */
function paintPage(comments: boolean): void {
	let url = new URL(location.href);
	paintToolbar(url);
	carryForms(url);
	for (let card of document.querySelectorAll<HTMLElement>('[data-slot="diff-file"]')) {
		paintFile(card, url, comments);
	}
	document.querySelector("[data-slot='diff']")?.setAttribute("data-delta-diff-painted", "");
	let drafting = comments ? readCommentParam(url) : undefined;
	if (drafting === undefined) return;
	removeDraft(document.querySelector("tr[data-delta-draft]"));
	let card = document.querySelector(
		`[data-slot="diff-file"][data-path="${CSS.escape(drafting.path)}"]`,
	);
	if (card === null) return;
	card.dispatchEvent(Object.assign(new Event(DIFF_COMMENT_EVENT, { bubbles: true }), drafting));
}

/**
 * Applies an in-place address change: updates the query, paints again, and leaves history
 * and scroll where the reader had them.
 */
function goInPlace(next: URL, comments: boolean): void {
	history.replaceState(
		history.state,
		"",
		local(next, next.hash === "" ? undefined : next.hash.slice(1)),
	);
	paintPage(comments);
}

/** Handles expand, load and view links from the address, without a new server render. */
function onDiffClick(event: Event, comments: boolean): void {
	if (!(event instanceof MouseEvent) || event.defaultPrevented || event.button !== 0) return;
	if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
	let link = event.target instanceof Element ? event.target.closest("a") : null;
	if (!(link instanceof HTMLAnchorElement)) return;
	let url = new URL(location.href);
	if (link.matches('[data-slot="diff-toolbar"] a')) {
		event.preventDefault();
		event.stopPropagation();
		let named =
			new URL(link.href, location.href).searchParams.get("diff") === "split" ? "split" : "unified";
		if (named === "unified") url.searchParams.delete("diff");
		else url.searchParams.set("diff", named);
		goInPlace(url, comments);
		return;
	}
	if (link.matches('a[data-slot="diff-expand"]')) {
		event.preventDefault();
		event.stopPropagation();
		let card = link.closest<HTMLElement>("[data-slot=diff-file]");
		let path = card?.dataset.path;
		if (path === undefined) return;
		goInPlace(withExpansion(url, path, expandedBy(url, path) + EXPAND_STEP), comments);
		return;
	}
	if (link.matches("a[data-delta-load]")) {
		event.preventDefault();
		event.stopPropagation();
		let card = link.closest<HTMLElement>("[data-slot=diff-file]");
		let path = card?.dataset.path;
		if (card === null || path === undefined) return;
		card.setAttribute("data-delta-diff-loaded", "");
		goInPlace(withLoaded(url, path), comments);
	}
}

/** Listens on the document for as long as the marker is in the page. */
const diffIsland = createMixin<HTMLElement, [comments: boolean]>((handle) => {
	let controller: AbortController | undefined;
	let comments = false;
	let observer: MutationObserver | undefined;
	handle.addEventListener("insert", () => {
		controller?.abort();
		controller = new AbortController();
		let { signal } = controller;
		for (let type of MARK_ON) {
			window.addEventListener(type, markInPlace, { capture: true, signal });
		}
		document.addEventListener("click", (event) => onDiffClick(event, comments), {
			capture: true,
			signal,
		});
		window.addEventListener("popstate", () => paintPage(comments), { signal });
		document.addEventListener(
			DIFF_COMMENT_EVENT,
			(event) => {
				if (comments) openCommentForm(event);
			},
			{ signal },
		);
		paintPage(comments);
		observer?.disconnect();
		observer = new MutationObserver(() => {
			let url = new URL(location.href);
			for (let frame of document.querySelectorAll<HTMLElement>("[data-delta-diff-fallback]")) {
				let card = frame.closest<HTMLElement>("[data-slot=diff-file]");
				if (card === null || !card.hasAttribute("data-large")) continue;
				if (frame.querySelector("[data-delta-diff-data]") === null) continue;
				let path = card.dataset.path;
				let asked =
					card.hasAttribute("data-delta-diff-loaded") ||
					(path !== undefined && url.searchParams.getAll("load").includes(path));
				if (!asked) continue;
				if (frame.querySelector("[data-slot='diff-hunks']") !== null) {
					for (let plain of frame.querySelectorAll<HTMLElement>("[data-delta-diff-plain]")) {
						plain.hidden = true;
					}
					continue;
				}
				paintFile(card, url, comments);
			}
		});
		observer.observe(document.documentElement, { childList: true, subtree: true });
	});
	handle.addEventListener("remove", () => {
		controller?.abort();
		controller = undefined;
		observer?.disconnect();
		observer = undefined;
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
