/**
 * The traps of a hazard room: spikes that rise and arrow slits that shoot, all by the clock, so they
 * can be read and waited for. They hurt whoever is there, the character and the foes alike.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Hit } from "../combat";
import type { Arrow, Vector } from "../types";

import { trapBlow } from "../last-blow";

import type { MaybeWorld } from "./geometry";

import { SLITS, SPIKES, TRAP_DEPTH } from "./balance";
import { groundAt } from "./conditions";

/** What the spikes of a room are doing: hidden, about to rise with their points showing, or up. */
export type SpikeState = "down" | "warning" | "up";

/** The spikes of a room at a moment. Rooms take turns, so two in a row never share a rhythm. */
export function spikesAt(room: MaybeWorld, time: number): SpikeState {
	let { every, up, warning } = SPIKES;
	let phase = (time + room.id * 0.7) % every;
	if (phase >= every - up) return "up";
	return phase >= every - up - warning ? "warning" : "down";
}

/** What a trap's power is on a floor. */
export function trapPower(floor: number, power: number): number {
	return power * (1 + (floor - 1) * TRAP_DEPTH);
}

/**
 * The hit of the spikes on whoever stands at a point, or null where there are none or they are not up.
 * It comes from below: no shield is in its way, and a roll passes over it.
 */
export function spikeHit(
	room: MaybeWorld,
	at: Vector,
	{ floor, time }: { floor: number; time: number },
): Hit | null {
	if (groundAt(room, at) !== "^" || spikesAt(room, time) !== "up") return null;
	return {
		power: trapPower(floor, SPIKES.power),
		direction: { x: 0, y: 0 },
		by: trapBlow("spikes"),
	};
}

/** An arrow from a wall, which wounds the character and the foes. */
export interface TrapArrow extends Arrow {
	trap: true;
}

/**
 * The arrows that leave the slits of a room between two moments of its clock. Nobody shoots in a room
 * without foes, so a cleared one is safe to cross.
 */
export function slitArrows(
	room: MaybeWorld,
	{ floor, from, to }: { floor: number; from: number; to: number },
): TrapArrow[] {
	if (room.world === undefined || room.foes.length === 0) return [];
	return room.world.slits
		.filter(({ offset }) => {
			let count = (time: number) => Math.floor((time - offset) / SLITS.every);
			return to >= offset && count(to) > count(from);
		})
		.map(({ towards, x, y }) => ({
			x,
			y,
			velocity: { x: towards * SLITS.speed, y: 0 },
			power: trapPower(floor, SLITS.power),
			returned: false,
			trap: true,
			by: trapBlow("arrows"),
		}));
}
