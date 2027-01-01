/**
 * Runs the detail of a style: where one may be laid, its step, what it changes underfoot, and how it reaches
 * the character, their allies and the foes alike.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Teammate } from "../allies/state";
import type { Hit } from "../combat";
import type { DamageType } from "../damage";
import type { Game } from "../engine";
import type { Foe, Hero, Vector } from "../types";

import { sweepAllies } from "../allies/hits";
import { trapFoe } from "../below";
import { damageOfSpell } from "../damage";
import { flies } from "../foes/flight";
import { mindOf } from "../foes/mind";
import { trapBlow } from "../last-blow";
import { trapPower } from "../world/traps";

import type { Touch } from "./craft";

import { craftNamed } from "./crafts";

/** How far around a spell in the air the things of a detail feel it, in pixels. */
const GRAZE = 12;

/** Who a detail can reach. */
export type Figure = Hero | Foe | Teammate;

/** Everyone on foot in the room where a detail can reach them, the character first. */
export function figuresOn({ allies, hero, room }: Game): Figure[] {
	let foes = room.foes.filter((foe) => !flies(foe.species) && !mindOf(foe).hidden);
	return [hero, ...allies.filter(({ form }) => form.flies !== true), ...foes];
}

/** What a detail lands on whoever it reaches. */
export interface DetailHit extends Pick<
	Hit,
	"damage" | "direction" | "effects" | "look" | "strong"
> {
	/** Its power on the first floor; it grows as that of the traps does. */
	power: number;
}

/**
 * Lands the detail of the room on whoever a test says it covers: the character may dodge it or block it, and a foe
 * takes it as it takes any trap. Answers who it reached; one who rolled through it or is still safe is left out.
 */
export function strikeWithDetail(
	game: Game,
	{ power, ...hit }: DetailHit,
	covers: (figure: Figure) => boolean,
): Figure[] {
	let { floor, hero, room } = game;
	let style = room.world?.detail?.style;
	if (style === undefined) return [];
	let landing: Hit = { ...hit, power: trapPower(floor, power), by: trapBlow(style) };
	let reached: Figure[] = [];
	if (covers(hero)) {
		let result = game.strikeHero(landing);
		if (result !== "dodged" && result !== "missed") reached.push(hero);
	}
	sweepAllies(game, covers, (ally) => {
		reached.push(ally);
		return { power: landing.power, direction: landing.direction };
	});
	for (let foe of room.foes) {
		if (flies(foe.species) || mindOf(foe).hidden || !covers(foe)) continue;
		reached.push(foe);
		trapFoe(game, foe, landing);
	}
	return reached;
}

/** Lands a blow, an arrow or a spell on the things the style of the room laid in it. */
export function touchDetail(game: Game, touch: Touch): void {
	let detail = game.room.world?.detail ?? null;
	if (detail === null) return;
	craftNamed(detail.style)?.touch?.(game, detail, touch);
}

/** A touch around a point. */
export function touchAt(
	at: Vector,
	radius: number,
	damage: DamageType | undefined,
	isFoe = false,
): Touch {
	return {
		covers: ({ x, y }) => Math.hypot(x - at.x, y - at.y) <= radius,
		damage,
		isFoe,
	};
}

/** Advances the detail of the room the character is in, and lets it feel the spells that fly through it. */
export function stepDetail(game: Game, { from, to }: { from: number; to: number }): void {
	let detail = game.room.world?.detail ?? null;
	if (detail === null) return;
	let craft = craftNamed(detail.style);
	if (craft === null) return;
	if (craft.touch !== undefined) {
		for (let bolt of game.magic.field.bolts)
			touchDetail(game, touchAt(bolt, GRAZE, damageOfSpell(bolt.cast.spell)));
	}
	let { laid, spent } = detail;
	craft.step?.(game, { laid, spent, from, to, seconds: to - from });
}
