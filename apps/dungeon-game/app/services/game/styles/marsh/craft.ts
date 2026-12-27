/**
 * What the Mushroom Marsh does step by step: the puffballs that burst when they are hit or stepped on, the spores a
 * Burstcap lets out, and what the Marsh Witch stirs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../../engine";
import type { Foe, Vector } from "../../types";
import type { StyleCraft } from "../craft";

import { trapFoe } from "../../below";
import { mindOf } from "../../foes/mind";
import { fullLifeOf, isBeaten, powerOf } from "../../foes/state";
import { blowOf, trapBlow } from "../../last-blow";
import { trapPower } from "../../world/traps";
import { figuresOn } from "../detail";

import type { Puffs } from "./puffs";

import { BURST_CAP, SPORES } from "./burst-cap";
import { BREW } from "./marsh-witch";
import { PUFFS } from "./puffs";

/** The Burstcaps that burst by themselves, whose spores are already out as they fall. */
const BURST = new WeakSet<Foe>();

/** Has a puffball swell, and burst some seconds later. */
function swell(game: Game, { x, y }: Vector, lands: number): void {
	(game.room.bursts ??= []).push({
		x,
		y,
		kind: "venom",
		radius: PUFFS.radius,
		time: 0,
		lands,
		lasts: 0,
		power: trapPower(game.floor, PUFFS.power),
		effects: { poison: PUFFS.poison },
		tied: false,
		follows: false,
		by: trapBlow("marsh"),
		foes: PUFFS.foes,
		damage: "darkness",
	});
}

/** Lets the spores of a Burstcap out where it stands, some seconds later. */
function release(game: Game, foe: Foe, lands: number): void {
	(game.room.bursts ??= []).push({
		x: foe.x,
		y: foe.y,
		kind: "venom",
		radius: SPORES.radius,
		time: 0,
		lands,
		lasts: 0,
		power: powerOf(foe),
		effects: { poison: SPORES.poison },
		tied: false,
		follows: false,
		by: blowOf(game.room, foe),
		foes: SPORES.foes,
		damage: "darkness",
	});
}

/** Whether a foe sets a puffball off by passing over it: they know the marsh, so only one that charges or is thrown. */
function isCareless(foe: Foe): boolean {
	return foe.action.kind === "charge" || foe.action.kind === "stagger";
}

/** Those whose wounds a witch can close now, herself included. */
function wounded(game: Game, witch: Foe): Foe[] {
	return game.room.foes.filter(
		(foe) =>
			!isBeaten(foe) &&
			foe.life < fullLifeOf(foe) &&
			Math.hypot(foe.x - witch.x, foe.y - witch.y) <= BREW.reach,
	);
}

/** Whether anybody near a witch has something her brew can mend: a wound, or a shield. */
function isBrewNeeded(game: Game, witch: Foe): boolean {
	let isWorn = game.room.foes.some(({ shield }) => shield !== null && shield < 0.8);
	return isWorn || wounded(game, witch).length > 0;
}

/** What the style does. */
export const MARSH_CRAFT: StyleCraft<Puffs> = {
	/** Sets off the puffballs somebody steps on. */
	step(game, { laid: { things }, spent }) {
		let careful = new Set<Vector>(game.room.foes.filter((foe) => !isCareless(foe)));
		let feet = figuresOn(game).filter((one) => !careful.has(one));
		for (let [index, thing] of things.entries()) {
			if (spent.includes(index)) continue;
			let isUnderfoot = feet.some(({ x, y }) => Math.hypot(x - thing.x, y - thing.y) <= PUFFS.foot);
			if (!isUnderfoot) continue;
			spent.push(index);
			swell(game, thing, PUFFS.step);
		}
	},
	/** Sets off the puffballs a blow, an arrow, a spell or other spores reach. */
	touch(game, { laid: { things }, spent }, { covers, isFoe }) {
		if (isFoe) return;
		for (let [index, thing] of things.entries()) {
			if (spent.includes(index) || !covers(thing)) continue;
			spent.push(index);
			swell(game, thing, PUFFS.hit);
		}
	},
	monsters: {
		"burst-cap": {
			/** Bursts at the end of its signal, which costs it a wound. */
			step(game, foe) {
				let { action } = foe;
				let { cost, rest, windup } = BURST_CAP.species.moves[0]!;
				if (action.kind !== "windup" || action.time < windup) return false;
				foe.stamina -= cost;
				mindOf(foe).marks = [];
				foe.action = { kind: "rest", time: 0, length: rest };
				release(game, foe, SPORES.bursts);
				BURST.add(foe);
				foe.armor.condition = 0;
				trapFoe(game, foe, { power: 1e9, direction: { x: 0, y: 0 } });
				return true;
			},
			/** Leaves its spores where somebody beat it, with time to step away. */
			fall(game, foe) {
				if (!BURST.has(foe)) release(game, foe, SPORES.falls);
			},
		},
		"marsh-witch": {
			/** Stirs her cauldron only for somebody who needs it, and closes their wounds as it is ready. */
			step(game, foe) {
				let { action } = foe;
				let { cooldowns } = mindOf(foe);
				if (action.kind === "hunt" && !isBrewNeeded(game, foe))
					cooldowns.set("witch-brew", Math.max(cooldowns.get("witch-brew") ?? 0, 0.3));
				if (action.kind !== "act" || action.move !== "witch-brew") return false;
				if (action.time < action.length) return false;
				for (let one of wounded(game, foe)) {
					one.life = Math.min(fullLifeOf(one), one.life + BREW.heals);
					game.emit("drank", one);
				}
				return false;
			},
		},
	},
};
