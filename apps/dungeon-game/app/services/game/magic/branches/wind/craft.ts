/**
 * What the wind does, which moves foes besides hurting them: a blade that pushes, a whirlwind that
 * drags them together, and a hurricane that keeps them away from the character.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Aimed, Circle, Craft, Release, ZoneRules } from "../../craft";
import type { SpellWorld, SpellZone } from "../../field";
import type { Crafts } from "../crafts";

import { directionTo } from "../../../combat";
import { isUnseen, swayOf } from "../../../foes/state";
import { move } from "../../../movement";
import { pointAhead } from "../../aim";
import { aimedOf, calling, landingOf, openZone, throwBolts, turned } from "../../craft";

import { GALE, HURRICANE, WHIRLWIND } from "./balance";

/** What a whirlwind covers as it starts. */
function whirlwindOf(aimed: Aimed): Circle {
	let radius = aimed.effects.has("reach") ? WHIRLWIND.wider : WHIRLWIND.radius;
	return { ...landingOf(aimed, WHIRLWIND.ahead), radius };
}

/** A whirlwind on the foe aimed at, or ahead. */
const WHIRL: Craft = {
	shapes: (aimed) => ({ circles: [whirlwindOf(aimed)] }),
	release: (release) =>
		openZone(release, {
			kind: "whirlwind",
			...whirlwindOf(aimedOf(release)),
			length: WHIRLWIND.time,
			every: WHIRLWIND.every,
			chase: release.cast.effects.has("chase") ? WHIRLWIND.chase : 0,
		}),
};

/** Where the gales that leave a hurricane start: one at each side of the way it is aimed. */
function galesOf({ effects, hero, room, target }: Aimed): Circle[] {
	return Array.from({ length: effects.has("multiply") ? GALE.count : 0 }, (_, index) => {
		let side = turned(target.direction, index % 2 === 0 ? Math.PI / 2 : -Math.PI / 2);
		return { ...pointAhead(room, hero, side, GALE.apart), radius: GALE.radius };
	});
}

/** Raises the hurricane around the character, and the gales that go off by themselves after foes. */
function raise(release: Release): void {
	let { x, y } = release.world.hero;
	openZone(release, {
		kind: "hurricane",
		x,
		y,
		radius: HURRICANE.radius,
		length: HURRICANE.time,
		every: HURRICANE.every,
	});
	for (let gale of galesOf(aimedOf(release))) {
		openZone(release, {
			kind: "gale",
			...gale,
			length: GALE.time,
			every: HURRICANE.every,
			power: release.cast.power * GALE.share,
			chase: GALE.chase,
		});
	}
}

/** A hurricane around the character. */
const STORM_OF_WIND: Craft = {
	shapes: (aimed) => ({
		circles: [{ x: aimed.hero.x, y: aimed.hero.y, radius: HURRICANE.radius }, ...galesOf(aimed)],
		foes: [],
		reach: 0,
	}),
	release: raise,
};

/** Drags the foes inside to the middle, as far as the floor lets them and their weight gives in. */
function drag({ room }: SpellWorld, zone: SpellZone, seconds: number): void {
	for (let foe of room.foes) {
		let distance = Math.hypot(foe.x - zone.x, foe.y - zone.y);
		let left = distance - WHIRLWIND.eye;
		if (distance > zone.radius || left <= 0 || isUnseen(foe)) continue;
		let far = Math.min(left, WHIRLWIND.drags * swayOf(foe) * seconds);
		let way = directionTo(foe, zone);
		move(room, foe, { x: way.x * far, y: way.y * far }, { foe: true });
	}
}

/** Wind that pushes whoever it touches away from its middle. */
const BLOWS_AWAY: ZoneRules = { push: directionTo };

/** What the branch of wind does. */
export const WIND: Crafts<"wind"> = {
	spells: {
		gust: { release: (release) => throwBolts(release) },
		whirlwind: WHIRL,
		hurricane: STORM_OF_WIND,
		"air-elemental": calling("air-elemental"),
	},
	zones: {
		whirlwind: { tend: drag },
		hurricane: {
			...BLOWS_AWAY,
			stuns: true,
			/** Goes with the character. */
			tend: ({ hero }, zone) => void Object.assign(zone, { x: hero.x, y: hero.y }),
		},
		gale: BLOWS_AWAY,
	},
	falls: {},
};
