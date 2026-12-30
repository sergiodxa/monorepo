/**
 * The set of Tiamat, played through the buttons: every hit takes one of her elements in turn, the fifth raises her
 * heads of light, her last head leaves its piece, and the smith gives her weapon any other shape.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import * as s from "remix/data-schema";
import { describe, expect, test } from "vitest";

import type { Setting } from "../../../test/named-fights";
import type { Game } from "../engine";
import type { HeadSpecies } from "../tiamat/kinds";
import type { Foe, GameEvent, GodId, WeaponKind } from "../types";

import { run } from "../../../test/foes";
import { readyProgress, startGame } from "../../../test/game";
import { pieceNamed, wearing } from "../../../test/named";
import { ally, cast, fight, tap } from "../../../test/named-fights";
import { weaponOfGod } from "../gifts";
import { capacityOf } from "../inventory";
import { isEquipment, isTwoHanded, materialsOf } from "../items";
import { createPart } from "../items";
import { makeSetPiece } from "../loot";
import { featsOf } from "../named/feats";
import { EQUIPMENT } from "../save";
import { TIAMAT_HEADS } from "../tiamat/kinds";
import { GODS, WEAPON_KINDS } from "../types";

import { AGAIN, QUEEN_POWER } from "./balance";
import { earnSetPiece } from "./drops";
import { piecesLeftBy, piecesOf } from "./kinds";
import { fangOf, reforge, reforgePrice } from "./reforge";
import { completeSet } from "./sets";

/** Her weapon in a kind. */
function fang(weapon: WeaponKind = "long-sword") {
	return makeSetPiece(1, "tiamat-hand", 30, weapon);
}

/** A character with her set, or all of it but the first pieces, in front of a foe that stands still. */
function wear({
	less = 0,
	weapon,
	...setting
}: Setting & { less?: number; weapon?: WeaponKind } = {}) {
	let fought = fight(fang(weapon), setting);
	for (let piece of piecesOf("tiamat").slice(less)) {
		if (piece !== "tiamat-hand")
			Object.assign(fought.game.progress.gear, wearing(pieceNamed(piece)));
	}
	fought.game.takeEvents();
	return fought;
}

/** Hits a foe once with the weapon. */
function strike(game: Game, foe: Foe): void {
	game.strikeFoe(foe, { power: 1, direction: { x: 0, y: -1 }, hand: "right", damage: "slash" });
}

/** The colors of the events of a kind so far. */
function colorsOf(game: Game, kind: GameEvent["kind"]): (number | undefined)[] {
	return game.takeEvents().flatMap((event) => (event.kind === kind ? [event.color] : []));
}

describe("the five hits", () => {
	test("take fire, water, ice, shadow and poison, and leave each on the foe", () => {
		let { foe, game } = wear();
		strike(game, foe);
		expect(foe.burning).toBeGreaterThan(0);
		strike(game, foe);
		expect(foe.soaked).toBeGreaterThan(0);
		expect(foe.burning).toBe(0);
		strike(game, foe);
		strike(game, foe);
		expect(foe.slowed).toBeGreaterThan(0);
		expect(foe.poisoned).toBe(0);
		expect(featsOf(game.hero).heads).toBeNull();
		strike(game, foe);
		expect(foe.poisoned).toBeGreaterThan(0);
		expect(colorsOf(game, "colored")).toEqual([0, 1, 2, 3, 4]);
		expect(featsOf(game.hero).heads).not.toBeNull();
	});

	test("do nothing with a piece less", () => {
		let { foe, game } = wear({ less: 1 });
		for (let hit = 0; hit < 6; hit++) strike(game, foe);
		expect(colorsOf(game, "colored")).toEqual([]);
		expect(foe.burning).toBe(0);
	});

	test("can be of the weapon, a spell and an ally in any mix", () => {
		let { game } = wear({ spell: "chain-lightning" });
		tap(game);
		let afterWeapon = featsOf(game.hero).taken.length;
		expect(afterWeapon).toBe(1);
		cast(game);
		let afterSpell = featsOf(game.hero).taken.length;
		expect(afterSpell).toBeGreaterThan(afterWeapon);
		ally(game);
		run(game, 6, { until: () => featsOf(game.hero).taken.length > afterSpell });
		expect(featsOf(game.hero).taken.length).toBeGreaterThan(afterSpell);
	});

	test("count once for each foe reached, and never for what burns or poisons afterwards", () => {
		let { foe, game, rest } = wear({ others: [{ x: 178, y: 107 }] });
		strike(game, foe);
		strike(game, rest[0]!);
		run(game, 1.5);
		expect(featsOf(game.hero).taken).toHaveLength(2);
	});
});

describe("the heads of light", () => {
	test("strike one after another whoever is near, count for nothing and leave", () => {
		let { foe, game, rest } = wear({
			others: [
				{ x: 190, y: 120 },
				{ x: 30, y: 120 },
			],
		});
		for (let hit = 0; hit < 5; hit++) strike(game, foe);
		let [near, far] = [rest[0]!.life, rest[1]!.life];
		game.takeEvents();
		let struck = run(game, 0.6).filter((kind) => kind === "head-struck").length;
		expect(struck).toBeGreaterThan(0);
		strike(game, foe);
		expect(featsOf(game.hero).taken).toEqual([]);
		expect(run(game, 1).filter((kind) => kind === "head-struck").length + struck).toBe(5);
		expect(rest[0]!.life).toBeLessThan(near);
		expect(rest[1]!.life).toBe(far);
		expect(featsOf(game.hero).heads).toBeNull();
		expect(featsOf(game.hero).taken).toEqual([]);
		strike(game, foe);
		expect(featsOf(game.hero).taken).toHaveLength(1);
	});

	test("rise with every fifth hit", () => {
		expect(QUEEN_POWER.heads.every).toBe(TIAMAT_HEADS.length);
	});
});

describe("her last head", () => {
	/** What lies on the floor once her heads fall in an order, for whoever has some of the pieces. */
	function left(
		order: ReadonlyArray<HeadSpecies>,
		owned: ReadonlyArray<string>,
		god: GodId = "tyr",
		fall: { day: number; times: number } | null = null,
	) {
		let { foe, game } = fight(fang(), {});
		game.progress.gear.right = null;
		game.progress.god = god;
		game.progress.day = fall?.day ?? 1;
		game.progress.world.tiamat = fall;
		for (let piece of piecesOf("tiamat")) {
			if (owned.includes(piece)) game.progress.chest.items.push(pieceNamed(piece));
		}
		game.room.tiamat = { stage: "falls", asleep: order } as unknown as NonNullable<
			typeof game.room.tiamat
		>;
		earnSetPiece(game, { ...foe, species: order.at(-1)! }, false);
		return game.room.fixtures.flatMap((one) =>
			one.kind === "loot" && one.item !== undefined ? [one.item] : [],
		);
	}

	const ORDER = [
		"tiamat-red",
		"tiamat-blue",
		"tiamat-white",
		"tiamat-green",
		"tiamat-black",
	] as const;

	test("leaves its own piece, or the one of the head before it when it is owned", () => {
		let named = (owned: string[]) =>
			left(ORDER, owned).map((item) => (isEquipment(item) ? item.unique : item.type));
		expect(named([])).toEqual(["tiamat-hand"]);
		expect(named(["tiamat-hand"])).toEqual(["tiamat-feet"]);
		expect(named(["tiamat-hand", "tiamat-feet", "tiamat-head"])).toEqual(["tiamat-jewel"]);
		expect(named([...piecesOf("tiamat")])).toEqual(["gem"]);
	});

	test("leaves a piece for sure the first time, and most of the others", () => {
		let days = Array.from({ length: 400 }, (_, day) => day + 1);
		let share = (times: number) =>
			days.filter((day) => left(ORDER, [], "tyr", { day, times }).length > 0).length / days.length;
		expect(share(1)).toBe(1);
		expect(share(2)).toBeGreaterThan(AGAIN.queen - 0.08);
		expect(share(2)).toBeLessThan(AGAIN.queen + 0.08);
	});

	test.each(GODS)("leaves %s the kind of weapon that god gives", (god) => {
		expect(left(ORDER, [], god)).toMatchObject([{ type: "weapon", weapon: weaponOfGod(god) }]);
	});
});

describe("what the bestiary and the wiki tell", () => {
	test("is one piece for each head, the five of the set between them", () => {
		let told = TIAMAT_HEADS.map((head) => piecesLeftBy(head));
		expect(told.every((pieces) => pieces.length === 1)).toBe(true);
		expect(told.flat().sort()).toEqual([...piecesOf("tiamat")].sort());
		expect(piecesLeftBy("rat")).toEqual([]);
	});
});

describe("the smith", () => {
	/** A playthrough with money and her weapon in the right hand. */
	function owner(weapon: WeaponKind = "long-sword") {
		let { progress } = startGame(5, readyProgress());
		Object.assign(progress, { coins: 1e9, deepest: 40 });
		progress.gear = { ...progress.gear, ...wearing(fang(weapon)) };
		return progress;
	}

	test("gives it any other kind, as often as asked, with everything else as it was", () => {
		let progress = owner();
		let first = fangOf(progress)!;
		let spent = 0;
		for (let kind of [
			...WEAPON_KINDS.filter((one) => one !== "long-sword"),
			"long-sword",
		] as const) {
			spent += reforgePrice(progress);
			expect(isFailure(reforge(progress, kind)), kind).toBe(false);
			expect(fangOf(progress)).toEqual({ ...first, weapon: kind });
			expect(materialsOf(fangOf(progress)!)).toContain("orichalcum");
			expect(s.parse(EQUIPMENT, fangOf(progress))).toEqual(fangOf(progress));
		}
		expect(progress.coins).toBe(1e9 - spent);
	});

	test("puts what no longer fits beside it in the bag, and does nothing without room", () => {
		let progress = owner("dagger");
		progress.gear.left = pieceNamed("aegis", "beside") as NonNullable<typeof progress.gear.left>;
		let full = structuredClone(progress);
		full.bag.items = Array.from({ length: capacityOf(full, "bag") }, () => createPart("hide"));
		let before = structuredClone(full);
		let refused = reforge(full, "heavy-sword");
		expect(isFailure(refused) && refused.error.reason).toBe("full");
		expect(full).toEqual(before);
		expect(isFailure(reforge(progress, "heavy-sword"))).toBe(false);
		expect(isTwoHanded(progress.gear.right)).toBe(true);
		expect(progress.gear.left).toBeNull();
		expect(progress.bag.items.map(({ id }) => id)).toContain("beside");
	});

	test("works on one kept in the chest, and refuses without it, without coins and for the same kind", () => {
		let progress = owner();
		progress.chest.items.push(progress.gear.right!);
		progress.gear.right = null;
		let reasonFor = (kind: WeaponKind) => {
			let outcome = reforge(progress, kind);
			return isFailure(outcome) ? outcome.error.reason : null;
		};
		expect(reasonFor("long-sword")).toBe("nothing");
		expect(reasonFor("bow")).toBeNull();
		expect(progress.chest.items).toMatchObject([{ unique: "tiamat-hand", weapon: "bow" }]);
		progress.coins = 0;
		progress.economy.savings = 0;
		expect(reasonFor("staff")).toBe("no-coins");
		progress.chest.items = [];
		expect(reasonFor("staff")).toBe("nothing");
	});

	test("counts for the set in either hand", () => {
		let { gear } = wear({ weapon: "dagger" }).game.progress;
		expect(completeSet(gear)).toBe("tiamat");
		expect(completeSet({ ...gear, left: gear.right, right: null })).toBe("tiamat");
	});
});
