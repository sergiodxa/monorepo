/**
 * Checks the drawings of magic: that every frame keeps its size and has a color for each pixel, that the
 * places that hurt are drawn as wide as they are, and that a line of lightning joins its two ends.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { AllyData } from "~/app/services/game/allies/ally";

import { AIR_ELEMENTAL } from "~/app/services/game/allies/kinds/air-elemental";
import { STAMP } from "~/app/services/game/allies/kinds/cyclops";
import { ICE_ELEMENTAL } from "~/app/services/game/allies/kinds/ice-elemental";
import { ALLIES } from "~/app/services/game/allies/kinds/index";
import { LIGHT_ELEMENTAL } from "~/app/services/game/allies/kinds/light-elemental";
import { LLAMA } from "~/app/services/game/allies/kinds/llama";
import { VALKYRIE } from "~/app/services/game/allies/kinds/valkyrie";
import { EXPLOSION } from "~/app/services/game/magic/balance";
import { MIST } from "~/app/services/game/magic/branches/darkness/balance";
import {
	CRACKS,
	EARTHQUAKE,
	SPIKES,
	SPLINTERS,
} from "~/app/services/game/magic/branches/earth/balance";
import { OVERFLOW } from "~/app/services/game/magic/branches/energy/balance";
import { METEOR } from "~/app/services/game/magic/branches/fire/balance";
import { BLIZZARD, PRISON } from "~/app/services/game/magic/branches/ice/balance";
import { HEALING, SANCTUARY } from "~/app/services/game/magic/branches/light/balance";
import { STORM } from "~/app/services/game/magic/branches/lightning/balance";
import { CLAMP, MAGNET } from "~/app/services/game/magic/branches/metal/balance";
import { GAZE } from "~/app/services/game/magic/branches/protection/balance";
import { BINDING, BLAST, RING, TRACE } from "~/app/services/game/magic/branches/runes/balance";
import { BOOM, RESONANCE } from "~/app/services/game/magic/branches/sound/balance";
import { SILK, WEB } from "~/app/services/game/magic/branches/threads/balance";
import { BANNER, CRY, TERROR } from "~/app/services/game/magic/branches/war/balance";
import { GEYSER } from "~/app/services/game/magic/branches/water/balance";
import { GALE, HURRICANE, WHIRLWIND } from "~/app/services/game/magic/branches/wind/balance";
import { SPELLS } from "~/app/services/game/magic/spells";
import { flatten } from "~/app/test/pixel-art";

import type { Drawing } from "../item";

import type { Animation } from "./effect";

import { BLOWS, PATCHES } from "./blows";
import { BLOW_RADIUS } from "./blows/blow-radius";
import { CHANT_CIRCLES } from "./chant";
import { lightningBetween } from "./lightning";
import { SPELL_ICONS } from "./looks/index";
import { BOSS_MARKS, STATE_MARKS } from "./marks";
import { SHOTS } from "./shots";
import { HIDING_SIGNS } from "./signs";

import { SPELL_ANIMATIONS } from "./index";

/** Every animation of a group of groups, by name. */
function namesOf(
	group: Readonly<Record<string, Readonly<Record<string, Animation>>>>,
): Array<[string, Animation]> {
	return Object.entries(group).flatMap(([name, parts]) =>
		Object.entries(parts).map(([part, animation]): [string, Animation] => [
			`${name} ${part}`,
			animation,
		]),
	);
}

const ANIMATIONS = [
	...namesOf(SPELL_ANIMATIONS),
	...namesOf(CHANT_CIRCLES),
	...namesOf({ mark: STATE_MARKS, "boss mark": BOSS_MARKS, sign: HIDING_SIGNS }),
	...namesOf({ shot: SHOTS, blow: BLOWS, patch: PATCHES }),
];

/** The keys of a drawing that have no color. */
function missingKeys({ grid, palette }: Drawing): string[] {
	return [...new Set(grid.join(""))].filter(
		(key) => key !== "." && !/^#[0-9a-f]{6}([0-9a-f]{2})?$/.test(palette[key] ?? ""),
	);
}

/** How far from its middle an animation reaches in its widest frame, in units. */
function reachOf({ anchor, draw, frames }: Animation): number {
	return Math.max(
		...Array.from({ length: frames }, (_, frame) => {
			let columns = flatten(draw(frame)).grid.flatMap((row) =>
				Array.from(row, (key, x) => (key === "." ? 0 : Math.abs((x + 0.5) / 2 - anchor[0]))),
			);
			return columns.reduce((most, one) => Math.max(most, one), 0);
		}),
	);
}

test.each(ANIMATIONS)("%s keeps its size and has all its colors", (_name, animation) => {
	let drawn = Array.from({ length: animation.frames }, (_, frame) => animation.draw(frame));
	let [x, y] = animation.anchor;
	for (let bitmap of drawn) {
		expect(bitmap).toMatchObject({ width: animation.width * 2, height: animation.height * 2 });
		expect(bitmap.anchor).toEqual({ x: x * 2, y: y * 2 });
		let drawing = flatten(bitmap);
		expect(missingKeys(drawing)).toEqual([]);
		expect(drawing.grid.join("")).toMatch(/[^.]/);
	}
	expect(new Set(drawn.map((bitmap) => JSON.stringify(bitmap))).size).toBeGreaterThan(1);
	expect(JSON.stringify(animation.draw(0))).toBe(JSON.stringify(drawn[0]));
});

describe("what hurts is as wide as it looks", () => {
	test.each([
		["the explosion of a fireball", SPELL_ANIMATIONS.fireball.explosion, EXPLOSION.radius],
		["a meteor", SPELL_ANIMATIONS.meteor.impact, METEOR.radius],
		["the shadow of a meteor", SPELL_ANIMATIONS.meteor.shadow, METEOR.radius],
		["a blizzard", SPELL_ANIMATIONS.blizzard.area, BLIZZARD.radius],
		["a wider blizzard", SPELL_ANIMATIONS.blizzard.wide, BLIZZARD.wider],
		["the ice that explodes", SPELL_ANIMATIONS["ice-prison"].explosion, PRISON.explodes],
		["a blow on the floor", BLOWS.slam, BLOW_RADIUS],
		["a puddle of venom", PATCHES.venom, BLOW_RADIUS],
		["a web on the floor", PATCHES.web, BLOW_RADIUS],
		["a bolt of the storm", SPELL_ANIMATIONS.storm.impact, STORM.radius],
		["a whirlwind", SPELL_ANIMATIONS.whirlwind.area, WHIRLWIND.radius],
		["a wider whirlwind", SPELL_ANIMATIONS.whirlwind.wide, WHIRLWIND.wider],
		["a hurricane", SPELL_ANIMATIONS.hurricane.area, HURRICANE.radius],
		["a gale", SPELL_ANIMATIONS.hurricane.gale, GALE.radius],
		[
			"the wind of an air elemental",
			SPELL_ANIMATIONS["air-elemental"].aura,
			AIR_ELEMENTAL.gathers!.radius,
		],
		["the blow of an air elemental", SPELL_ANIMATIONS["air-elemental"].slam, AIR_ELEMENTAL.ground!],
		["the splinters of a rock", SPELL_ANIMATIONS.rock.explosion, SPLINTERS.radius],
		["a spike", SPELL_ANIMATIONS.spikes.impact, SPIKES.radius],
		["an earthquake", SPELL_ANIMATIONS.earthquake.area, EARTHQUAKE.radius],
		["a wider earthquake", SPELL_ANIMATIONS.earthquake.wide, EARTHQUAKE.wider],
		["the cracks of an earthquake", SPELL_ANIMATIONS.earthquake.cracks, CRACKS.radius],
		["a sanctuary", SPELL_ANIMATIONS.sanctuary.area, SANCTUARY.radius],
		["a wider sanctuary", SPELL_ANIMATIONS.sanctuary.wide, SANCTUARY.wider],
		["the light that heals", SPELL_ANIMATIONS.healing.impact, HEALING.radius],
		["the light that heals further", SPELL_ANIMATIONS.healing.explosion, HEALING.wider],
		[
			"the cold of an ice elemental",
			SPELL_ANIMATIONS["ice-elemental"].aura,
			ICE_ELEMENTAL.chill!.radius,
		],
		[
			"the flash of a light elemental",
			SPELL_ANIMATIONS["light-elemental"].flash,
			LIGHT_ELEMENTAL.flashes!.radius,
		],
		["a mist", SPELL_ANIMATIONS.mist.area, MIST.radius],
		["a wider mist", SPELL_ANIMATIONS.mist.wide, MIST.wider],
		["the blast of a rune", SPELL_ANIMATIONS["blast-rune"].impact, BLAST.radius],
		["a wider blast", SPELL_ANIMATIONS["blast-rune"].wide, BLAST.wider],
		["the ring a lit rune opens", SPELL_ANIMATIONS["blast-rune"].lit, BLAST.radius],
		["the rune of a roll", SPELL_ANIMATIONS["blast-rune"]["trace-impact"], TRACE.radius],
		["the burst of a binding rune", SPELL_ANIMATIONS["binding-rune"].impact, BINDING.radius],
		["the burst of wider chains", SPELL_ANIMATIONS["binding-rune"].explosion, BINDING.wider],
		["the chains of a rune", SPELL_ANIMATIONS["binding-rune"].area, BINDING.radius],
		["wider chains", SPELL_ANIMATIONS["binding-rune"].wide, BINDING.wider],
		["a ring of runes", SPELL_ANIMATIONS["runic-circle"].area, RING.radius],
		["a wider ring of runes", SPELL_ANIMATIONS["runic-circle"].wide, RING.wider],
		["the burst of the ring", SPELL_ANIMATIONS["runic-circle"].impact, RING.wider],
		["the rune of a valkyrie", SPELL_ANIMATIONS.valkyrie.embers, VALKYRIE.rune!.radius],
		["the burst of that rune", SPELL_ANIMATIONS.valkyrie.explosion, VALKYRIE.rune!.radius],
		["floor about to burst", SPELL_ANIMATIONS.geyser.sign, GEYSER.radius],
		["a geyser", SPELL_ANIMATIONS.geyser.impact, GEYSER.radius],
		["a wider geyser", SPELL_ANIMATIONS.geyser.wide, GEYSER.wider],
		["the splash of a cyclops", SPELL_ANIMATIONS.cyclops.slam, STAMP.radius],
		["a net", SPELL_ANIMATIONS.web.area, WEB.radius],
		["a wider net", SPELL_ANIMATIONS.web.wide, WEB.wider],
		["a net that opens", SPELL_ANIMATIONS.web.opens, WEB.radius],
		["the silk of a giant spider", SPELL_ANIMATIONS["giant-spider"].silk, SILK.radius],
		["a battle cry", SPELL_ANIMATIONS["battle-cry"].impact, CRY.radius],
		["the ground of a banner", SPELL_ANIMATIONS.banner.area, BANNER.radius],
		["the ground of a wider banner", SPELL_ANIMATIONS.banner.wide, BANNER.wider],
		["the landing of a banner", SPELL_ANIMATIONS.banner.impact, BANNER.lands],
		["a terror", SPELL_ANIMATIONS.terror.impact, TERROR.radius],
		["what a gaze sees", SPELL_ANIMATIONS["medusa-gaze"].impact, GAZE.places[2].radius],
		["a boom", SPELL_ANIMATIONS.boom.impact, BOOM.radius],
		["a wider boom", SPELL_ANIMATIONS.boom.wide, BOOM.wider],
		["a resonance", SPELL_ANIMATIONS.resonance.area, RESONANCE.radius],
		["a wider resonance", SPELL_ANIMATIONS.resonance.wide, RESONANCE.wider],
		["the burst of a resonance", SPELL_ANIMATIONS.resonance.explosion, RESONANCE.wider],
		["the step of a llama", SPELL_ANIMATIONS["celestial-llama"].ring, LLAMA.hooves!.radius],
		["an overflow", SPELL_ANIMATIONS.overflow.impact, OVERFLOW.radius],
		["a wider overflow", SPELL_ANIMATIONS.overflow.explosion, OVERFLOW.wider],
		["a magnet", SPELL_ANIMATIONS.magnet.area, MAGNET.radius],
		["a wider magnet", SPELL_ANIMATIONS.magnet.wide, MAGNET.wider],
		["a magnet that closes", SPELL_ANIMATIONS.magnet.impact, CLAMP.radius],
		["a wider magnet that closes", SPELL_ANIMATIONS.magnet.explosion, CLAMP.wider],
	])("%s", (_name, animation, radius) => {
		let share = reachOf(animation) / radius;
		expect(share).toBeGreaterThan(0.88);
		expect(share).toBeLessThan(1.2);
	});
});

test("every spell has an icon of sixteen by sixteen with a shape of its own", () => {
	let shapes = SPELLS.map((spell) => {
		let icon = SPELL_ICONS[spell];
		expect([icon.bitmap.width, icon.bitmap.height]).toEqual([16, 16]);
		return icon.bitmap.silhouette("#ffffff").toImage().data.join();
	});
	expect(new Set(shapes).size).toBe(SPELLS.length);
});

test("every ally that may shoot has something to show where its shot lands", () => {
	for (let ally of Object.values<AllyData>(ALLIES)) {
		let { isTwin = false, shot, spell } = ally;
		if (!isTwin && shot === undefined) continue;
		expect(SPELL_ANIMATIONS[spell], spell).toHaveProperty("impact");
	}
});

describe("a line of lightning", () => {
	test("joins its two ends on whole pixels", () => {
		let strokes = lightningBetween([10, 20], [70, -14], 1);
		let isNear = (x: number, y: number): boolean =>
			strokes.some(
				(one) =>
					Math.abs(one.x + one.width / 2 - x) <= 0.5 && Math.abs(one.y + one.height / 2 - y) <= 0.5,
			);
		expect(isNear(10, 20)).toBe(true);
		expect(isNear(70, -14)).toBe(true);
		expect(strokes.every(({ x, y }) => Number.isInteger(x * 2) && Number.isInteger(y * 2))).toBe(
			true,
		);
	});

	test("changes with each step and stays the same within one", () => {
		expect(lightningBetween([0, 0], [40, 0], 2)).toEqual(lightningBetween([0, 0], [40, 0], 2));
		expect(lightningBetween([0, 0], [40, 0], 2)).not.toEqual(lightningBetween([0, 0], [40, 0], 3));
	});

	test("survives two foes on the same place", () => {
		let strokes = lightningBetween([5, 5], [5, 5], 0);
		expect(strokes.every(({ x, y }) => Number.isFinite(x) && Number.isFinite(y))).toBe(true);
	});
});
