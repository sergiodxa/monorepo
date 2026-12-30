/**
 * The medals of the skills: each one is whole, and no two share a sign, so the cards of a new skill are
 * told apart by their drawing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { DEEDS, UNIQUE_SKILLS } from "~/app/services/game/growth/types";

import { medalOf, SKILL_SIGNS } from "./skill-signs";

test.each([...DEEDS, ...UNIQUE_SKILLS])("the sign of %s is whole and of its own", (sign) => {
	let grid = SKILL_SIGNS[sign];
	expect(grid).toHaveLength(10);
	for (let row of grid) expect(row).toMatch(/^[bmk.]{10}$/);
	for (let row of medalOf(sign)) expect(row).toMatch(/^[bmdk.]{16}$/);

	let twins = Object.values(SKILL_SIGNS).filter((other) => other.join() === grid.join());
	expect(twins).toHaveLength(1);
});
