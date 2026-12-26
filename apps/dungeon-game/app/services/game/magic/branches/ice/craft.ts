/**
 * What ice does: a splinter that flies, a storm of snow, and ice that closes around a foe and breaks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Vector } from "../../../types";
import type { Aimed, Circle, Release } from "../../craft";
import type { Crafts } from "../crafts";

import { nearestTo } from "../../aim";
import { LEFTOVER } from "../../balance";
import { aimedOf, calling, landingOf, throwBolts } from "../../craft";
import { SPELLBOOK } from "../../spells";

import { BLIZZARD, PRISON } from "./balance";

/** What a blizzard covers as it starts. */
function blizzardOf(aimed: Aimed): Circle {
	let radius = aimed.effects.has("reach") ? BLIZZARD.wider : BLIZZARD.radius;
	return { ...landingOf(aimed, BLIZZARD.ahead), radius };
}

/** What each prison closes on: the first, and then the foes nearest to it. */
function prisonsOf(aimed: Aimed): Circle[] {
	let { effects, room } = aimed;
	let first = landingOf(aimed, PRISON.ahead);
	let others = effects.has("multiply")
		? nearestTo(first, room.foes)
				.filter((foe) => {
					let distance = Math.hypot(foe.x - first.x, foe.y - first.y);
					return distance > PRISON.radius && distance <= PRISON.apart;
				})
				.slice(0, PRISON.count - 1)
		: [];
	return [first, ...others].map(({ x, y }) => ({ x, y, radius: PRISON.radius }));
}

/** Starts a blizzard on the foe aimed at, or ahead. */
function startBlizzard(release: Release): void {
	let { cast, field } = release;
	field.zones.push({
		kind: "blizzard",
		cast,
		...blizzardOf(aimedOf(release)),
		half: { x: 0, y: 0 },
		time: 0,
		length: BLIZZARD.time,
		every: BLIZZARD.every,
		power: cast.power,
		bite: SPELLBOOK[cast.spell].numbers.bite,
		chase: cast.effects.has("chase") ? BLIZZARD.chase : 0,
		next: new Map(),
	});
}

/** Closes the ice around whoever is at a point, which breaks at the end of the hold. */
function closePrison({ cast, field, world }: Release, at: Vector): void {
	world.emit({ kind: "frozen", spell: cast.spell, ...at });
	let { foes } = world.room;
	for (let foe of foes) {
		if (Math.hypot(foe.x - at.x, foe.y - at.y) > PRISON.radius) continue;
		field.strike(world, cast, foe, {
			power: PRISON.closing,
			bite: 0,
			stagger: PRISON.hold,
		});
	}
	let radius = cast.effects.has("explode") ? PRISON.explodes : PRISON.radius;
	field.falls.push({ kind: "prison", cast, ...at, time: 0, length: PRISON.hold, radius });
}

/** Closes one prison, or one on each of the foes nearest to the first. */
function closePrisons(release: Release): void {
	for (let { x, y } of prisonsOf(aimedOf(release))) closePrison(release, { x, y });
}

/** What the branch of ice does. */
export const ICE: Crafts<"ice"> = {
	spells: {
		shard: { release: (release) => throwBolts(release) },
		blizzard: { shapes: (aimed) => ({ circles: [blizzardOf(aimed)] }), release: startBlizzard },
		"ice-prison": { shapes: (aimed) => ({ circles: prisonsOf(aimed) }), release: closePrisons },
		"ice-elemental": calling("ice-elemental"),
	},
	zones: { blizzard: {}, ice: {} },
	falls: { prison: { leaves: { kind: "ice", ...LEFTOVER } } },
};
