/**
 * What the screen shows for a moment when a spell is refused or its chant is cut.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { MagicSigns } from "./magic-hud";

/** Where the events of these tests happen. */
const HERE = { spell: "meteor", x: 0, y: 0 } as const;

test("keeps the bar of a chant for a moment where it was cut", () => {
	let signs = new MagicSigns();
	signs.react([{ ...HERE, kind: "cancelled", share: 0.6 }]);
	signs.step(0.5);
	expect(signs.cut?.share).toBe(0.6);

	signs.step(0.5);
	expect(signs.cut).toBeNull();
});

test("takes the cut bar away as soon as another chant begins", () => {
	let signs = new MagicSigns();
	signs.react([{ ...HERE, kind: "cancelled", share: 0.6 }]);
	signs.react([{ ...HERE, kind: "chanting" }]);

	expect(signs.cut).toBeNull();
});
