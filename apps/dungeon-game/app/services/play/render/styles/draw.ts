/**
 * Asks the style of a room for its part of a frame and of what is heard. A room without a detail answers nothing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "~/app/services/game/engine";
import type { Foe, Room, Vector } from "~/app/services/game/types";
import type { Placement } from "~/resources/art/layout";

import { TILE } from "~/app/services/game/floor";

import type { Sound } from "../../event-sounds";
import type { SpellLight } from "../magic/drawing";
import type { Brush, Scene, Standing } from "../scene";

import type { Shown, StyleStage } from "./stage";

import { STAGES } from "./index";

/** The stage of the detail of a room, or null where a style laid nothing. */
function stageIn({ world }: Room): StyleStage | null {
	let detail = world?.detail ?? null;
	return detail === null ? null : STAGES[detail.style];
}

/** The detail of a room as a style reads it. */
function shownIn(scene: Scene, room: Room, put: Shown<object>["put"]): Shown<object> {
	let { laid, spent } = room.world!.detail!;
	return { laid, spent, clock: room === scene.game.room ? scene.game.clock : 0, room, scene, put };
}

/** Puts tiles of the stratum of the room the character is in. */
function putterOf({ context }: Brush, { artwork, game }: Scene): Shown<object>["put"] {
	let { world } = artwork.roomOf(game.room, game);
	return (tile, at: Vector) => world?.stratum.sheet.draw(context, { tile, ...at });
}

/** Draws what the detail of a room leaves flat on its floor. */
export function drawDetailGround(
	brush: Brush,
	scene: Scene,
	room: Room,
	put: (tile: Placement) => void,
): void {
	let shown = () => shownIn(scene, room, (tile, at) => put({ tile, ...at }));
	stageIn(room)?.ground?.(brush, shown());
}

/** What the detail of the room has standing or moving, each at its turn. */
export function detailsOf(brush: Brush, scene: Scene): Standing[] {
	let { room } = scene.game;
	return stageIn(room)?.standing?.(brush, shownIn(scene, room, putterOf(brush, scene))) ?? [];
}

/** Draws over a foe whatever the monsters of every style do with it. */
export function drawOverFoe(brush: Brush, scene: Scene, foe: Foe): void {
	for (let stage of Object.values(STAGES)) stage.over?.(brush, scene, foe);
}

/** Draws over the dark what the monsters of every style warn of with a foe. */
export function drawFoeTells(brush: Brush, scene: Scene, foe: Foe): void {
	for (let stage of Object.values(STAGES)) stage.tells?.(brush, scene, foe);
}

/** Draws over the dark what warns of the detail. */
export function drawDetailSigns(brush: Brush, scene: Scene): void {
	let { room } = scene.game;
	stageIn(room)?.signs?.(brush, shownIn(scene, room, putterOf(brush, scene)));
}

/** The light the detail of the room gives. */
export function detailLights(scene: Scene): SpellLight[] {
	let { room } = scene.game;
	let nothing = (): void => undefined;
	return stageIn(room)?.lights?.(shownIn(scene, room, nothing)) ?? [];
}

/** What is heard of the detail of the room between two of its moments. */
export function hearDetail(game: Game, from: number, to: number): Sound[] {
	let detail = game.room.world?.detail ?? null;
	if (detail === null || to <= from) return [];
	let { laid, spent } = detail;
	return STAGES[detail.style].hear?.(game, { laid, spent, from, to }) ?? [];
}

/** The sounds the detail of a room can make. */
export function detailSounds(room: Room): ReadonlyArray<Sound[0]> {
	return stageIn(room)?.sounds ?? [];
}

/** The corner of the tile at a column and a row. */
export function cornerOf(column: number, row: number): Vector {
	return { x: column * TILE, y: row * TILE };
}
