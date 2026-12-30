/**
 * The soft light the largest monsters carry. The light of the character reaches only a part of a body that
 * size, so each has one as wide and as high as itself, which moves with it and leaves the rest in the dark.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe, FoeSpecies, Vector } from "~/app/services/game/types";

import { APPEARS } from "~/app/services/game/lords/balance";
import { isHidden as isCovered } from "~/app/services/game/world/conditions";
import { isIn } from "~/app/services/game/world/leavings";

import type { Scene } from "./scene";

import { aftermathOf, BODY } from "./aftermath";
import { scaleOf } from "./creatures";
import { queenLightOf } from "./tiamat";

/** The space a body takes with its wings and heads: from its middle to a side, and from its feet up, in units. */
interface Extent {
	aside: number;
	up: number;
}

/** Any grown dragon, with its wings open. */
const DRAGON: Extent = { aside: 80, up: 122 };

/** The monsters with a light, by how much of a dark room they fill. */
const LARGEST: Readonly<Partial<Record<FoeSpecies, Extent>>> = {
	"red-dragon": DRAGON,
	"blue-dragon": DRAGON,
	"white-dragon": DRAGON,
	"black-dragon": DRAGON,
	"green-dragon": DRAGON,
	fafnir: { aside: 82, up: 126 },
	typhon: { aside: 92, up: 128 },
	leviathan: { aside: 118, up: 104 },
	lindorm: { aside: 68, up: 136 },
	nidhogg: { aside: 103, up: 105 },
	ladon: { aside: 83, up: 140 },
	ifrit: { aside: 34, up: 96 },
	gnome: { aside: 52, up: 72 },
	sylph: { aside: 48, up: 86 },
	undine: { aside: 46, up: 82 },
	jokul: { aside: 62, up: 96 },
	raiju: { aside: 76, up: 92 },
	erebus: { aside: 50, up: 100 },
	lucero: { aside: 48, up: 106 },
	hydra: { aside: 44, up: 62 },
	"common-hydra": { aside: 36, up: 50 },
	cerberus: { aside: 34, up: 50 },
	"greater-demon": { aside: 34, up: 60 },
	"gel-cube": { aside: 28, up: 36 },
};

/** The light of a body: its middle in the room, how far it reaches each way, and how strong it is, up to 1. */
export interface BodyLight extends Vector {
	across: number;
	down: number;
	strength: number;
}

/** The light of a body on its feet or on the floor, or null for one that has none. */
function lightOf(foe: Foe, strength: number): BodyLight | null {
	let extent = LARGEST[foe.species];
	if (extent === undefined) return null;
	let scale = scaleOf(foe);
	let half = (extent.up / 2) * scale;
	return { x: foe.x, y: foe.y - half, across: extent.aside * scale, down: half, strength };
}

/** Whether nothing of a foe shows: it is out of reach, waits under leaves, or is a black dragon in its own shade. */
function isUnseen({ room }: Scene["game"], foe: Foe): boolean {
	if (foe.mind?.hidden === true) return true;
	if (foe.action.kind === "idle" && isCovered(room, foe)) return true;
	return foe.species === "black-dragon" && isIn(room, "shade", foe);
}

/** The lights of the largest monsters of the room, and of the ones that have just fallen until they fade. */
export function bodyLightsOf(scene: Scene): BodyLight[] {
	let { game, time } = scene;
	let standing = game.room.foes.filter((foe) => !isUnseen(game, foe)).map((foe) => lightOf(foe, 1));
	let { rising } = game.room;
	if (rising !== undefined) standing.push(lightOf(rising.lord, rising.time / APPEARS.time));
	let fallen = aftermathOf(scene).bodies.map(({ foe, since }) =>
		lightOf(foe, Math.min(1, Math.max(0, (BODY.stays - (time - since)) / BODY.fades))),
	);
	return [...standing, ...fallen, queenLightOf(game.room)].filter((light) => light !== null);
}
