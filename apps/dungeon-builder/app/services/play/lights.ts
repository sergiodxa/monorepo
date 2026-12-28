/**
 * What shines in the dungeon: the core by how full it is, the ánimas, the torches of whoever comes in, and
 * the gold that lures them. A thief carries no torch.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Adventurer, ClassId, Point } from "~/app/services/game/types";

import type { FloorWorld } from "./floors";
import type { Light } from "./light";

import { centerOf } from "./iso";

const ETHER = [0.32, 0.92, 0.9] as const;
const FIRE = [1, 0.66, 0.36] as const;
const GOLD = [1, 0.78, 0.34] as const;
const DUSK = [0.62, 0.66, 0.9] as const;
const COLD = [0.5, 0.68, 1] as const;
const EMBER = [0.9, 0.34, 0.3] as const;

/** The light each class carries. */
const CARRIED: Record<ClassId, Omit<Light, "x" | "y"> | null> = {
	warrior: { color: FIRE, radius: 3.8, power: 0.85 },
	mage: { color: ETHER, radius: 2.4, power: 0.5 },
	cleric: { color: FIRE, radius: 3.2, power: 0.7 },
	thief: null,
};

/** Every light there is on a floor now. `beat` counts up slowly, and makes the torches waver. */
export function lightsOf(world: FloorWorld, beat: number): Light[] {
	let { core, entrance } = world;
	let fullness = world.capacity === 0 ? 0 : world.ether / world.capacity;
	let lights: Light[] = [
		world.isLast
			? {
					...centerOf(core),
					color: ETHER,
					radius: 4.2 + fullness * 2,
					power: 0.75 + fullness * 0.45,
				}
			: { ...centerOf(core), color: COLD, radius: 3, power: 0.6 },
		{ ...centerOf(entrance), color: world.isFirst ? DUSK : COLD, radius: 3.4, power: 0.7 },
	];
	world.tiles.forEach(({ piece }, index) => {
		if (piece === null) return;
		let at = { x: (index % world.width) + 0.5, y: Math.floor(index / world.width) + 0.5 };
		if (piece.id === "chest" && piece.gold > 0) {
			lights.push({ ...at, color: GOLD, radius: 2.6, power: 0.6 });
		}
		if (piece.id === "nest") lights.push({ ...at, color: EMBER, radius: 2.4, power: 0.5 });
	});
	for (let one of world.adventurers) {
		let carried = CARRIED[one.class];
		if (carried === null) continue;
		let waver = (beat + seedOf(one)) % 3 === 0 ? 0.94 : 1;
		lights.push({ ...placeOf(one), ...carried, radius: carried.radius * waver });
	}
	for (let anima of world.animas) {
		lights.push({ ...placeOf(anima), color: ETHER, radius: 2.4, power: 0.65 });
	}
	for (let left of world.belongings) {
		if (left.kind === "gold")
			lights.push({ ...placeOf(left), color: GOLD, radius: 1.3, power: 0.35 });
	}
	return lights;
}

function placeOf({ x, y }: Point): Point {
	return { x, y };
}

/** A number of each adventurer, so their torches do not waver together. */
function seedOf({ id }: Adventurer): number {
	return id.charCodeAt(id.length - 1);
}
