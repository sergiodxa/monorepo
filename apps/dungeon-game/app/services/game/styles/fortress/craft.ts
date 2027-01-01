/**
 * What the Orc Fortress does step by step: braziers that topple and spill their embers the way of the blow, the ring
 * that runs from the trunk of the ogre, and the one eye of the cyclops, which a blow from the front shuts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../../engine";
import type { Foe, Vector } from "../../types";
import type { StyleCraft } from "../craft";

import { facingOf, FACINGS } from "../../combat";
import { mindOf } from "../../foes/mind";
import { stepRings } from "../../foes/rings";
import { trapBlow } from "../../last-blow";
import { move } from "../../movement";
import { trapPower } from "../../world/traps";
import { figuresOn } from "../detail";

import type { Braziers } from "./braziers";

import { BRAZIERS, embersOf, fallenIn, fallOf, toppledTo } from "./braziers";
import { BLINDED } from "./common-cyclops";
import { TRUNK_RING } from "./ogre";

/** How near something in the air has to be to a brazier for its way to be the one it falls, in pixels. */
const IN_THE_AIR = 30;

/** The way a point lies from another. */
function wayFrom(from: Vector, { x, y }: Vector): Vector {
	return { x: x - from.x, y: y - from.y };
}

/** The way of the blow that has just reached a brazier: that of what flies by it, or away from whoever struck. */
function wayOf(game: Game, at: Vector, isFoe: boolean): Vector {
	let { arrows, hero, magic, room } = game;
	let far = (one: Vector) => Math.hypot(one.x - at.x, one.y - at.y);
	let flying = [...arrows, ...magic.field.bolts].find((one) => far(one) <= IN_THE_AIR);
	if (flying !== undefined) return flying.velocity;
	let blast = room.bursts?.find((one) => one.time >= one.lands && far(one) <= one.radius);
	if (blast !== undefined) return wayFrom(blast, at);
	if (!isFoe) return wayFrom(hero, at);
	let striker = room.foes
		.filter(({ action }) => action.kind === "act")
		.sort((one, other) => far(one) - far(other))[0];
	return wayFrom(striker ?? hero, at);
}

/**
 * Topples a brazier, whose embers fall ahead of it one patch after another, each shown before it burns. Foes burn
 * only in what the character or an ally spilled, so a room never clears itself.
 */
function topple(
	game: Game,
	{ laid, spent }: { laid: Braziers; spent: number[] },
	{ index, isFoe, way }: { index: number; isFoe: boolean; way: Vector },
): void {
	let at = laid.things[index]!;
	let side = facingOf(way);
	spent.push(toppledTo(index, side));
	fallenIn(laid).set(index, 0);
	let { burn, foes, gap, power, radius, warning } = BRAZIERS;
	(game.room.bursts ??= []).push(
		...embersOf(at, side).map((place, patch) => ({
			...place,
			kind: "fire" as const,
			radius,
			time: 0,
			lands: warning + patch * gap,
			lasts: 0,
			power: trapPower(game.floor, power),
			effects: { burn },
			tied: false,
			follows: false,
			by: trapBlow("fortress"),
			foes: isFoe ? 0 : foes,
			damage: "fire" as const,
		})),
	);
}

/** Whoever goes by at full speed, with the way they go: somebody rolling, or a foe that charges. */
function runnersIn({ hero, room }: Game): { at: Vector; isFoe: boolean; way: Vector }[] {
	let runners = room.foes.flatMap((foe) =>
		foe.action.kind === "charge" ? [{ at: foe as Vector, isFoe: true, way: foe.action.aim }] : [],
	);
	if (hero.action.kind === "dodge" || hero.action.kind === "ram")
		runners.push({ at: hero, isFoe: false, way: hero.action.direction });
	return runners;
}

/** Keeps a figure out of the feet of a brazier, sliding it around. */
function standAside(game: Game, figure: Vector, at: Vector): void {
	let distance = Math.hypot(figure.x - at.x, figure.y - at.y);
	if (distance >= BRAZIERS.body) return;
	let away =
		distance === 0
			? { x: 0, y: 1 }
			: { x: (figure.x - at.x) / distance, y: (figure.y - at.y) / distance };
	let far = BRAZIERS.body - distance;
	let isFoe = "species" in figure;
	let by = { x: (away.x - away.y * 0.5) * far, y: (away.y + away.x * 0.5) * far };
	move(game.room, figure, by, { foe: isFoe });
}

/** Shuts the eye of a cyclops that is taking aim: it lets the stone go, and gropes around for a while. */
function blind(game: Game, foe: Foe): void {
	mindOf(foe).lost = BLINDED.lasts;
	foe.action = { kind: "stagger", time: 0, length: BLINDED.open, push: { x: 0, y: 0 } };
	game.emit("broken", foe);
}

/** What the style does. */
export const FORTRESS_CRAFT: StyleCraft<Braziers> = {
	/** Keeps everybody out of the braziers that stand, and topples the ones somebody runs into. */
	step(game, { from, laid, spent, to }) {
		let fallen = fallenIn(laid);
		for (let [index, since] of fallen) fallen.set(index, since + to - from);
		for (let [index, at] of laid.things.entries()) {
			if (fallOf(spent, index) !== null) continue;
			let runner = runnersIn(game).find(
				(one) => Math.hypot(one.at.x - at.x, one.at.y - at.y) <= BRAZIERS.near,
			);
			if (runner !== undefined) {
				topple(game, { laid, spent }, { index, isFoe: runner.isFoe, way: runner.way });
				continue;
			}
			for (let figure of figuresOn(game)) standAside(game, figure, at);
		}
	},
	/** Topples every brazier a blow, an arrow or a spell reaches, the way it was going. */
	touch(game, { laid, spent }, { covers, isFoe }) {
		for (let [index, at] of laid.things.entries()) {
			let isReached = covers(at) || covers({ x: at.x, y: at.y - 8 });
			if (fallOf(spent, index) !== null || !isReached) continue;
			topple(game, { laid, spent }, { index, isFoe, way: wayOf(game, at, isFoe) });
		}
	},
	monsters: {
		ogre: {
			/** Lets a ring go from where its trunk has stuck. */
			step(game, foe, seconds) {
				stepRings(game, foe, seconds, { after: "trunk-slam", ring: TRUNK_RING });
				return false;
			},
		},
		"common-cyclops": {
			/** A blow or an arrow from the front while it aims goes straight to its eye. */
			take(game, foe, hit) {
				let { action, facing } = foe;
				if (action.kind !== "windup" || action.move !== "torn-stone") return hit;
				let front = FACINGS[facing];
				let along = hit.direction.x * front.x + hit.direction.y * front.y;
				if (along > -BLINDED.front * Math.hypot(hit.direction.x, hit.direction.y)) return hit;
				blind(game, foe);
				return hit;
			},
		},
	},
};
