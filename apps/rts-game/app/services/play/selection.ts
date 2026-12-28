/**
 * What the player has picked: with a click, a box, a number or by asking for who is idle. Units go before
 * buildings, and what is not theirs can only be looked at, one at a time.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Entity } from "~/app/services/engine/types";
import type { World } from "~/app/services/engine/world";

import { GATHER } from "~/app/services/engine/extensions/economy";
import { MOVE } from "~/app/services/engine/extensions/move";
import { areaOf, STRUCTURE } from "~/app/services/engine/extensions/structure";
import { ONE } from "~/app/services/engine/math";
import { RISE, TILE } from "~/resources/art/draw";

import type { Camera, Place } from "./camera";
import type { Scene } from "./scene";

/** The most units in one selection. */
const MOST = 60;

/** Half the width of a unit and its height under the pointer, in pixels at the usual size. */
const BODY = { half: 12, tall: 36 } as const;

/** How high over its ground a building answers to the pointer, in tiles, for each tile of its sides, halved. */
const WALL = 0.42;

/** What is picked in a match. */
export class Selection {
	readonly ids = new Set<number>();
	#groups = new Map<string, number[]>();

	constructor(
		private readonly world: World,
		private readonly player: number,
		private readonly camera: Camera,
		private readonly scene: Scene,
	) {}

	/** What is picked and still stands. */
	get entities(): Entity[] {
		return [...this.ids]
			.map((id) => this.world.entities.get(id))
			.filter((entity) => entity !== undefined);
	}

	/** Whether what is picked takes orders from the player. */
	get isOwn(): boolean {
		return this.entities.some(({ owner }) => owner === this.player);
	}

	/** Forgets what died, or left the sight of the player. */
	refresh(): void {
		for (let id of this.ids) {
			let entity = this.world.entities.get(id);
			if (entity === undefined || !this.scene.isInSight(entity)) this.ids.delete(id);
		}
		if (this.ids.size < 2) return;
		for (let entity of this.entities) {
			if (entity.owner !== this.player) this.ids.delete(entity.id);
		}
	}

	/** Picks these, in place of what was or with it. */
	pick(entities: ReadonlyArray<Entity>, isAdding = false): void {
		if (!isAdding) this.ids.clear();
		for (let { id } of entities.slice(0, MOST - this.ids.size)) this.ids.add(id);
	}

	/** What is under a pixel, the nearest to the eye first. */
	under(x: number, y: number): Entity | null {
		let best: { entity: Entity; rank: number } | null = null;
		let ground = this.camera.toMap(x, y);
		for (let entity of this.world.near(ground.x * ONE, ground.y * ONE, 6 * ONE)) {
			let rank = this.#rankOf(entity, { x, y });
			if (rank === null || (best !== null && best.rank >= rank)) continue;
			if (this.scene.isInSight(entity)) best = { entity, rank };
		}
		return best?.entity ?? null;
	}

	/** Picks with a click: what is there, or one more, or one less. */
	click({ x, y }: Place, isAdding: boolean): void {
		let entity = this.under(x, y);
		if (entity === null) {
			if (!isAdding) this.ids.clear();
			return;
		}
		if (isAdding && this.ids.has(entity.id)) {
			this.ids.delete(entity.id);
			return;
		}
		this.pick([entity], isAdding && entity.owner === this.player && this.isOwn);
	}

	/** Picks every one on the page of the type under a pixel. */
	clickAll({ x, y }: Place): void {
		let entity = this.under(x, y);
		if (entity === null || entity.owner !== this.player) return;
		this.pick(this.#onPage().filter(({ type }) => type === entity.type));
	}

	/** Picks the units inside a box, or the buildings when it has none. */
	drag(from: Place, to: Place, isAdding: boolean): void {
		let [left, right] = [Math.min(from.x, to.x), Math.max(from.x, to.x)];
		let [top, bottom] = [Math.min(from.y, to.y), Math.max(from.y, to.y)];
		let inside = this.#onPage().filter((entity) => {
			let spot = this.#bodyOf(entity);
			return spot.x > left && spot.x < right && spot.y > top && spot.y < bottom;
		});
		let units = inside.filter((entity) => MOVE.id in entity.parts);
		let fighters = units.filter((entity) => !(GATHER.id in entity.parts));
		let best = [fighters, units, inside].find((group) => group.length > 0) ?? [];
		if (best.length > 0 || !isAdding) this.pick(best, isAdding);
	}

	/** Keeps what is picked under a number. */
	keep(number: string): void {
		if (this.isOwn) this.#groups.set(number, [...this.ids]);
	}

	/** Picks what a number keeps, answering whether it was already picked, which asks to go there. */
	recall(number: string): boolean {
		let group = (this.#groups.get(number) ?? [])
			.map((id) => this.world.entities.get(id))
			.filter((entity) => entity !== undefined && entity.owner === this.player) as Entity[];
		if (group.length === 0) return false;
		let isSame = group.length === this.ids.size && group.every(({ id }) => this.ids.has(id));
		this.pick(group);
		return isSame;
	}

	/** Picks the next worker with nothing to do. */
	nextIdle(): Entity | null {
		let idle = this.idle();
		let last = Math.max(0, ...this.ids);
		let next = idle.find(({ id }) => id > last) ?? idle[0] ?? null;
		if (next !== null) this.pick([next]);
		return next;
	}

	/** The workers with nothing to do. */
	idle(): Entity[] {
		return [...this.world.entities.values()].filter((entity) => {
			return entity.owner === this.player && entity.order === null && GATHER.id in entity.parts;
		});
	}

	/** The player's own on the page. */
	#onPage(): Entity[] {
		return [...this.world.entities.values()].filter((entity) => {
			return entity.owner === this.player && this.camera.shows(this.#bodyOf(entity), 0);
		});
	}

	/** The middle of the body of something on the page. */
	#bodyOf(entity: Entity): Place {
		let place = this.scene.placeOf(entity);
		let { x, y } = this.camera.toPage(place.x, place.y);
		let height = this.scene.heightOf(entity) * RISE + BODY.tall / 2;
		return { x, y: y - height * this.camera.zoom };
	}

	/** How near to the eye something under a pixel is, or null when it is elsewhere. */
	#rankOf(entity: Entity, { x, y }: Place): number | null {
		let place = this.scene.placeOf(entity);
		let config = STRUCTURE.configOf(this.world, entity);
		if (config === undefined) {
			let body = this.#bodyOf(entity);
			let radius = (MOVE.configOf(this.world, entity)?.radius ?? 0) / ONE;
			/** What is larger than a rider, like a ship, answers over all of its length. */
			let half = Math.max(BODY.half * (1 + radius), radius * TILE.width * 0.8);
			let isIn =
				Math.abs(x - body.x) < half * this.camera.zoom &&
				Math.abs(y - body.y) < (BODY.tall / 2 + 5) * this.camera.zoom;
			return isIn ? 1000 + place.x + place.y : null;
		}
		let { height: down, width } = areaOf(this.world, entity);
		let wall = config.isWalkable ? 0 : WALL * ((width + down) / 2) + 0.35;
		for (let height = 0; height <= wall; height += 0.15) {
			let spot = this.camera.toMap(x, y + height * RISE * this.camera.zoom);
			let isIn = Math.abs(spot.x - place.x) < width / 2 && Math.abs(spot.y - place.y) < down / 2;
			if (isIn) return place.x + place.y - (config.isWalkable ? 500 : 0);
		}
		return null;
	}
}
