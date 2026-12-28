/**
 * Small matches for the tests: a pack ready to play, and a flat match where a test puts what it needs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";

import type { Pack, PackSource } from "~/app/services/engine/pack";
import type { Entity } from "~/app/services/engine/types";

import { place } from "~/app/services/engine/extensions/build";
import { Match } from "~/app/services/engine/match";
import { middleOf } from "~/app/services/engine/math";
import { readPack } from "~/app/services/packs";

/** A pack that has to be right. */
export function packOf(source: PackSource): Pack {
	let pack = readPack(source);
	if (isFailure(pack)) throw pack.error;
	return pack.data;
}

/** A match on bare ground: no stains, no deposits but the ones a test puts. */
export class Arena {
	readonly match: Match;

	constructor(source: PackSource, factions: string[], change: Partial<PackSource> = {}) {
		let pack = packOf({
			...source,
			map: { ...source.map, patches: [], near: [], wild: [] },
			...change,
		});
		this.match = Match.create(pack, {
			seed: "arena",
			size: 48,
			players: factions.map((faction) => ({ faction, computer: null })),
		});
	}

	get world() {
		return this.match.world;
	}

	/** Puts a unit in the middle of a tile. */
	unit(type: string, owner: number, x: number, y: number): Entity {
		return this.world.create(type, owner, middleOf(x), middleOf(y));
	}

	/** Puts a finished building with its corner on a tile. */
	building(type: string, owner: number, left: number, top: number, isTurned = false): Entity {
		return place(this.world, owner, type, { left, top, isTurned });
	}

	/** Lets seconds go by. */
	wait(seconds: number): void {
		for (let tick = 0; tick < seconds * 20; tick++) this.match.step();
	}

	/** Lets time go by until something is so, or fails after some seconds. */
	until(isSo: () => boolean, seconds = 60): number {
		for (let tick = 0; tick < seconds * 20; tick++) {
			if (isSo()) return tick / 20;
			this.match.step();
		}
		throw new Error(`Nothing after ${seconds} seconds`);
	}
}
