/**
 * The door of the lair of Tiamat in the far wall of the room it is in: its seals as they are lit, its leaves sliding
 * apart when the key turns, and the stair behind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Room, Vector } from "~/app/services/game/types";
import type { Picture } from "~/resources/art/sprite";
import type { WorldPicture } from "~/resources/art/strata/pictures";
import type { Stone } from "~/resources/art/tiamat/door";

import { doorOf } from "~/app/services/game/tiamat/lair";
import { sealsOf } from "~/app/services/game/tiamat/seals";
import { DETAIL, showPixels, snap } from "~/resources/art/sprite";
import { ARCH, DOOR_SIZE, paintDoor, SEAL_SPOTS } from "~/resources/art/tiamat/door";

import type { Brush, Scene } from "./scene";

/** The seconds the leaves take to slide apart. */
const OPENS = 1.6;

/** How long the lock shines before the leaves move, as a share of the opening. */
const TURNS = 0.25;

/** The door shut and open, with the seals they were painted with. */
interface Painted {
	name: string;
	shut: Picture;
	open: Picture;
}

/** The door of each stone, painted again when a seal lights or the key turns. */
const DOORS = new WeakMap<Stone, Painted>();

/** Since when each door is open, or null while it is shut. */
const MOMENTS = new WeakMap<Room, { since: number | null }>();

/** The door with its seals, on the stone of the room. */
function paintedOf(stone: Stone, lit: ReadonlyArray<boolean>, hasKey: boolean): Painted {
	let name = `${lit.join()}/${hasKey}`;
	let known = DOORS.get(stone);
	if (known?.name === name) return known;
	let state = { lit, hasKey, stone };
	let painted = {
		name,
		shut: showPixels(paintDoor({ ...state, isOpen: false })),
		open: known?.open ?? showPixels(paintDoor({ ...state, isOpen: true })),
	};
	DOORS.set(stone, painted);
	return painted;
}

/** How far the leaves of a door are apart, from 0 to 1; one seen open for the first time already is. */
function shareOf(room: Room, isOpen: boolean, time: number): number {
	let known = MOMENTS.get(room);
	if (known === undefined) {
		known = { since: isOpen ? -Infinity : null };
		MOMENTS.set(room, known);
	}
	if (isOpen) known.since ??= time;
	else known.since = null;
	if (known.since === null) return 0;
	let share = (time - known.since) / OPENS;
	return Math.min(1, Math.max(0, (share - TURNS) / (1 - TURNS)));
}

/** Keeps what is drawn next inside the arch, from the upper left corner of the door. */
function clipArch(context: CanvasRenderingContext2D, { x, y }: Vector): void {
	let [half, spring] = [ARCH.leaves / DETAIL, ARCH.spring / DETAIL];
	let middle = x + DOOR_SIZE.width / DETAIL / 2;
	let rise = (half * ARCH.rise) / ARCH.across;
	context.beginPath();
	context.ellipse(middle, y + spring, half, rise, 0, Math.PI, 0);
	context.lineTo(middle + half, y + 46);
	context.lineTo(middle - half, y + 46);
	context.closePath();
	context.clip();
}

/** Draws the door of the lair on the wall of a room that has it. */
export function drawLairDoor(
	{ context }: Brush,
	{ game, time }: Scene,
	room: Room,
	{ stratum }: WorldPicture,
): void {
	let door = doorOf(room);
	if (door === undefined) return;
	let isOpen = door.used === true;
	let lit = sealsOf(game.seed, game.progress.world);
	let { open, shut } = paintedOf(stratum.stone, lit, isOpen);
	let [width, height] = [DOOR_SIZE.width / DETAIL, DOOR_SIZE.height / DETAIL];
	let corner = { x: door.x - width / 2, y: 0 };
	let share = shareOf(room, isOpen, time);
	context.drawImage(share === 0 ? shut : open, corner.x, corner.y, width, height);
	if (share === 0 || share === 1) return;
	let gap = snap(share * (ARCH.leaves / DETAIL));
	context.save();
	clipArch(context, corner);
	let half = DOOR_SIZE.width / 2;
	for (let [side, from] of [
		[-1, 0],
		[1, half],
	] as const) {
		let x = corner.x + from / DETAIL + side * gap;
		context.drawImage(shut, from, 0, half, DOOR_SIZE.height, x, corner.y, width / 2, height);
	}
	context.restore();
}

/** Where the seals that shine on the door of a room are, which can be seen in the dark. */
export function sealLightsOf({ game }: Scene, room: Room): Vector[] {
	let door = doorOf(room);
	if (door === undefined || door.used === true) return [];
	let lit = sealsOf(game.seed, game.progress.world);
	return SEAL_SPOTS.filter((_, head) => lit[head]).map(([across, down]) => ({
		x: door.x + across / DETAIL,
		y: down / DETAIL,
	}));
}
