/**
 * The colors every style has to give, since the refuges, the traps, the stairs and the passage of its floors are
 * painted with them whatever the style itself draws.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { STYLE_LOOKS } from "./looks";

/** The colors of the outline, the walls and the floor that what a style does not draw is painted with. */
const SHARED = Array.from("0ZEDCBATabcdef");

test.each(Object.entries(STYLE_LOOKS))(
	"%s gives every color its refuges and stairs use",
	(_, look) => {
		let palette = look?.draw().palette ?? {};
		expect(SHARED.filter((key) => !/^#[0-9a-f]{6}$/.test(palette[key] ?? ""))).toEqual([]);
	},
);
