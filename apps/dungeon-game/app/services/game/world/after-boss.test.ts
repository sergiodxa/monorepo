/**
 * Who turns up only once the boss of a stratum has fallen: the floors know which ones have, and a group that waits for
 * one stays out until then.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { DEPTHS } from "./balance";
import { strataOf, stratumAt, stratumOf } from "./strata";
import { STRATA } from "./types";

/** The floor of the boss of the first stratum. */
const BOSS = DEPTHS.stratum - 1;

test("a floor knows the strata whose boss has fallen", () => {
	let world = { charted: 0, bosses: [{ floor: BOSS, day: 1 }] };
	expect(stratumOf(1, 3).fallen).toEqual([]);
	expect(stratumOf(1, 3, world).fallen).toEqual([strataOf(1, world)[0]]);
	expect(stratumOf(1, 80, world).fallen).toEqual([strataOf(1, world)[0]]);
});

test("a stratum on its own counts everybody who can ever live there", () => {
	expect(stratumAt("caves", 0, 1).fallen).toEqual(STRATA);
});
