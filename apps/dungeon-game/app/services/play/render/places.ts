/**
 * The places of a frame: the rooms of a floor with the stone between them, the streets of the town, the
 * inside of its buildings, and everything that stands in them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "~/app/services/game/engine";
import type { CounterId } from "~/app/services/game/homes";
import type { Fixture, Person, Room, Vector } from "~/app/services/game/types";
import type { Artwork } from "~/resources/art/artwork";
import type { View } from "~/resources/art/hero";
import type { Interior } from "~/resources/art/interior/layout";
import type { PersonId } from "~/resources/art/people";
import type { RoomPicture } from "~/resources/art/room";
import type { Picture } from "~/resources/art/sprite";
import type { WorldPicture } from "~/resources/art/strata/pictures";
import type { StandPicture, TownPicture } from "~/resources/art/town/pictures";

import { STATUE_SPOT } from "~/app/services/game/church";
import { collectionFullness } from "~/app/services/game/collection";
import { namesToday } from "~/app/services/game/companions/board";
import { offersToday } from "~/app/services/game/companions/hiring";
import { cornerOf, isDen, SCREEN, spanOf, TILE, WALL_FOOT } from "~/app/services/game/floor";
import { createFoe } from "~/app/services/game/foes/create";
import { homeRoomOf, hasVisitRoom, keeperSpotOf, stageOf } from "~/app/services/game/homes";
import { fullnessOf } from "~/app/services/game/library";
import { OWNERS } from "~/app/services/game/neighborhood/places";
import { lookOf } from "~/app/services/game/neighborhood/town";
import { noticesToday } from "~/app/services/game/notices";
import { darknessAt } from "~/app/services/game/time";
import { DEPTHS } from "~/app/services/game/world/balance";
import { dummyMoment, dummyPush } from "~/app/services/game/yard";
import { lampAt } from "~/resources/art/daylight";
import { boardTile, MOST_PAPERS } from "~/resources/art/interior/board";
import { CANDLE_FRAMES } from "~/resources/art/interior/church";
import { place, sizeOf, snap } from "~/resources/art/sprite";
import { FLAMES } from "~/resources/art/town/rock";
import { dummyFrame } from "~/resources/art/town/services";

import type { Brush, Scene, Standing } from "./scene";

import { castShadow, drawBody, stride } from "./brush";
import { drawWaiting } from "./companions/forerunner";
import { drawCreature } from "./creatures";
import { drawLoot } from "./loot";
import { animalStands, grazerStands } from "./mount";
import { othersStands } from "./others";
import { awaitedStands, keepsakeStands } from "./requests";
import { drawCircleOf } from "./sanctuaries";
import { isApart, MARGIN } from "./scene";
import { drawQueenCircle } from "./tiamat";
import { drawChains, drawWorldGround, marksOf, thicketsOf } from "./world";

/**
 * How see-through something gets while the character is behind it, how fast it changes, and how much
 * of the character it covers first, so the gate stays solid for whoever stands in front of it.
 */
const VEIL = { alpha: 0.55, pace: 0.12, covers: 17 } as const;

/** When the lanterns inside of a building come on at dusk, from 0 to 1. */
export const LANTERN_TURN = 0.2;

/** The puffs of smoke over each chimney, and how high they climb. */
const SMOKE = { puffs: 5, rise: 34, seconds: 4.5 } as const;

/** The fixtures that lie on the floor or are part of the wall; the rest stand, and hide what is behind them. */
const FLAT: ReadonlySet<Fixture["kind"]> = new Set<Fixture["kind"]>([
	"passage",
	"stairs-down",
	"stairs-up",
]);

/** The pillars of a place that has none, as the town. */
const NOTHING: Partial<RoomPicture> & Pick<RoomPicture, "pillars"> & { world?: WorldPicture } = {
	pillars: [],
};

/** How solid each thing that can hide somebody is now, while it changes. */
const VEILS = new WeakMap<object, number>();

/** How solid something is this frame: it turns see-through little by little while the character is behind it. */
function veilOf(
	thing: object,
	hero: Vector,
	{ foot, from, to }: Pick<StandPicture, "foot" | "from" | "to">,
): number {
	let hides =
		hero.y < foot && hero.y - VEIL.covers > from.y && hero.x > from.x + 6 && hero.x < to.x - 6;
	let solid = VEILS.get(thing) ?? 1;
	solid += ((hides ? VEIL.alpha : 1) - solid) * VEIL.pace;
	VEILS.set(thing, solid);
	return solid;
}

/** A room in sight, and where its upper left corner is on the canvas. */
export interface Sight extends Vector {
	room: Room;
	picture: RoomPicture & { world?: WorldPicture };
}

/** Covers the window with stone around a box, unless the box covers all of it. */
function surround(
	{ context, size }: Brush,
	stone: Picture,
	{ x: left, y: top }: Vector,
	box: { width: number; height: number },
): void {
	let { height, width } = size;
	let isWhole =
		left <= -MARGIN &&
		top <= -MARGIN &&
		left + box.width >= width + MARGIN &&
		top + box.height >= height + MARGIN;
	if (isWhole) return;
	let patch = sizeOf(stone);
	let from = { x: left % patch.width, y: top % patch.height };
	for (let y = from.y - patch.height; y < height + MARGIN; y += patch.height) {
		for (let x = from.x - patch.width; x < width + MARGIN; x += patch.width) {
			place(context, stone, x, y);
		}
	}
}

/** Draws the ground of a room in sight, with what moves on it. */
function drawGround(brush: Brush, scene: Scene, { picture, room, x, y }: Sight): void {
	let { context } = brush;
	place(context, picture.ground, x, y);
	if (picture.world === undefined) return;
	context.save();
	context.translate(x, y);
	drawWorldGround(brush, scene, room, picture.world);
	drawCircleOf(brush, scene, room);
	drawQueenCircle(brush, scene, room);
	context.restore();
}

/** Whether a room takes a place of the grid of its floor, of which a hall takes four. */
function covers(room: Room, { x, y }: Vector): boolean {
	let { across, down } = spanOf(room);
	let [column, row] = [x - room.at.x, y - room.at.y];
	return column >= 0 && row >= 0 && column < across && row < down;
}

/** Whether any of a room is in the window. */
function isInView({ size }: Brush, { tiles }: Room, { x, y }: Vector): boolean {
	let [right, bottom] = [x + tiles[0]!.length * TILE, y + tiles.length * TILE];
	return right > -MARGIN && bottom > -MARGIN && x < size.width + MARGIN && y < size.height + MARGIN;
}

/**
 * The rooms in sight in the order they are drawn, with the den of the floor: it reaches past its place of the grid, so
 * it is under the others until the character goes in, and over them from its door on.
 */
function withDen({ game: { room: here, rooms, travel } }: Scene, seen: Room[]): Room[] {
	let den = rooms.find(isDen);
	if (den === undefined) return seen;
	let isInside = here === den || travel?.from === den.id;
	return isInside ? [...seen, den] : [den, ...seen];
}

/** Fills the window with the rooms of the floor in their places and stone between them. */
export function drawFloor(brush: Brush, scene: Scene, origin: Vector): Sight[] {
	let { artwork, game } = scene;
	let { height, width } = brush.size;
	let { context } = brush;
	let stone = artwork.surroundingsOf(game, game.room.world);
	if (isApart(game.room)) {
		let sight = { room: game.room, picture: artwork.roomOf(game.room, game), ...origin };
		surround(brush, stone, origin, sizeOf(sight.picture.ground));
		drawGround(brush, scene, sight);
		return [sight];
	}
	let corner = cornerOf(game.rooms, game.room);
	let zero = { x: origin.x - corner.x, y: origin.y - corner.y };
	let seen = new Set<Room>();
	let from = {
		x: Math.floor((-MARGIN - zero.x) / SCREEN.width),
		y: Math.floor((-MARGIN - zero.y) / SCREEN.height),
	};
	for (let row = from.y; zero.y + row * SCREEN.height < height + MARGIN; row++) {
		for (let column = from.x; zero.x + column * SCREEN.width < width + MARGIN; column++) {
			let room = game.rooms.find((one) => covers(one, { x: column, y: row }));
			if (room !== undefined && !isDen(room)) seen.add(room);
			else place(context, stone, zero.x + column * SCREEN.width, zero.y + row * SCREEN.height);
		}
	}
	return withDen(scene, [...seen]).flatMap((room) => {
		let { x, y } = cornerOf(game.rooms, room);
		let at = { x: zero.x + x, y: zero.y + y };
		if (isDen(room) && !isInView(brush, room, at)) return [];
		let sight = { room, picture: artwork.roomOf(room, game), ...at };
		drawGround(brush, scene, sight);
		if (room !== game.room) drawNeighbor(brush, scene, sight);
		return [sight];
	});
}

/** Draws the ground of the town and the light on its water, with bare rock past its wall. */
export function drawStreets(brush: Brush, { artwork, game, time }: Scene, origin: Vector): void {
	let { height, width } = brush.size;
	let { context } = brush;
	let town = artwork.town(lookOf(game));
	surround(brush, artwork.surroundingsOf(game), origin, sizeOf(town.ground));
	place(context, town.ground, origin.x, origin.y);
	for (let { x, y } of town.water) {
		let at = { x: origin.x + x, y: origin.y + y };
		if (at.x < -TILE || at.y < -TILE || at.x > width || at.y > height) continue;
		let frame = Math.floor(time * 3 + x * 0.37 + y * 0.71) % 9;
		if (frame < 3) town.sheet.draw(context, { tile: `glint-${frame}`, ...at });
	}
}

/**
 * What a room of the building or the home the character is inside of is furnished with, or null
 * elsewhere; without a room, it is the one they are in.
 */
export function insideOf({ artwork, game }: Scene, room = game.room): Interior | null {
	let { rooms } = artwork.interiors;
	if (game.building !== null) return rooms[game.building];
	let id = game.place === "home" ? homeRoomOf(room) : null;
	return id === null ? null : rooms[id];
}

/**
 * The rooms indoors that light and furniture are drawn in, each by how far it is from the one the
 * character is in: at home all of them, since a wide window shows the ones beside it.
 */
export function roomsInside({ place: where, room, rooms }: Game): (Vector & { room: Room })[] {
	if (where !== "home") return [{ room, x: 0, y: 0 }];
	return rooms.map((one) => ({
		room: one,
		x: (one.at.x - room.at.x) * SCREEN.width,
		y: (one.at.y - room.at.y) * SCREEN.height,
	}));
}

/** The guardian of the church, on its pedestal under the rose window. */
function idolOf({ context }: Brush, { artwork, game }: Scene): Standing[] {
	if (game.building !== "church") return [];
	let picture = artwork.statues.guardian;
	let { height, width } = sizeOf(picture);
	let { x, y } = STATUE_SPOT;
	return [{ y, draw: () => place(context, picture, snap(x - width / 2), y - height) }];
}

/** The bookcase and the showcase of a room of the home, as full as the library and the Collection of the character. */
function casesOf({ context }: Brush, scene: Scene, room: Room): Standing[] {
	let { artwork, game } = scene;
	if (game.place !== "home") return [];
	let { sheet, shelf } = artwork.interiors;
	let inside = insideOf(scene, room) ?? { bookcase: shelf, showcase: undefined };
	let { chest, library } = game.progress;
	let pieces = [
		inside.bookcase?.[fullnessOf(library)],
		inside.showcase?.[collectionFullness(chest.items)],
	];
	return pieces
		.filter((piece) => piece !== undefined)
		.map(({ foot, tiles }) => ({
			y: foot,
			draw: () => {
				for (let tile of tiles) sheet.draw(context, tile);
			},
		}));
}

/**
 * The furniture of a room indoors, each piece to be drawn at its turn, with its candles burning;
 * without a room, it is the one the character is in.
 */
export function furnitureOf(brush: Brush, scene: Scene, room = scene.game.room): Standing[] {
	let { artwork, game, hour, time } = scene;
	let cases = casesOf(brush, scene, room);
	let inside = insideOf(scene, room);
	if (inside === null) return cases;
	let { context } = brush;
	let { sheet } = artwork.interiors;
	let { candles, flat, lanterns, standing, sunbeams } = inside;
	let darkness = darknessAt(hour);
	for (let tile of flat) sheet.draw(context, tile);
	context.globalAlpha = Math.max(0, 1 - darkness * 3);
	for (let tile of sunbeams) sheet.draw(context, tile);
	context.globalAlpha = lampAt(darkness, LANTERN_TURN);
	for (let at of lanterns) sheet.draw(context, { tile: "lantern-lit", ...at });
	context.globalAlpha = 1;
	let papers = Math.min(MOST_PAPERS, namesToday(game.seed, game.progress).length);
	let flames = candles.map(({ foot, x, y }) => ({
		y: foot,
		draw: () => {
			let tile = `candle-${Math.floor(time * 7 + x * 0.7) % CANDLE_FRAMES}`;
			sheet.draw(context, { tile, x: snap(x - 1.25), y: snap(y - 3) });
		},
	}));
	let pieces = standing.map(({ foot, tiles }) => ({
		y: foot,
		draw: () => {
			for (let tile of tiles) sheet.draw(context, { ...tile, tile: boardTile(tile.tile, papers) });
		},
	}));
	return [...idolOf(brush, scene), ...pieces, ...cases, ...flames];
}

/** Things that stand in a place, with the sheet of what is lit on them and how dark it is there. */
interface Stands extends Pick<TownPicture, "sheet" | "stands"> {
	darkness: number;
}

/** What stands in the town, or in a room of the dungeon, where every lamp is always lit. */
function standsOf({ artwork, game, hour }: Scene): Stands {
	if (game.place === "town") {
		return { ...artwork.town(lookOf(game)), darkness: darknessAt(hour) };
	}
	let { sheet, world } = artwork.roomOf(game.room, game);
	return { sheet, stands: world?.stands ?? [], darkness: 1 };
}

/**
 * How many papers are on a board outdoors: those of whoever offers their company, for the one read at its foot in
 * a city, and the notices for any other.
 */
function papersOn(game: Game, { from, to }: Pick<StandPicture, "from" | "to">): number {
	let isHiring = game.room.fixtures.some(
		({ kind, x }) => kind === "notice-board" && x > from.x && x < to.x,
	);
	return isHiring ? offersToday(game).length : noticesToday(game.seed, game.progress).length;
}

/** Everything that stands in a place and is in view, each to be drawn at its turn. */
export function standsInView(brush: Brush, scene: Scene, origin: Vector): Standing[] {
	let { height, width } = brush.size;
	let { game } = scene;
	let { hero } = game;
	let { context } = brush;
	let swayed = dummyFrame(dummyMoment(scene.game), dummyPush(scene.game));
	let { darkness, sheet, stands } = standsOf(scene);
	return stands
		.filter(
			({ from, to }) =>
				origin.x + to.x > -MARGIN &&
				origin.y + to.y > -MARGIN &&
				origin.x + from.x < width + MARGIN &&
				origin.y + from.y < height + MARGIN,
		)
		.map((stand) => {
			let { foot, from, lit, moments, pinned } = stand;
			let papers = pinned === undefined ? 0 : Math.min(papersOn(game, stand), MOST_PAPERS);
			let picture = moments?.[swayed] ?? pinned?.[papers] ?? stand.picture;
			let solid = veilOf(stand, hero, stand);
			return {
				y: foot,
				draw: () => {
					context.globalAlpha = solid;
					place(context, picture, from.x, from.y);
					for (let tile of lit) {
						context.globalAlpha = solid * lampAt(darkness, tile.turn);
						if (context.globalAlpha > 0) sheet.draw(context, tile);
					}
					context.globalAlpha = 1;
				},
			};
		});
}

/** How far the neck of the people is from the top of their pictures, in units. */
const NECK = 17;

/** Draws someone of the town by their feet. */
export function drawPerson(
	brush: Brush,
	{ people }: Artwork,
	person: Pick<Person, "facing" | "moving" | "walked" | "x" | "y"> & { id: PersonId },
): void {
	let { context } = brush;
	let isSide = person.facing === "left" || person.facing === "right";
	let view: View = person.facing === "up" ? "up" : "down";
	if (isSide) view = "side";
	let picture = people[person.id][view][person.moving ? stride(person.walked) : 0]!;
	castShadow(brush, person.x, person.y);
	context.save();
	context.translate(snap(person.x), snap(person.y));
	if (person.facing === "left") context.scale(-1, 1);
	drawBody(brush, picture, 0, 0, 1, NECK);
	context.restore();
}

/** Draws the smoke of the chimneys: puffs that grow and fade as they climb. */
export function drawSmoke(brush: Brush, { chimneys }: TownPicture, time: number): void {
	let { context } = brush;
	context.fillStyle = "#e8e4f0";
	for (let { x, y } of chimneys) {
		for (let puff = 0; puff < SMOKE.puffs; puff++) {
			let share = (time / SMOKE.seconds + puff / SMOKE.puffs + x * 0.13) % 1;
			let size = 3 + Math.floor(share * 5);
			let sway = Math.sin(share * 5 + x) * 3 * share + share * 6;
			context.globalAlpha = 0.75 * (1 - share);
			let [left, top] = [snap(x + sway - size / 2), snap(y - share * SMOKE.rise - size / 2)];
			context.fillRect(left, top + 1, size, size - 2);
			context.fillRect(left + 1, top, size - 2, size);
		}
	}
	context.globalAlpha = 1;
}

/** Draws what stands in a room the character is not in. */
function drawNeighbor(brush: Brush, scene: Scene, { picture, room, x, y }: Sight): void {
	let { context } = brush;
	let { pillars, sheet, world } = picture;
	context.save();
	context.translate(x, y);
	if (scene.game.place === "home") {
		drawChamber(brush, scene, room);
		context.restore();
		return;
	}
	for (let pillar of pillars) sheet.draw(context, pillar);
	for (let fixture of room.fixtures) drawFixture(brush, scene, fixture, world);
	if (world !== undefined) {
		for (let { from, picture: whole } of world.stands) place(context, whole, from.x, from.y);
		for (let { draw } of dwellersOf(brush, scene, room, world)) draw();
	}
	context.restore();
}

/** Draws all that is in a room of the home the character is not in. */
function drawChamber(brush: Brush, scene: Scene, room: Room): void {
	let standing = furnitureOf(brush, scene, room);
	for (let fixture of room.fixtures) {
		if (fixture.kind === "door") drawExit(brush, scene, fixture);
		else standing.push({ y: fixture.y, draw: () => drawFixture(brush, scene, fixture) });
	}
	for (let { draw } of standing.sort((a, b) => a.y - b.y)) draw();
}

/** Draws the way out of a building to the street, on the inner side of its wall. */
function drawExit({ context }: Brush, { artwork }: Scene, { x, y }: Vector): void {
	let exit = artwork.items.HOME_EXIT;
	place(context, exit, x - sizeOf(exit).width / 2, y - 9);
}

/** The drawing of a fire on the floor at this moment. */
function blazeOf({ artwork: { items }, time }: Scene): Picture {
	let flames = [items.CAMPFIRE_1, items.CAMPFIRE_2, items.CAMPFIRE_3];
	return flames[Math.floor(time * 8) % flames.length]!;
}

/** What stands in a room of the dungeon because of its world, each to be drawn at its turn. */
function dwellersOf(brush: Brush, scene: Scene, room: Room, picture: WorldPicture): Standing[] {
	let residents = picture.layout.residents.map((resident) => {
		let person = { ...resident, facing: "down", moving: false, walked: 0 } as const;
		return { y: resident.y, draw: () => drawPerson(brush, scene.artwork, person) };
	});
	let burning = blazeOf(scene);
	let { height, width } = sizeOf(burning);
	let fires = picture.layout.fires.map(({ x, y }) => ({
		y,
		draw: () => place(brush.context, burning, snap(x - width / 2), y - height),
	}));
	return [
		...residents,
		...fires,
		...thicketsOf(brush, scene, room, picture),
		...marksOf(brush, scene, room),
		...awaitedStands(brush, scene, room),
		...othersStands(brush, scene, room),
		...keepsakeStands(brush, scene, room),
		...animalStands(brush, scene, room),
	];
}

/**
 * Draws furniture, stairs, fires, and at home the statue of the god the character chose. The stairs of the dungeon have the stone of their stratum. The doors of the town and
 * the way to the dungeon are part of their buildings, the memorial of its wall, and the last stairs are behind the great door.
 */
function drawFixture(brush: Brush, scene: Scene, fixture: Fixture, world?: WorldPicture): void {
	let { artwork, game } = scene;
	let { items } = artwork;
	let ways = world?.stratum.ways;
	let stage = stageOf(game.room);
	let { kind } = fixture;
	if (kind === "door" || kind === "dungeon" || kind === "counter") return;
	if (kind === "lair-stairs") return;
	if (kind === "high-altar" || kind === "memorial" || kind === "bookcase") return;
	if (kind === "showcase") return;
	if (kind === "notice-board" || kind === "street-board") return;
	if (kind === "bed" && stageOf(game.room) !== "room") return;
	if (kind === "chest" && game.place === "home") return;
	if (kind === "bag" || kind === "chest" || kind === "loot") {
		drawLoot(brush, scene, fixture);
		return;
	}
	let picture = {
		bed: items.BED,
		statue: artwork.homeStatues[stage][game.progress.god ?? "none"],
		"stairs-down": ways?.stairsDown ?? items.STAIRS_DOWN,
		"stairs-up": ways?.stairsUp ?? items.STAIRS_UP,
		passage: ways?.passage ?? items.PASSAGE,
		campfire: blazeOf(scene),
		embers: items.EMBERS,
	}[kind];
	if (kind === "statue") castShadow(brush, fixture.x, fixture.y);
	let { height, width } = sizeOf(picture);
	let lift = FLAT.has(fixture.kind) ? snap(height / 2) : height;
	if (kind === "passage") lift = height + WALL_FOOT - TILE * 3;
	place(brush.context, picture, snap(fixture.x - width / 2), fixture.y - lift);
}

/** The flames of the town's braziers, each over its bowl. */
export function flamesOf({ context }: Brush, { artwork, game, time }: Scene): Standing[] {
	let { flames, sheet } = artwork.town(lookOf(game));
	return flames.map(({ x, y }, index) => {
		let tile = `flame-${Math.floor(time * 9 + index * 1.7) % FLAMES}`;
		return { y: y + TILE * 2.42, draw: () => sheet.draw(context, { tile, x, y }) };
	});
}

/** The one who guards the last door, as the same figure they fight with, drawn only while at peace. */
const GUARDIAN = createFoe(0, "forerunner", { x: 0, y: 0 }, { floor: DEPTHS.last });

/** Who of the world stands where the rules say: the guardian, and in the town whoever carries loads. */
function visitorsOf(brush: Brush, scene: Scene): Standing[] {
	let { artwork, game } = scene;
	return game.services.flatMap(({ kind, x, y }): Standing[] => {
		if (kind === "guardian") {
			return [{ y, draw: () => drawCreature(brush, scene, { ...GUARDIAN, x, y }) }];
		}
		if (kind !== "carrier" || game.place !== "town") return [];
		let carrier = { id: "carrier", x, y, facing: "down", moving: false, walked: 0 } as const;
		return [{ y, draw: () => drawPerson(brush, artwork, carrier) }];
	});
}

/** Who attends each building with a counter of its own, by how far each one stands from the middle of the counter. */
const VISITS: Readonly<Record<CounterId, ReadonlyArray<{ id: PersonId; step: number }>>> = {
	bank: [{ id: "keeper-bank", step: 0 }],
	"house-1": [{ id: OWNERS.kitchen, step: 0 }],
	"house-5": [{ id: OWNERS.barber, step: 0 }],
};

/** Whoever stands behind the counter of the building the character is in. */
function keepersOf({ building, keeper }: Game): (Vector & { id: PersonId })[] {
	if (hasVisitRoom(building)) {
		let { x, y } = keeperSpotOf(building);
		return VISITS[building].map(({ id, step }) => ({ id, x: x + step, y }));
	}
	return keeper === null ? [] : [keeper];
}

/** The people in sight: those of the town, whoever attends a counter, and those the world brings. */
export function peopleOf(brush: Brush, scene: Scene): Standing[] {
	let { artwork, game } = scene;
	let people: Standing[] = game.people.map((person) => ({
		y: person.y,
		draw: () =>
			person.id === "noa" ? drawWaiting(brush, scene, person) : drawPerson(brush, artwork, person),
	}));
	people.push(...visitorsOf(brush, scene), ...grazerStands(brush, scene));
	for (let keeper of keepersOf(game)) {
		let still = { ...keeper, facing: "down", moving: false, walked: 0 } as const;
		people.push({ y: keeper.y, draw: () => drawPerson(brush, artwork, still) });
	}
	return people;
}

/** Draws what lies flat in the room, and returns the fixtures and pillars that stand in it. */
export function fixturesOf(brush: Brush, scene: Scene): Standing[] {
	let { artwork, game } = scene;
	let inTown = game.place === "town";
	let { pillars, sheet, world } = inTown ? NOTHING : artwork.roomOf(game.room, game);
	let standing: Standing[] = [];
	for (let fixture of game.room.fixtures) {
		let draw = () => drawFixture(brush, scene, fixture, world);
		if (fixture.kind === "door" && !inTown) drawExit(brush, scene, fixture);
		else if (FLAT.has(fixture.kind)) draw();
		else standing.push({ y: fixture.y, draw });
	}
	for (let pillar of pillars) {
		let foot = pillar.y + (pillar.tile.endsWith("upper") ? TILE * 2 : TILE);
		standing.push({ y: foot, draw: () => sheet?.draw(brush.context, pillar) });
	}
	if (world === undefined) return standing;
	drawChains(brush, scene, world);
	standing.push(...dwellersOf(brush, scene, game.room, world));
	return standing;
}
