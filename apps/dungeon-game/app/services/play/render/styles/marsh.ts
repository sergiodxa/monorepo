/**
 * The puffballs of the marsh in a room as they wait, swell and lie empty, with the faint light of the whole ones,
 * and the tongues of the Giant Toad and its king.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Puffs } from "~/app/services/game/styles/marsh/puffs";
import type { Foe, FoeSpecies, Room, Vector } from "~/app/services/game/types";

import { SPECIES } from "~/app/services/game/foes/species";
import { snap } from "~/resources/art/sprite";

import type { Brush } from "../scene";

import { nearness } from "../../event-sounds";
import { drawEffectAt } from "../studio";

import type { StyleStage } from "./stage";

/** How far the light of a whole puffball reaches, and of one about to burst, as shares of that of a fire. */
const SHINE = { whole: 0.1, swelling: 0.3 } as const;

/** The tongue of each one: the move it goes out in, how high over its feet it comes out, and how thick it is. */
const TONGUES: Partial<Record<FoeSpecies, { move: string; lift: number; thick: number }>> = {
	toad: { move: "toad-tongue", lift: 9, thick: 2 },
	"toad-king": { move: "king-tongue", lift: 27, thick: 4 },
};

/** The colors of a tongue. */
const TONGUE = { edge: "#5c1830", skin: "#f07090", shine: "#ffc0c8" } as const;

/** Whether a burst puffball is still about to let its spores out. */
function isSwelling({ bursts = [] }: Room, { x, y }: Vector): boolean {
	return bursts.some((burst) => burst.x === x && burst.y === y && burst.time < burst.lands);
}

/** Draws the tongue of a toad from its mouth to as far as it has gone, out and back. */
function drawTongue({ context }: Brush, foe: Foe): void {
	let { action } = foe;
	let tongue = TONGUES[foe.species];
	if (tongue === undefined || action.kind !== "act" || action.move !== tongue.move) return;
	let move = SPECIES[foe.species].moves.find(({ id }) => id === tongue.move);
	if (move?.kind !== "sweep") return;
	let share = Math.min(1, action.time / action.length);
	let far = move.reach * Math.sin(Math.min(1, share * 1.15 + 0.1) * Math.PI * 0.86);
	let { aim } = action;
	context.save();
	for (let [paint, thick] of [
		[TONGUE.edge, tongue.thick + 1],
		[TONGUE.skin, tongue.thick],
	] as const) {
		context.fillStyle = paint;
		for (let along = 8; along <= far; along++) {
			let tip = far - along < 5 ? 1.5 : 0;
			let half = thick + tip;
			let sag = Math.sin((along / far) * Math.PI) * 2;
			context.fillRect(
				snap(foe.x + aim.x * along - half / 2),
				snap(foe.y - tongue.lift + aim.y * along + sag - half / 2),
				half,
				half,
			);
		}
	}
	context.fillStyle = TONGUE.shine;
	context.fillRect(
		snap(foe.x + aim.x * far - 1),
		snap(foe.y - tongue.lift + aim.y * far - 1),
		1,
		1,
	);
	context.restore();
}

/** The detail in a room. */
export const MARSH_STAGE: StyleStage<Puffs> = {
	sounds: ["marsh-swell"],
	/** The torn skins, flat on the floor. */
	ground(brush, { laid, room, spent }) {
		for (let index of spent) {
			let at = laid.things[index];
			if (at !== undefined && !isSwelling(room, at))
				drawEffectAt(brush, "marsh/puff-husk", at, { time: 0 });
		}
	},
	/** The whole ones, and the ones about to burst. */
	standing(brush, { clock, laid, room, spent }) {
		return laid.things.flatMap((at, index) => {
			let swells = spent.includes(index);
			if (swells && !isSwelling(room, at)) return [];
			let name = swells ? "marsh/puff-swell" : "marsh/puff";
			let draw = () => void drawEffectAt(brush, name, at, { time: clock + index * 0.4 });
			return [{ y: at.y, draw }];
		});
	},
	/** The tongue of a toad, from its mouth. */
	over(brush, _scene, foe) {
		drawTongue(brush, foe);
	},
	/** The light of the ones that still hold their spores. */
	lights({ laid, room, spent }) {
		return laid.things.flatMap(({ x, y }, index) => {
			let swells = spent.includes(index);
			if (swells && !isSwelling(room, { x, y })) return [];
			return [{ glow: "nature", x, y: y - 6, size: swells ? SHINE.swelling : SHINE.whole }];
		});
	},
	/** The skin of each one stretching as it is set off. */
	hear({ hero, room }, { from, laid, to }) {
		let seconds = to - from;
		return (room.bursts ?? []).flatMap((burst) => {
			if (!laid.things.some(({ x, y }) => x === burst.x && y === burst.y)) return [];
			let volume = nearness(hero, burst);
			return burst.time < seconds * 0.99 ? [["marsh-swell", 0.6 * volume]] : [];
		});
	},
};
