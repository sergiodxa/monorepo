/**
 * The reader's choice to see every spoiler. The page is cached once for everyone, so the choice stays
 * in the browser: a script in the document's head reads it and opens each spoiler as the page is
 * parsed, before it is painted, and a button changes it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { unsafeHTML } from "@remix-run/component";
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

/**
 * The script's source. It is text rather than a function turned into text, so what a bundler does to
 * this module never reaches the page and its hash stays the same for a CSP that lists hashes.
 */
const SOURCE = `(() => {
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

/**
 * What a Content Security Policy lists to allow the script without a nonce. A page a browser
 * revalidates keeps the nonce it was first sent with, so a wiki whose pages are cached lists this.
 *
 * @example { scriptSrc: ["self", SPOILER_SCRIPT_HASH] }
 */
export const SPOILER_SCRIPT_HASH = "sha256-834QFNBvvS57L3oCopyF0/AG5wMOM5qhrx5lvfDpsGo=";

/** Types of {@link SpoilerScript}. */
export namespace SpoilerScript {
	/** What lets the script run under the document's Content Security Policy. */
	export interface Props {
		nonce?: string;
	}
}

/**
 * Applies the reader's choice. It goes in the document's `<head>`, so spoilers open before the page
 * is painted; without it every spoiler still opens on its own.
 *
 * @example <head><SpoilerScript nonce={nonce} /></head>
 */
export function SpoilerScript(handle: Handle<SpoilerScript.Props>) {
	return () => <script nonce={handle.props.nonce} innerHTML={unsafeHTML(SOURCE)} />;
}

/** Types of {@link SpoilerToggle}. */
export namespace SpoilerToggle {
	/** Native `<button>` attributes, with `translate` taking the interface's messages. */
	export type Props = Omit<TagProps<"button">, "translate"> & { translate: WikiTranslate };
}

/**
 * The button that shows every spoiler, on this page and the next ones, or hides them again. It appears
 * once {@link SpoilerScript} runs, so a reader without script never meets a button that does nothing.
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
