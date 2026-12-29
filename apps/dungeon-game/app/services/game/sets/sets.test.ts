/**
 * The rules of the sets, played through the buttons: a set works only while it is worn whole, each king leaves what
 * is still missing of its own, and every power does what the inventory says of it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Setting } from "../../../test/named-fights";
import type { Game } from "../engine";
import type { Foe, UniqueId, WeaponKind } from "../types";

import { run } from "../../../test/foes";
import { pieceNamed, wearing } from "../../../test/named";
import { fell, fight, HERO, tap, wounded } from "../../../test/named-fights";
import { WOUNDS } from "../balance";
import { createFoe } from "../foes/create";
import { mindOf } from "../foes/mind";
import { plainWeapon } from "../gear";
import { isEquipment, isLasting, UNIQUE_PIECES } from "../items";
import { KINGS } from "../kings/kinds";
import { makeSetPiece } from "../loot";
import { namedHit } from "../named/named";
import { inUse } from "../named/using";
import { isPriceless } from "../prices";
import { UNIQUES } from "../types";

import type { SetId } from "./kinds";

import { SET_GEMS } from "./balance";
import { DRAGON_SETS, piecesOf, SET_PIECES, setOf, SETS } from "./kinds";
import { SET_POWERS } from "./powers";
import { completeSet, missingOf } from "./sets";

/** A character with a common weapon and a set, or some of its pieces, in front of foes that stand still. */
function wear(
	set: SetId | null,
	{
		less = 0,
		weapon = "long-sword",
		...setting
	}: Setting & { less?: number; weapon?: WeaponKind } = {},
): { foe: Foe; game: Game; rest: Foe[] } {
	let fought = fight(plainWeapon("w", "steel", weapon), setting);
	let pieces = set === null ? [] : piecesOf(set).slice(less);
	for (let piece of pieces) Object.assign(fought.game.progress.gear, wearing(pieceNamed(piece)));
	return fought;
}

/** Holds the attack until it is charged, and lets it go. */
function charge(game: Game): void {
	run(game, 1.4, { controls: { right: true } });
	run(game, 0.9);
}

/** The seconds of rest between two falls of the same king in these tests. */
const NEXT = 1;

/** The names of what lies on the floor. */
function lying(game: Game): UniqueId[] {
	return game.room.fixtures.flatMap((one) =>
		one.kind === "loot" &&
		one.item !== undefined &&
		isEquipment(one.item) &&
		one.item.unique !== null
			? [one.item.unique]
			: [],
	);
}

/** The gems on the floor. */
function gemsOn(game: Game): number {
	return game.room.fixtures.reduce((sum, one) => {
		return sum + (one.item?.type === "gem" ? one.item.count : 0);
	}, 0);
}

/** Brings a king down and answers what it leaves of its set, and how many gems. */
function beatKing(game: Game, king: SetId): { pieces: UniqueId[]; gems: number } {
	let before = { pieces: lying(game), gems: gemsOn(game) };
	let foe = createFoe(90, king, { x: 160, y: 60 }, { floor: 20 });
	game.room.foes = [foe];
	mindOf(foe).phase = mindOf(foe).second;
	foe.life = 0.001;
	mindOf(foe).protection = 0;
	mindOf(foe).toughness = 90;
	for (let blow = 0; blow < 60 && game.room.foes.includes(foe); blow++) {
		game.strikeFoe(foe, { power: 1e6, direction: { x: 0, y: -1 } });
		run(game, 0.1);
	}
	expect(game.room.foes).not.toContain(foe);
	run(game, NEXT);
	return {
		pieces: lying(game).filter((name) => !before.pieces.includes(name)),
		gems: gemsOn(game) - before.gems,
	};
}

describe("a set", () => {
	test("gives its power only while every piece of it is worn", () => {
		for (let set of SETS) {
			let whole = wear(set).game.progress.gear;
			expect(completeSet(whole), set).toBe(set);
			expect(
				inUse(whole).some(({ power }) => power === SET_POWERS[set]),
				set,
			).toBe(true);
			for (let piece of piecesOf(set)) {
				let less = { ...whole };
				for (let slot of ["head", "body", "feet", "accessory"] as const) {
					if (less[slot]?.unique === piece) less[slot] = null;
				}
				expect(completeSet(less), piece).toBeNull();
			}
		}
	});

	test("does not take a piece of another set for its own", () => {
		let { game } = wear("goblin-king");
		Object.assign(game.progress.gear, wearing(pieceNamed("lich-jewel")));
		expect(completeSet(game.progress.gear)).toBeNull();
	});

	test("has names of its own, of pieces that never break and are never sold", () => {
		expect(new Set(SET_PIECES).size).toBe(SET_PIECES.length);
		for (let piece of SET_PIECES) {
			expect(UNIQUES).toContain(piece);
			expect(UNIQUE_PIECES[piece].rarity).toBe("set");
			let made = makeSetPiece(1, piece, 20);
			expect(isPriceless(made)).toBe(true);
			expect(isLasting(made)).toBe(true);
			expect(made.properties).toHaveLength(made.type === "accessory" ? 2 : 0);
		}
	});

	test("tells which of its pieces are missing", () => {
		expect(missingOf("lich", new Set<UniqueId>())).toEqual(["lich-head", "lich-jewel"]);
		expect(missingOf("lich", new Set<UniqueId>(["lich-head"]))).toEqual(["lich-jewel"]);
	});
});

describe("a king that falls", () => {
	test.each(KINGS)("%s leaves its crown, then its jewel, and gems once both are owned", (king) => {
		let game = fight(plainWeapon("w", "steel", "long-sword")).game;
		game.floor = 20;
		expect(beatKing(game, king).pieces).toEqual([`${king}-head`]);
		let second = beatKing(game, king);
		expect(second.pieces).toEqual([`${king}-jewel`]);
		let third = beatKing(game, king);
		expect(third.pieces).toEqual([]);
		expect(third.gems - second.gems).toBe(SET_GEMS);
	});

	test("leaves again a piece that is gone for good", () => {
		let game = fight(plainWeapon("w", "steel", "long-sword")).game;
		game.floor = 20;
		beatKing(game, "lich");
		game.room.fixtures = [];
		expect(beatKing(game, "lich").pieces).toEqual(["lich-head"]);
	});
});

describe("a dragon with a name that falls", () => {
	test.each(DRAGON_SETS)("%s leaves one that is missing each time, and then gems", (dragon) => {
		let game = fight(plainWeapon("w", "steel", "long-sword")).game;
		game.floor = 100;
		let leaves = () => {
			let { gems, pieces } = beatKing(game, dragon);
			return { gems, pieces: pieces.filter((piece) => setOf(piece) === dragon) };
		};
		let falls = [1, 2, 3].map(leaves);
		expect(falls.map(({ pieces }) => pieces.length)).toEqual([1, 1, 1]);
		expect(new Set(falls.flatMap(({ pieces }) => pieces))).toEqual(new Set(piecesOf(dragon)));
		let last = leaves();
		expect(last.pieces).toEqual([]);
		expect(last.gems).toBeGreaterThanOrEqual(SET_GEMS);
	});

	test("counts the helm of Fafnir found before, which stays mythic", () => {
		let game = fight(plainWeapon("w", "steel", "long-sword")).game;
		game.floor = 100;
		game.progress.chest.items.push(pieceNamed("fafnir"));
		let pieces = [1, 2].flatMap(() => beatKing(game, "fafnir").pieces);
		expect(pieces).toEqual(expect.arrayContaining(["fafnir-body", "fafnir-feet"]));
		expect(pieces).not.toContain("fafnir");
		expect(pieceNamed("fafnir").rarity).toBe("mythic");
	});
});

describe("the power of a king", () => {
	test("goblin: one of every three foes that fall leaves coins", () => {
		let coinsOf = (set: SetId | null) => {
			let { foe, game, rest } = wear(set, {
				others: [
					{ x: 60, y: 120 },
					{ x: 260, y: 120 },
				],
			});
			let before = game.progress.coins;
			for (let one of [foe, ...rest]) {
				one.life = 0.01;
				game.strikeFoe(one, { power: 5, direction: { x: 0, y: -1 }, hand: "right" });
			}
			run(game, 0.2);
			return game.progress.coins - before;
		};
		expect(coinsOf("goblin-king")).toBeGreaterThan(coinsOf(null));
	});

	test("lich: a foe that falls gives back mana", () => {
		let { foe, game } = wear("lich");
		game.magic.mana = 0;
		let { game: plain, foe: other } = wear(null);
		plain.magic.mana = 0;
		fell(game, foe);
		fell(plain, other);
		expect(game.magic.mana - plain.magic.mana).toBeGreaterThan(2);
	});

	test("rat: the more foes are near, the faster the character moves", () => {
		let others = [
			{ x: 140, y: 125 },
			{ x: 180, y: 125 },
		];
		let ran = (set: SetId | null, setting: Setting = {}) => {
			let { game } = wear(set, setting);
			run(game, 0.3, { controls: { move: { x: 0, y: 1 } } });
			return game.hero.y - HERO.y;
		};
		expect(ran("rat-king", { others })).toBeGreaterThan(ran("rat-king") * 1.05);
		expect(ran("rat-king")).toBeGreaterThan(ran(null));
	});

	test("slime: a wound lets out a slime that fights, stays a while and leaves the other allies be", () => {
		let { game } = wear("slime-king");
		wounded(game);
		run(game, 1);
		expect(game.allies.map(({ species }) => species)).toEqual(["slime"]);
		wounded(game);
		run(game, 1);
		expect(game.allies).toHaveLength(1);
		run(game, 20);
		expect(game.allies).toHaveLength(0);
	});

	test("wasp: the fifth hit in a row poisons", () => {
		let poisoned = (hits: number) => {
			let { foe, game } = wear("wasp-queen");
			for (let hit = 0; hit < hits; hit++) {
				game.strikeFoe(foe, { power: 1, direction: { x: 0, y: -1 }, hand: "right" });
			}
			return foe.poisoned > 0;
		};
		expect(poisoned(4)).toBe(false);
		expect(poisoned(5)).toBe(true);
	});

	test("toad: a roll goes further and hurts where it ends", () => {
		let roll = (set: SetId | null) => {
			let { foe, game } = wear(set);
			Object.assign(foe, { x: 230, y: 125 });
			Object.assign(game.hero, { x: 160, y: 125 });
			let life = foe.life;
			run(game, 0.05, { controls: { dodge: true, move: { x: 1, y: 0 } } });
			run(game, 0.5);
			return { far: game.hero.x - 160, lost: life - foe.life };
		};
		expect(roll("toad-king").far).toBeGreaterThan(roll(null).far * 1.1);
		expect(roll("toad-king").lost).toBeGreaterThan(0);
		expect(roll(null).lost).toBe(0);
	});

	test.each(["triton-king", "oni-king"] as const)(
		"%s: a charged attack reaches far ahead, and a common one does not",
		(set) => {
			let reached = (worn: SetId | null, act: (game: Game) => void, weapon?: WeaponKind) => {
				let { foe, game } = wear(worn, weapon === undefined ? {} : { weapon });
				Object.assign(foe, { x: 160, y: 60 });
				let life = foe.life;
				act(game);
				return life - foe.life;
			};
			expect(reached(set, charge)).toBeGreaterThan(0);
			expect(reached(set, tap)).toBe(0);
			expect(reached(null, charge)).toBe(0);
			let shot = reached(set, charge, "bow");
			expect(shot).toBeGreaterThan(reached(null, charge, "bow"));
		},
	);

	test("orc: each wound makes every hit harder", () => {
		let powerAt = (wounds: number) => {
			let { game } = wear("orc-king");
			game.hero.wounds = wounds;
			let whole = game.effects.spellPower;
			Object.assign(game.progress.gear, { accessory: null });
			return whole / game.effects.spellPower;
		};
		expect(powerAt(0)).toBeCloseTo(1);
		expect(powerAt(1)).toBeCloseTo(1.18);
		expect(powerAt(WOUNDS - 1)).toBeCloseTo(1.36);
	});

	test("imp: a wound takes the character far from the foes, safe for a moment", () => {
		let { game } = wear("imp-king");
		let from = { x: game.hero.x, y: game.hero.y };
		wounded(game);
		run(game, 0.05);
		expect(game.hero.wounds).toBe(1);
		expect(Math.hypot(game.hero.x - from.x, game.hero.y - from.y)).toBeGreaterThan(90);
		expect(game.hero.safe).toBeGreaterThan(0.5);
	});

	test("wight: whoever is near slows down, and whoever is far does not", () => {
		let { foe, game, rest } = wear("wight-king", { others: [{ x: 40, y: 180 }] });
		run(game, 0.2);
		expect(foe.slowed).toBeGreaterThan(0);
		expect(rest[0]!.slowed).toBe(0);
	});

	test("harpy: a wound pushes everyone around away", () => {
		let gone = (set: SetId | null) => {
			let { foe, game } = wear(set);
			wounded(game);
			run(game, 0.6);
			return Math.hypot(foe.x - HERO.x, foe.y - HERO.y);
		};
		expect(gone("harpy-queen")).toBeGreaterThan(gone(null) + 10);
	});

	test("lamia: the last hit of a chain holds the foe where it stands", () => {
		let { foe, game } = wear("lamia-queen");
		for (let hit = 0; hit < 4 && mindOf(foe).bound === 0; hit++) tap(game, "right", 0.3);
		expect(mindOf(foe).bound).toBeGreaterThan(0);
		run(game, 0.2);
		foe.action = { kind: "hunt", time: 0 };
		Object.assign(game.hero, { x: 60, y: 180 });
		let at = { x: foe.x, y: foe.y };
		run(game, 0.8);
		expect({ x: foe.x, y: foe.y }).toEqual(at);
		run(game, 2.5);
		expect({ x: foe.x, y: foe.y }).not.toEqual(at);
	});

	test("lizardman: armor stops blows that would wound without the set", () => {
		let woundsFrom = (set: SetId, less = 0) => {
			for (let power = 0.1; power < 100; power += 0.1) {
				let { game } = wear(set, { less });
				game.hero.stamina = 0;
				game.strikeHero({ power, direction: { x: 0, y: 1 } });
				if (game.hero.wounds > 0) return power;
			}
			return Infinity;
		};
		expect(woundsFrom("lizardman-king")).toBeGreaterThan(woundsFrom("lizardman-king", 1) * 1.1);
	});
});

describe("the power of a dragon", () => {
	/** Hits the foe once with the weapon. */
	let hit = (set: SetId | null) => {
		let { foe, game } = wear(set);
		game.strikeFoe(foe, { power: 5, direction: { x: 0, y: -1 }, hand: "right" });
		return { foe };
	};

	/** What the set gives to a hit about to land. */
	let gives = (set: SetId, change: (game: Game, foe: Foe) => void) => {
		let { foe, game } = wear(set);
		change(game, foe);
		let direction = { x: 0, y: -1 };
		return namedHit(game, foe, { harm: "melee", damage: "slash", direction });
	};

	test("Typhon: a blow sets on fire", () => {
		expect(hit("typhon").foe.burning).toBeGreaterThan(0);
		expect(hit(null).foe.burning).toBe(0);
	});

	test("Leviathan: a blow soaks, and hurts more whoever is soaked already", () => {
		expect(hit("leviathan").foe.soaked).toBeGreaterThan(0);
		expect(gives("leviathan", () => {}).power).toBe(1);
		expect(gives("leviathan", (_, foe) => (foe.soaked = 3)).power).toBeGreaterThan(1.1);
	});

	test("Lindorm: a blow slows", () => {
		expect(hit("lindorm").foe.slowed).toBeGreaterThan(0);
		expect(hit(null).foe.slowed).toBe(0);
	});

	test("Nidhogg: whoever is hit in the dark loses sight of the character, and nobody does in the light", () => {
		expect(mindOf(hit("nidhogg").foe).lost).toBeGreaterThan(0);
		expect(mindOf(hit(null).foe).lost).toBe(0);
		let lit = (game: Game) => Object.assign(game.room, { world: { kind: "hall" } });
		expect(gives("nidhogg", lit).blind).toBe(0);
	});

	test("Ladon: the last hit of a chain holds whoever is around where they stand", () => {
		let held = (set: SetId | null) => {
			let { foe, game, rest } = wear(set, { others: [{ x: 176, y: 95 }] });
			for (let blow = 0; blow < 4 && mindOf(foe).bound === 0; blow++) tap(game, "right", 0.3);
			return [foe, ...rest].every((one) => mindOf(one).bound > 0);
		};
		expect(held("ladon")).toBe(true);
		expect(held(null)).toBe(false);
	});

	test("Fafnir: a charged attack breathes fire, and the next one has to wait", () => {
		let { foe, game } = wear("fafnir");
		let burnt = () => {
			Object.assign(game.hero, HERO, { facing: "up" });
			Object.assign(foe, { x: 160, y: 60, burning: 0 });
			foe.action = { kind: "rest", time: 0, length: 99 };
			let { life } = foe;
			charge(game);
			return life - foe.life;
		};
		expect(burnt()).toBeGreaterThan(0);
		expect(foe.burning).toBeGreaterThan(0);
		game.room.foes = [];
		run(game, 3);
		game.room.foes = [foe];
		expect(burnt()).toBe(0);
		game.room.foes = [];
		run(game, 3);
		game.room.foes = [foe];
		expect(burnt()).toBeGreaterThan(0);
	});
});
