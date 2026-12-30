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
import type { SpellEffect } from "../magic/spells";
import type { Foe, GodId, UniqueId, WeaponKind } from "../types";

import { run } from "../../../test/foes";
import { readyProgress, startGame } from "../../../test/game";
import { pieceNamed, wearing } from "../../../test/named";
import { cast, evade, fell, fight, guard, HERO, tap, wounded } from "../../../test/named-fights";
import { WOUNDS } from "../balance";
import { createFoe } from "../foes/create";
import { mindOf } from "../foes/mind";
import { turningPointOf } from "../foes/state";
import { plainWeapon } from "../gear";
import { capacityOf, moveItem, putItem, roomIn } from "../inventory";
import { isEquipment, isLasting, UNIQUE_PIECES } from "../items";
import { KINGS } from "../kings/kinds";
import { makeSetPiece } from "../loot";
import { bestow } from "../magic/boons";
import { namedHit } from "../named/named";
import { inUse } from "../named/using";
import { isPriceless } from "../prices";
import { GODS, UNIQUES } from "../types";

import type { SetId } from "./kinds";

import { AGAIN, GOD_DROPS, SET_GEMS } from "./balance";
import { DRAGON_SETS, GOD_SETS, piecesOf, SET_PIECES, setOf, SETS } from "./kinds";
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
function beatKing(
	game: Game,
	king: (typeof DRAGON_SETS)[number] | (typeof KINGS)[number],
): { pieces: UniqueId[]; gems: number } {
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
				for (let slot of ["head", "body", "feet", "accessory", "right"] as const) {
					if (less[slot]?.unique === piece) less[slot] = null;
				}
				expect(completeSet(less), piece).toBeNull();
			}
		}
	});

	test.each(SETS)("%s works when every piece of it is made with the cheat", (set) => {
		let game = startGame(5, readyProgress());
		for (let unique of piecesOf(set)) {
			game.cheat({ kind: "named", request: { unique, level: 30, material: null } });
			let made = game.progress.bag.items.at(-1);
			if (made === undefined || !isEquipment(made)) throw new Error("It is not a piece");
			expect(made.unique).toBe(unique);
			Object.assign(game.progress.gear, wearing(made));
		}
		expect(completeSet(game.progress.gear)).toBe(set);
		expect(inUse(game.progress.gear).map(({ power }) => power)).toContain(SET_POWERS[set]);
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
			let isPlain = made.type !== "accessory" && made.type !== "weapon";
			expect(made.properties).toHaveLength(isPlain ? 0 : 2);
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
	test.each(DRAGON_SETS)(
		"%s leaves one that is missing on each of its stairs, and then gems",
		(dragon) => {
			let game = fight(plainWeapon("w", "steel", "long-sword")).game;
			game.floor = 90;
			let leaves = () => {
				game.floor += 10;
				let { gems, pieces } = beatKing(game, dragon);
				return { gems, pieces: pieces.filter((piece) => setOf(piece) === dragon) };
			};
			let falls = [1, 2, 3].map(leaves);
			expect(falls.map(({ pieces }) => pieces.length)).toEqual([1, 1, 1]);
			expect(new Set(falls.flatMap(({ pieces }) => pieces))).toEqual(new Set(piecesOf(dragon)));
			let last = leaves();
			expect(last.pieces).toEqual([]);
			expect(last.gems).toBeGreaterThanOrEqual(SET_GEMS);
		},
	);

	test("counts the helm of Fafnir found before, which stays mythic", () => {
		let game = fight(plainWeapon("w", "steel", "long-sword")).game;
		game.floor = 100;
		game.progress.chest.items.push(pieceNamed("fafnir"));
		let pieces = [100, 110].flatMap((floor) => {
			game.floor = floor;
			return beatKing(game, "fafnir").pieces;
		});
		expect(pieces).toEqual(expect.arrayContaining(["fafnir-body", "fafnir-feet"]));
		expect(pieces).not.toContain("fafnir");
		expect(pieceNamed("fafnir").rarity).toBe("mythic");
	});
});

describe("a dragon that comes back to its stairs", () => {
	test("leaves another piece only now and then, and the same one for the same day", () => {
		let game = fight(plainWeapon("w", "steel", "long-sword")).game;
		game.floor = 100;
		beatKing(game, "typhon");
		let leaves = (day: number) => {
			game.progress.day = day;
			game.room.fixtures = [];
			return beatKing(game, "typhon").pieces.filter((piece) => setOf(piece) === "typhon").length;
		};
		let days = Array.from({ length: 200 }, (_, day) => day + 2);
		let left = days.map(leaves);
		let share = left.filter((pieces) => pieces > 0).length / days.length;
		expect(share).toBeGreaterThan(AGAIN.dragon - 0.1);
		expect(share).toBeLessThan(AGAIN.dragon + 0.1);
		expect(days.slice(0, 20).map(leaves)).toEqual(left.slice(0, 20));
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

	test.each(["long-sword", "bow"] as const)(
		"rat: the more foes are near, the sooner an attack with a %s ends",
		(weapon) => {
			let others = [
				{ x: 140, y: 125 },
				{ x: 180, y: 125 },
			];
			let takes = (setting: Setting & { less?: number }) => {
				let { game } = wear("rat-king", { ...setting, weapon });
				run(game, 0.05, { controls: { right: true } });
				let steps = 0;
				for (; game.hero.action.kind !== "free" && steps < 300; steps++) run(game, 1 / 60);
				return steps;
			};
			expect(takes({})).toBeGreaterThan(0);
			expect(takes({ others })).toBeLessThan(takes({ less: 1, others }));
			expect(takes({ others })).toBeLessThan(takes({}));
		},
	);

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

	test("wasp: the third hit in a row poisons", () => {
		let poisoned = (hits: number) => {
			let { foe, game } = wear("wasp-queen");
			for (let hit = 0; hit < hits; hit++) {
				game.strikeFoe(foe, { power: 1, direction: { x: 0, y: -1 }, hand: "right" });
			}
			return foe.poisoned > 0;
		};
		expect(poisoned(2)).toBe(false);
		expect(poisoned(3)).toBe(true);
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
		expect(powerAt(1)).toBeCloseTo(1.25);
		expect(powerAt(WOUNDS - 1)).toBeCloseTo(1.5);
	});

	test("orc: with a wound, each blow throws the foe further", () => {
		let thrown = (set: SetId | null, wounds: number) => {
			let { foe, game } = wear(set);
			Object.assign(foe, { x: 160, y: 95 });
			game.hero.wounds = wounds;
			let { y } = foe;
			game.strikeFoe(foe, { power: 1, direction: { x: 0, y: -1 }, hand: "right" });
			run(game, 0.4);
			return y - foe.y;
		};
		expect(thrown("orc-king", 1)).toBeGreaterThan(thrown(null, 1) + 1);
		expect(thrown("orc-king", 0)).toBeCloseTo(thrown(null, 0));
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

	test("lizardman: a blow the armor stops leaves the attack going, and one that wounds cuts it", () => {
		let after = (power: number, less = 0) => {
			let { game } = wear("lizardman-king", { less });
			run(game, 0.05, { controls: { right: true } });
			game.strikeHero({ power, direction: { x: 0, y: 1 } });
			return game.hero.action.kind;
		};
		expect(after(0.5)).toBe("swing");
		expect(after(0.5, 1)).not.toBe("swing");
		expect(after(50)).not.toBe("swing");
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

describe("the power of a god", () => {
	/** Where a second foe stands, close to the first. */
	let BESIDE = { x: 178, y: 100 };

	/** Whether what happens with a set complete leaves someone near worse than with one piece less. */
	let compare = <Told>(
		set: GodId,
		act: (fought: ReturnType<typeof wear>) => Told,
		setting: Setting & { weapon?: WeaponKind } = {},
	) => ({
		whole: act(wear(set, { others: [BESIDE], ...setting })),
		less: act(wear(set, { others: [BESIDE], ...setting, less: 1 })),
	});

	/** Hits a foe once with the weapon, as hard as asked. */
	let strike = (game: Game, foe: Foe, power = 1) =>
		game.strikeFoe(foe, { power, direction: { x: 0, y: -1 }, hand: "right", damage: "slash" });

	/** Charges a blow and lets it go on a foe that has not moved. */
	let chargeOn = (game: Game, foe: Foe) => {
		game.room.foes = [];
		run(game, 1.35, { controls: { right: true } });
		game.room.foes = [foe];
		foe.action = { kind: "rest", time: 0, length: 99 };
		run(game, 0.05, { controls: { right: true } });
		run(game, 0.4);
	};

	/** The seconds a foe is open for. */
	let openFor = ({ action }: Foe) => (action.kind === "stagger" ? action.length : 0);

	/** Enchants the weapon of the character. */
	let enchantBlade = ({ hero }: Game) =>
		bestow(hero, {
			spell: "enchanted-edge",
			effects: new Set<SpellEffect>(),
			length: 30,
			uses: 9,
			power: 1,
		});

	/** Brings a foe down in the state asked for, and tells of the one beside it. */
	let fall = (change: (foe: Foe) => void, damage: "light" | "slash" = "slash") => {
		return ({ foe, game, rest }: ReturnType<typeof wear>) => {
			change(foe);
			foe.life = 0.01;
			game.strikeFoe(foe, { power: 9, direction: { x: 0, y: -1 }, hand: "right", damage });
			run(game, 0.3);
			return rest[0]!;
		};
	};

	test("there is one for each god", () => {
		expect([...GOD_SETS].sort()).toEqual([...GODS].sort());
	});

	test("Týr: a blow after a timely block stuns", () => {
		let { less, whole } = compare("tyr", ({ foe, game }) => {
			guard(game, "early");
			run(game, 0.5);
			foe.action = { kind: "rest", time: 0, length: 99 };
			strike(game, foe);
			return openFor(foe);
		});
		expect(whole).toBeGreaterThan(1);
		expect(less).toBeLessThan(1);
	});

	test("Neith: whoever falls without noticing leaves the rest without the character", () => {
		let { less, whole } = compare("neith", ({ foe, game, rest }) => {
			foe.life = 0.01;
			foe.action = { kind: "idle", time: 0 };
			strike(game, foe, 9);
			return mindOf(rest[0]!).lost;
		});
		expect(less).toBe(0);
		expect(whole).toBeGreaterThan(0);
	});

	test.each([
		["with no idea of where the character is", { lost: 3, y: 107 }, true],
		["far away", { lost: 0, y: 30 }, true],
		["up close and looking", { lost: 0, y: 107 }, false],
	] as const)(
		"Neith: whether the rest lose the character when one falls %s",
		(_, { lost, y }, isVeiled) => {
			let { whole } = compare("neith", (fought) => {
				let other = fall((foe) => {
					foe.y = y;
					mindOf(foe).lost = lost;
				})(fought);
				return mindOf(other).lost;
			});
			expect(whole > 0).toBe(isVeiled);
		},
	);

	test("Kagutsuchi: whoever falls on fire burns the ones near", () => {
		let { less, whole } = compare(
			"kagutsuchi",
			fall((foe) => (foe.burning = 2)),
		);
		expect(whole.burning).toBeGreaterThan(0);
		expect(less.burning).toBe(0);
		expect(
			compare(
				"kagutsuchi",
				fall(() => {}),
			).whole.burning,
		).toBe(0);
	});

	test("Athena: standing still stops one blow, also a few seconds after moving again", () => {
		let hurtAfter = (stood: number, moved: number) => {
			let { game } = wear("athena");
			game.room.foes = [];
			run(game, stood);
			for (let turn = 0; turn < moved * 2; turn++) {
				run(game, 0.5, { controls: { move: { x: turn % 2 === 0 ? 1 : -1, y: 0 } } });
			}
			wounded(game);
			let first = game.hero.wounds;
			run(game, 1);
			wounded(game);
			return [first, game.hero.wounds];
		};
		expect(hurtAfter(1, 0)).toEqual([0, 1]);
		expect(hurtAfter(1, 3)).toEqual([0, 1]);
		expect(hurtAfter(1, 8)[0]).toBe(1);
		expect(hurtAfter(0.2, 0)[0]).toBe(1);
	});

	test("Thor: a heavy blow calls lightning, and a light one does not", () => {
		let heavy = compare("thor", ({ foe, game }) => {
			chargeOn(game, foe);
			return foe.life;
		});
		expect(heavy.whole).toBeLessThan(heavy.less);
		let light = compare("thor", ({ foe, game }) => {
			tap(game, "right", 0.2);
			return foe.life;
		});
		expect(light.whole).toBeCloseTo(light.less);
	});

	test("Hermes: rolling with a foe near leaves a copy where it was, once every few seconds", () => {
		let { less, whole } = compare("hermes", ({ game }) => {
			evade(game);
			return game.allies.map(({ kind }) => kind);
		});
		expect(whole).toEqual(["decoy"]);
		expect(less).toEqual([]);

		let { foe, game } = wear("hermes");
		let roll = () => {
			run(game, 0.05, { controls: { dodge: true, move: { x: 1, y: 0 } } });
			let came = game.allies.length;
			run(game, 4);
			Object.assign(game.hero, HERO);
			return came;
		};
		Object.assign(foe, { x: 40, y: 40 });
		expect(roll()).toBe(0);
		Object.assign(foe, { x: 160, y: 95 });
		expect(roll()).toBe(1);
		expect(roll()).toBe(0);
	});

	test("Pollux: the fourth hit in a row brings the twin, who leaves after a while", () => {
		let { game, foe } = wear("pollux");
		for (let hit = 0; hit < 3; hit++) strike(game, foe);
		expect(game.allies).toEqual([]);
		strike(game, foe);
		expect(game.allies.map(({ kind }) => kind)).toEqual(["castor"]);
		run(game, 12);
		expect(game.allies).toEqual([]);
	});

	test("Skadi: every second hit in a row slows, and a slowed foe freezes at the second one", () => {
		let { foe, game } = wear("skadi");
		strike(game, foe);
		expect([foe.slowed > 0, mindOf(foe).frozen]).toEqual([false, 0]);
		strike(game, foe);
		expect([foe.slowed > 0, mindOf(foe).frozen]).toEqual([true, 0]);
		strike(game, foe);
		strike(game, foe);
		expect(mindOf(foe).frozen).toBeGreaterThan(1);
	});

	test.each(["illapa", "tyr"] as const)(
		"Illapa: the last leap of a spell comes back to the first foe, for a follower of %s",
		(god) => {
			let { less, whole } = compare(
				"illapa",
				({ foe, game }) => {
					game.progress.god = god;
					let { life } = foe;
					cast(game);
					return life - foe.life;
				},
				{ spell: "chain-lightning" },
			);
			expect(whole).toBeGreaterThan(less * 1.1);
		},
	);

	test.each(["illapa", "tyr"] as const)(
		"Illapa: an echo jumps to whoever is near and comes back, for a follower of %s",
		(god) => {
			let { less, whole } = compare(
				"illapa",
				({ foe, game }) => {
					game.progress.god = god;
					let { life } = foe;
					cast(game);
					return life - foe.life;
				},
				{ spell: "echo-wave" },
			);
			expect(whole).toBeGreaterThan(less * 1.1);
		},
	);

	test("Hecate: the fourth spell after three different ones is free and stronger", () => {
		let costsWith = (less: number) => {
			let { foe, game } = wear("hecate", { less, species: "talos" });
			Object.assign(mindOf(foe), { phase: mindOf(foe).second, toughness: 90, protection: 0 });
			foe.life = turningPointOf(foe) - 0.01;
			let { slots } = game.progress.magic;
			return (["spark", "fireball", "shard", "spark"] as const).map((spell) => {
				slots[0] = { spell, level: 1, uses: 0 };
				game.room.foes = [];
				run(game, 3);
				game.room.foes = [foe];
				Object.assign(foe, { x: 160, y: 107 });
				foe.action = { kind: "rest", time: 0, length: 99 };
				game.magic.mana = 30;
				let paid = game.magic.purse.priceOf(spell, 5);
				let { life } = foe;
				cast(game);
				return { paid, lost: life - foe.life };
			});
		};
		let costs = costsWith(0);
		let plain = costsWith(1);
		expect(costs.map(({ paid }) => paid)).toEqual([5, 5, 5, 0]);
		expect(plain.map(({ paid }) => paid)).toEqual([5, 5, 5, 5]);
		expect(costs[0]!.lost).toBeCloseTo(plain[0]!.lost);
		expect(costs[3]!.lost / plain[3]!.lost).toBeCloseTo(1.5);
	});

	test("Shu: whoever hits a wall hurts the ones near", () => {
		let { less, whole } = compare(
			"shu",
			({ foe, game, rest }) => {
				Object.assign(foe, { x: 160, y: 40 });
				let { life } = rest[0]!;
				game.strikeFoe(foe, { power: 12, direction: { x: 0, y: -1 }, hand: "right" });
				run(game, 0.6);
				return life - rest[0]!.life;
			},
			{ others: [{ x: 186, y: 50 }] },
		);
		expect(whole).toBeGreaterThan(0);
		expect(less).toBe(0);
	});

	test.each([
		["the last blow of a chain", undefined],
		["a spell", "spark"],
	] as const)("Shu: %s throws the foe much further", (_, spell) => {
		let { less, whole } = compare(
			"shu",
			({ foe, game }) => {
				let { y } = foe;
				if (spell === undefined) chargeOn(game, foe);
				else cast(game, 0.4);
				return y - foe.y;
			},
			spell === undefined ? {} : { spell },
		);
		expect(whole).toBeGreaterThan(less + 3);
	});

	test("Pachamama: a block raises stones that hurt", () => {
		let { less, whole } = compare("pachamama", ({ foe, game }) => {
			let { life } = foe;
			guard(game, "late");
			run(game, 0.2);
			return life - foe.life;
		});
		expect(whole).toBeGreaterThan(0);
		expect(less).toBe(0);
	});

	test("Amaterasu: whoever falls by light blinds the ones near", () => {
		let { less, whole } = compare(
			"amaterasu",
			fall(() => {}, "light"),
		);
		expect(mindOf(whole).lost).toBeGreaterThan(0);
		expect(mindOf(less).lost).toBe(0);
	});

	test("Morrigan: whoever falls poisoned passes the poison on", () => {
		let { less, whole } = compare(
			"morrigan",
			fall((foe) => (foe.poisoned = 3)),
		);
		expect(whole.poisoned).toBeGreaterThan(0);
		expect(less.poisoned).toBe(0);
	});

	test("Hades: the fourth foe that falls gets up on the side of the character", () => {
		let { foe, game, rest } = wear("hades", {
			others: [BESIDE, { x: 140, y: 100 }, { x: 160, y: 80 }],
		});
		for (let one of [foe, ...rest]) {
			expect(game.allies).toEqual([]);
			one.life = 0.01;
			strike(game, one, 9);
		}
		expect(game.allies.map(({ kind, species }) => [kind, species])).toEqual([
			["raised", "skeleton"],
		]);
	});

	test("Ogún: a blow that reaches two foes sends a wave ahead", () => {
		let reached = (others: Setting["others"]) => {
			let { game } = wear("ogun", { others: others ?? [], weapon: "long-sword" });
			tap(game, "right", 0.2);
			return game.workings.length;
		};
		expect(reached([{ x: 148, y: 108 }])).toBe(1);
		expect(reached([])).toBe(0);
	});

	test("Cernunnos: an animal that is called brings a cub, and nobody else does", () => {
		let called = (spell: "wolf" | "skeleton-warrior") => {
			let { game } = wear("cernunnos", { spell });
			cast(game, 0.2);
			return game.allies.map(({ isCub = false }) => isCub);
		};
		expect(called("wolf")).toEqual([false, true]);
		expect(called("skeleton-warrior")).toEqual([false]);
	});

	test("Odin: the ravens peck whoever was hit, and leave the rest alone", () => {
		let { less, whole } = compare("odin", ({ foe, game, rest }) => {
			strike(game, foe);
			let { life } = foe;
			run(game, 3);
			return { hit: life - foe.life, other: 500 - rest[0]!.life };
		});
		expect(whole.hit).toBeGreaterThan(0);
		expect(whole.other).toBe(0);
		expect(less.hit).toBe(0);
	});

	test("Loki: a copy takes one wound, and the next one lands", () => {
		let { game } = wear("loki");
		wounded(game);
		expect(game.hero.wounds).toBe(0);
		expect(game.allies.map(({ kind }) => kind)).toEqual(["decoy"]);
		game.allies = [];
		run(game, 1);
		wounded(game);
		expect(game.hero.wounds).toBe(1);
	});

	test("Hephaestus: an enchanted weapon throws sparks at the ones near", () => {
		let near = (isLit: boolean) =>
			compare("hephaestus", ({ foe, game, rest }) => {
				if (isLit) enchantBlade(game);
				strike(game, foe);
				run(game, 0.2);
				return 500 - rest[0]!.life;
			});
		expect(near(true).whole).toBeGreaterThan(0);
		expect(near(true).less).toBe(0);
		expect(near(false).whole).toBe(0);
	});

	test("Poseidon: hitting a soaked foe raises a wave, and the next one has to wait", () => {
		let { foe, game } = wear("poseidon");
		strike(game, foe);
		expect(game.workings).toHaveLength(0);
		foe.soaked = 9;
		strike(game, foe);
		strike(game, foe);
		expect(game.workings.map(({ leaves }) => leaves.kind)).toEqual(["wave"]);
	});
});

describe("the pieces of the gods", () => {
	/** Makes a foe one somebody asked about, which has a name, or a champion. */
	let great = (_: Game, foe: Foe) => void (foe.request = "somebody");
	let champion = (_: Game, foe: Foe) => void (foe.traits = []);

	/** Has many foes fall on a floor, and answers the pieces they leave. */
	let fallen = (
		floor: number,
		falls: number,
		change: (game: Game, foe: Foe) => void = () => {},
	) => {
		let { game } = fight(plainWeapon("w", "steel", "long-sword"));
		game.floor = floor;
		game.progress.god = "hades";
		let found: UniqueId[] = [];
		for (let fall = 0; fall < falls; fall++) {
			let foe = createFoe(fall, "skeleton", { x: 160, y: 80 }, { floor: 1 });
			foe.life = 0.01;
			game.room.foes = [foe];
			change(game, foe);
			game.strikeFoe(foe, { power: 99, direction: { x: 0, y: -1 }, hand: "right" });
			let here = lying(game).filter((name) => setOf(name) !== null);
			found.push(...here);
			game.progress.chest.items.push(...here.map((name) => pieceNamed(name)));
			game.room.fixtures = [];
		}
		return { found, game };
	};

	test("fall from the tenth floor on, each only once, and nothing once all are owned", () => {
		expect(fallen(GOD_DROPS.from - 1, 400, great).found).toEqual([]);
		let { found } = fallen(GOD_DROPS.from, 1500, great);
		expect(new Set(found).size).toBe(found.length);
		expect(found).toHaveLength(GOD_SETS.length * 4);
	});

	test("fall more often from one with a name than from a champion, and never from any other foe", () => {
		let some = fallen(20, 100, champion).found.length;
		expect(some).toBeGreaterThan(0);
		expect(fallen(20, 100, great).found.length).toBeGreaterThan(some);
		let others: Partial<Foe>[] = [
			{},
			{ strong: true },
			{ rare: true },
			{ request: "somebody", isSpawned: true },
		];
		for (let other of others) {
			expect(fallen(20, 1500, (_, foe) => void Object.assign(foe, other)).found).toEqual([]);
		}
	});

	test("are of a set already begun sooner for its second and its third, and no sooner for its last", () => {
		/** How many of the first pieces of many playthroughs are of a set the character has some of. */
		let sharing = (count: number) => {
			let falls = Array.from({ length: 300 }, (_, seed) => {
				let { game } = fight(plainWeapon("w", "steel", "long-sword"));
				Object.assign(game, { floor: 20, seed });
				game.progress.chest.items.push(
					...piecesOf("thor")
						.slice(0, count)
						.map((name) => pieceNamed(name)),
				);
				let foe = createFoe(1, "skeleton", { x: 160, y: 80 }, { floor: 1 });
				Object.assign(foe, { life: 0.01, request: "somebody" });
				game.room.foes = [foe];
				game.strikeFoe(foe, { power: 99, direction: { x: 0, y: -1 }, hand: "right" });
				return lying(game).map((name) => setOf(name));
			}).flat();
			expect(falls.length).toBeGreaterThan(80);
			return falls.filter((set) => set === "thor").length / falls.length;
		};
		let [first, second, third, last] = [0, 1, 2, 3].map(sharing) as [
			number,
			number,
			number,
			number,
		];
		expect(first).toBeLessThan(0.15);
		expect(second).toBeGreaterThan(0.35);
		expect(third).toBeGreaterThan(0.2);
		expect(third).toBeLessThan(second);
		expect(last).toBeLessThan(0.15);
	});

	test("fall one by one, though every room counts its foes from one", () => {
		let { game } = fight(plainWeapon("w", "steel", "long-sword"));
		game.floor = 20;
		let [room] = game.rooms;
		let left = Array.from({ length: 300 }, (_, current) => {
			game.current = current;
			game.rooms[current] = { ...room!, id: current, foes: [], fixtures: [] };
			let foe = createFoe(1, "skeleton", { x: 160, y: 80 }, { floor: 1 });
			Object.assign(foe, { life: 0.01, traits: [] });
			game.room.foes = [foe];
			game.strikeFoe(foe, { power: 99, direction: { x: 0, y: -1 }, hand: "right" });
			return lying(game).filter((name) => setOf(name) !== null).length;
		});
		let fell = left.reduce((sum, one) => sum + one, 0);
		expect(fell).toBeGreaterThan(30);
		expect(fell).toBeLessThan(90);
	});

	test("take no room in the chest at home, and some in the bag", () => {
		let { game } = fight(plainWeapon("w", "steel", "long-sword"));
		let { progress } = game;
		let full = capacityOf(progress, "chest");
		progress.chest.items = Array.from({ length: full }, (_, index) =>
			plainWeapon(`w-${index}`, "steel", "dagger"),
		);
		let [head, body] = piecesOf("thor").map((name) => pieceNamed(name));
		expect(putItem(progress, "chest", plainWeapon("more", "steel", "dagger"))).toBe(false);
		expect(putItem(progress, "chest", head!)).toBe(true);
		expect(putItem(progress, "chest", body!)).toBe(true);
		expect([capacityOf(progress, "chest"), roomIn(progress, "chest")]).toEqual([full, 0]);
		expect(putItem(progress, "chest", plainWeapon("more", "steel", "dagger"))).toBe(false);

		progress.registered = true;
		progress.bag.items = [];
		let bag = capacityOf(progress, "bag");
		expect(moveItem(progress, head!.id, "bag").status).toBe("success");
		expect(roomIn(progress, "bag")).toBe(bag - 1);
	});

	test("are of the own god sooner, and one always comes after eight of others", () => {
		let { found } = fallen(20, 1500, great);
		let own = found.flatMap((name, index) => (setOf(name) === "hades" ? [index] : []));
		expect(own).toHaveLength(4);
		for (let [turn, index] of own.entries()) {
			expect(index - (own[turn - 1] ?? -1)).toBeLessThanOrEqual(GOD_DROPS.strays + 1);
		}
	});
});
