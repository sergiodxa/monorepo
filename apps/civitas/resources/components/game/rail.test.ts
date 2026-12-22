/**
 * The rail's categories and key bindings: every placeable building lands in one flyout, and keys
 * pick tools or change the pace except while the player types or holds a modifier.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { actionForKey, categoryOf, networkMenu } from "./rail";
import { PLACEABLE_TYPES } from "./tools";

/** A plain key press on the page, with no modifier held. */
function press(key: string) {
	return { key, altKey: false, ctrlKey: false, metaKey: false, target: null };
}

test("files every placeable building under a flyout", () => {
	for (let type of PLACEABLE_TYPES) {
		expect(categoryOf(`build:${type.id}`), type.id).not.toBeNull();
	}
	expect(categoryOf("build:well")).toBe("networks");
	expect(categoryOf("build:generator")).toBe("networks");
	expect(categoryOf("build:school")).toBe("services");
	expect(categoryOf("inspect")).toBeNull();
});

test("lists every network the engine models, with its producers", () => {
	let networks = networkMenu();
	expect(networks.map((network) => network.id)).toEqual([
		"electricity",
		"water",
		"sewer",
		"drain",
		"internet",
		"gas",
	]);
	expect(networks.find((network) => network.id === "electricity")?.producers).toContain(
		"generator",
	);
	expect(networks.find((network) => network.id === "water")?.producers).toContain("well");
});

test("maps keys to tools and the pace", () => {
	expect(actionForKey(press("r"))).toEqual({ kind: "tool", tool: "road" });
	expect(actionForKey(press("1"))).toEqual({ kind: "tool", tool: "zone:residential" });
	expect(actionForKey(press("p"))).toEqual({ kind: "pause" });
	expect(actionForKey(press("+"))).toEqual({ kind: "pace", by: 1 });
	expect(actionForKey(press("-"))).toEqual({ kind: "pace", by: -1 });
	expect(actionForKey(press("k"))).toBeNull();
	expect(actionForKey({ ...press("r"), metaKey: true })).toBeNull();
});
