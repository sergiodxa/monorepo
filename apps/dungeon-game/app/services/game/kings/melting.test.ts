/**
 * The slime king, played through the steps of the game: what each blow takes off it, how it goes from huge and
 * heavy to small and quick, its color, and the slimes that come back as one after beating the character.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { expect, test } from "vitest";

import type { Game } from "../engine";
import type { Rival } from "../rivals/state";
import type { SlimeSpecies } from "../styles/slimes/species";
import type { Foe } from "../types";

import { createFight, firstFoe, run, wound } from "../../../test/foes";
import { mindOf } from "../foes/mind";
import { graceOf } from "../foes/state";
import { isEquipment } from "../items";
import { raiseRival, rememberFoe } from "../rivals/rivals";
import { craftOf } from "../styles/crafts";
import { STYLE_IDS } from "../world/types";

import { COURT, MELTING } from "./balance";
import { variantOf } from "./melting";
import { seat } from "./placing";

/** A fight with a slime king on a floor of a style, which has just seen the character. */
function facing(style?: Parameters<typeof variantOf>[0]): { game: Game; king: Foe } {
	let game = createFight([], { awake: true, floor: 5 });
	seat(game.room, "slime-king", {
		at: { x: 160, y: 60 },
		floor: 5,
		random: createRandom(3),
		...(style === undefined ? {} : { style }),
	});
	let king = firstFoe(game);
	king.action = { kind: "hunt", time: 0 };
	return { game, king };
}

/** The slimes that came off a king. */
function shedIn({ room }: Game): Foe[] {
	return room.foes.filter(({ species }) => species !== "slime-king");
}

/** Has a foe beat the character, who carries a bag of crystals. */
function defeat(game: Game, foe: Foe): ReturnType<typeof rememberFoe> {
	game.lastBlow = { by: "foe", id: foe.id, species: foe.species } as Game["lastBlow"];
	return rememberFoe(game, { ...bag(), floor: 5, room: 1, x: 100, y: 90 });
}

/** A bag with some crystals in it. */
function bag(): Parameters<typeof rememberFoe>[1] {
	return { floor: 5, room: 1, x: 100, y: 90, coins: 0, count: 10, crystals: 100, items: [] };
}

/** A slime that beat the character and stays on the fifth floor. */
function beaten(species: SlimeSpecies, rank: Rival["rank"]): Rival {
	return {
		id: "rival-1",
		name: "Blub",
		species,
		floor: 5,
		room: 1,
		x: 160,
		y: 60,
		rank,
		traits: [],
		holds: { count: 2, crystals: 30, items: [] },
	};
}

test("each blow takes slimes of its own color off it, never more than a court at once", () => {
	let { game, king } = facing("caves");
	let variant = variantOf("caves");
	let most = 0;
	for (let hit = 0; hit < 18 && king.life > 0; hit++) {
		wound(game, king);
		game.hero.wounds = 0;
		run(game, 0.3);
		most = Math.max(most, shedIn(game).length);
	}
	expect(most).toBeGreaterThan(4);
	expect(most).toBeLessThanOrEqual(COURT.most);
	for (let slime of shedIn(game)) {
		expect(slime).toMatchObject({
			species: variant,
			isSmall: true,
			isSpawned: true,
			serves: true,
		});
	}
});

test("sheds nothing while nobody hurts it, and what it shed does not grow back", () => {
	let { game, king } = facing();
	for (let second = 0; second < 10; second++) {
		game.hero.wounds = 0;
		run(game, 1);
	}
	expect(shedIn(game)).toHaveLength(0);
	run(game, 4, { until: () => !mindOf(king).hidden });
	wound(game, king);
	run(game, 0.1);
	let count = shedIn(game).length;
	expect(count).toBeGreaterThan(0);
	for (let second = 0; second < 25; second++) {
		game.hero.wounds = 0;
		run(game, 1);
	}
	expect(shedIn(game).every(({ isSmall }) => isSmall === true)).toBe(true);
	expect(shedIn(game).length).toBeLessThanOrEqual(count);
});

test("is smaller, quicker and weaker the less is left of it", () => {
	let { game, king } = facing();
	run(game, 0.05);
	let whole = { size: king.slime!.size, reach: graceOf(king), haste: mindOf(king).haste };
	expect(whole.size).toBeCloseTo(MELTING.largest);
	mindOf(king).phase = 1;
	king.life = 0.2;
	run(game, 0.05);
	expect(king.slime!.size).toBeLessThan(1.4);
	expect(graceOf(king)).toBeLessThan(whole.reach);
	expect(mindOf(king).haste).toBeGreaterThan(whole.haste * 1.8);
	expect(mindOf(king).force).toBeLessThan(0.7);
});

test("is whole again once the character comes back to its room", () => {
	let { game, king } = facing();
	let { life } = king;
	for (let hit = 0; hit < 4; hit++) wound(game, king);
	run(game, 0.1);
	expect(king.life).toBeLessThan(life);
	craftOf("slime-king")!.meet!(game, king);
	expect(king.life).toBe(life);
	expect(king.slime!.size).toBeCloseTo(MELTING.largest);
	let count = shedIn(game).length;
	run(game, 0.2);
	expect(shedIn(game)).toHaveLength(count);
});

test("is of the slime of its floor", () => {
	for (let style of STYLE_IDS) {
		let { king } = facing(style);
		expect(king.slime!.variant).toBe(variantOf(style));
	}
	expect(variantOf("caves")).not.toBe(variantOf("burrow"));
});

test("a slime that beat the character comes back as a king of its own color, larger each time", () => {
	let kings = ([1, 2, 3] as const).map((rank) =>
		raiseRival(beaten("yellow-slime", rank), 1, { x: 160, y: 60 }),
	);
	for (let king of kings) {
		expect(king.species).toBe("slime-king");
		expect(king.slime!.variant).toBe("yellow-slime");
		expect(king.rival).toBe("rival-1");
	}
	let sizes = kings.map(({ slime }) => slime!.size);
	expect(sizes).toEqual([...sizes].sort((one, other) => one - other));
	expect(new Set(sizes).size).toBe(3);
	let lives = kings.map(({ life }) => life);
	expect(lives).toEqual([...lives].sort((one, other) => one - other));
});

test("grows when it wins again, also when it is one of its own slimes that lands the last blow", () => {
	let game = createFight(["slime"], { awake: true, floor: 5 });
	firstFoe(game).isSmall = true;
	expect(defeat(game, firstFoe(game))).not.toBeNull();
	let [rival] = game.progress.rivals.waiting;
	expect(rival).toMatchObject({ rank: 1, species: "slime" });

	let king = raiseRival(rival!, 1, { x: 160, y: 60 });
	game.room.foes = [king];
	expect(defeat(game, king)).toMatchObject({ hasGrown: true });
	expect(game.progress.rivals.waiting).toMatchObject([{ rank: 2, species: "slime" }]);

	wound(game, king);
	run(game, 0.1);
	expect(defeat(game, shedIn(game)[0]!)).toMatchObject({ hasGrown: true });
	expect(game.progress.rivals.waiting).toMatchObject([{ rank: 3, species: "slime" }]);
});

test("a king that is nobody's rival takes nothing, and neither does a golden slime", () => {
	let { game, king } = facing();
	expect(defeat(game, king)).toBeNull();
	let golden = createFight(["golden-slime"], { awake: true, floor: 5 });
	expect(defeat(golden, firstFoe(golden))).toBeNull();
});

test("moves off a character it lands on with their back to a wall", () => {
	let { game, king } = facing();
	Object.assign(king, { x: 160, y: 166 });
	Object.assign(game.hero, { x: 160, y: 164 });
	king.action = { kind: "rest", time: 0, length: 1.4 };
	run(game, 0.6);
	expect(Math.hypot(king.x - game.hero.x, king.y - game.hero.y)).toBeGreaterThan(20);
});

test("a slime that became a king gives back what it took, and leaves the floor as it was", () => {
	let game = createFight([], { awake: true, floor: 5 });
	game.progress.rivals.waiting.push(beaten("slime", 1));
	let king = raiseRival(game.progress.rivals.waiting[0]!, 1, { x: 160, y: 60 });
	game.room.foes = [king];
	let before = game.progress.opened.length;
	for (let hit = 0; hit < 40 && king.life > 0; hit++) {
		wound(game, king);
		game.hero.wounds = 0;
		run(game, 0.2);
	}
	expect(king.life).toBeLessThanOrEqual(0);
	expect(game.progress.rivals.waiting).toHaveLength(0);
	expect(game.progress.opened.slice(before)).not.toContain("5/king");
	let left = game.room.fixtures.flatMap(({ item }) =>
		item !== undefined && isEquipment(item) ? item : [],
	);
	expect(left.filter(({ rarity }) => rarity !== "set")).toEqual([]);
});

test("a slime that comes to fill a room again falls whole, and leaves one crystal", () => {
	let crystalsOf = (serves: boolean) => {
		let game = createFight(["slime"], { awake: true, floor: 5 });
		let slime = firstFoe(game);
		slime.serves = serves;
		for (let hit = 0; hit < 60 && game.room.foes.length > 0; hit++) {
			wound(game, firstFoe(game));
			game.hero.wounds = 0;
			run(game, 0.1);
		}
		return game.room.crystals.length + game.carried;
	};
	expect(crystalsOf(true)).toBe(1);
	expect(crystalsOf(false)).toBeGreaterThan(1);
});
