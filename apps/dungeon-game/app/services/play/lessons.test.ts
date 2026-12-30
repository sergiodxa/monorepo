/**
 * Each control is taught once, when it is needed, and doing it ends its lesson whether or not it was
 * on the screen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { SpellId } from "~/app/services/game/magic/spells";

import { createAlly } from "~/app/services/game/allies/state";
import { Game, NO_CONTROLS } from "~/app/services/game/engine";
import { createFoe } from "~/app/services/game/foes/create";
import { plainShield, plainWeapon } from "~/app/services/game/gear";
import { createGems } from "~/app/services/game/items";
import { learnSpell } from "~/app/services/game/magic/progress";
import { arena, press, weapon } from "~/app/test/arena";
import { startGame } from "~/app/test/game";

import { allyTaught, LESSONS, spellTaught, Teacher } from "./lessons";

/** A playthrough on the first floor of the dungeon, with the belt as given. */
function below(belt: Partial<Game["progress"]["belt"]> = {}): Game {
	let game = startGame(7);
	game.place = "floor";
	Object.assign(game.progress.belt, belt);
	return game;
}

/** Lets the pause between two lessons go by. */
function rest(teacher: Teacher): void {
	teacher.pass(null, 1);
}

describe("on an animal", () => {
	test("covering and rolling wait until the character is on foot again", () => {
		let game = arena({ left: plainShield("shield", "iron") });
		game.cheat({ kind: "lasting", cheat: "mount", isOn: true });
		let others = LESSONS.filter((lesson) => lesson !== "block" && lesson !== "dodge");
		expect(new Teacher(others).next(game)).toBe("block");
		press(game, "dodge", 0.1);
		expect(new Teacher(others).next(game)).toBeNull();
		expect(new Teacher([...others, "block"]).next(game)).toBeNull();
	});
});

describe("at home", () => {
	test("teaches to walk until the player has walked a little", () => {
		let game = startGame(7);
		let teacher = new Teacher();
		teacher.watch(game, []);

		expect(teacher.next(game)).toBe("walk");
		expect(teacher.pass("walk", 600)).toBe(false);
		game.hero.walked += 5;
		expect(teacher.watch(game, [])).toBe(false);
		expect(teacher.next(game)).toBe("walk");
		game.hero.walked += 60;
		expect(teacher.watch(game, [])).toBe(true);
		rest(teacher);
		expect(teacher.next(game)).toBeNull();
	});

	test("teaches to walk in the church too, where a new playthrough opens", () => {
		let game = new Game(7, undefined, { from: "church" });

		expect(new Teacher().next(game)).toBe("walk");
	});

	test("never teaches to fight or to use the belt", () => {
		let game = startGame(7);
		game.hero.wounds = 2;

		expect(new Teacher(["walk"]).next(game)).toBeNull();
	});

	test("is quiet from the second day on", () => {
		let game = startGame(7);
		game.progress.day = 2;

		expect(new Teacher().next(game)).toBeNull();
	});
});

describe("in the dungeon", () => {
	test("teaches the attack, the shield and the roll, one after the other", () => {
		let game = below();
		let teacher = new Teacher(["walk"]);
		let taught: unknown[] = [];
		for (let action of ["swing", null, "dodge"] as const) {
			let lesson = teacher.next(game);
			taught.push(lesson);
			teacher.pass(lesson, 0.1);
			game.hero.guard = action === null ? 0 : null;
			game.hero.action = { kind: action ?? "free", time: 0 } as Game["hero"]["action"];
			expect(teacher.watch(game, [])).toBe(true);
			expect(teacher.next(game)).toBeNull();
			rest(teacher);
		}

		expect(taught).toEqual(["attack", "block", "dodge"]);
		expect(teacher.next(game)).toBeNull();
	});

	test("goes on after a while when the player does something else", () => {
		let game = below();
		let teacher = new Teacher(["walk"]);

		expect(teacher.pass("attack", 5)).toBe(false);
		expect(teacher.pass("attack", 60)).toBe(true);
		rest(teacher);
		expect(teacher.next(game)).toBe("block");
	});

	test("skips what the player already did", () => {
		let game = below();
		let teacher = new Teacher(["walk"]);
		game.hero.action = { kind: "dodge" } as Game["hero"]["action"];
		teacher.watch(game, []);

		expect(teacher.learned).toEqual(["walk", "dodge"]);
	});

	test("teaches to walk first when the character begins below, on the first day only", () => {
		let game = below();

		expect(new Teacher().next(game)).toBe("walk");
		game.progress.day = 2;
		expect(new Teacher().next(game)).toBe("attack");
	});

	test("teaches the potion with the first wound, before anything else", () => {
		let game = below({ potions: 1, selected: "potion" });
		game.hero.wounds = 1;

		expect(new Teacher().next(game)).toBe("item");
		game.progress.belt.potions = 0;
		expect(new Teacher().next(game)).toBe("attack");
	});
});

test("teaches to change the item once the belt holds two kinds, until it is changed", () => {
	let game = below({ potions: 1, stones: 1 });
	let teacher = new Teacher(["walk"]);

	expect(teacher.next(game)).toBe("swap");
	teacher.watch(game, [{ kind: "swapped", x: 0, y: 0 }]);
	expect(teacher.learned).toContain("swap");
});

test("leaves the belt for the dungeon when both kinds were bought in the town", () => {
	let game = below({ potions: 1, stones: 1 });
	game.place = "town";

	expect(new Teacher(["walk"]).next(game)).toBeNull();
	game.place = "floor";
	expect(new Teacher(["walk"]).next(game)).toBe("swap");
});

test("a player who learned everything is never taught again", () => {
	let game = below({ potions: 1, stones: 1 });
	game.hero.wounds = 1;

	expect(new Teacher(LESSONS).next(game)).toBeNull();
	expect(new Teacher(LESSONS).next(startGame(8))).toBeNull();
});

describe("with spells", () => {
	/** A character below who knows some spells, and every other lesson. */
	function caster(...spells: SpellId[]): { game: Game; teacher: Teacher } {
		let game = below();
		for (let spell of spells) learnSpell(game.progress.magic, spell);
		let known = LESSONS.filter((lesson) => !["cast", "chant", "hold", "aim"].includes(lesson));
		return { game, teacher: new Teacher(known) };
	}

	test("teaches nothing about them while none is known", () => {
		let { game, teacher } = caster();

		expect(teacher.next(game, "gamepad")).toBeNull();
	});

	test("teaches to cast, and to chant only a superior one", () => {
		expect(caster("fireball").teacher.next(caster("fireball").game)).toBe("cast");
		let { game, teacher } = caster("meteor");

		expect(teacher.next(game)).toBe("chant");
		expect(spellTaught(game.magic, "chant")).toEqual({ slot: 0, spell: "meteor" });
		expect(spellTaught(game.magic, "cast")).toBeNull();
	});

	test("a spell on its way ends the lesson about its kind", () => {
		let { game, teacher } = caster("fireball", "meteor");
		teacher.watch(game, [], [{ kind: "cast", spell: "meteor", x: 0, y: 0 }]);

		expect(teacher.next(game)).toBe("cast");
	});

	test("teaches to hold the button and aim until the player turns the aim", () => {
		let { game, teacher } = caster("fireball");
		teacher.watch(game, [], [{ kind: "cast", spell: "fireball", x: 0, y: 0 }]);
		expect(teacher.next(game)).toBe("hold");
		for (let step = 0; step < 20; step++) game.step({ ...NO_CONTROLS, spells: [true] });
		teacher.watch(game, []);
		expect(teacher.next(game)).toBe("hold");
		game.step({ ...NO_CONTROLS, spells: [true], move: { x: 1, y: 0 } });

		expect(teacher.watch(game, [])).toBe(true);
		expect(teacher.next(game)).toBeNull();
	});

	test("teaches to send an ally only while there is one to send, until it is sent", () => {
		let { game, teacher } = caster("golem");
		teacher = new Teacher(LESSONS.filter((lesson) => lesson !== "send"));
		expect(teacher.next(game)).toBeNull();
		game.room.foes = [createFoe(1, "skeleton", { x: game.hero.x, y: game.hero.y - 40 })];
		game.room.foes[0]!.action = { kind: "hunt", time: 0 };
		game.allies.push(createAlly("golem", game.hero));
		expect(teacher.next(game)).toBe("send");
		expect(allyTaught(game)).toEqual({ slot: 0, ally: "golem", spell: "golem" });
		teacher.watch(game, [{ kind: "ally-sent", ally: "golem", x: 0, y: 0 }]);
		expect(teacher.next(game)).toBeNull();
	});

	test("teaches it with a bow and no spells too", () => {
		let { game, teacher } = caster();
		game.progress.gear.right = weapon("bow");

		expect(teacher.next(game)).toBe("hold");
	});

	test("teaches the right stick only with a gamepad", () => {
		let { game, teacher } = caster("fireball");
		teacher = new Teacher([...teacher.learned, "cast", "hold"]);

		expect(teacher.next(game, "keyboard")).toBeNull();
		expect(teacher.next(game, "gamepad")).toBe("aim");
	});
});

test("teaches where a grimoire is read, until one is opened", () => {
	let game = startGame(7);
	let teacher = new Teacher(["walk"]);
	expect(teacher.next(game)).toBeNull();

	game.progress.bag.items.push({ type: "grimoire", id: "book", spell: "spark" });
	expect(teacher.next(game)).toBe("read");
	game.read("book");
	teacher.watch(game, []);
	expect(teacher.learned).toContain("read");
});

test("leaves alone the grimoire of a spell the character knows", () => {
	let game = startGame(7);
	learnSpell(game.progress.magic, "spark");
	game.progress.bag.items.push({ type: "grimoire", id: "book", spell: "spark" });

	expect(new Teacher(["walk"]).next(game)).toBeNull();
});

test("teaches to pick up once something waits in a calm room, until the player does", () => {
	let game = below();
	game.room.foes = [];
	let teacher = new Teacher(LESSONS.filter((lesson) => lesson !== "pick"));
	expect(teacher.next(game)).toBeNull();

	let sword = plainWeapon("one", "iron", "long-sword");
	game.room.fixtures.push({ kind: "loot", ...game.hero, item: sword });
	expect(teacher.next(game)).toBe("pick");
	teacher.watch(game, [{ kind: "looted", x: 0, y: 0, item: createGems() }]);
	expect(teacher.learned).not.toContain("pick");
	teacher.watch(game, [{ kind: "looted", x: 0, y: 0, item: sword }]);
	expect(teacher.learned).toContain("pick");
});
