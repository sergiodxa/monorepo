/**
 * What the monsters of the caves do that no other one does: slimes that grow back, rats that run when one falls,
 * the snares of the kobolds, the lid of the wandering eye, the fire a goblin mage burns itself with and the bones a
 * skeleton mage lends.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../../engine";
import type { Foe } from "../../types";
import type { StyleCraft } from "../craft";

import { growBack } from "../../foes/falls";
import { mindOf } from "../../foes/mind";
import { isConfused, isUnseen } from "../../foes/state";
import { isGreat } from "../../foes/stray";
import { blowOf } from "../../last-blow";
import { trapPower } from "../../world/traps";

import { guardWithBones, sendBones, unguarded } from "./bone-shield";
import { GOBLIN_MAGE, MISFIRE } from "./goblin-mage";
import { SNARE } from "./kobold";
import { PANIC } from "./rat";
import { REGROWTH } from "./slime";
import { LID } from "./wandering-eye";

/** The seconds each half of a slime has gone without being touched. */
const ALONE = new WeakMap<Foe, number>();

/** Whether the lid of an eye is shut: it opens to aim, and it takes its rest after the ray to close. */
export function isLidShut({ action }: Pick<Foe, "action">): boolean {
	return action.kind === "idle" || action.kind === "hunt";
}

/** The spells each goblin mage has begun, and whether the one under way is going wrong. */
const SPELLS = new WeakMap<Foe, { cast: number; isWrong: boolean; isReading: boolean }>();

/** Whether the spell a goblin mage is casting is about to go off in its hands. */
export function isMisfiring(foe: Foe): boolean {
	return foe.action.kind === "windup" && SPELLS.get(foe)?.isWrong === true;
}

/** Sets off a spell in the hands of the one who was casting it, which burns whoever is near, foes included. */
function misfire(game: Game, foe: Foe): void {
	(game.room.bursts ??= []).push({
		x: foe.x,
		y: foe.y,
		kind: "fire",
		radius: MISFIRE.radius,
		time: 0,
		lands: MISFIRE.lands,
		lasts: 0,
		power: trapPower(game.floor, MISFIRE.power),
		effects: { burn: 1 },
		tied: false,
		follows: false,
		by: blowOf(game.room, foe),
		foes: MISFIRE.foes,
		damage: "fire",
	});
	foe.action = { kind: "rest", time: 0, length: MISFIRE.rests };
}

/** What each one does. */
export const CAVES_CRAFT: StyleCraft = {
	guard: guardWithBones,
	monsters: {
		slime: {
			/** Grows a half back once nobody has touched it for long enough. */
			step(game, foe, seconds) {
				if (foe.isSmall !== true) return false;
				let alone = foe.action.kind === "stagger" ? 0 : (ALONE.get(foe) ?? 0) + seconds;
				ALONE.set(foe, alone);
				if (alone >= REGROWTH.after && foe.action.kind === "hunt") growBack(game, foe);
				return false;
			},
			/** Finds whole every half left behind in a room. */
			meet(game, foe) {
				growBack(game, foe);
			},
		},
		rat: {
			/** Scares off the rats that saw it fall, unless a giant one is there to keep them. */
			fall(game, fallen) {
				let isNear = ({ x, y }: Foe) => Math.hypot(x - fallen.x, y - fallen.y) <= PANIC.near;
				let isLed = game.room.foes.some((one) => one.species === "giant-rat" && isNear(one));
				if (isLed) return;
				for (let other of game.room.foes) {
					if (other.species !== fallen.species || isUnseen(other) || isGreat(other)) continue;
					if (!isNear(other)) continue;
					mindOf(other).afraid = { left: PANIC.lasts, isBare: false, spreads: false };
				}
			},
		},
		kobold: {
			/** Has its snares hold back any other foe that steps on them. */
			step(game, foe) {
				let snares = mindOf(foe).marks.filter(
					({ kind, lands, time }) => kind === "snare" && time >= lands,
				);
				for (let { radius, x, y } of snares) {
					for (let other of game.room.foes) {
						if (other === foe || Math.hypot(other.x - x, other.y - y) > radius) continue;
						other.slowed = Math.max(other.slowed, SNARE.slows);
					}
				}
				return false;
			},
		},
		"goblin-mage": {
			/** Counts its spells, and has one out of every few go wrong as it ends. */
			step(game, foe) {
				let spells = SPELLS.get(foe) ?? { cast: 0, isWrong: false, isReading: false };
				SPELLS.set(foe, spells);
				let isReading = foe.action.kind === "windup";
				if (isReading && !spells.isReading) {
					spells.cast++;
					spells.isWrong = spells.cast % MISFIRE.every === 0;
				}
				spells.isReading = isReading;
				let [move] = GOBLIN_MAGE.species.moves;
				if (!spells.isWrong || !isReading || foe.action.time < move!.windup * 0.9) return false;
				misfire(game, foe);
				return false;
			},
		},
		"skeleton-mage": {
			/** Sends its bones to the nearest one without them, and keeps them while everybody has some. */
			step(game, foe) {
				let { action } = foe;
				let isSending = action.kind === "act" && action.move === "bone-shield";
				if (!isSending && action.kind !== "hunt") return false;
				let bare = isConfused(foe) ? null : unguarded(game, foe);
				if (action.kind === "act") {
					if (bare !== null && action.time >= action.length) sendBones(bare, foe);
					return false;
				}
				let { cooldowns } = mindOf(foe);
				if (bare === null)
					cooldowns.set("bone-shield", Math.max(cooldowns.get("bone-shield") ?? 0, 0.3));
				return false;
			},
		},
		"wandering-eye": {
			/** Stops most of a hit with the lid, unless it is open to shoot. */
			take(_game, foe, hit) {
				return isLidShut(foe) ? { ...hit, power: hit.power * LID.lets } : hit;
			},
		},
	},
};
