/**
 * The shortcuts window's rows: every binding listed once under its group, with the zoom levels
 * and the arrows folded into one row each, and Esc listed as the way back to Inspect.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { localeFor } from "./language";
import { shortcutRows } from "./shortcuts-dialog";

describe("shortcutRows", () => {
	test("folds zoom levels and arrows into one row each and keeps the groups in order", () => {
		let sections = shortcutRows(localeFor("es"), (action) => action.kind);
		let camera = sections.find((section) => section.group === "camera")?.rows ?? [];

		expect(sections.map((section) => section.group)).toEqual([
			"zones",
			"land",
			"transport",
			"networks",
			"services",
			"camera",
			"time",
		]);
		expect(camera).toEqual([
			{ keys: ["Esc"], label: "tool" },
			{ keys: ["+"], label: "zoom" },
			{ keys: ["-"], label: "zoom" },
			{ keys: ["1–5"], label: "Saltar a un nivel de zoom" },
			{ keys: ["↑", "↓", "←", "→"], label: "Mover el mapa" },
		]);
	});
});
