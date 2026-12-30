/**
 * Shows what foes do before they notice the character: how each one holds itself as it sleeps, practices or
 * hunts, what it has beside it, and the signs over its head.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FoeSpecies, Foe, Room, Vector } from "~/app/services/game/types";
import type { Grid } from "~/resources/art/sprite";

import { LIFE } from "~/app/services/game/life/balance";
import { busyOf, huntOf } from "~/app/services/game/life/living";
import {
	FIRES,
	GREENS,
	LETTERS,
	PASTIME_COLORS,
	REST_LIGHT,
	ROAST,
	TALK,
} from "~/resources/art/pastimes";
import { DETAIL, snap } from "~/resources/art/sprite";

import { paint } from "../hud";

import type { Posture } from "./creatures";
import type { Brush, Scene, Standing } from "./scene";

/** Who eats what grows. */
const GRAZERS: ReadonlySet<FoeSpecies> = new Set<FoeSpecies>([
	"wasp",
	"boar",
	"young-bull",
	"common-minotaur",
	"bull-devotee",
	"marsh-witch",
	"magma-snail",
	"kappa",
	"muki",
]);

/** The seconds of a practiced blow: it gathers itself, and strikes at the air. */
const PRACTICE = { gathers: 0.45, strikes: 0.3 } as const;

/** The seconds a letter of somebody asleep takes to climb, and how high it goes, in units. */
const LETTER = { time: 2.4, climbs: 11 } as const;

/** Whether a foe that practices is gathering itself, striking or between two blows. */
export function practiceOf(foe: Foe): "gathers" | "strikes" | null {
	let busy = busyOf(foe);
	if (busy?.doing !== "practicing") return null;
	let since = busy.time % LIFE.practice;
	if (since < PRACTICE.gathers) return "gathers";
	return since < PRACTICE.gathers + PRACTICE.strikes ? "strikes" : null;
}

/** How a creature holds itself for what it does by itself, or null for one that only stands or walks. */
export function restingPosture(foe: Foe): Posture | null {
	let hunt = huntOf(foe);
	if (hunt?.role === "food") return hunt.thrown > 0 ? { pose: "stagger", frame: 0 } : null;
	if (hunt !== null) {
		if (hunt.step === "signal") return { pose: "signal", frame: hunt.time < 0.2 ? 0 : 1 };
		if (hunt.step === "leap") return { pose: "attack", frame: hunt.time < 0.1 ? 0 : 1 };
		return hunt.step === "rest" ? { pose: "tired", frame: Math.floor(hunt.time * 3) % 2 } : null;
	}
	let busy = busyOf(foe);
	switch (busy?.doing) {
		case "asleep":
			return { pose: "tired", frame: Math.floor(busy.time * 0.7) % 2 };
		case "idling":
			return { pose: "tired", frame: 0 };
		case "eating":
			return { pose: "tired", frame: Math.floor(busy.time * 2.5) % 2 };
		case "practicing": {
			let blow = practiceOf(foe);
			if (blow === null) return { pose: "idle", frame: 0 };
			return { pose: blow === "gathers" ? "signal" : "attack", frame: 1 };
		}
		default:
			return null;
	}
}

/** Draws a grid by the middle of its foot. */
function stand({ context }: Brush, grid: Grid, { x, y }: Vector): void {
	let left = snap(x - grid[0]!.length / DETAIL / 2);
	paint(context, grid, PASTIME_COLORS, left, snap(y - grid.length / DETAIL));
}

/** The food and the little fires beside the foes of a room, each at its turn. */
export function belongingsOf(brush: Brush, { game, time }: Scene): Standing[] {
	return game.room.foes.flatMap((foe): Standing[] => {
		let { at = null, doing } = busyOf(foe) ?? {};
		if (at === null) return [];
		if (doing === "eating") {
			let meal = GRAZERS.has(foe.species) ? GREENS : ROAST;
			return [{ y: at.y, draw: () => stand(brush, meal, at) }];
		}
		if (doing !== "warming") return [];
		let fire = FIRES[Math.floor(time * 7 + foe.id) % FIRES.length]!;
		return [{ y: at.y, draw: () => stand(brush, fire, at) }];
	});
}

/** Where the little fires of a room burn. */
export function smallFiresOf({ foes }: Room): Vector[] {
	return foes.flatMap((foe) => {
		let busy = busyOf(foe);
		return busy?.doing === "warming" && busy.at !== null ? [busy.at] : [];
	});
}

/** Draws over a foe that sleeps, rests or talks the sign of it, from the top of its head. */
export function drawPastimeSign(brush: Brush, { effects, time }: Scene, foe: Foe, top: number) {
	let busy = busyOf(foe);
	if (busy === null) return;
	let { context } = brush;
	if (busy.doing === "asleep") {
		for (let letter of [0, 1]) {
			let share = effects.calm ? 0.5 * letter : (busy.time / LETTER.time + letter * 0.5) % 1;
			context.globalAlpha = Math.min(1, share * 5, (1 - share) * 3);
			let grid = LETTERS[share < 0.45 ? 0 : 1]!;
			stand(brush, grid, { x: foe.x + 4 + share * 5, y: top + 11 - share * LETTER.climbs });
		}
		context.globalAlpha = 1;
	}
	if (busy.doing === "idling") {
		context.globalAlpha = effects.calm ? 0.8 : 0.55 + 0.45 * Math.sin(time * 2 + foe.id);
		stand(brush, REST_LIGHT, { x: foe.x, y: top + 8 });
		context.globalAlpha = 1;
	}
	if (busy.doing !== "talking") return;
	let since = busy.time % (LIFE.practice * 2);
	if (since > LIFE.practice) return;
	let grid = TALK[Math.min(TALK.length - 1, Math.floor((since / LIFE.practice) * 4))]!;
	stand(brush, grid, { x: foe.x + 3, y: top + 10 });
}
