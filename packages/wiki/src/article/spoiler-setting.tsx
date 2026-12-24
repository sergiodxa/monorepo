/**
 * The reader's choice to see every spoiler. The page is cached once for everyone, so the choice stays
 * in the browser: a script in the document's head reads it and opens each spoiler as the page is
 * parsed, before it is painted, and a button changes it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { raw } from "@sdxc/u/general";
import { hidden } from "@sdxc/u/layout";
import { when } from "@sdxc/u/state";
import { Button } from "@sdxc/ui/button";

import type { WikiTranslate } from "../localization/index.js";

/** Marks what opens a spoiler: the `<details>` of a block, the checkbox of one inside a line. */
export const SPOILER_ATTRIBUTE = "data-wiki-spoiler";

/** Marks the button that shows or hides every spoiler. */
const TOGGLE_ATTRIBUTE = "data-wiki-spoiler-toggle";

/** Set on `<html>` to `shown` or `hidden` once the script runs, which is when the button works. */
const STATE_ATTRIBUTE = "data-wiki-spoilers";

/** The `localStorage` key the choice is kept under. */
export const SPOILER_STORAGE_KEY = "sdxc-wiki-spoilers";

/** Its part of the script every page runs. */
export const SPOILER_SOURCE = `(() => {
	let root = document.documentElement;
	if (root.hasAttribute("${STATE_ATTRIBUTE}")) return;

	function set(element, shown) {
		if (element.localName === "input") element.checked = shown;
		else element.open = shown;
	}

	function setAll(shown) {
		root.setAttribute("${STATE_ATTRIBUTE}", shown ? "shown" : "hidden");
		for (let element of document.querySelectorAll("[${SPOILER_ATTRIBUTE}]")) set(element, shown);
		observer.disconnect();
		if (shown) observer.observe(root, { childList: true, subtree: true });
	}

	let observer = new MutationObserver((records) => {
		for (let record of records) {
			for (let node of record.addedNodes) {
				if (node.nodeType !== 1) continue;
				if (node.hasAttribute("${SPOILER_ATTRIBUTE}")) set(node, true);
				for (let element of node.querySelectorAll("[${SPOILER_ATTRIBUTE}]")) set(element, true);
			}
		}
	});

	document.addEventListener("click", (event) => {
		if (!(event.target instanceof Element) || !event.target.closest("[${TOGGLE_ATTRIBUTE}]")) return;
		let shown = root.getAttribute("${STATE_ATTRIBUTE}") !== "shown";
		setAll(shown);
		try {
			if (shown) localStorage.setItem("${SPOILER_STORAGE_KEY}", "shown");
			else localStorage.removeItem("${SPOILER_STORAGE_KEY}");
		} catch {}
	});

	addEventListener("storage", (event) => {
		if (event.key === "${SPOILER_STORAGE_KEY}" || event.key === null) setAll(event.newValue === "shown");
	});

	let saved = null;
	try {
		saved = localStorage.getItem("${SPOILER_STORAGE_KEY}");
	} catch {}
	setAll(saved === "shown");
})();`;

/** Types of {@link SpoilerToggle}. */
export namespace SpoilerToggle {
	/** Native `<button>` attributes, with `translate` taking the interface's messages. */
	export type Props = Omit<TagProps<"button">, "translate"> & { translate: WikiTranslate };
}

/**
 * The button that shows every spoiler, on this page and the next ones, or hides them again. It appears
 * once `WikiScript` runs, so a reader without script never meets a button that does nothing.
 */
export function SpoilerToggle(handle: Handle<SpoilerToggle.Props>) {
	return () => {
		let { translate, mix, ...rest } = handle.props;
		return (
			<Button
				type="button"
				variant="ghost"
				{...rest}
				{...{ [TOGGLE_ATTRIBUTE]: "" }}
				mix={[when(`:root:not([${STATE_ATTRIBUTE}]) &`, hidden()), mix]}
			>
				<span mix={[when(`:root[${STATE_ATTRIBUTE}="shown"] &`, hidden())]}>
					{translate("spoiler.revealAll")}
				</span>
				<span
					mix={[
						raw({ display: "none" }),
						when(`:root[${STATE_ATTRIBUTE}="shown"] &`, raw({ display: "inline" })),
					]}
				>
					{translate("spoiler.hideAll")}
				</span>
			</Button>
		);
	};
}
