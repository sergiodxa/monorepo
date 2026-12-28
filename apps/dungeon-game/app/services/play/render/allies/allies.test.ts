/**
 * Every ally has all a room and the speakers ask of one: the effects of rising and falling apart, the sound
 * of its strike, and a drawing of its shot when it has one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import type { AllyData } from "~/app/services/game/allies/ally";

import { ALLIES, ALLY_KINDS, calledBy } from "~/app/services/game/allies/kinds/index";
import { SPELLBOOK } from "~/app/services/game/magic/spells";
import { SOUND_SETS } from "~/app/services/play/sounds";
import { EFFECTS } from "~/resources/art/studio/effects";

import { ALLY_DRAWINGS } from "./index";

test.each(ALLY_KINDS)("the %s has everything its spell needs", (kind) => {
	let { also = [], burst, ground, rallies, shot, spell, wraps }: AllyData = ALLIES[kind];
	expect(calledBy(spell)).toBe(kind);
	let borrows = kind === "raised" || kind === "double";
	expect(ALLY_DRAWINGS[kind].shot === undefined).toBe(!borrows && shot === undefined);
	let learns = SPELLBOOK[spell].improvements.map(({ effect }) => effect);
	let parts = ["rise", "falls"];
	if (shot !== undefined) parts.push("impact");
	if (shot?.burst !== undefined || burst !== undefined) parts.push("explosion");
	let slams = also.some((one) => one.slams !== undefined);
	if (ground !== undefined || slams) parts.push("slam");
	expect(parts.filter((part) => !EFFECTS.has(`${spell}/${part}`))).toEqual([]);
	expect(learns.includes("explode")).toBe(shot?.burst !== undefined || burst !== undefined);
	let spreads = ground ?? wraps ?? rallies;
	expect(learns.includes("area")).toBe(spreads !== undefined);
	expect(SOUND_SETS.spells).toEqual(expect.arrayContaining([`${spell}-flight`, `${spell}-impact`]));
});
