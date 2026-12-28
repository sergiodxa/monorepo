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
		gear: () => ({ right: weapon("long-sword"), left: plainShield("shield", "wood") }),
		style: "right",
	},
	"long sword and dagger": {
		gear: () => ({ right: weapon("long-sword"), left: weapon("dagger", "left") }),
		style: "both",
	},
	dagger: { gear: () => ({ right: weapon("dagger") }), style: "right" },
	"two daggers": {
		gear: () => ({ right: weapon("dagger"), left: weapon("dagger", "left") }),
		style: "both",
	},
	"short sword": { gear: () => ({ right: weapon("short-sword") }), style: "right" },
	"heavy sword, quick": { gear: () => ({ right: weapon("heavy-sword") }), style: "right" },
	"heavy sword, heavy": { gear: () => ({ right: weapon("heavy-sword") }), style: "left" },
	"hammer, quick": { gear: () => ({ right: weapon("hammer") }), style: "right" },
	"hammer, heavy": { gear: () => ({ right: weapon("hammer") }), style: "left" },
	spear: { gear: () => ({ right: weapon("spear") }), style: "right" },
	trident: { gear: () => ({ right: weapon("trident") }), style: "right" },
	sling: { gear: () => ({ right: weapon("sling") }), style: "right" },
	chakram: { gear: () => ({ right: weapon("chakram") }), style: "right" },
	"bow, quick": { gear: () => ({ right: weapon("bow") }), style: "right" },
	"bow, heavy": { gear: () => ({ right: weapon("bow") }), style: "left" },
	"cestus, quick": { gear: () => ({ right: weapon("cestus") }), style: "right" },
	"staff, quick": { gear: () => ({ right: weapon("staff") }), style: "right" },
	"cestus, heavy": { gear: () => ({ right: weapon("cestus") }), style: "left" },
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
	let fists = measure({ gear: () => ({ right: null }), style: "right" }, FOES.skeletons!);
	let sword = measure(WAYS["long sword and shield"]!, FOES.skeletons!);

	expect(fists.seconds).toBeGreaterThan(sword.seconds * 2);
});
