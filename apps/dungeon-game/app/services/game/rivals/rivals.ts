/**
 * The rivals in the running game: a foe that beats the character keeps part of the lost bag and waits on
 * its floor, stronger, until it is beaten and gives it back. What one holds moves between the bag, the
 * list of rivals and the character, and is never in two of them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";

import type { Game } from "../engine";
import type { SlimeSpecies } from "../styles/slimes/species";
import type { DroppedBag, Foe, PersonId, Progress, Room, Vector } from "../types";

import { isEmpty, splitCrystals } from "../bags";
import { NEIGHBORS } from "../bestiary/state";
import { ADVENTURERS } from "../economy/state";
import { createFoe } from "../foes/create";
import { mindOf } from "../foes/mind";
import { habitatOf } from "../foes/parties";
import { TRAITS } from "../foes/traits";
import { missionRooms } from "../growing";
import { isEquipment } from "../items";
import { CROWNED } from "../kings/balance";
import { shape } from "../kings/melting";
import { reignAt } from "../kings/reign";
import { leaveGems, takeBack } from "../pack";
import { worthOf } from "../prices";
import { isSlime } from "../styles/slimes/species";
import { veteranPower, wasVeteran } from "../veterans/veterans";
import { ROOM, TILE } from "../world/geometry";
import { hasSpots, isFight, maskOf, SAFE_GROUND } from "../world/groups";

import type { RankPower } from "./balance";
import type { Holding, Rank, Rival, RivalNews } from "./state";

import { RIVALS } from "./balance";
import { nameFor } from "./names";
import { empower } from "./power";
import { canBeRival, nothing } from "./state";
import { titleFor } from "./titles";

/** The rooms whose foes belong to them, which a rival leaves alone. */
const KEPT: ReadonlySet<string | undefined> = new Set([
	"champion",
	"boss",
	"court",
	"sanctuary",
	"lair",
]);

/** How far a rival waits from anything else in its room, in pixels. */
const APART = 28;

/** The rivals that have already met the character on this trip. */
const MET = new WeakSet<Foe>();

/** The rival a foe is, or null for any other foe. */
export function rivalOf({ rivals }: Pick<Progress, "rivals">, foe: Foe): Rival | null {
	return rivals.waiting.find(({ id }) => id === foe.rival) ?? null;
}

/** What the page tells of a rival. */
function newsOf({ floor, name, rank, species, title }: Rival, holds: Holding): RivalNews {
	return { floor, name, rank, species, title, holds };
}

/** Takes the best piece of equipment out of a bag, or some of its crystals when it has none. */
function takeFrom(bag: DroppedBag): Holding {
	let [best] = bag.items.filter(isEquipment).sort((one, other) => worthOf(other) - worthOf(one));
	if (best !== undefined) {
		bag.items = bag.items.filter((item) => item !== best);
		return { ...nothing(), items: [best] };
	}
	if (bag.crystals <= 0) return nothing();
	let { count, crystals } = splitCrystals(bag, Math.ceil(bag.count * RIVALS.takes));
	bag.crystals -= crystals;
	bag.count -= count;
	return { ...nothing(), count, crystals };
}

/** The oldest rival goes away when there are too many, and what it held stays where the character fell. */
function makeRoom({ bags, rivals }: Progress): Rival | null {
	if (rivals.waiting.length < RIVALS.most) return null;
	let gone = rivals.waiting.shift()!;
	let { floor, holds, room, x, y } = gone;
	bags.push({ floor, room, x, y, coins: 0, ...holds });
	return gone;
}

/** Who beat the character: the foe of the last blow, or the rival it came off when it is a slime of one. */
function winnerOf({ foes }: Room, foe: Foe | undefined): Foe | undefined {
	if (foe?.serves !== true) return foe;
	return foes.find(({ rival, slime }) => rival !== undefined && slime !== undefined) ?? foe;
}

/**
 * Has the foe that has just beaten the character take its share out of the bag they left, and answers what
 * became of it. A rival grows by a rank and takes something else, until its hands are full at the last one.
 * A veteran goes on as a rival with its name, its title and its traits. Null when nobody stays: a single life, nothing worth taking, or a foe that never does, as a risen body or one somebody asked about.
 */
export function rememberFoe(game: Game, bag: DroppedBag): RivalNews | null {
	let { lastBlow: blow, progress, room, seed } = game;
	if (blow?.by !== "foe" || progress.world.hardcore) return null;
	let foe = winnerOf(
		room,
		room.foes.find(({ id, species }) => id === blow.id && species === blow.species),
	);
	if (foe === undefined || (foe.rival === undefined && !canBeRival(foe.species))) return null;
	if (foe.risen !== undefined || foe.request !== undefined) return null;
	let known = rivalOf(progress, foe);
	if (known !== null) {
		if (known.rank === RIVALS.ranks.length) return newsOf(known, nothing());
		known.rank = (known.rank + 1) as Rank;
		let taken = takeFrom(bag);
		let { count, crystals, items } = known.holds;
		known.holds = {
			count: count + taken.count,
			crystals: crystals + taken.crystals,
			items: [...items, ...taken.items],
		};
		if (!wasVeteran(known)) known.title = titleFor(seed, progress, known);
		return { ...newsOf(known, taken), hasGrown: true };
	}
	let holds = takeFrom(bag);
	if (holds.count === 0 && holds.items.length === 0) return null;
	let gone = makeRoom(progress);
	let { rivals } = progress;
	let number = ++rivals.made;
	let taken = rivals.waiting.map(({ name }) => name);
	let id = `rival-${number}`;
	let { veteran } = foe;
	let rival: Rival = {
		id,
		name: veteran?.name ?? nameFor(createRandom(seed).derive(id), foe.species, taken),
		...(veteran === undefined ? {} : { title: veteran.title }),
		species: foe.species,
		floor: bag.floor,
		room: bag.room,
		x: bag.x,
		y: bag.y,
		rank: 1,
		traits: [...(veteran?.traits ?? [])],
		holds,
	};
	rivals.waiting.push(rival);
	if (veteran !== undefined) {
		progress.veterans.gone.push(veteran.floor);
		for (let one of progress.bestiary.wins) if (one.who === veteran.id) one.who = id;
	}
	return { ...newsOf(rival, holds), ...(gone === null ? {} : { gone }) };
}

/**
 * A slime that beat the character, which comes back as a king of its own variant, larger with each rank. Deep down
 * it hits as its rank says and never as a king of that floor, since the character has just lost to it.
 */
function crown(
	id: number,
	variant: SlimeSpecies,
	at: Vector,
	{ floor, power, rank }: { floor: number; power: RankPower; rank: Rank },
): Foe {
	let { girth, life } = CROWNED[rank - 1]!;
	let foe = createFoe(id, "slime-king", at, { floor });
	foe.life *= life;
	foe.might *= (power.might * CROWNED[0].girth) / Math.max(1, reignAt(floor).might);
	Object.assign(mindOf(foe), { life: foe.life, whole: foe.life });
	return shape(foe, variant, girth);
}

/**
 * A rival as a foe of its floor: a strong one of its species, with what its rank adds. One that was a veteran
 * keeps its traits and grows from the strength it already had. A slime comes back as a king.
 */
export function raiseRival(
	{ floor, id: rival, rank, species, title, traits }: Rival,
	id: number,
	at: Vector,
): Foe {
	let isOld = wasVeteran({ title });
	let has = (trait: string) => traits.includes(trait);
	let power = isOld ? veteranPower(floor, rank) : RIVALS.ranks[rank - 1]!;
	if (isSlime(species)) return { ...crown(id, species, at, { floor, rank, power }), rival };
	let foe = createFoe(id, species, at, { floor, strong: true, traits: TRAITS.filter(has) });
	foe.rival = rival;
	return empower(foe, power);
}

/**
 * The room a rival waits in: the one where the character fell, or the closest by its doors that is a common
 * fight, belongs to nobody else and lets the character go down without facing it.
 */
export function roomFor(
	rooms: ReadonlyArray<Room>,
	from: number,
	taken: ReadonlySet<number>,
): Room | undefined {
	let reached = new Set([Math.min(from, rooms.length - 1)]);
	for (let id of reached) for (let next of Object.values(rooms[id]!.doors)) reached.add(next);
	let fights = [...reached].flatMap((id) => {
		let room = rooms[id]!;
		let isFree = id !== 0 && !taken.has(id) && !KEPT.has(room.world?.kind);
		return isFree && (room.world === undefined || isFight(room.world.kind)) ? [room] : [];
	});
	let isAside = ({ fixtures }: Room) => fixtures.every(({ kind }) => kind !== "stairs-down");
	return fights.find(isAside) ?? fights[0];
}

/** The free spot of a room closest to where the character fell, away from the doors and from anyone else. */
export function spotFor(room: Room, { species, x, y }: Pick<Rival, "species" | "x" | "y">): Vector {
	let ground = room.world?.ground ?? room.tiles.map((row) => ".".repeat(row.length));
	let home = maskOf(room.tiles, ground, habitatOf(species));
	let free = hasSpots(home) ? home : maskOf(room.tiles, ground, SAFE_GROUND);
	let others = [...room.foes, ...room.fixtures.filter(({ kind }) => kind !== "bag")];
	let spots = free.flatMap((row, line) =>
		Array.from(row).flatMap((tile, column) => {
			let isInside = column > 2 && column < ROOM.columns - 3 && line > 3 && line < ROOM.rows - 2;
			if (tile !== "." || !isInside) return [];
			return [{ x: column * TILE + 8, y: line * TILE + 12 }];
		}),
	);
	let apart = spots.filter((spot) =>
		others.every((other) => Math.hypot(other.x - spot.x, other.y - spot.y) >= APART),
	);
	let far = (spot: Vector) => Math.hypot(spot.x - x, spot.y - y);
	let [closest] = (apart.length > 0 ? apart : spots).sort((one, other) => far(one) - far(other));
	return closest ?? { x, y };
}

/**
 * Puts the rivals of a floor on it, each in the place of the common foes of one room, whose doors stay open
 * so the character can always leave. A rare foe keeps its place beside it, since somebody may be after it,
 * and the rooms of the god's mission and of champions and bosses stay theirs. A slime holds court, as a king does.
 */
export function placeRivals(
	seed: number,
	progress: Progress,
	{ floor, rooms }: { floor: number; rooms: Room[] },
): void {
	let here = progress.rivals.waiting.filter((rival) => rival.floor === floor);
	if (here.length === 0) return;
	let taken = new Set(missionRooms(seed, progress, { floor, rooms }));
	for (let rival of here) {
		let room = roomFor(rooms, rival.room, taken);
		if (room === undefined) continue;
		taken.add(room.id);
		room.foes = room.foes.filter(({ rare }) => rare);
		if (room.world !== undefined) {
			room.world.shut = false;
			if (isSlime(rival.species)) room.world.kind = "court";
		}
		let id = room.foes.reduce((most, foe) => Math.max(most, foe.id), 0) + 1;
		room.foes.push(raiseRival(rival, id, spotFor(room, rival)));
	}
}

/** Has a rival that recognizes the character stand before them for a moment, once for each trip. */
export function meetRival(game: Game, foe: Foe): void {
	let rival = rivalOf(game.progress, foe);
	if (rival === null || MET.has(foe)) return;
	MET.add(foe);
	if (foe.action.kind === "hunt") foe.action = { kind: "rest", time: 0, length: RIVALS.meets };
	game.emit("rival-met", foe, { rival: newsOf(rival, rival.holds) });
}

/**
 * Notes the fall of a rival, which gives back all it took and leaves a gem. What does not fit in the bag
 * waits in one at the character's feet, where it can always be reached.
 */
export function noteRival(game: Game, foe: Foe): void {
	let { current, floor, hero, progress } = game;
	let rival = rivalOf(progress, foe);
	if (rival === null) return;
	progress.rivals.waiting = progress.rivals.waiting.filter((one) => one !== rival);
	let back = { floor, room: current, x: hero.x, y: hero.y, coins: 0, ...rival.holds };
	let news = newsOf(rival, { ...rival.holds });
	takeBack(game, back);
	if (!isEmpty(back)) {
		progress.bags.push(back);
		game.room.fixtures.push({ kind: "bag", x: back.x, y: back.y });
	}
	leaveGems(game, RIVALS.gems, foe);
	game.emit("rival-beaten", foe, { rival: news });
}

/**
 * The rival somebody of the town talks about today, or null when they have none in mind: any adventurer
 * does, and one neighbor each day, who tell of another rival on the next.
 */
export function rivalKnownBy(person: PersonId, { day, rivals }: Progress): Rival | null {
	let isTeller =
		ADVENTURERS.some((id) => id === person) ||
		person === `neighbor-${1 + (day % NEIGHBORS.length)}`;
	return isTeller ? (rivals.waiting[day % Math.max(1, rivals.waiting.length)] ?? null) : null;
}
