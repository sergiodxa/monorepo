/**
 * What The Loom does step by step: webs that an edge opens and that fire runs along, and the silk a Weaver puts on
 * the others.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../../engine";
import type { FoeSpecies, Vector } from "../../types";
import type { StyleCraft } from "../craft";

import { flies } from "../../foes/flight";
import { mindOf } from "../../foes/mind";
import { isUnseen } from "../../foes/state";
import { trapBlow } from "../../last-blow";
import { slow } from "../../weapons/effects";
import { trapPower } from "../../world/traps";

import type { Webs } from "./webs";

import { guardWithSilk, unwrapped, wrap } from "./silk";
import { webAt, WEBS } from "./webs";

/** The points of a web a blow has to reach one of, as shares of how far it goes: its middle and around it. */
const THREADS = [
	[0, 0],
	[0.9, 0],
	[-0.9, 0],
	[0, 0.9],
	[0, -0.9],
	[0.45, 0],
	[-0.45, 0],
	[0, 0.45],
	[0, -0.45],
] as const;

/** The ones that walk over silk as over bare floor, for having made it or grown up on it. */
const AT_HOME: ReadonlySet<FoeSpecies> = new Set<FoeSpecies>([
	"spiderling",
	"mantis",
	"weaver",
	"spider",
	"arachne",
]);

/** How long a web goes on holding a foe that has stepped out of it, in seconds. */
const CLINGS = 0.15;

/** Has a web catch fire, and flare up a moment later. */
function kindle(game: Game, { x, y }: Vector): void {
	(game.room.bursts ??= []).push({
		x,
		y,
		kind: "fire",
		radius: WEBS.radius,
		time: 0,
		lands: WEBS.flares,
		lasts: 0,
		power: trapPower(game.floor, WEBS.power),
		effects: { burn: WEBS.burn },
		tied: false,
		follows: false,
		by: trapBlow("loom"),
		foes: WEBS.foes,
		damage: "fire",
	});
}

/** What the style does. */
export const LOOM_CRAFT: StyleCraft<Webs> = {
	/** Holds the foes that walk into a web, save the ones that live among them. */
	step(game, { laid, spent }) {
		for (let foe of game.room.foes) {
			if (AT_HOME.has(foe.species) || flies(foe.species) || isUnseen(foe)) continue;
			if (webAt(laid, foe, spent) >= 0) slow(foe, CLINGS);
		}
	},
	/** Cuts the webs an edge passes over, and sets fire to the ones a flame reaches. */
	touch(game, { laid: { things }, spent }, { covers, damage }) {
		if (damage !== "slash" && damage !== "fire") return;
		for (let [index, { x, y }] of things.entries()) {
			if (spent.includes(index)) continue;
			let isReached = THREADS.some(([across, down]) =>
				covers({ x: x + across * WEBS.radius, y: y + down * WEBS.radius }),
			);
			if (!isReached) continue;
			spent.push(index);
			if (damage === "fire") kindle(game, { x, y });
		}
	},
	guard: guardWithSilk,
	monsters: {
		weaver: {
			/** Weaves only while there is somebody to wrap, and wraps the nearest one as she ends. */
			step(game, foe) {
				let { action } = foe;
				let { cooldowns } = mindOf(foe);
				let isWeaving = action.kind === "act" && action.move === "weaver-cocoon";
				if (!isWeaving && action.kind !== "hunt") return false;
				let bare = unwrapped(game, foe);
				if (action.kind === "act") {
					if (bare !== null && action.time >= action.length) wrap(bare, foe);
					return false;
				}
				if (bare === null)
					cooldowns.set("weaver-cocoon", Math.max(cooldowns.get("weaver-cocoon") ?? 0, 0.3));
				return false;
			},
		},
	},
};
