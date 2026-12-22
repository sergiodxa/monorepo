/**
 * The running game keeps text from being selected or dragged like a page's: the whole screen,
 * its dialogs in the top layer included, refuses selection, select-all highlights nothing, and
 * a text field, even one in a dialog, stays selectable so names and amounts can be typed and edited.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type {} from "@vitest/browser-playwright";

import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";
import { userEvent } from "vitest/browser";

import { Game } from "./game";
import { LANGUAGE_KEY } from "./language";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

let cleanup: (() => void) | undefined;

afterEach(() => cleanup?.());

/** Resolves once `find` returns an element, polling every frame for up to `ms`. */
async function until<T>(find: () => T | null | undefined, ms: number): Promise<T> {
	let started = performance.now();
	for (;;) {
		let found = find();
		if (found !== null && found !== undefined) return found;
		if (performance.now() - started > ms) throw new Error("timed out");
		await new Promise((resolve) => requestAnimationFrame(resolve));
	}
}

test("refuses selection across the game and its dialogs, and keeps text fields editable", async () => {
	localStorage.clear();
	localStorage.setItem(LANGUAGE_KEY, "es");
	let result = render(<Game title="Civitas" />);
	cleanup = () => result.cleanup();

	let dialog = await until(
		() => document.querySelector<HTMLDialogElement>("dialog#new-city[open]"),
		30_000,
	);
	let root = result.container.firstElementChild!;
	expect(getComputedStyle(root).userSelect).toBe("none");
	expect(getComputedStyle(dialog).userSelect).toBe("none");
	expect(
		getComputedStyle(root.querySelector("canvas")!).getPropertyValue("-webkit-user-drag"),
	).toBe("none");

	let field = document.createElement("input");
	field.name = "city";
	dialog.insertAdjacentElement("beforeend", field);
	expect(getComputedStyle(field).userSelect).toBe("text");
	await userEvent.type(field, "Villa Nueva");
	expect(field.value).toBe("Villa Nueva");

	field.blur();
	await userEvent.keyboard("{ControlOrMeta>}a{/ControlOrMeta}");
	expect(getSelection()?.toString().trim() ?? "").toBe("");
});
