/**
 * The belts of the City of Bronze in a room: their slats going round as fast as they carry, the rollers at their
 * ends, and the rattle of them when somebody is close.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Belt, Belts } from "~/app/services/game/styles/bronze/belts";
import type { Vector } from "~/app/services/game/types";

import { TILE } from "~/app/services/game/floor";
import { BELT } from "~/app/services/game/styles/bronze/belts";
import { BELT_FRAMES } from "~/resources/art/styles/bronze/look";

import { nearness } from "../../event-sounds";
import { FLOOR } from "../marks";

import type { StyleStage } from "./stage";

/** How far a belt goes until it looks as it did, in pixels: the space between two of its slats. */
const SLAT = 8;

/** How often a belt rattles, in seconds, and from how close it is heard. */
const RATTLE = { every: 0.62, near: 56 } as const;

/** Where a belt carries, as its tiles name it. */
function wayOf({ along, way }: Belt): "right" | "left" | "down" | "up" {
	if (along === "x") return way === 1 ? "right" : "left";
	return way === 1 ? "down" : "up";
}

/** The corner of one of the tiles of a belt. */
function tileOf({ along, line }: Belt, tile: number): Vector {
	return along === "x" ? { x: tile * TILE, y: line * TILE } : { x: line * TILE, y: tile * TILE };
}

/** The point of a belt closest to somebody. */
function closest({ along, from, line, to }: Belt, one: Vector): Vector {
	let far = Math.min((to + 1) * TILE, Math.max(from * TILE, one[along]));
	let middle = (line + 0.5) * TILE;
	return along === "x" ? { x: far, y: middle } : { x: middle, y: far };
}

/** The detail in a room. */
export const BRONZE_STAGE: StyleStage<Belts> = {
	sounds: ["bronze-belt"],
	/** The belts as they are in a room seen from outside, still. */
	ground(_brush, { laid, put }) {
		for (let belt of laid.belts)
			for (let tile = belt.from; tile <= belt.to; tile++)
				put(`belt-${wayOf(belt)}-0`, tileOf(belt, tile));
	},
	/** The slats, which move as far as whoever stands on them. */
	standing(_brush, { clock, laid, put }) {
		let gone = ((clock * BELT.speed) % SLAT) / SLAT;
		let frame = Math.floor(gone * BELT_FRAMES);
		return laid.belts.map((belt) => ({
			y: FLOOR - 1,
			draw: () => {
				for (let tile = belt.from; tile <= belt.to; tile++)
					put(`belt-${wayOf(belt)}-${frame}`, tileOf(belt, tile));
				let [start, end] = belt.along === "x" ? ["left", "right"] : ["up", "down"];
				put(`roller-${start}`, tileOf(belt, belt.from));
				put(`roller-${end}`, tileOf(belt, belt.to));
			},
		}));
	},
	/** Rattles while somebody is close, louder the closer they are. */
	hear({ hero }, { from, laid, to }) {
		if (Math.floor(from / RATTLE.every) === Math.floor(to / RATTLE.every)) return [];
		let far = Math.min(
			...laid.belts.map((belt) => {
				let at = closest(belt, hero);
				return Math.hypot(at.x - hero.x, at.y - hero.y);
			}),
		);
		if (far > RATTLE.near) return [];
		let [belt] = [...laid.belts].sort((one, other) => {
			let [a, b] = [closest(one, hero), closest(other, hero)];
			return Math.hypot(a.x - hero.x, a.y - hero.y) - Math.hypot(b.x - hero.x, b.y - hero.y);
		});
		let volume = nearness(hero, closest(belt!, hero)) * (1 - far / RATTLE.near);
		return volume > 0.02 ? [["bronze-belt", 0.3 * volume]] : [];
	},
};
