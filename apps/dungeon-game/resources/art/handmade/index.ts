/**
 * The scenery of the rooms made by hand, as tiles painted with the ones of the styles that can have it, and where each
 * tile goes in its room.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { HandmadeId } from "~/app/services/game/world/handmade";
import type { StyleId } from "~/app/services/game/world/types";

import { TILE } from "~/app/services/game/floor";
import { HANDMADE_OF } from "~/app/services/game/world/handmade";

import type { Placement } from "../layout";
import type { Kit } from "../strata/kit";
import type { Stand } from "../town/build";
import type { TownLight } from "../town/lights";

import { joinKits } from "../strata/kit";
import { Stack } from "../town/build";

import type { Prop, Scenery } from "./scenery";

import { BELL } from "./bell";
import { COLOSSUS } from "./colossus";
import { CRUCIBLE } from "./crucible";
import { FOUNTAIN } from "./fountain";
import { MUSHROOM } from "./mushroom";
import { TRAIN } from "./train";
import { TRUNK } from "./trunk";
import { WRECK } from "./wreck";

/** The scenery of each room. */
export const SCENERIES: Readonly<Record<HandmadeId, Scenery>> = {
	train: TRAIN,
	colossus: COLOSSUS,
	mushroom: MUSHROOM,
	trunk: TRUNK,
	wreck: WRECK,
	bell: BELL,
	crucible: CRUCIBLE,
	fountain: FOUNTAIN,
};

/** The name of a drawing among the tiles of its stratum. */
function tileOf(id: HandmadeId, { name }: Prop): string {
	return `made-${id}-${name}`;
}

/** Adds to the tiles of a style the ones of the rooms made by hand it can have. */
export function withHandmade(kit: Kit, style: StyleId): Kit {
	let props = HANDMADE_OF[style].flatMap((id) => {
		let { flat, stands } = SCENERIES[id];
		return [...flat, ...stands].map((prop) => ({ id, prop }));
	});
	return joinKits(
		kit,
		...props.map(({ id, prop }) => {
			let drawing = prop.draw();
			return { tiles: drawing.cut(tileOf(id, prop)), palette: drawing.palette };
		}),
	);
}

/** Where everything of a room made by hand goes, or nothing in any other room. */
export function layHandmade(id: HandmadeId | undefined): {
	ground: Placement[];
	stands: Stand[];
	lamps: ReadonlyArray<TownLight>;
} {
	if (id === undefined) return { ground: [], stands: [], lamps: [] };
	let { flat, lamps, stands } = SCENERIES[id];
	let build = (prop: Prop) =>
		new Stack(prop.row + prop.rows - 1)
			.piece(tileOf(id, prop), prop.column, prop.row, prop.columns, prop.rows)
			.stand();
	return { ground: flat.flatMap((prop) => build(prop).tiles), stands: stands.map(build), lamps };
}

/** What of a wall is behind the scenery of a room made by hand, where crystal would shine through it. */
export function coveredBy(
	id: HandmadeId | undefined,
	things: ReadonlyArray<Placement>,
): ReadonlySet<Placement> {
	let props = id === undefined ? [] : SCENERIES[id].stands;
	let isBehind = ({ x, y }: Placement) =>
		props.some(
			({ column, columns, row, rows }) =>
				x >= column * TILE &&
				x < (column + columns) * TILE &&
				y >= row * TILE &&
				y < (row + rows) * TILE,
		);
	return new Set(things.filter(isBehind));
}
