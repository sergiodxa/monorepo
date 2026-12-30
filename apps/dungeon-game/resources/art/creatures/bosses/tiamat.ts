/**
 * Each head of Tiamat on its own, as the bestiary and the wiki show it: its neck comes out of a small circle like the one
 * of her lair. In a fight she is put together from the pieces of all of her instead.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { HeadSpecies } from "~/app/services/game/tiamat/kinds";
import type { HeadPose } from "~/app/services/game/tiamat/poses";

import type { CreatureDrawing, CreaturePose, Moment } from "../creature";
import type { Figure, Point } from "../figure";

import { drawAlong } from "../../tiamat/queen/necks";
import { COLORS } from "../../tiamat/queen/parts";
import { ownCoatsOf } from "../creature";
import { flat, limb } from "../figure";

import { canvasOf } from "./great";

const CANVAS = { width: 156, height: 150, feet: [78, 134], scale: 1 } as const;
const { figure, size } = canvasOf(CANVAS);

/** The circle a neck comes out of: half across and half down. */
const RING = { across: 27, down: 7 } as const;

/** A place by how far it is from the feet: ahead of them, and over the floor. */
function at(across: number, up: number): Point {
	return [CANVAS.feet[0] + across, CANVAS.feet[1] - up];
}

/** What a head does in each pose of a creature. */
const HELD: Readonly<Partial<Record<CreaturePose, HeadPose>>> = {
	signal: "signal",
	attack: "strike",
	stagger: "hurt",
	tired: "tired",
	fall: "tired",
};

/** Where the bend of a neck and its head go from the front and from a side, by what the head does. */
const PLACES: Readonly<Record<HeadPose, { front: [Point, Point]; side: [Point, Point] }>> = {
	rest: { front: [at(3, 46), at(0, 66)], side: [at(-14, 54), at(2, 68)] },
	signal: { front: [at(5, 50), at(0, 74)], side: [at(-20, 56), at(-6, 74)] },
	strike: { front: [at(-7, 44), at(0, 42)], side: [at(-4, 56), at(22, 44)] },
	hurt: { front: [at(9, 46), at(7, 68)], side: [at(-20, 50), at(-6, 64)] },
	tired: { front: [at(-13, 42), at(3, 28)], side: [at(-2, 48), at(20, 28)] },
};

/** Half of the edge of the circle: the far one, or the near one that the neck comes out behind. */
function edgeOf(way: number): Point[] {
	return Array.from({ length: 15 }, (_, step): Point => {
		let turn = Math.PI * (step / 14);
		return at(-Math.cos(turn) * RING.across, Math.sin(turn) * RING.down * way);
	});
}

/** Draws a head in a moment. */
function drawHeadAlone(index: number, moment: Moment): Figure {
	let own = figure();
	let { frame, pose, sink, view } = moment;
	let held = HELD[pose] ?? "rest";
	let [bend, head] = PLACES[held][view === "side" ? "side" : "front"];
	let low = sink * 0.8 + (pose === "fall" && frame === 1 ? 5 : 0);
	let reach = pose === "attack" ? frame * 3 : 0;
	let back = pose === "signal" ? frame * 2 : 0;
	let end: Point = [head[0] + (view === "side" ? reach - back : 0), head[1] + low + reach - back];
	let [far, near] = [edgeOf(1), edgeOf(-1)];
	own.draw(flat([...far, ...[...near].reverse()], "p"), limb(far, 1.4, 1.4, "g"));
	drawAlong(
		own,
		{ frame, index, phase: 0, pose: held, view },
		{
			joints: [at(0, -2), at(view === "side" ? -9 : -3, 22), [bend[0], bend[1] + low / 2], end],
			mouth: () => {
				let cover = [at(RING.across, -30), at(-RING.across, -30)];
				own.mark(flat([...near, ...cover], "."));
				own.draw(limb(near, 1.4, 1.4, "gh"));
			},
		},
	);
	return own;
}

/** The drawing of a head by its place among the five. */
function alone(index: number): CreatureDrawing {
	return {
		...size,
		shadow: 0,
		rest: null,
		draw: (moment) => drawHeadAlone(index, moment),
		palettes: ownCoatsOf(COLORS),
	};
}

/** The drawings of the five heads. */
export const TIAMAT_DRAWINGS: Readonly<Record<HeadSpecies, CreatureDrawing>> = {
	"tiamat-red": alone(0),
	"tiamat-blue": alone(1),
	"tiamat-white": alone(2),
	"tiamat-black": alone(3),
	"tiamat-green": alone(4),
};
