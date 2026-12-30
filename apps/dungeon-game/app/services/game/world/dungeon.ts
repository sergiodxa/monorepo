/**
 * Builds a floor of the dungeon from the playthrough's seed: which rooms it has and what each is for,
 * for good, and who waits in them, which the day decides. A floor charted while the whole dungeon was
 * caves keeps its rooms tile by tile, so whatever was left there stays within reach.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import { createRandom } from "@sdxc/random";

import type { Foe, Room, Vector } from "../types";

import { layDetails } from "../styles/lay";

import type { MaybeWorld } from "./geometry";
import type {
	ArrowSlit,
	Cast,
	FragmentId,
	RoomKind,
	RoomWorld,
	Stratum,
	BossRule,
	WorldFixture,
	WorldProgress,
	WorldRoom,
} from "./types";

import { BOSS, CHARTED, COVER, DEPTHS, FLOOR, LARGE, ROOMS, SLITS, VEINS } from "./balance";
import {
	BESIDE,
	besideEnd,
	buildTiles,
	CHEST_TILE,
	doorAt,
	LANDINGS,
	OPPOSITE,
	ROOM,
	SIDES,
	sizeOf,
	spanOf,
	stepOutOfRock,
	STEPS,
	TILE,
} from "./geometry";
import { CAVE_CAST, fill, findSpot, isFight, maskOf, populate, SAFE_GROUND } from "./groups";
import { chooseHandmade, rebuildAs } from "./handmade";
import {
	ARENA,
	DRIFTS,
	INTERIORS,
	LAVA,
	MORE_INTERIORS,
	OPEN,
	POOLS,
	SPIKE_FIELDS,
	THICKETS,
} from "./interiors";
import { canAvoid, openLoops } from "./loops";
import { drawOutlines } from "./outlines";
import {
	CITY_ARRIVALS,
	CITY_BOARDS,
	CITY_LANDINGS,
	CITY_TELLERS,
	createCity,
	furnishSafeZone,
	groundOfZone,
	safeFixtures,
	safeZoneOn,
} from "./places";
import { fragmentsOn } from "./story";
import {
	harshnessOf,
	hasBoss,
	hasCamp,
	hasSafeZone,
	isCharted,
	isCity,
	isLooped,
	isShaped,
	isThreshold,
	stratumOf,
} from "./strata";

/** A room placed on the floor's grid while the generator connects it. */
interface Plot extends Vector {
	doors: Room["doors"];
	depth: number;
}

/**
 * Places rooms next to each other from the entrance until the floor has them all, on a grid as wide as
 * asked, or as wide as that many rooms need.
 */
export function connect(count: number, atLeast: number, random: SeededRandom): Plot[] {
	let side = Math.max(atLeast, Math.ceil(Math.sqrt(count)));
	let plots: Plot[] = [{ x: 1, y: side - 1, doors: {}, depth: 0 }];
	while (plots.length < count) {
		let from = random.int(0, plots.length - 1);
		let way = random.pick(SIDES);
		let x = plots[from]!.x + STEPS[way].x;
		let y = plots[from]!.y + STEPS[way].y;
		let inside = x >= 0 && y >= 0 && x < side && y < side;
		if (!inside || plots.some((plot) => plot.x === x && plot.y === y)) continue;
		plots[from]!.doors[way] = plots.length;
		plots.push({ x, y, doors: { [OPPOSITE[way]]: from }, depth: plots[from]!.depth + 1 });
	}
	return plots;
}

/** The interior of a camp: an open room with solid ground under its fire. */
const CAMP_INTERIOR: ReadonlyArray<string> = OPEN.map((row, index) =>
	index === 5 ? `${".".repeat(8)}xx${".".repeat(8)}` : row,
);

/** What an entrance with a camp adds to its stairs. */
const CAMPFIRE = { kind: "campfire", x: 160, y: 143 } as const;

/** A floor before anything of its world: its rooms, the last of which is `end`, and nobody in them. */
interface Shell {
	rooms: Room[];
	end: number;
}

/** A room with nothing in it yet. */
function bare(id: number, plot: Plot, interior: ReadonlyArray<string>): Room {
	return {
		id,
		at: { x: plot.x, y: plot.y },
		tiles: buildTiles(interior, plot.doors),
		doors: plot.doors,
		depth: plot.depth,
		foes: [],
		fixtures: [],
		crystals: [],
		visited: id === 0,
	};
}

/** The furthest room from the entrance, the first of them when there are several. */
function furthest(plots: ReadonlyArray<Plot>): number {
	let deepest = Math.max(...plots.map((plot) => plot.depth));
	return plots.findIndex((plot) => plot.depth === deepest);
}

/** Puts the stairs and the passage of a floor where they always stand. */
function addWays(rooms: Room[], end: number, floor: number): void {
	rooms[end]!.fixtures.push(
		{ kind: "stairs-down", ...LANDINGS.right },
		{ kind: "passage", ...LANDINGS.left },
	);
	rooms[0]!.fixtures.push({ kind: "stairs-up", ...LANDINGS.left });
	if (hasCamp(floor)) rooms[0]!.fixtures.push({ ...CAMPFIRE });
}

/**
 * The rooms of a floor from when the whole dungeon was caves. Every draw is made in the same order as
 * then, which is what keeps bags and passages of that time valid.
 */
function chartedShell(seed: number, floor: number): Shell {
	let random = createRandom(seed).derive(`floor-${floor}`);
	let side = floor <= CHARTED.smallUntil ? CHARTED.smallGrid : CHARTED.grid;
	let plots = connect(Math.min(CHARTED.most, CHARTED.first + floor - 1), side, random);
	let end = furthest(plots);
	let rooms = plots.map((plot, id) => {
		let interior = random.pick(INTERIORS);
		if (id === end) interior = OPEN;
		if (id === 0) interior = hasCamp(floor) ? CAMP_INTERIOR : OPEN;
		return bare(id, plot, interior);
	});
	addWays(rooms, end, floor);
	return { rooms, end };
}

/** How many rooms a floor has. */
export function roomsOn(floor: number): number {
	let { first, moreEvery, most, soon } = FLOOR;
	let early = first + floor - 1;
	if (early <= soon) return early;
	return Math.min(most, soon + Math.floor((early - soon) / moreEvery));
}

/** The rooms of a floor of any stratum, with loops or with nothing but dead ends. A boss keeps a single way in. */
function shellOf(seed: number, floor: number, hasLoops: boolean): Shell {
	let random = createRandom(seed).derive(`floor-${floor}`);
	let side = floor <= FLOOR.smallUntil ? FLOOR.smallGrid : FLOOR.grid;
	let plots = connect(roomsOn(floor), side, random);
	let end = furthest(plots);
	let loops = createRandom(seed).derive(`loops-${floor}`);
	if (hasLoops) openLoops(plots, { end, kept: hasBoss(floor) ? [end] : [], random: loops });
	let rooms = plots.map((plot, id) => {
		let interior = random.pick([...INTERIORS, ...MORE_INTERIORS]);
		if (id === end) interior = hasBoss(floor) ? ARENA : OPEN;
		if (id === 0) interior = hasCamp(floor) ? CAMP_INTERIOR : OPEN;
		return bare(id, plot, interior);
	});
	addWays(rooms, end, floor);
	return { rooms, end };
}

/** What each room of a floor is for, by its number. The seed alone decides it. */
function assignKinds({ end, rooms }: Shell, floor: number, random: SeededRandom): RoomKind[] {
	let kinds: RoomKind[] = rooms.map(() => "combat");
	kinds[0] = "entrance";
	if (hasCamp(floor)) kinds[0] = "camp";
	if (hasSafeZone(floor) || isCity(floor)) kinds[0] = "safe";
	kinds[end] = hasBoss(floor) ? "boss" : "stairs";
	let free = random.shuffle(
		rooms.filter(({ depth, id }) => id !== end && depth >= 2).map(({ id }) => id),
	);
	let { champion, hazard, nest, quiet } = ROOMS;
	/** Gives the next free rooms a purpose. */
	function assign(kind: RoomKind, count: number): void {
		for (let id of free.splice(0, count)) kinds[id] = kind;
	}
	let hasNest = random.bool(nest.chance);
	let hasChampion = random.bool(champion.chance);
	if (floor >= nest.from && hasNest) assign("nest", 1);
	if (floor >= champion.from && hasChampion) assign("champion", 1);
	if (floor >= hazard.from) assign("hazard", Math.ceil(rooms.length / hazard.every));
	if (floor >= quiet.from) assign("quiet", Math.ceil(rooms.length / quiet.every));
	return kinds;
}

/** A floor of ground with nothing on it, for a room of any size. */
function plainGround(tiles: ReadonlyArray<string>): string[] {
	return tiles.map((row) => ".".repeat(row.length));
}

/** Lays an 18 by 8 pattern on the free tiles of each screen of a room, over what was there. */
function lay(
	ground: ReadonlyArray<string>,
	tiles: ReadonlyArray<string>,
	pattern: ReadonlyArray<string>,
): string[] {
	return ground.map((row, y) =>
		Array.from(row, (under, x) => {
			let sign = pattern[(y % ROOM.rows) - 3]?.[(x % ROOM.columns) - 1] ?? ".";
			return sign !== "." && tiles[y]![x] === "." ? sign : under;
		}).join(""),
	);
}

/** The kinds of room with deep water and lava: none with traps, stairs or a boss to move around. */
const DEEP_KINDS: ReadonlySet<RoomKind> = new Set<RoomKind>([
	"combat",
	"champion",
	"nest",
	"quiet",
]);

/** What covers the floor of a room: the water or the undergrowth of its stratum, and any spikes. */
function coverOf(
	{ id, tiles }: Room,
	kind: RoomKind,
	{ harshness, random, stratum }: { harshness: number; random: SeededRandom; stratum: Stratum },
): string[] {
	let ground = plainGround(tiles);
	if (id === 0) return ground;
	let covers = { forest: THICKETS, forge: LAVA, frozen: DRIFTS, ruins: POOLS } as const;
	let canBeDeep = DEEP_KINDS.has(kind);
	for (let rule of ["frozen", "ruins", "forest", "forge"] as const) {
		let pattern = random.pick(covers[rule]);
		if (!canBeDeep) pattern = pattern.map((row) => row.replaceAll("w", "~").replaceAll("l", "."));
		let isCovered = random.bool(COVER.least + COVER.more * harshness);
		if (stratum.rules.includes(rule) && isCovered) ground = lay(ground, tiles, pattern);
	}
	if (kind === "hazard") ground = lay(ground, tiles, random.pick(SPIKE_FIELDS));
	return ground;
}

/** The rows an arrow slit can shoot along, clear of the doors in the side walls. */
const SLIT_ROWS = [4, 5, 8, 9] as const;

/** What each ground that hurts or stops turns into where it would close a way. */
const TAMED: Readonly<Record<string, string>> = { w: "~", l: ".", "^": "." };

/**
 * The ground of a room with every way through it open: spikes, deep water or lava that would cut some of its floor off
 * give way where they touch it, until all of it is reached from its doors without being hurt.
 */
function openWays({ tiles }: Room, ground: ReadonlyArray<string>): string[] {
	if (!/[wl^]/.test(ground.join(""))) return [...ground];
	let columns = tiles[0]!.length;
	let signs = Array.from(ground.join(""));
	let floor = tiles.join("");
	let isDry = (at: number) => floor[at] === "." && TAMED[signs[at]!] === undefined;
	/** The tiles beside one, never the first of the next row for the last of another. */
	let beside = (at: number) =>
		[at - columns, at + columns, at - 1, at + 1].filter(
			(next) =>
				next % columns === at % columns || Math.floor(next / columns) === Math.floor(at / columns),
		);
	for (;;) {
		let first = signs.findIndex((_, at) => isDry(at));
		let reached = new Set([first]);
		for (let at of reached) {
			for (let next of beside(at)) if (isDry(next)) reached.add(next);
		}
		let closing = new Set(
			[...reached].flatMap((at) =>
				beside(at).filter((next) => floor[next] === "." && TAMED[signs[next]!] !== undefined),
			),
		);
		if (signs.every((_, at) => !isDry(at) || reached.has(at)) || closing.size === 0) break;
		for (let at of closing) signs[at] = TAMED[signs[at]!]!;
	}
	return tiles.map((_, row) => signs.slice(row * columns, (row + 1) * columns).join(""));
}

/** The fewest spikes that make a hazard of a room, and how many are raised in one whose outline left out its own. */
const SPIKES_KEPT = { least: 6, raised: 8 } as const;

/**
 * The ground of a hazard room with enough spikes in it. Where its outline left out the ones of its pattern, some rise
 * apart from each other with free floor all around, which closes no way.
 */
function keepSpikes(
	{ tiles }: Room,
	ground: ReadonlyArray<string>,
	random: SeededRandom,
): string[] {
	if (ground.join("").replaceAll(/[^^]/g, "").length >= SPIKES_KEPT.least) return [...ground];
	let signs = ground.map((row) => row.split(""));
	let isFree = (column: number, row: number) =>
		[-1, 0, 1].every((down) =>
			[-1, 0, 1].every((across) => {
				let sign = signs[row + down]?.[column + across];
				return tiles[row + down]?.[column + across] === "." && SAFE_GROUND.includes(sign!);
			}),
		);
	let places = tiles.flatMap((line, row) => Array.from(line, (_, column) => ({ column, row })));
	let left: number = SPIKES_KEPT.raised;
	for (let { column, row } of random.shuffle(places)) {
		if (left === 0) break;
		if (!isFree(column, row)) continue;
		signs[row]![column] = "^";
		left--;
	}
	return signs.map((row) => row.join(""));
}

/** The arrow slits of a hazard room: two, on opposite walls, that take turns. */
function slitsOf(tiles: ReadonlyArray<string>, random: SeededRandom): ArrowSlit[] {
	let rows = random
		.shuffle(SLIT_ROWS)
		.filter((row) => tiles[row]!.includes("."))
		.sort((one, other) => blocks(tiles[one]!) - blocks(tiles[other]!));
	return ([1, -1] as const).slice(0, rows.length).map((towards, index) => {
		let line = tiles[rows[index]!]!;
		let edge = towards === 1 ? line.indexOf(".") : line.lastIndexOf(".") + 1;
		return {
			x: edge * TILE + 4 * towards,
			y: rows[index]! * TILE + 10,
			towards,
			offset: (index * SLITS.every) / 2,
		};
	});
}

/** How many solid tiles there are in a row. */
function blocks(row: string): number {
	return row.replaceAll(".", "").length;
}

/** Where a vein can show in the far wall, clear of the door in its middle. */
const VEIN_COLUMNS = [2, 5, 7, 12, 14, 17] as const;

/**
 * The veins of crystal in the far wall of a room, more of them the deeper it is. Each one is at the foot of the wall
 * over its column, wherever the outline of the room has it, and one with no wall over it is left out.
 */
function veinsOf(tiles: ReadonlyArray<string>, floor: number, random: SeededRandom): Vector[] {
	let columns = random.shuffle(VEIN_COLUMNS);
	if (floor < VEINS.from) return [];
	let most = Math.min(VEINS.most, 1 + Math.floor(floor / 20));
	let firstIn = (column: number) => tiles.findIndex((row) => row[column] !== "#");
	return columns.slice(0, random.int(0, most)).flatMap((column) => {
		let row = firstIn(column);
		if (row < 0 || firstIn(column - 1) !== row || firstIn(column + 1) !== row) return [];
		return [{ x: column * TILE + TILE / 2, y: (row - 1) * TILE }];
	});
}

/** The numbers of the rooms from the entrance to the stairs, both ends left out: the first way made, whatever loops there are. */
function wayDown({ end, rooms }: Shell): number[] {
	let way: number[] = [];
	let id = end;
	while (id !== 0) {
		let { depth, doors } = rooms[id]!;
		id = Object.values(doors).find((next) => rooms[next]!.depth === depth - 1)!;
		if (id !== 0) way.push(id);
	}
	return way.reverse();
}

/** What decides a floor besides its seed. */
export interface FloorOptions {
	day?: number;
	floor?: number;
	/** What the playthrough remembers; without it the floor is one of plain caves. */
	world?: WorldProgress | undefined;
	/** Who lives in the dungeon; the foes of the caves by default. */
	cast?: Cast;
}

/** The floor, the day and the memory that the rooms of a floor are furnished from. */
interface Setting {
	seed: number;
	floor: number;
	day: number;
	world: WorldProgress;
	cast: Cast;
	stratum: Stratum;
	harshness: number;
}

/** What every room of a floor starts from. */
function blankWorld(kind: RoomKind, room: Room, { harshness, stratum }: Setting): RoomWorld {
	return {
		kind,
		stratum: stratum.id,
		rules: stratum.rules,
		style: stratum.style,
		detail: null,
		harshness,
		ground: plainGround(room.tiles),
		slits: [],
		fixtures: [],
		veins: [],
		shut: false,
		boss: null,
		guardian: null,
		buildings: [],
	};
}

/** A floor city: one wide room, with the stairs at both ends of its avenue. */
function createCityFloor(setting: Setting): WorldRoom[] {
	let { floor, seed } = setting;
	let { buildings, fixtures, tiles } = createCity(seed, floor);
	let room = { ...bare(0, { x: 0, y: 0, doors: {}, depth: 0 }, OPEN), tiles };
	room.fixtures.push(
		{ kind: "stairs-up", ...CITY_LANDINGS.up },
		{ kind: "stairs-down", ...CITY_LANDINGS.down },
		...CITY_BOARDS,
	);
	let world = { ...blankWorld("city", room, setting), buildings, fixtures };
	for (let [index, fragment] of fragmentsOn(floor).entries()) {
		world.fixtures.push({ kind: "teller", fragment, ...CITY_TELLERS[index]! });
	}
	return [{ ...room, world }];
}

/** The barricades of floor 75, which face down and leave one way through. */
const BARRICADES: ReadonlyArray<string> = [
	"..................",
	"xxxxxx......xxxxxx",
	"..................",
	"..................",
	"..................",
	"..................",
	"xxxxxx......xxxxxx",
	"..................",
];

/** Floor 75 while nobody has seen it: a last camp, the barricades, and the door with its guardian. */
function thresholdShell(): Shell {
	let plots: Plot[] = [
		{ x: 1, y: 2, doors: { up: 1 }, depth: 0 },
		{ x: 1, y: 1, doors: { down: 0, up: 2 }, depth: 1 },
		{ x: 1, y: 0, doors: { down: 1 }, depth: 2 },
	];
	let interiors = [CAMP_INTERIOR, BARRICADES, OPEN];
	let rooms = plots.map((plot, id) => bare(id, plot, interiors[id]!));
	addWays(rooms, 2, 75);
	return { rooms, end: 2 };
}

/** Where the one who went before waits, between the character and the door. */
const GUARD_POST: Vector = { x: 160, y: 104 };

/** Shuts the last room of floor 75 with the door of the Abyss, or leaves it as it is once opened. */
function guardDoor({ fixtures, world }: WorldRoom, { story }: WorldProgress): void {
	world.kind = "threshold";
	if (story.guardian !== "home") world.guardian = { ...GUARD_POST };
	if (story.opened !== null) return;
	fixtures.splice(0, fixtures.length);
	world.fixtures.push({ kind: "abyss-door", ...LANDINGS.right });
}

/** Whether the boss of a floor has had time to come back since it last fell. */
export function isBossBack(world: WorldProgress, floor: number, day: number): boolean {
	let fallen = world.bosses.find((one) => one.floor === floor);
	return fallen === undefined || day - fallen.day >= BOSS.away;
}

/** The share of the strata of the Abyss, after the first one, that one of its own bosses guards. */
const OWN_BOSS = 2 / 3;

/**
 * The rule whose boss guards a floor: its stratum's, or one of the two an Abyss floor mixes. The Abyss has bosses of its
 * own as well, which always guard the end of its first stratum and most of the rest.
 */
export function bossRuleOf(seed: number, floor: number, world: WorldProgress): BossRule {
	let { id, rules } = stratumOf(seed, floor, world);
	let isFirst = floor <= DEPTHS.last + DEPTHS.stratum;
	let random = createRandom(seed);
	if (id === "abyss" && (isFirst || random.derive(`own-boss-${floor}`).bool(OWN_BOSS))) {
		return "abyss";
	}
	return random.derive(`boss-${floor}`).pick(rules);
}

/** The boss of a floor, in the middle of its last room, or null while it is away. */
function bossOf({ day, floor, seed, stratum, world }: Setting): RoomWorld["boss"] {
	if (!isBossBack(world, floor, day)) return null;
	return {
		stratum: bossRuleOf(seed, floor, world),
		variant: stratum.id === "abyss",
		x: 160,
		y: 124,
	};
}

/** The columns of the middle of a barricade and the rows of its foot that keep it clear of the doors. */
const BARRICADE_SPOTS: ReadonlyArray<{ column: number; row: number }> = [5, 6, 7, 8].flatMap(
	(row) => [4, 5, 6, 13, 14, 15].map((column) => ({ column, row })),
);

/** Whether a barricade fits with free ground all around, which keeps every way through the room open. */
function hasSpace(room: WorldRoom, { column, row }: { column: number; row: number }): boolean {
	let { fixtures, tiles, world } = room;
	let isFree = [-1, 0, 1].every((down) =>
		[-2, -1, 0, 1, 2].every(
			(across) =>
				tiles[row + down]![column + across] === "." &&
				SAFE_GROUND.includes(world.ground[row + down]![column + across]!),
		),
	);
	let at = { x: (column + 0.5) * TILE, y: row * TILE };
	return (
		isFree &&
		[...fixtures, ...world.fixtures].every(({ x, y }) => Math.hypot(x - at.x, y - at.y) > 56)
	);
}

/**
 * Raises a barricade with something written on it, three solid tiles wide, in the first of some rooms
 * with space for one. Where none has it, the words are left on a note in the first.
 */
function raiseBarricade(
	rooms: ReadonlyArray<WorldRoom>,
	fragment: FragmentId,
	random: SeededRandom,
): void {
	for (let room of rooms) {
		let spots = BARRICADE_SPOTS.filter((spot) => hasSpace(room, spot));
		if (spots.length === 0) continue;
		let { column, row } = random.pick(spots);
		/** Writes three equal signs on the row of the barricade's foot. */
		let write = (lines: string[], sign: string) =>
			lines.map((line, y) =>
				y === row ? line.slice(0, column - 1) + sign.repeat(3) + line.slice(column + 2) : line,
			);
		room.tiles = write(room.tiles, "x");
		room.world.ground = write(room.world.ground, ".");
		let at = { x: (column + 0.5) * TILE, y: row * TILE + 14 };
		room.world.fixtures.push({ kind: "barricade", fragment, ...at });
		return;
	}
	let room = rooms[0]!;
	room.world.fixtures.push({ kind: "note", fragment, ...placeIn(room, random) });
}

/** Leaves the fragments of the story of a floor where the character passes. */
function tellStory(rooms: WorldRoom[], end: number, setting: Setting): void {
	let { floor, seed } = setting;
	let random = createRandom(seed).derive(`story-${floor}`);
	let way = wayDown({ rooms, end });
	let sure = way.filter((room) => !canAvoid(rooms, { end, room }));
	let passed = sure.length > 0 ? sure : way;
	for (let [index, fragment] of fragmentsOn(floor).entries()) {
		if (rooms[0]!.world.kind === "safe") {
			let spot = safeZoneOn(seed, floor, setting.stratum.id).tellers[index]!;
			rooms[0]!.world.fixtures.push({ kind: "teller", fragment, ...spot });
			continue;
		}
		let kind: WorldFixture["kind"] = "note";
		if (fragment.startsWith("carving")) kind = "carving";
		if (fragment.startsWith("plea")) kind = "barricade";
		if (kind === "carving") {
			rooms[0]!.world.fixtures.push({ kind, fragment, x: 200, y: 76 });
			continue;
		}
		let ids = passed.length > 0 ? passed : [end];
		if (kind === "barricade") {
			raiseBarricade(
				[...new Set([...random.shuffle(passed), end, ...way])].map((id) => rooms[id]!),
				fragment,
				random,
			);
			continue;
		}
		let room = rooms[random.pick(ids)]!;
		room.world.fixtures.push({ kind, fragment, ...placeIn(room, random) });
	}
}

/** A free spot of a room for something to use, clear of spikes and of everything already there. */
function placeIn(room: WorldRoom, random: SeededRandom): Vector {
	let taken = [...room.fixtures, ...room.world.fixtures];
	return findSpot(maskOf(room.tiles, room.world.ground, SAFE_GROUND), taken, random);
}

/** Leaves the grave of an earlier character where they fell, or as near as the room allows. */
function digGrave(rooms: WorldRoom[], end: number, { floor, world }: Setting): void {
	let { grave } = world;
	if (grave === null || grave.floor !== floor) return;
	let room = rooms[grave.room] ?? rooms[end]!;
	let { columns, rows } = sizeOf(room);
	let at = {
		x: Math.min((columns - 1.5) * TILE, Math.max(TILE * 1.5, grave.x)),
		y: Math.min((rows - 1.5) * TILE, Math.max(TILE * 3.75, grave.y)),
	};
	room.world.fixtures.push({
		kind: "grave",
		used: grave.item === null,
		...stepOutOfRock(room, at),
	});
}

/** The tiles of a room that can be walked to unharmed from one of them, by their place along the rows. */
function reachedFrom({ tiles, world }: WorldRoom, from: number, without: number): Set<number> {
	let columns = tiles[0]!.length;
	let reached = new Set([from]);
	for (let at of reached) {
		for (let next of [at - 1, at + 1, at - columns, at + columns]) {
			let [row, column] = [Math.floor(next / columns), next % columns];
			let isFree = tiles[row]?.[column] === "." && !"^wl".includes(world.ground[row]![column]!);
			if (isFree && next !== without) reached.add(next);
		}
	}
	return reached;
}

/** Whether every way through a room stays open around a chest, which can be walked up to. */
function leavesWay(room: WorldRoom, { x, y }: Vector): boolean {
	let columns = room.tiles[0]!.length;
	let at = Math.floor(y / TILE) * columns + Math.floor(x / TILE);
	let before = reachedFrom(room, at, -1);
	let [beside] = [at - 1, at + 1, at - columns, at + columns].filter((next) => before.has(next));
	return beside !== undefined && reachedFrom(room, beside, at).size === before.size - 1;
}

/** The tile in the middle of a room, where its chest is unless something else takes it. */
const CHEST_PLACE = { x: 9 * TILE + 8, y: 7 * TILE + 12 } as const;

/** How far a chest that moves keeps from whatever is used, in pixels; less in a full room. */
const CHEST_SPACES = [28, 21] as const;

/** Whether a chest can be seen whole and walked around: free floor over and under it, and no way closed. */
function suitsChest(room: WorldRoom, spot: Vector): boolean {
	let column = Math.floor(spot.x / TILE);
	let row = Math.floor(spot.y / TILE);
	let isOpen = [-1, 0, 1].every((down) => room.tiles[row + down]?.[column] === ".");
	return isOpen && leavesWay(room, spot);
}

/** The spot of a chest: where it is asked for, or the closest one with nothing in the way or too near. */
function chestSpot(room: WorldRoom, chest: Vector): Vector {
	let others = [...room.fixtures, ...room.world.fixtures].filter((one) => one !== chest);
	let away = (spot: Vector) => Math.hypot(spot.x - chest.x, spot.y - chest.y);
	let spots = room.tiles.flatMap((line, row) =>
		Array.from(line).flatMap((_, column) => {
			let spot = { x: column * TILE + 8, y: row * TILE + 12 };
			let isInside =
				column > 2 && column < line.length - 3 && row > 3 && row < room.tiles.length - 2;
			let [across, down] = [column % ROOM.columns, row % ROOM.rows];
			let isAside = Math.abs(across - 9.5) >= 2 || (down >= 6 && down <= 8);
			let isSafe = SAFE_GROUND.includes(room.world.ground[row]![column]!);
			return isInside && isAside && isSafe ? [spot] : [];
		}),
	);
	spots.sort((one, other) => away(one) - away(other));
	for (let space of CHEST_SPACES) {
		let apart = spots.filter((spot) =>
			others.every(({ x, y }) => Math.hypot(x - spot.x, y - spot.y) >= space),
		);
		let found = apart.find((spot) => suitsChest(room, spot));
		if (found !== undefined) return found;
	}
	let isInRock = room.tiles[Math.floor(chest.y / TILE)]![Math.floor(chest.x / TILE)] === "#";
	return isInRock ? spots.find((spot) => suitsChest(room, spot))! : chest;
}

/**
 * Gives each chest the tile it stands on, before anybody of the day comes in, so it is in the same place
 * every day.
 */
function settleChests(rooms: WorldRoom[]): void {
	for (let room of rooms) {
		for (let chest of room.fixtures) {
			if (chest.kind !== "chest") continue;
			Object.assign(chest, chestSpot(room, chest));
			let [row, column] = [Math.floor(chest.y / TILE), Math.floor(chest.x / TILE)];
			room.tiles = room.tiles.map((line, index) =>
				index === row ? line.slice(0, column) + CHEST_TILE + line.slice(column + 1) : line,
			);
		}
	}
}

/** Puts the chests in the rooms: one in each nest, and on some floors one more. Each is in the middle of its room for good. */
function leaveChests(rooms: WorldRoom[], { floor, seed }: Setting): void {
	let random = createRandom(seed).derive(`chests-${floor}`);
	let others = rooms.filter(({ world }) => ["combat", "hazard"].includes(world.kind));
	let chosen = rooms.filter(({ world }) => world.kind === "nest");
	if (others.length > 0 && random.bool(ROOMS.chest.chance)) chosen.push(random.pick(others));
	for (let room of chosen) room.fixtures.push({ kind: "chest", ...CHEST_PLACE });
}

/** The tiles of floor under which a room is small enough for a small group only. */
const TIGHT = 84;

/**
 * The foes of a room of any size and outline: a small group in a small one, and one more group in one of several
 * screens unless a nest or a champion fills it, all of them away from its doors.
 */
function fillShaped(room: WorldRoom, filling: Parameters<typeof fill>[0]): Foe[] {
	let { across, down } = spanOf(room);
	let space = room.tiles.join("").replaceAll(/[^.]/g, "").length;
	if (across * down === 1) {
		return fill(space < TIGHT ? { ...filling, depth: Math.min(1, filling.depth) } : filling);
	}
	let doors = SIDES.filter((side) => room.doors[side] !== undefined).map((side) =>
		doorAt(room, side),
	);
	let taken = [...filling.taken, ...doors];
	let first = fill({ ...filling, taken });
	if (filling.world.kind === "champion" || filling.world.kind === "nest") return first;
	let others = fill({ ...filling, taken: [...taken, ...first] });
	return [...first, ...others]
		.slice(0, LARGE.foes)
		.map((foe, index) => ({ ...foe, id: index + 1 }));
}

/** Everything a floor holds over its bare rooms. */
function furnish(shell: Shell, setting: Setting): WorldRoom[] {
	let { cast, day, floor, seed, stratum, world } = setting;
	let { end } = shell;
	let random = createRandom(seed).derive(`world-${floor}`);
	let kinds = assignKinds(shell, floor, random);
	if (isThreshold(floor) && !isCharted(world, floor)) kinds = ["camp", "barricade", "threshold"];
	let isCityHere = isCity(floor);
	let isOpen = isThreshold(floor) && world.story.opened !== null;
	if (isOpen) kinds[0] = "safe";
	let { style } = stratum;
	let areShaped = isShaped(world, floor) && !isCharted(world, floor);
	let bareRooms = areShaped
		? drawOutlines(shell.rooms, { floor, kinds, seed, style })
		: shell.rooms;
	let rooms = bareRooms.map((room, id): WorldRoom => {
		let kind = kinds[id]!;
		let own = blankWorld(kind, room, setting);
		own.ground = coverOf(room, kind, { ...setting, random });
		if (areShaped) {
			own.ground = openWays(room, own.ground);
			let spikes = random.derive(`spikes-${id}`);
			if (kind === "hazard") own.ground = keepSpikes(room, own.ground, spikes);
		}
		own.veins = veinsOf(room.tiles, floor, random);
		let hasSlits = random.bool();
		if (kind === "hazard" && hasSlits) own.slits = slitsOf(room.tiles, random);
		let isShutting = random.bool(ROOMS.shut.chance);
		own.shut = kind === "nest" || (kind === "combat" && floor >= ROOMS.shut.from && isShutting);
		if (kind === "boss") own.boss = bossOf(setting);
		if (kind !== "safe") return { ...room, world: own };
		own.fixtures = safeFixtures(seed, floor, { hasShrine: isCityHere, stratum: stratum.id });
		let hasCampfire = room.fixtures.some((one) => one.kind === "campfire");
		let tiles = furnishSafeZone(room.tiles, safeZoneOn(seed, floor, stratum.id), { hasCampfire });
		own.ground = groundOfZone(tiles, stratum.id);
		return { ...room, tiles, world: own };
	});
	if (isThreshold(floor)) guardDoor(rooms[end]!, world);
	for (let room of rooms) {
		if (room.world.kind !== "quiet") continue;
		room.world.fixtures.push({ kind: "fallen", ...placeIn(room, random) });
	}
	tellStory(rooms, end, setting);
	leaveChests(rooms, setting);
	let made = createRandom(seed).derive(`handmade-${floor}`);
	let choice = isLooped(world, floor) ? chooseHandmade(rooms, style, made) : null;
	let replaced = choice === null ? undefined : rooms[choice.id];
	if (choice !== null) rooms[choice.id] = rebuildAs(rooms[choice.id]!, choice.plan);
	settleChests(replaced === undefined ? rooms : [...rooms, replaced]);
	digGrave(rooms, end, setting);
	let foes = createRandom(seed).derive(`foes-${floor}-${day}`);
	/** The foes a room gets from a stream, which moves on by as many draws as that room takes. */
	function foesOf(room: WorldRoom, stream: SeededRandom): Foe[] {
		let taken: Vector[] = [...room.fixtures, ...room.world.fixtures];
		if (room.id === end) taken.push(...Object.values(BESIDE));
		if (room.world.boss !== null) taken.push(room.world.boss);
		let { depth, id, tiles, world: own } = room;
		if (!isFight(own.kind)) return [];
		let filling = { cast, depth, floor, id, stratum, random: stream, taken, tiles, world: own };
		return areShaped ? fillShaped(room, filling) : fill(filling);
	}
	for (let room of rooms) {
		let isMade = replaced?.id === room.id;
		let common = foesOf(isMade ? replaced! : room, foes);
		room.foes = isMade ? foesOf(room, made.derive(`day-${day}`)) : common;
	}
	layDetails(rooms, { end, floor, seed, stratum });
	return rooms;
}

/**
 * A floor of a playthrough. The seed decides its rooms for good, with their chests, and the day decides who
 * waits in them. The first room holds the stairs up, and the furthest one the stairs down and the passage back.
 */
export function createFloor(
	seed: number,
	{ cast = CAVE_CAST, day = 1, floor = 1, world }: FloorOptions = {},
): MaybeWorld[] {
	if (world === undefined) {
		let { end, rooms } = chartedShell(seed, floor);
		let random = createRandom(seed).derive(`foes-${floor}-${day}`);
		for (let room of rooms) {
			let { depth, id, tiles } = room;
			room.foes = populate(depth, { floor, last: id === end, tiles, random });
		}
		return rooms;
	}
	let stratum = stratumOf(seed, floor, world);
	let setting: Setting = {
		seed,
		floor,
		day,
		world,
		cast,
		stratum,
		harshness: harshnessOf(floor),
	};
	if (isCharted(world, floor)) return furnish(chartedShell(seed, floor), setting);
	if (isCity(floor)) return createCityFloor(setting);
	return furnish(
		isThreshold(floor) ? thresholdShell() : shellOf(seed, floor, isLooped(world, floor)),
		setting,
	);
}

/** The room with the way down of a floor, shut or not, which is where the far end of it is. */
export function endOf(rooms: ReadonlyArray<MaybeWorld>): number {
	return rooms.findIndex(
		(room) =>
			room.world?.kind === "threshold" || room.fixtures.some(({ kind }) => kind === "stairs-down"),
	);
}

/**
 * Where the character comes out on a floor: by its stairs up, by its way down from below, or where a trip leaves
 * them, which is the middle of a city and the stairs up of any other floor.
 */
export function arrivalOn(
	rooms: ReadonlyArray<MaybeWorld>,
	from: "above" | "below" | "trip",
): Vector & { room: number } {
	if (rooms[0]?.world?.kind === "city") return { room: 0, ...CITY_ARRIVALS[from] };
	if (from !== "below") return { room: 0, ...BESIDE.left };
	let room = endOf(rooms);
	return { room, ...besideEnd(rooms[room]!).right };
}
