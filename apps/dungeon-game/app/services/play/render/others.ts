/**
 * What shows of the other adventurers of a floor: what they left on it, and one who is hurt, sitting out the pain
 * beside a lamp that is seen from across the room. One in a fight is drawn as a companion.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Room } from "~/app/services/game/types";

import { othersIn } from "~/app/services/game/guildmates/others/meeting";
import { lyingFrame } from "~/resources/art/lost";
import { place, sizeOf, snap } from "~/resources/art/sprite";
import { traceDrawing } from "~/resources/art/traces";

import type { Brush, Scene, Standing } from "./scene";

import { drawLying } from "./loot";

/** Whoever is hurt in a room and what was left in it, each to be drawn at its turn, under whoever walks there. */
export function othersStands(brush: Brush, { artwork, game }: Scene, room: Room): Standing[] {
	return othersIn(game, room).flatMap(({ other, trace, x, y }): Standing[] => {
		if (other === undefined) return [];
		let picture =
			trace === undefined
				? artwork.dropped(`hurt-${other}`, () => lyingFrame(other, "lost"))
				: artwork.dropped(`trace-${trace}`, () => traceDrawing(trace));
		if (picture === null) return [];
		if (trace === undefined)
			return [{ y: y - 16, draw: () => drawLying(brush, picture, { x, y }) }];
		let { height, width } = sizeOf(picture);
		let draw = () => place(brush.context, picture, snap(x - width / 2), snap(y - height + 2));
		return [{ y: y - 16, draw }];
	});
}
