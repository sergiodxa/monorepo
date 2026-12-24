/**
 * Finds a way for a thief from a door to what they came for, past guards who turn on a clock, by looking
 * through every place and every moment. It tells whether a theft can be done at all, on any floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { MissionStage } from "../services/game/growth/missions";
import type { Foe, Room, Side, Vector } from "../services/game/types";

import { SPEED } from "../services/game/balance";
import { directionTo, FACINGS } from "../services/game/combat";
import { isInSight, isSolid, sizeOf, STEPS, TILE } from "../services/game/floor";
import { ROUNDS } from "../services/game/growing";
import { THEFT } from "../services/game/growth/balance";

/** The seconds a step from one tile to the next takes at a walk. */
const STEP = TILE / SPEED.walk;

/** How close a guard hears somebody walk, with some room to spare, in pixels. */
const HEARS = 21;

/** The moments of each step that are looked at, a little before it begins and after it ends too. */
const SHARES = [-0.25, 0, 0.25, 0.5, 0.75, 1, 1.25] as const;

/** The most steps a thief takes, waits included: about half a minute. */
const PATIENCE = 150;

/** Where the character stands after coming in by each door. */
export function landingBy(room: Room, side: Side): Vector {
	let { columns, rows } = sizeOf(room);
	let [width, height] = [columns * TILE, rows * TILE];
	return {
		up: { x: width / 2 + 8, y: 60 },
		down: { x: width / 2 + 8, y: height - 20 },
		left: { x: 24, y: 124 },
		right: { x: width - 24, y: 124 },
	}[side];
}

/** A guard by where it stands and its number, which decides where it looks first. */
export type Guard = Pick<Foe, "id" | "x" | "y">;

/** Whether a guard notices somebody at a place, some seconds after they came into the room. */
function notices(room: Room, guard: Guard, at: Vector, time: number): boolean {
	let far = Math.hypot(at.x - guard.x, at.y - guard.y);
	if (far < HEARS) return true;
	if (far >= THEFT.sight) return false;
	let turn = (Math.floor(time / THEFT.turns) + guard.id) % ROUNDS.length;
	let front = FACINGS[ROUNDS[turn]!];
	let ahead = ((at.x - guard.x) * front.x + (at.y - guard.y) * front.y) / far;
	return ahead > THEFT.front && isInSight(room, guard, at);
}

/** A tile the thief is on after some steps, and how they got there. */
interface Moment {
	column: number;
	row: number;
	from: Moment | null;
}

/** What there is to steal and who guards it, as the plan of a mission or as the room has it. */
export interface Vault {
	guards: ReadonlyArray<Guard>;
	prize: Vector;
	/** Seconds the guards have been turning. */
	since?: number;
}

/** The vault of a theft that nobody has begun. */
export function vaultOf({ foes, prize }: MissionStage): Vault {
	return { guards: foes.map(({ x, y }, index) => ({ x, y, id: index + 1 })), prize: prize! };
}

/** The places to be at after each step, from somewhere to the prize; null when every way is seen. */
export function planHeist(
	room: Room,
	start: Vector,
	{ guards, prize, since = 0 }: Vault,
): Vector[] | null {
	let middleOf = ({ column, row }: Moment) => ({
		x: column * TILE + TILE / 2,
		y: row * TILE + 12,
	});
	/** Whether nobody notices the walk between two tiles, with a moment to spare at both ends. */
	let isSafe = (from: Vector, to: Vector, step: number) =>
		SHARES.every((share) => {
			let part = Math.min(1, Math.max(0, share));
			let at = { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part };
			return guards.every((guard) => !notices(room, guard, at, since + (step + share) * STEP));
		});
	let first: Moment = {
		column: Math.floor(start.x / TILE),
		row: Math.floor((start.y - 3) / TILE),
		from: null,
	};
	let now = new Map([[`${first.column},${first.row}`, first]]);
	for (let step = 0; step < PATIENCE; step++) {
		let next = new Map<string, Moment>();
		for (let moment of now.values()) {
			let at = middleOf(moment);
			if (Math.hypot(at.x - prize.x, at.y - prize.y) < 10) return wayOf(moment).map(middleOf);
			for (let { x, y } of [{ x: 0, y: 0 }, ...Object.values(STEPS)]) {
				let one = { column: moment.column + x, row: moment.row + y, from: moment };
				let key = `${one.column},${one.row}`;
				let spot = middleOf(one);
				if (next.has(key) || isSolid(room, spot.x, spot.y) || !isSafe(at, spot, step)) continue;
				next.set(key, one);
			}
		}
		now = next;
	}
	return null;
}

/** Which way to walk to be on time some seconds after a way began; standing still once it is over. */
export function paceOf(way: ReadonlyArray<Vector>, at: Vector, time: number): Vector {
	let next = way[Math.min(way.length - 1, Math.floor(time / STEP) + 1)]!;
	let isThere = Math.hypot(next.x - at.x, next.y - at.y) < 1.5;
	return isThere ? { x: 0, y: 0 } : directionTo(at, next);
}

/** Every moment up to one, in order. */
function wayOf(last: Moment): Moment[] {
	let way: Moment[] = [];
	for (let moment: Moment | null = last; moment !== null; moment = moment.from) way.push(moment);
	return way.reverse();
}
