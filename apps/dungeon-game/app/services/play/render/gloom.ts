/**
 * How much of the dark a room of the dungeon keeps. The places where people live are lit whatever the
 * character can see: a safe zone whole, as the town by day, and a floor city with a softer shadow far from
 * its lamps. A hall has torches, so a crowd is seen coming. The room of a boss lights up little by little once
 * it sees the character. Everywhere else the dark is whole.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Room } from "~/app/services/game/types";
import type { BossLight, LIT } from "~/app/services/game/world/lit";

import { bossLightAt, isLitRoom } from "~/app/services/game/world/lit";

import type { Scene } from "./scene";

/** One of the kinds of room with a light of its own. */
type LitKind = (typeof LIT)[number];

/** The share of the dark that is left in each place with a light of its own. */
const GLOOMS: Readonly<Record<LitKind, number>> = {
	safe: 0,
	hall: 0.4,
	court: 0.4,
	sanctuary: 0.4,
	lair: 0.5,
	city: 0.36,
};

/** The share of the dark a room keeps, from 0 when all of it can be seen to 1. */
export function gloomOf({ world }: Pick<Room, "world">): number {
	return world !== undefined && isLitRoom({ world }) ? GLOOMS[world.kind as LitKind] : 1;
}

/** The share of the dark that is left in the room of a boss, by the light it gives. */
const BOSS_GLOOMS: Readonly<Record<BossLight, number>> = { none: 1, lit: 0.4, dimmed: 0.8, out: 1 };

/** How fast the room of a boss lights up and goes dark: the share of the change left falls by this each second. */
const KINDLES = 4.5;

/** The dark of each room at the last frame that drew it. */
const KINDLED = new WeakMap<Room, { gloom: number; time: number }>();

/** The share of the dark a room keeps at this moment, which in the room of a boss changes little by little. */
export function gloomNow({ game, time }: Pick<Scene, "game" | "time">, room: Room): number {
	let still = gloomOf(room);
	if (still < 1) return still;
	let goal = BOSS_GLOOMS[bossLightAt(room, game.hero)];
	let known = KINDLED.get(room) ?? { gloom: goal, time };
	KINDLED.set(room, known);
	let passed = Math.max(0, time - known.time);
	known.gloom += (goal - known.gloom) * (1 - Math.exp(-passed * KINDLES));
	if (Math.abs(goal - known.gloom) < 0.005) known.gloom = goal;
	known.time = time;
	return known.gloom;
}
