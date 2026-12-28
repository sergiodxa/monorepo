/**
 * Every monster of the styles against everything a fight can bring together: traits, groups of an
 * outbreak, allies, illusions and runes. Each pair has to touch the other, and every fight has to end.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { describe, expect, test } from "vitest";

import type { Fighter } from "../../../test/foes";
import type { Game } from "../engine";
import type { SpellId } from "../magic/spells";
import type { FoeSpecies } from "../types";

import { createFight, firstFoe, run } from "../../../test/foes";
import { joinAlly } from "../../../test/pack";
import { ScriptedPlayer } from "../../../test/scripted-player";
import { ALLY_KINDS } from "../allies/kinds/index";
import { quarryOf } from "../allies/state";
import { outbreakGroup } from "../economy/outbreaks";
import { mindOf } from "../foes/mind";
import { SPECIES } from "../foes/species";
import { pickTraits, TRAITS } from "../foes/traits";
import { SPELLBOOK } from "../magic/spells";

import { MONSTERS } from "./monsters";

/** Every monster that attacks; one that only flees meets none of this. */
const NAMES = (Object.keys(MONSTERS) as FoeSpecies[]).filter((name) => SPECIES[name].power > 0);

/** The seconds any of these fights may take before it counts as one without an end. */
const ENDLESS = 120;

/** The runes that wait on the floor for somebody to step on them. */
const TRAPS: ReadonlyArray<SpellId> = ["blast-rune", "binding-rune"];

/** What is left of everyone in a room. */
function left(
	foes: ReadonlyArray<{ life: number; armor: { condition: number }; shield: number | null }>,
) {
	return foes.reduce(
		(sum, { armor, life, shield }) => sum + life + armor.condition + (shield ?? 0),
		0,
	);
}

/** Takes the pillars out of a room, so whoever charges reaches what it charges at. */
function clear(game: Game): Game {
	let { room } = game;
	room.tiles = room.tiles.map((row) => row.replaceAll("o", "."));
	return game;
}

/** Plays a fight to its end, and answers whether it had one. */
function ends(fighters: ReadonlyArray<Fighter>, floor: number, seed: number): boolean {
	let game = createFight(fighters, { floor, seed });
	let player = new ScriptedPlayer(game, seed);
	return player.fight(ENDLESS) || game.hero.action.kind === "fallen";
}

describe.each(NAMES)("%s", (species) => {
	test("ends its fight with each trait it can have, rare and strong", () => {
		let random = createRandom("traits");
		let own = new Set(Array.from({ length: 80 }, () => pickTraits(random, species, 1)[0]!));
		expect(own.size).toBeGreaterThan(2);
		let endless = TRAITS.filter((trait) => own.has(trait)).filter((trait, index) => {
			let fighter: Fighter = { species, strong: true, rare: index % 2 === 0, traits: [trait] };
			return !ends([fighter], 61, index + 1);
		});
		expect(endless).toEqual([]);
	});

	test("ends its fight in the largest group of an outbreak", () => {
		let group = outbreakGroup(species, 3).map((one, index) => {
			return { species: one, at: { x: 40 + index * 44, y: 70 + (index % 2) * 24 } };
		});
		expect(ends(group, 16, 2)).toBe(true);
	});

	test("loses a character nobody can see", () => {
		let game = createFight([{ species, at: { x: 160, y: 100 } }], { awake: true });
		game.hero.veil = {
			left: 60,
			length: 60,
			cast: 0,
			spell: "invisibility",
			power: 1,
			bite: 0,
			stun: 0,
			bursts: false,
			hasFooled: false,
		};
		run(game, 4);
		expect(game.hero.wounds).toBe(0);
	});

	test("reaches whoever stands still in the open", () => {
		let game = clear(
			createFight([{ species, at: { x: 160, y: 80 } }], { awake: true, at: { x: 160, y: 115 } }),
		);
		mindOf(firstFoe(game)).hidden = false;
		let isHit = () => game.hero.wounds > 0 || game.hero.armor.condition < 1;
		run(game, 25, { until: isHit });
		expect(isHit()).toBe(true);
	});

	test("goes for a decoy, and strikes it", () => {
		let game = clear(createFight([{ species, at: { x: 160, y: 90 } }], { awake: true }));
		let decoy = joinAlly(game, "decoy", { x: 160, y: 110 });
		run(game, 0.2);
		expect(quarryOf(game, firstFoe(game))).toBe(decoy);
		run(game, 20, {
			until: () => {
				game.hero.safe = 1;
				decoy.left = 60;
				return decoy.life < 1 || !game.allies.includes(decoy);
			},
		});
		expect(decoy.life).toBeLessThan(1);
	});

	test("strikes another foe while it is confused", () => {
		let game = createFight(
			[
				{ species, at: { x: 150, y: 95 } },
				{ species: "skeleton", at: { x: 172, y: 95 } },
			],
			{ awake: true },
		);
		clear(game);
		let [foe, other] = game.room.foes;
		mindOf(foe!).hidden = false;
		let whole = left([other!]);
		run(game, 25, {
			until: () => {
				game.hero.safe = 1;
				other!.action = { kind: "rest", time: 0, length: 100 };
				mindOf(foe!).confused = {
					left: 5,
					at: null,
					blows: { power: 1, bite: 0.05, spell: "confusion" },
					dizzy: 0,
				};
				return left([other!]) < whole;
			},
		});
		expect(left([other!])).toBeLessThan(whole);
	});

	test.each(TRAPS)("sets off a %s it walks over", (spell) => {
		let game = createFight([], { awake: true, at: { x: 160, y: 165 } });
		game.progress.magic.slots[0] = { spell, level: 1, uses: 0 };
		game.magic.rest({ ...game.magicStats, mana: 400 });
		run(game, SPELLBOOK[spell].numbers.chant + 0.05, { controls: { spells: [true] } });
		run(game, 1);
		let [zone] = game.magic.field.zones;
		expect(zone).toBeDefined();
		let room = createFight([{ species, at: { x: zone!.x, y: zone!.y } }], { awake: true });
		let foe = firstFoe(room);
		mindOf(foe).hidden = false;
		game.room.foes = [foe];
		let whole = left([foe]);
		run(game, 12, {
			until: () => {
				game.hero.safe = 1;
				return left([foe]) < whole;
			},
		});
		expect(left([foe])).toBeLessThan(whole);
	});

	test("is hurt by every ally that fights", () => {
		let idle = ALLY_KINDS.filter((kind) => kind !== "decoy" && kind !== "raised").filter((kind) => {
			let game = createFight([{ species, at: { x: 160, y: 90 } }], { awake: true });
			let foe = firstFoe(game);
			foe.life = 1000;
			mindOf(foe).hidden = false;
			let whole = left([foe]);
			let ally = joinAlly(game, kind, { x: 160, y: 125 });
			run(game, 40, {
				until: () => {
					game.hero.safe = 1;
					Object.assign(ally, { life: 1, left: 60 });
					game.leftAlone = 0;
					return left([foe]) < whole;
				},
			});
			return left([foe]) >= whole;
		});
		expect(idle).toEqual([]);
	});
});
