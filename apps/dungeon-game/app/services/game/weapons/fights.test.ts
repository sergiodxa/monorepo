/**
 * Whole fights by a scripted player, one weapon after another against the same foes with starting gear:
 * every weapon wins, and none is so much faster or slower that choosing it stops being a matter of taste.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Style } from "../../../test/fighter";
import type { Foe, Gear } from "../types";

import { weapon } from "../../../test/arena";
import { fight, median } from "../../../test/fighter";
import { createFoe } from "../floor";
import { plainShield } from "../gear";

/** The fights each average comes from. */
const FIGHTS = 20;

/** Every way of fighting: what the hands hold, and the buttons that strike. */
const WAYS: Readonly<Record<string, { gear: () => Partial<Gear>; style: Style }>> = {
	"long sword and shield": {
		gear: () => ({ main: weapon("long-sword"), off: plainShield("shield", "wood") }),
		style: "main",
	},
	"long sword and dagger": {
		gear: () => ({ main: weapon("long-sword"), off: weapon("dagger", "off") }),
		style: "both",
	},
	dagger: { gear: () => ({ main: weapon("dagger") }), style: "main" },
	"two daggers": {
		gear: () => ({ main: weapon("dagger"), off: weapon("dagger", "off") }),
		style: "both",
	},
	"short sword": { gear: () => ({ main: weapon("short-sword") }), style: "main" },
	"heavy sword, quick": { gear: () => ({ main: weapon("heavy-sword") }), style: "main" },
	"heavy sword, heavy": { gear: () => ({ main: weapon("heavy-sword") }), style: "off" },
	"hammer, quick": { gear: () => ({ main: weapon("hammer") }), style: "main" },
	"hammer, heavy": { gear: () => ({ main: weapon("hammer") }), style: "off" },
	spear: { gear: () => ({ main: weapon("spear") }), style: "main" },
	"bow, quick": { gear: () => ({ main: weapon("bow") }), style: "main" },
	"bow, heavy": { gear: () => ({ main: weapon("bow") }), style: "off" },
	"cestus, quick": { gear: () => ({ main: weapon("cestus") }), style: "main" },
	"cestus, heavy": { gear: () => ({ main: weapon("cestus") }), style: "off" },
};

/** The foes of each fight. */
const FOES: Readonly<Record<string, () => Foe[]>> = {
	skeleton: () => [createFoe(1, "skeleton", { x: 220, y: 100 })],
	guard: () => [createFoe(1, "guard", { x: 220, y: 100 })],
	archer: () => [createFoe(1, "archer", { x: 250, y: 90 })],
	bats: () => [130, 180, 230].map((x, id) => createFoe(id, "bat", { x, y: 90 })),
	skeletons: () => [130, 180, 230].map((x, id) => createFoe(id, "skeleton", { x, y: 90 })),
};

/** Plays the same fight several times from different places, and answers how it went. */
function measure({ gear, style }: { gear: () => Partial<Gear>; style: Style }, foes: () => Foe[]) {
	let fights = Array.from({ length: FIGHTS }, (_, seed) => fight(gear(), foes(), style, seed + 1));
	let won = fights.filter((one) => one.won);
	return { won: won.length / FIGHTS, seconds: median(won.map((one) => one.seconds)) };
}

describe.each(Object.entries(WAYS))("%s", (_, way) => {
	test.each(["skeleton", "guard", "archer", "bats"])("beats a %s in a few seconds", (name) => {
		let { seconds, won } = measure(way, FOES[name]!);

		expect(won).toBeGreaterThanOrEqual(0.9);
		expect(seconds).toBeLessThan(6);
	});

	test("beats three skeletons most of the time", () => {
		expect(measure(way, FOES.skeletons!).won).toBeGreaterThanOrEqual(0.6);
	});
});

test("a wide weapon clears a group faster than one that touches a single foe", () => {
	let wide = measure(WAYS["heavy sword, quick"]!, FOES.skeletons!);
	let single = measure(WAYS.dagger!, FOES.skeletons!);

	expect(wide.seconds).toBeLessThan(single.seconds / 2);
});

test("bare fists take much longer than the starting sword", () => {
	let fists = measure({ gear: () => ({ main: null }), style: "main" }, FOES.skeletons!);
	let sword = measure(WAYS["long sword and shield"]!, FOES.skeletons!);

	expect(fists.seconds).toBeGreaterThan(sword.seconds * 2);
});
