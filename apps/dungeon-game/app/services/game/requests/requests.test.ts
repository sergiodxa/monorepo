/**
 * The people of the town ask for help: somebody does every single day, saying yes or no costs nothing, what
 * they ask about waits on a floor the character can reach, and a promise kept is paid by talking.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { isFailure } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Contract } from "../companions/state";
import type { GuildmateId } from "../guildmates/cast";
import type { Save } from "../save";
import type { Foe, PersonId, Progress } from "../types";

import { growthAt, readyProgress } from "../../../test/game";
import { LOST } from "../balance";
import { companionsOf } from "../companions/company";
import { Game, NO_CONTROLS } from "../engine";
import { furnishFloor } from "../floors";
import { createFoe } from "../foes/create";
import { gateAt } from "../growth/prayer";
import { isOutOfTheWay } from "../guildmates/gathering";
import { calendarOf, whereabouts } from "../guildmates/whereabouts";
import { handIn } from "../jobs";
import { DEFAULT_LOOK } from "../look";
import { partOf } from "../loot";
import { standingOn } from "../movement";
import { placeRivals } from "../rivals/rivals";
import { TITLES } from "../rivals/titles";
import { readSave, SAVE_VERSION } from "../save";
import { speciesIn } from "../stirring";
import { suffer } from "../strikes";
import { isCity } from "../world/strata";

import type { Request, RequestGoal, RequestKind, TakenRequest } from "./state";

import { askToday } from "./asking";
import { ESCORTS, REQUESTS } from "./balance";
import { awaitedIn, placeWanted, raiseWanted, spotOf } from "./placing";
import { noRequests } from "./state";
import { ASKERS, TALES } from "./tales";
import { guestFor, signOver } from "./talking";

/** A playthrough on a day, for a character whom the Guild lets down to where they have been and a bit more. */
function on(day: number, deepest: number, change: Partial<Progress> = {}): Progress {
	return {
		...readyProgress(),
		day,
		deepest,
		growth: growthAt(1 + Math.ceil((deepest + 1) / 5)),
		...change,
	};
}

/** A request of a person made by hand. */
function requestOf(goal: RequestGoal, change: Partial<Request> = {}): Request {
	return { id: "request-900", from: "neighbor-2", tale: 1, floor: 2, goal, pay: 40, ...change };
}

const FOE: RequestGoal = { kind: "foe", species: "skeleton", name: "Dramok" };

/** A game whose only request today is the one given, with whoever asks in the streets beside the character. */
function meeting(request: Request, change: Partial<Progress> = {}): Game {
	let game = new Game(7, on(5, 4, change));
	game.progress.requests.asked = [request];
	stand(game, request.from);
	return game;
}

/** Puts the character in the streets, beside one person and nobody else. */
function stand(game: Game, id: PersonId): void {
	if (game.place !== "town") game.travelTo(0);
	game.speech = null;
	game.travel = null;
	let at = { x: game.hero.x, y: game.hero.y + 30 };
	Object.assign(game.hero, at);
	let post = { x: at.x + 14, y: at.y };
	let still = { facing: "down", moving: false, walked: 0, talking: false, goal: null, pause: 9 };
	game.people = [{ id, ...post, post, ...still } as (typeof game.people)[number]];
	game.step(NO_CONTROLS);
}

/** Presses the button once. */
function press(game: Game): void {
	game.step({ ...NO_CONTROLS, dodge: true });
	game.step(NO_CONTROLS);
}

/** Says yes to the person beside the character. */
function accept(game: Game): TakenRequest {
	press(game);
	expect(game.encounter).toMatchObject({ kind: "request", isTaken: false });
	game.answerEncounter("accept");
	return game.progress.requests.taken.at(-1)!;
}

describe("every day", () => {
	test("somebody in the town asks for something the character can do, and never everybody", () => {
		let counts = new Map<number, number>();
		for (let seed = 1; seed <= 40; seed++) {
			let random = createRandom(seed);
			let progress = on(1, 0);
			for (let day = 1; day <= 60; day++) {
				Object.assign(progress, on(day, Math.floor(day * (seed % 4) * 0.5)), {
					requests: progress.requests,
				});
				if (day % 9 === 0) {
					let who = random.pick(["adventurer-1", "adventurer-5"] as const);
					let end = random.pick(["saved", "gone", null] as const);
					progress.guildmates.lost = {
						who,
						floor: 3,
						room: 1,
						x: 0,
						y: 0,
						until: day + LOST.days,
						end,
						ended: day,
						told: null,
					};
				}
				askToday(seed, progress);
				let { asked, taken } = progress.requests;
				counts.set(asked.length, (counts.get(asked.length) ?? 0) + 1);
				let places = whereabouts(calendarOf(seed, progress));
				let inTown = asked.filter(({ from }) => {
					if (from.startsWith("neighbor")) return true;
					return ["street", "guild"].includes(places.get(from as "adventurer-1")?.kind ?? "");
				});
				expect(inTown.length, `day ${day} of ${seed}`).toBeGreaterThan(0);
				expect(new Set(asked.map(({ from }) => from)).size).toBe(asked.length);
				for (let { floor, from, goal } of asked) {
					let ahead = goal.kind === "escort" ? ESCORTS.ahead : REQUESTS.ahead;
					expect(gateAt(floor, progress.growth, progress.deepest)).toBeNull();
					expect(floor).toBeLessThanOrEqual(Math.max(1, progress.deepest + ahead));
					expect(taken.some((one) => one.from === from)).toBe(false);
				}
				if (taken.length < REQUESTS.most) {
					taken.push({ ...asked[0]!, spot: null, isDone: false });
				} else if (random.bool(0.2)) taken.splice(0);
			}
		}
		expect([...counts.keys()].sort((one, other) => one - other)).toEqual([1, 2, 3]);
		expect(counts.get(1)!).toBeGreaterThan(counts.get(3)!);
	});

	test("a week goes by without the same request twice", () => {
		for (let seed = 1; seed <= 20; seed++) {
			let requests = noRequests();
			let told: string[][] = [];
			for (let day = 1; day <= 40; day++) {
				askToday(seed, on(day, 6, { requests }));
				told.push(
					requests.asked.map(({ from, goal, tale }) =>
						goal.kind === "escort" ? `${from}/escort` : `${from}/${tale}`,
					),
				);
				let week = told.slice(-7).flat();
				expect(new Set(week).size).toBe(week.length);
			}
		}
	});

	test("every kind is asked, by neighbors and by adventurers", () => {
		let kinds = new Set<RequestKind>();
		let people = new Set<PersonId>();
		for (let seed = 1; seed <= 60; seed++) {
			for (let day = 1; day <= 10; day++) {
				let progress = on(day, 6);
				askToday(seed, progress);
				for (let { from, goal } of progress.requests.asked) {
					kinds.add(goal.kind);
					people.add(from);
				}
			}
		}
		expect([...kinds].sort()).toEqual(["bring", "deliver", "escort", "find", "foe", "meet"]);
		expect(people.size).toBe(ASKERS.length);
	});

	test("everybody has one that can be asked of a new character", () => {
		for (let id of ASKERS) {
			expect(
				TALES[id].some(({ kind }) => ["find", "foe", "meet"].includes(kind)),
				id,
			).toBe(true);
		}
	});

	test("a night brings new ones, and what is under way goes on", () => {
		let game = meeting(requestOf(FOE));
		let taken = accept(game);
		let { day } = game.progress;
		game.progress.time = 5.9999;
		for (let i = 0; i < 600 && game.progress.day === day; i++) game.step(NO_CONTROLS);
		expect(game.progress.day).toBe(day + 1);
		expect(game.progress.requests).toMatchObject({ day: day + 1, taken: [{ id: taken.id }] });
		expect(game.progress.requests.asked.length).toBeGreaterThan(0);
		expect(game.progress.requests.asked.map(({ from }) => from)).not.toContain(taken.from);
	});

	test("nobody asks a character the Guild does not know", () => {
		let game = meeting(requestOf(FOE), { registered: false, god: "tyr" });
		expect(signOver(game.progress, "neighbor-2")).toBeNull();
		press(game);
		expect(game.encounter).toBeNull();
		expect(game.speech?.request).toBeUndefined();
	});
});

describe("talking", () => {
	test("a no costs nothing, and can be taken back the same day", () => {
		let game = meeting(requestOf(FOE));
		let { reputation } = game.progress;
		expect(signOver(game.progress, "neighbor-2")).toBe("asks");
		press(game);
		press(game);
		expect(game.encounter).toBeNull();
		expect(game.speech?.request?.says).toBe("declined");
		expect(game.progress).toMatchObject({ reputation, requests: { taken: [] } });

		press(game);
		press(game);
		expect(game.speech?.request).toBeUndefined();
		expect(game.encounter).toBeNull();
		press(game);
		expect(accept(game).id).toBe("request-900");
		expect(game.speech?.request?.says).toBe("accepted");
	});

	test("somebody waiting can be told it will not be done", () => {
		let game = meeting(requestOf(FOE));
		accept(game);
		expect(signOver(game.progress, "neighbor-2")).toBeNull();
		for (let i = 0; i < 8 && game.encounter === null; i++) press(game);
		expect(game.encounter).toMatchObject({ kind: "request", isTaken: true });
		let { reputation } = game.progress;
		game.answerEncounter("accept");
		expect(game.progress).toMatchObject({ reputation, requests: { taken: [] } });
	});

	test("no more than three are taken at once", () => {
		let game = meeting(requestOf(FOE));
		for (let from of ["neighbor-3", "neighbor-4", "neighbor-5"] as const) {
			let request = requestOf(FOE, { from, id: `request-${from}` });
			game.progress.requests.taken.push({ ...request, spot: null, isDone: false });
		}
		press(game);
		expect(game.encounter).toMatchObject({ isFull: true });
		game.answerEncounter("accept");
		expect(game.encounter).not.toBeNull();
		expect(game.progress.requests.taken).toHaveLength(REQUESTS.most);
	});
});

describe("a foe with a name", () => {
	test("waits on its floor, on every trip until it falls, and is paid by whoever asked", () => {
		let game = meeting(requestOf(FOE));
		accept(game);
		for (let trip = 0; trip < 2; trip++) {
			game.travelTo(2);
			expect(
				game.rooms.flatMap(({ foes }) => foes).filter(({ request }) => request !== undefined),
			).toHaveLength(1);
			game.travelTo(0);
		}
		game.travelTo(2);
		let room = game.rooms.find(({ foes }) => foes.some(({ request }) => request !== undefined))!;
		game.current = room.id;
		let foe = room.foes.find(({ request }) => request !== undefined)!;
		room.foes = [foe];
		expect(foe.strong).toBe(true);
		foe.armor.protection = 0;
		for (let i = 0; i < 200 && room.foes.includes(foe); i++) {
			foe.life = Math.min(foe.life, 1);
			game.strikeFoe(foe, { power: 999, damage: "slash", direction: { x: 1, y: 0 } });
			game.step(NO_CONTROLS);
		}
		expect(room.foes).not.toContain(foe);
		expect(game.takeEvents().filter(({ kind }) => kind === "request-done")).toHaveLength(1);
		expect(signOver(game.progress, "neighbor-2")).toBe("due");

		stand(game, "neighbor-2");
		let { coins, reputation } = game.progress;
		press(game);
		expect(game.speech?.request?.says).toBe("thanks");
		expect(game.progress).toMatchObject({
			coins: coins + 40,
			reputation: reputation + REQUESTS.reputation,
			requests: { taken: [] },
		});
	});

	test("finds a room on every floor, beside rivals and other requests", () => {
		for (let seed = 1; seed <= 12; seed++) {
			for (let floor of [1, 2, 7, 14, 22, 33, 44, 59, 74, 80]) {
				let progress = on(3, floor);
				progress.requests.taken = [1, 2, 3].map((number) => ({
					...requestOf(FOE, { id: `request-${number}`, floor }),
					spot: null,
					isDone: false,
				}));
				let rooms = furnishFloor(seed, progress, floor);
				placeRivals(seed, progress, { floor, rooms });
				placeWanted(seed, progress, { floor, rooms });
				let placed = rooms.flatMap(({ foes }) => foes.flatMap(({ request }) => request ?? []));
				expect(placed.sort(), `floor ${floor} of ${seed}`).toEqual([
					"request-1",
					"request-2",
					"request-3",
				]);
			}
		}
	});

	test("leaves a floor nobody asked about as its seed made it", () => {
		let progress = on(3, 4);
		progress.requests.taken = [{ ...requestOf(FOE), spot: null, isDone: false }];
		let rooms = furnishFloor(5, progress, 4);
		let before = structuredClone(rooms);
		placeWanted(5, progress, { floor: 4, rooms });
		expect(rooms).toEqual(before);
	});

	test("comes and goes with the answer given on its own floor", () => {
		let game = new Game(7, on(5, 4));
		game.travelTo(2);
		let request = requestOf(FOE);
		game.progress.requests.taken = [{ ...request, spot: null, isDone: false }];
		game.encounter = { kind: "request", request, isTaken: true, isFull: false, guest: null };
		game.answerEncounter("accept");
		game.encounter = { kind: "request", request, isTaken: false, isFull: false, guest: null };
		game.answerEncounter("accept");
		let wanted = () => game.rooms.filter(({ foes }) => foes.some((foe) => foe.request));
		expect(wanted()).toHaveLength(1);
		expect(wanted()[0]!.id).not.toBe(game.current);
		game.encounter = { kind: "request", request, isTaken: true, isFull: false, guest: null };
		game.answerEncounter("accept");
		expect(wanted()).toHaveLength(0);
	});

	test("goes on after a trip is saved, with the same strength", () => {
		let game = meeting(requestOf(FOE));
		accept(game);
		game.travelTo(2);
		let trip = structuredClone(game.describeTrip()!);
		let again = new Game(7, structuredClone(game.progress), { trip });
		let wanted = (one: Game) =>
			one.rooms.flatMap(({ foes }) => foes).find(({ request }) => request !== undefined)!;
		let { life, traits, x, y } = wanted(game);
		expect(wanted(again)).toMatchObject({ life, x, y, ...(traits ? { traits } : {}) });
		let request = game.progress.requests.taken[0] as Parameters<typeof raiseWanted>[1];
		expect(raiseWanted(7, request, 1, { x: 0, y: 0 }).life).toBe(life);
	});
});

describe("the rest", () => {
	/** Has a foe of a species run out of life in the room, and answers what was told about the requests. */
	function beat(game: Game, species: "skeleton" | "bat", change: Partial<Foe> = {}) {
		let foe = Object.assign(createFoe(900, species, { x: 100, y: 90 }), { life: 0 }, change);
		game.room.foes = [foe];
		game.takeEvents();
		suffer(game, foe);
		return game.takeEvents().filter(({ kind }) => ["gathered", "request-done"].includes(kind));
	}

	test("every foe of the kind counts one on any floor, each is told of, and the bag takes nothing", () => {
		let goal = { kind: "bring", part: "bone", species: "skeleton", count: 3 } as const;
		let game = meeting(requestOf(goal, { floor: 2 }));
		beat(game, "skeleton");
		let request = accept(game);
		expect(request).toMatchObject({ isDone: false, spot: null });
		let bag = structuredClone(game.progress.bag.items);
		for (let [index, floor] of [1, 3, 2].entries()) {
			game.travelTo(floor);
			expect(beat(game, "bat")).toEqual([]);
			let told = beat(game, "skeleton").map(({ count, kind }) => [kind, count]);
			let isLast = index === 2;
			expect(told[0]).toEqual(["gathered", index + 1]);
			expect(told).toHaveLength(isLast ? 2 : 1);
			expect(request.isDone).toBe(isLast);
		}
		expect(beat(game, "skeleton")).toEqual([]);
		expect(game.progress.bag.items).toEqual(bag);
		stand(game, "neighbor-2");
		expect(signOver(game.progress, "neighbor-2")).toBe("due");
		press(game);
		expect(game.progress.requests.taken).toEqual([]);
	});

	test.each([{ isHorde: true }, { isSpawned: true }, { serves: true }, { isSmall: true }])(
		"a foe that was called or came with a horde counts none: %o",
		(change) => {
			let goal = { kind: "bring", part: "bone", species: "skeleton", count: 3 } as const;
			let game = meeting(requestOf(goal));
			let request = accept(game);
			game.travelTo(2);
			expect(beat(game, "skeleton", change)).toEqual([]);
			expect(request.have).toBeUndefined();
		},
	);

	test("who has to be hunted lives on the floor of the request, and leaves what is asked", () => {
		let seen = 0;
		for (let seed = 1; seed <= 30; seed++) {
			let progress = on(5, 12);
			askToday(seed, progress);
			for (let { floor, goal } of progress.requests.asked) {
				if (goal.kind !== "bring") continue;
				seen++;
				expect(partOf(goal.species)).toBe(goal.part);
				expect(speciesIn(seed, progress)(floor)).toContain(goal.species);
				expect(goal.count).toBe(REQUESTS.hunt.count);
			}
		}
		expect(seen).toBeGreaterThan(3);
	});

	test.each([
		["find", { kind: "find", thing: "book" }, 3],
		["meet", { kind: "meet", who: "teo" }, 3],
		["deliver", { kind: "deliver", thing: "letter", who: "elvira" }, 5],
	] as const)(
		"what has to be reached to %s waits where the character can use it",
		(_, goal, floor) => {
			let game = meeting(requestOf(goal, { floor }), { deepest: 5 });
			let taken = accept(game);
			expect(taken.spot).not.toBeNull();
			game.travelTo(floor);
			game.current = taken.spot!.room;
			game.room.foes = [];
			game.people = [];
			Object.assign(game.hero, { x: taken.spot!.x, y: taken.spot!.y + 10 });
			game.step(NO_CONTROLS);
			expect(game.nearby()?.kind).toBe("awaited");
			press(game);
			expect(taken.isDone).toBe(true);
			if (goal.kind === "find") expect(game.encounter).toBeNull();
			else expect(game.encounter).toMatchObject({ kind: "met", request: { id: taken.id } });
			expect(awaitedIn(game, game.room)).toHaveLength(goal.kind === "deliver" ? 1 : 0);
		},
	);

	test("whoever waits where a safe zone has its furniture today is found right beside it", () => {
		let goal = { kind: "deliver", thing: "letter", who: "elvira" } as const;
		let game = meeting(requestOf(goal, { floor: 5 }), { deepest: 5 });
		let taken = accept(game);
		game.travelTo(5);
		let [own] = awaitedIn(game, game.room);
		expect(own).toMatchObject({ x: taken.spot!.x, y: taken.spot!.y });
		for (let row = 3; row < 11; row++) {
			for (let column = 1; column < 19; column++) {
				Object.assign(taken.spot!, { room: 0, ...standingOn(column, row) });
				let [waiting] = awaitedIn(game, game.room);
				let around = { room: game.room, services: game.room.world!.fixtures };
				expect(isOutOfTheWay(around, waiting!), `${column}, ${row}`).toBe(true);
			}
		}
	});

	test("there is a place for it on every floor", () => {
		for (let seed = 1; seed <= 8; seed++) {
			for (let floor of [1, 2, 5, 15, 21, 30, 38, 45, 60, 73, 81, 90]) {
				let progress = on(3, floor);
				let goals: RequestGoal[] = [{ kind: "deliver", thing: "map", who: "rufo" }];
				if (!isCity(floor)) goals.push({ kind: "find", thing: "map" });
				for (let goal of goals) {
					if (goal.kind === "deliver" && floor % 5 !== 0) continue;
					expect(
						spotOf(seed, progress, requestOf(goal, { floor })),
						`${goal.kind} on ${floor} of ${seed}`,
					).not.toBeNull();
				}
			}
		}
	});
});

/** What a page reads of a save. */
async function reload(save: object): Promise<Save> {
	let read = await readSave(JSON.stringify(save));
	if (isFailure(read)) throw read.error;
	return read.data;
}

describe("a save", () => {
	test("from before the requests is read, with somebody asking as soon as it opens", async () => {
		let { requests: _, ...progress } = on(9, 6);
		let read = await reload({ version: SAVE_VERSION, seed: 3, look: DEFAULT_LOOK, progress });
		expect(read.progress.requests).toEqual(noRequests());
		let game = new Game(3, read.progress);
		expect(game.progress.requests.day).toBe(9);
		expect(game.progress.requests.asked.length).toBeGreaterThan(0);
	});

	test("with a favor under way goes on with it, and the Guild pays for it", async () => {
		let { requests: _, ...progress } = on(9, 6);
		let goal = { kind: "hunt", species: "bat", count: 7 } as const;
		progress.jobs.taken = { id: "favor-8", goal, pay: 60, due: 12, done: 6 };
		let read = await reload({ version: SAVE_VERSION, seed: 3, look: DEFAULT_LOOK, progress });
		let game = new Game(3, read.progress);
		game.note({ kind: "hunt", species: "bat" });
		let { coins } = game.progress;
		handIn(game.progress);
		expect(game.progress.coins).toBe(coins + 60);
	});

	test("with parts being gathered for somebody goes on as a hunt, and the ones at hand count", async () => {
		let part = partOf(speciesIn(7, on(5, 4))(3)[0]!)!;
		let bring = { kind: "bring", part, count: 4 } as const;
		let old = requestOf(bring as unknown as RequestGoal, { floor: 3 });
		let progress = on(5, 4);
		progress.requests.taken = [{ ...old, spot: null, isDone: false }];
		progress.requests.asked = [{ ...old, id: "request-901", from: "neighbor-3" }];
		let held = (count: number) => ({ type: "part", id: `part-${part}`, part, count });
		let save = { version: SAVE_VERSION, seed: 7, look: DEFAULT_LOOK, progress };
		let opened = async (bag: number, chest: number) => {
			let written = {
				...progress,
				bag: { ...progress.bag, items: [held(bag)] },
				chest: { ...progress.chest, items: [held(chest)] },
			};
			return (await reload({ ...save, progress: written })).progress.requests;
		};
		let { asked, taken } = await opened(1, 2);
		expect(taken).toMatchObject([{ goal: { count: 4 }, have: 3, isDone: false }]);
		for (let { floor, goal } of [...asked, ...taken]) {
			if (goal.kind !== "bring") throw new Error("It is no hunt");
			expect(partOf(goal.species)).toBe(part);
			expect(speciesIn(7, progress)(floor)).toContain(goal.species);
		}
		expect((await opened(2, 9)).taken).toMatchObject([{ have: 4, isDone: true }]);
	});

	test("keeps what is asked and what is under way", async () => {
		let game = meeting(requestOf({ kind: "find", thing: "lamp" }));
		accept(game);
		askToday(8, game.progress);
		let { progress } = game;
		let save = { version: SAVE_VERSION, seed: 7, look: DEFAULT_LOOK, progress };
		let read = await reload(save);
		expect(read.progress.requests).toEqual(progress.requests);
	});
});

describe("whoever wants to be there for their own request", () => {
	/** Ragnar, who asks about a foe and goes along to see it beaten. */
	const OWN = requestOf(FOE, { from: "adventurer-1", floor: 2 });

	/** Somebody of the Guild with a contract for the next trip. */
	function hired(who: GuildmateId): Contract {
		return { who, paid: 20, day: 5 };
	}

	/** Talks with Ragnar and gives an answer. */
	function tell(game: Game, answer: "accept" | "together"): void {
		stand(game, OWN.from);
		for (let turn = 0; turn < 2 && game.encounter === null; turn++) {
			game.speech = null;
			game.step(NO_CONTROLS);
			game.step({ ...NO_CONTROLS, dodge: true });
		}
		expect(game.encounter?.kind).toBe("request");
		game.answerEncounter(answer);
	}

	test("comes along for nothing once the character says yes, and is asked again for another trip", () => {
		let game = meeting(OWN);
		let { coins } = game.progress;
		game.step({ ...NO_CONTROLS, dodge: true });
		expect(game.encounter).toMatchObject({ guest: "comes", isTaken: false });
		game.answerEncounter("accept");
		expect(game.progress.company.hired).toMatchObject([
			{ who: OWN.from, paid: 0, guestOf: OWN.id },
		]);
		expect(game.takeEvents().some(({ kind }) => kind === "guest-coming")).toBe(true);
		expect(guestFor(game, OWN)).toBe("coming");
		game.travelTo(1);
		expect(companionsOf(game).map(({ mate }) => mate.who)).toEqual([OWN.from]);
		game.travelTo(0);
		expect(game.progress).toMatchObject({ coins, company: { hired: [] } });
		expect(game.progress.requests.taken).toMatchObject([{ id: OWN.id, isDone: false }]);
		tell(game, "together");
		expect(game.progress.company.hired).toMatchObject([{ guestOf: OWN.id }]);
	});

	test("stays home with both places taken, and the request can be done without them", () => {
		let game = meeting(OWN);
		game.progress.company.hired = [hired("adventurer-4"), hired("adventurer-8")];
		game.step({ ...NO_CONTROLS, dodge: true });
		expect(game.encounter).toMatchObject({ guest: "full" });
		game.answerEncounter("accept");
		expect(game.progress.company.hired).toHaveLength(2);
		expect(game.progress.requests.taken).toMatchObject([{ id: OWN.id }]);
	});

	test("goes back to their day when the character gives the request up", () => {
		let game = meeting(OWN);
		tell(game, "accept");
		game.speech = null;
		game.encounter = {
			kind: "request",
			request: OWN,
			isTaken: true,
			isFull: false,
			guest: "coming",
		};
		game.answerEncounter("accept");
		expect(game.progress).toMatchObject({ company: { hired: [] }, requests: { taken: [] } });
	});

	test("is only somebody of the Guild who said so, and not once it is done", () => {
		let game = meeting(OWN);
		expect(guestFor(game, requestOf(FOE, { from: "neighbor-1" }))).toBeNull();
		expect(guestFor(game, requestOf(FOE, { from: "adventurer-9" }))).toBeNull();
		game.progress.requests.taken = [{ ...OWN, spot: null, isDone: true }];
		expect(guestFor(game, OWN)).toBeNull();
	});
});

describe("what a foe is known for", () => {
	test("comes with every request about one, and never tells of beating anybody", () => {
		let seen = new Set<string>();
		for (let day = 1; day < 240; day++) {
			let progress = on(day, 12);
			askToday(day, progress);
			for (let { goal } of progress.requests.asked) {
				if (goal.kind === "foe") seen.add(goal.title!.id);
			}
		}
		expect([...seen].every((id) => id.startsWith("known."))).toBe(true);
		expect(seen.size).toBe(TITLES.known.length);
	});

	test("is given to one asked about before there were titles", () => {
		let progress = on(5, 4);
		let taken: TakenRequest = { ...requestOf({ ...FOE }), spot: null, isDone: false };
		progress.requests = { ...noRequests(), day: 5, taken: [taken] };
		let game = new Game(7, progress);
		let { goal } = game.progress.requests.taken[0]!;
		expect(goal.kind === "foe" && goal.title?.id).toMatch(/^known\./);
	});

	test("its fall is told where it stood, once", () => {
		let progress = on(5, 4);
		let taken: TakenRequest = { ...requestOf({ ...FOE }), spot: null, isDone: false };
		progress.requests = { ...noRequests(), day: 5, taken: [taken] };
		let game = new Game(7, progress);
		game.travelTo(2);
		let room = game.rooms.find(({ foes }) => foes.some(({ request }) => request !== undefined))!;
		game.current = room.id;
		let foe = room.foes.find(({ request }) => request !== undefined)!;
		Object.assign(game.hero, { x: foe.x, y: foe.y + 40 });
		game.takeEvents();
		for (let i = 0; i < 200 && room.foes.includes(foe); i++) {
			foe.armor.condition = 0;
			game.strikeFoe(foe, { power: 50, direction: { x: 0, y: 1 } });
		}
		game.step(NO_CONTROLS);
		let told = game.takeEvents().filter(({ kind }) => kind === "wanted-beaten");
		expect(told).toHaveLength(1);
		expect(told[0]).toMatchObject({ x: foe.x, y: foe.y, request: { id: "request-900" } });
	});
});
