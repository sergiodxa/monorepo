/**
 * The keyboard map: one action per key, reserved keys left free, letters matched by case and
 * symbols by the character typed, and browser shortcuts left to the browser.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { KEY_BINDINGS, RESERVED_KEYS, actionForKey, keyForTool, sameKey } from "./keys";

/** A key press on the page with no modifier held unless given. */
function press(key: string, modifiers: { shift?: boolean; alt?: boolean; ctrl?: boolean } = {}) {
	return {
		key,
		shiftKey: modifiers.shift ?? false,
		altKey: modifiers.alt ?? false,
		ctrlKey: modifiers.ctrl ?? false,
		metaKey: false,
		target: null,
	};
}

describe("KEY_BINDINGS", () => {
	test("binds every key once", () => {
		for (let [index, binding] of KEY_BINDINGS.entries()) {
			let twin = KEY_BINDINGS.findIndex((other) => sameKey(other, binding));
			expect(twin, binding.key).toBe(index);
		}
	});

	test("leaves every reserved key unbound", () => {
		for (let reserved of RESERVED_KEYS) {
			expect(
				KEY_BINDINGS.some((binding) => sameKey(binding, reserved)),
				`${reserved.shift === true ? "Shift+" : ""}${reserved.key}`,
			).toBe(false);
		}
	});

	test("gives every cycling key at least one building", () => {
		for (let { action, key } of KEY_BINDINGS) {
			if (action.kind === "cycle") expect(action.tools.length, key).toBeGreaterThan(0);
		}
	});
});

describe("actionForKey", () => {
	test("picks zones, the bulldozer and roads the way city builders do", () => {
		expect(actionForKey(press("q"))).toEqual({ kind: "tool", tool: "zone:residential" });
		expect(actionForKey(press("a"))).toEqual({ kind: "tool", tool: "zone:commercial" });
		expect(actionForKey(press("z"))).toEqual({ kind: "tool", tool: "zone:industrial" });
		expect(actionForKey(press("b"))).toEqual({ kind: "tool", tool: "demolish" });
		expect(actionForKey(press("r"))).toEqual({ kind: "tool", tool: "road" });
	});

	test("reads a letter's case, so Shift+R stays free for the highway", () => {
		expect(actionForKey(press("R", { shift: true }))).toBeNull();
	});

	test("reads symbols by the character typed, whatever shift it took", () => {
		expect(actionForKey(press("/", { shift: true }))).toEqual({ kind: "pause" });
		expect(actionForKey(press("?", { shift: true }))).toEqual({ kind: "shortcuts" });
		expect(actionForKey(press("."))).toEqual({ kind: "pace", by: 1 });
		expect(actionForKey(press("="))).toEqual({ kind: "zoom", by: 1 });
		expect(actionForKey(press("1"))).toEqual({ kind: "zoom-level", level: 1 });
	});

	test("leaves browser shortcuts and Alt to the browser", () => {
		expect(actionForKey(press("r", { ctrl: true }))).toBeNull();
		expect(actionForKey(press("r", { alt: true }))).toBeNull();
	});

	test("cycles a key's buildings, so L lists every power plant", () => {
		let action = actionForKey(press("l"));
		expect(action?.kind).toBe("cycle");
		expect(action?.kind === "cycle" ? action.tools : []).toContain("build:generator");
		expect(keyForTool("build:generator")).toBe("L");
	});
});
