/**
 * What the page says at the moments of a mission: reaching its floor reminds of it, and waking up at
 * home after losing it tells how to try again.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { beforeEach, expect, test } from "vitest";

import type { GameEvent } from "~/app/services/game/types";

import { Game } from "~/app/services/game/engine";
import { FOREBODINGS } from "~/app/services/game/foreboding";
import { plainShield, plainWeapon } from "~/app/services/game/gear";
import { createGems } from "~/app/services/game/items";
import { makeTrophy } from "~/app/services/game/loot";
import { readyProgress } from "~/app/test/game";

import type { Play } from "./play";

import { translatorFor } from "./language";
import { Notices } from "./notices";

let engine: Game;
let notices: Notices;

/** Something that just happened, in the middle of the room. */
function event(kind: GameEvent["kind"], more: Partial<GameEvent> = {}): GameEvent {
	return { kind, x: 160, y: 100, ...more };
}

beforeEach(() => {
	let progress = { ...readyProgress(), god: "tyr" as const };
	progress.growth.mission = { state: "taken", tries: 0, god: "tyr", floor: 1 };
	engine = new Game(3, progress);
	let page = { engine, t: translatorFor("es"), update: () => Promise.resolve() };
	notices = new Notices(page as Partial<Play> as Play);
});

test("reaching the floor of the mission reminds of it, and any other floor only says its number", () => {
	engine.floor = 1;
	notices.react([event("arrived")]);
	expect(notices.current!.text()).toMatch(/1.*El campeón está en este piso\./);

	engine.floor = 2;
	notices.react([event("arrived")]);
	expect(notices.current!.text()).not.toContain("campeón");
});

test("what an animal does is said with its own name", () => {
	notices.react([event("mount-chosen", { mount: "hare" })]);
	expect(notices.current!.text()).toContain("la liebre");
	notices.react([event("mount-found", { mount: "armadillo" })]);
	expect(notices.current!.text()).toContain("el armadillo");
});

test("what is felt on a floor follows its name, in the same notice", () => {
	engine.floor = 2;
	notices.react([event("arrived")]);
	let common = notices.current!.text();
	for (let foreboding of FOREBODINGS) {
		notices.react([event("arrived", { foreboding })]);
		let text = notices.current!.text();
		expect(text.startsWith(common.replace(/\.$/, ""))).toBe(true);
		expect(text.length).toBeGreaterThan(common.length + 10);
		expect(text).not.toMatch(/forebodings|\{/);
	}
});

test("falling in the mission says, once at home, that it can be tried again", () => {
	let news = { kind: "mission-lost", god: "tyr", reason: "fallen" } as const;
	notices.react([event("growth", { news })]);
	notices.react([event("rescued")]);
	expect(notices.current!.text()).toContain("Rezá para volver a intentarla.");

	notices.react([event("rescued")]);
	expect(notices.current!.text()).not.toContain("intentarla");
});

test("losing a piece to the bank says the loan is over, and only another loan's debt with it", () => {
	let missed = { kind: "missed", loan: "equipment", coins: 1800, missed: 3 } as const;
	let home = { kind: "missed", loan: "home", coins: 500, missed: 1 } as const;
	let seized = { kind: "seized", item: "sword" } as const;
	let tell = (...news: Array<NonNullable<GameEvent["morning"]>>): string => {
		notices.react([...news.map((morning) => event("morning", { morning })), event("slept")]);
		return notices.current!.text();
	};

	expect(tell(missed)).toContain("1800");
	let last = tell(home, missed, seized);
	expect(last).toContain("500");
	expect(last).toContain("Ese préstamo terminó.");
	expect(last).not.toContain("1800");
});

test("the way to the dungeon is told on leaving the Guild, once the character can take it", () => {
	engine.place = "town";
	engine.progress.registered = false;
	notices.react([event("door")]);
	expect(notices.current).toBeNull();

	engine.progress.registered = true;
	notices.react([event("door")]);
	expect(notices.current!.text()).toContain("La entrada del dungeon");
});

test("the far altar says who its potions are for, and how many it gave", () => {
	notices.react([event("beheld")]);
	expect(notices.current!.text()).toContain("de quien no tiene ninguna");

	notices.react([event("alms", { potions: 2 })]);
	expect(notices.current!.text()).toContain("2 pociones");
	notices.react([event("alms", { potions: 1 })]);
	expect(notices.current!.text()).toContain("una poción");
});

test("a gem picked up says what it is for, until the smith has explained them", () => {
	notices.react([event("looted", { item: createGems() })]);
	expect(notices.current!.text()).toBe(
		"Encontraste: Gema. Para usarla, elegí una pieza en tu inventario. Bruno sabe más de esto.",
	);

	engine.progress.knowsGems = true;
	notices.react([event("looted", { item: createGems(3) })]);
	expect(notices.current!.text()).toBe("Encontraste: 3 gemas.");
});

test("a guardian is told in front of what its last foe left, and never as somebody with a gender", () => {
	notices.react([event("answered")]);
	expect(notices.current!.text()).toBe("Todo tiembla. Un monstruo poderoso apareció en el piso.");

	engine.progress.knowsGems = true;
	notices.react([event("looted", { item: createGems(3) })]);
	expect(notices.current!.text()).toBe(
		"Todo tiembla. Un monstruo poderoso apareció en el piso. Encontraste: 3 gemas.",
	);
});

test("a rival that was the last foe of a floor leaves the notice to the guardian that answers", () => {
	let holds = { crystals: 0, count: 0, items: [makeTrophy(3, "nail", 14)] };
	let rival = { floor: 1, name: "Osk", rank: 1, species: "skeleton", holds } as const;
	notices.react([event("rival-beaten", { rival }), event("answered")]);
	let text = notices.current!.text();
	expect(text).toBe("Todo tiembla. Un monstruo poderoso apareció en el piso.");
});

test("a trophy keeps its words in front of what is picked up right after it", () => {
	let item = makeTrophy(3, "nail", 14);
	notices.react([event("trophy", { item })]);
	expect(notices.current!.text()).toContain("Clavo de Talos");

	notices.react([event("looted", { item }), event("looted", { item: createGems(3) })]);
	let text = notices.current!.text();
	expect(text).toContain("3 gemas");
	expect(text.match(/Clavo de Talos/g)).toHaveLength(1);

	notices.clear();
	notices.react([event("looted", { item: createGems(1) })]);
	expect(notices.current!.text()).not.toContain("Clavo de Talos");
});

test("a chest says how many coins it had when it had no piece of equipment", () => {
	notices.react([event("unlocked", { coins: 45 })]);
	expect(notices.current!.text()).toBe("El cofre tenía 45 monedas.");
});

test("the letters of a night are told in one sentence, whoever wrote them", () => {
	let letter = {
		id: "letter-1",
		from: "adventurer-1",
		day: 1,
		about: "rare",
		floor: 3,
		species: "bat",
		isRead: false,
	} as const;
	let morning = event("morning", { morning: { kind: "letter", letter } });
	engine.place = "home";
	notices.react([morning, event("slept")]);
	expect(notices.current!.text()).toMatch(
		/^Dormiste\. Día \d+\. Tenés una carta nueva en la pausa\.$/,
	);
	notices.react([morning, morning, event("slept")]);
	expect(notices.current!.text()).toMatch(/Tenés 2 cartas nuevas en la pausa\.$/);
});

test("a piece that broke says whether it is lost or waits to be mended", () => {
	let sword = { ...plainWeapon("one", "iron", "long-sword"), condition: 0 };
	notices.react([event("lost", { piece: "sword", item: sword })]);
	expect(notices.current!.text()).not.toContain("no se pierde");
	notices.react([event("lost", { piece: "sword", item: { ...sword, rarity: "epic" } })]);
	expect(notices.current!.text()).toContain("no se pierde");
});

test("putting on what was found says it, and names what stayed on the floor", () => {
	let item = plainWeapon("one", "iron", "long-sword");
	notices.react([event("dressed", { item })]);
	expect(notices.current!.text()).not.toContain("bolsa");
	notices.react([event("dressed", { item, left: plainShield("two", "iron") })]);
	expect(notices.current!.text()).toMatch(/bolsa.*Escudo de hierro/);
});

test("great finds left below are told on the way out, on another floor and by the stone", () => {
	let item = { ...plainShield("one", "iron"), rarity: "legendary" as const };
	engine.floor = 2;
	notices.react([event("left-behind", { count: 1, item })]);
	expect(notices.current!.text()).toMatch(/Escudo de hierro.*se pierde/);
	notices.react([event("arrived", { count: 2 })]);
	expect(notices.current!.text()).toContain("2 cosas valiosas");
	notices.react([event("recalling", { count: 2 })]);
	expect(notices.current!.text()).toContain("2 cosas valiosas");
	notices.react([event("recalling", { count: 0 })]);
	expect(notices.current!.text()).not.toContain("valiosas");
});
