/**
 * The blessings of the gods who answer what happens near the character, played through a fight, each beside
 * the same moment with another god, so what is measured is only what the god adds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createFight, firstFoe, run } from "../../test/foes";

import type { Game } from "./engine";
import type { SpellId } from "./magic/spells";
import type { Foe, GameEvent, GodId } from "./types";

import { createAlly } from "./allies/state";
import {
	AMATERASU,
	CERNUNNOS,
	HADES,
	HEPHAESTUS,
	HURT,
	LOKI,
	MORRIGAN,
	ODIN,
	PACHAMAMA,
	POSEIDON,
	SHU,
} from "./balance";
import { inscribe, runedFor } from "./favors";
import { mindOf } from "./foes/mind";
import { plainWeapon } from "./gear";
import { SOAKED } from "./magic/balance";
import { bestow } from "./magic/boons";
import { statsAt } from "./magic/spells";
import { hurt, strikeFoe, strikeHero } from "./strikes";
import { soak } from "./weapons/effects";

/** An attack a shield stops. */
const BLOW = { power: 0.6, direction: { x: 0, y: 1 } } as const;

/** Someone who knows one spell, below a foe that stays still. */
function caster(spell: SpellId, god: GodId, life = 50) {
	let game = createFight(["wolf"], { awake: true, god });
	let foe = firstFoe(game);
	Object.assign(foe, { x: 160, y: 110, life });
	foe.armor.condition = 0;
	foe.action = { kind: "rest", time: 0, length: 60 };
	Object.assign(game.hero, { x: 160, y: 143, facing: "up" });
	game.progress.magic.slots[0] = { spell, level: 1, uses: 0 };
	return { foe, game };
}

/** The life a cast takes from the foe. */
function taken({ foe, game }: ReturnType<typeof caster>): number {
	let before = foe.life;
	run(game, 0.05, { controls: { spells: [true, false, false] } });
	run(game, 1);
	return before - foe.life;
}

describe("Shu", () => {
	/** Pushes a foe up as a strong gust does. */
	function push(game: Game, foe: Foe): GameEvent["kind"][] {
		foe.action = { kind: "rest", time: 0, length: 60 };
		let hit = { power: 3, direction: { x: 0, y: -1 } };
		hurt(game, foe, hit, HURT.foe, { harm: "melee", push: { x: 0, y: -260 } });
		return run(game, 0.3);
	}

	/** A foe pushed toward the wall above it, from some distance: how long it is left open. */
	function pushed(god: GodId, y: number) {
		let game = createFight(["wolf"], { awake: true, god });
		let foe = firstFoe(game);
		Object.assign(foe, { x: 160, y, life: 50 });
		foe.armor.condition = 0;
		let happened = push(game, foe);
		let length = foe.action.kind === "stagger" ? foe.action.length : 0;
		return { foe, game, happened, length };
	}

	test("a foe pushed against a wall is stunned", () => {
		let { game, happened, length } = pushed("shu", 60);
		expect(length).toBeCloseTo(SHU.stun, 5);
		expect(happened).toContain("slammed");
		expect(game.progress.pending.agility).toBeGreaterThan(0);
	});

	test("one that meets nothing, or whoever follows another god, sees nothing of it", () => {
		expect(pushed("shu", 120).happened).not.toContain("slammed");
		expect(pushed("tyr", 60).length).toBeLessThan(SHU.stun);
	});

	test("the same foe is not stunned again right after", () => {
		let { foe, game } = pushed("shu", 60);
		expect(push(game, foe)).not.toContain("slammed");
	});
});

describe("Pachamama", () => {
	/** The life a rock takes after blocking a hit, or without it, some seconds later. */
	function thrown(god: GodId, { blocks = true, wait = 0.5 } = {}): number {
		let fight = caster("rock", god);
		run(fight.game, 0.4, { controls: { left: true } });
		if (blocks) expect(strikeHero(fight.game, BLOW)).toBe("blocked");
		run(fight.game, wait);
		return taken(fight);
	}

	test("a blocked hit makes the next earth spell take more life", () => {
		let plain = thrown("tyr");
		expect(plain).toBeGreaterThan(0);
		expect(thrown("pachamama")).toBeGreaterThan(plain + PACHAMAMA.bite * 0.9);
	});

	test("without a block, or too late, it is as it was", () => {
		expect(thrown("pachamama", { blocks: false })).toBeCloseTo(thrown("tyr"), 5);
		expect(thrown("pachamama", { wait: PACHAMAMA.time + 0.5 })).toBeCloseTo(thrown("tyr"), 5);
	});

	test("only the first earth spell gets it", () => {
		let { foe, game } = caster("rock", "pachamama");
		run(game, 0.4, { controls: { left: true } });
		strikeHero(game, BLOW);
		run(game, 0.5);
		let first = taken({ foe, game });
		Object.assign(foe, { x: 160, y: 110, action: { kind: "rest", time: 0, length: 60 } });
		run(game, 6);
		Object.assign(foe, { x: 160, y: 110, action: { kind: "rest", time: 0, length: 60 } });
		foe.armor.condition = 0;
		game.magic.mana = 100;
		expect(taken({ foe, game })).toBeLessThan(first);
	});
});

describe("Amaterasu", () => {
	/** What is left after a foe with little life meets a spell. */
	function after(god: GodId, spell: SpellId) {
		let { foe, game } = caster(spell, god, 0.01);
		game.magic.mana = 15;
		game.hero.stamina = 20;
		game.hero.breath = 9;
		let happened = run(game, 0.05, { controls: { spells: [true, false, false] } });
		happened.push(...run(game, 1, { until: () => !game.room.foes.includes(foe) || foe.life <= 0 }));
		return { happened, mana: game.magic.mana, stamina: game.hero.stamina };
	}

	test("a foe beaten with light returns stamina and mana", () => {
		let [plain, blessed] = [after("tyr", "ray-of-light"), after("amaterasu", "ray-of-light")];
		expect(blessed.stamina - plain.stamina).toBeCloseTo(AMATERASU.stamina, 0);
		expect(blessed.mana - plain.mana).toBeCloseTo(AMATERASU.mana, 0);
		expect(blessed.happened).toContain("dawned");
	});

	test("one beaten with anything else returns nothing", () => {
		expect(after("amaterasu", "rock").happened).not.toContain("dawned");
	});
});

describe("Morrigan", () => {
	/** The life one hit takes from a foe, poisoned or not. */
	function hit(god: GodId, poisoned: number): number {
		let { foe, game } = caster("venom-dart", god);
		foe.poisoned = poisoned;
		game.strikeFoe(foe, { power: 1, direction: { x: 0, y: -1 } });
		return 50 - foe.life;
	}

	test("a poisoned foe loses more life to every hit", () => {
		expect(hit("morrigan", 3) - hit("tyr", 3)).toBeGreaterThanOrEqual(MORRIGAN.bite * 0.9);
		expect(hit("morrigan", 0)).toBeCloseTo(hit("tyr", 0), 5);
	});
});

describe("Hades", () => {
	/** A foe that falls with an ally beside it and another across the room, both with half of their life. */
	function harvested(god: GodId) {
		let { foe, game } = caster("skeleton-warrior", god, 0.1);
		let near = createAlly("warrior", { x: foe.x + 30, y: foe.y }, { life: 0.5 });
		let far = createAlly("archer", { x: foe.x + HADES.reach + 40, y: foe.y }, { life: 0.5 });
		game.allies.push(near, far);
		hurt(game, foe, { power: 5, direction: { x: 0, y: -1 } }, HURT.foe, { harm: "melee" });
		return { far, game, near };
	}

	test("a foe that falls gives life back to the allies near it, and only to them", () => {
		let { far, game, near } = harvested("hades");
		expect(near.life).toBeCloseTo(0.5 + HADES.heals, 5);
		expect(far.life).toBe(0.5);
		expect(game.takeEvents().map(({ kind }) => kind)).toContain("harvested");
		expect(game.progress.pending.magic).toBeGreaterThan(0);
	});

	test("nobody else's god does", () => {
		expect(harvested("tyr").near.life).toBe(0.5);
	});
});

describe("Cernunnos", () => {
	/** The life one hit takes from a foe that an ally is fighting, and what the hit set off. */
	function hit(god: GodId, kind: "wolf" | "warrior", isBusy = true) {
		let { foe, game } = caster("wolf", god);
		let ally = createAlly(kind, { x: foe.x + 20, y: foe.y }, { life: 5 });
		ally.target = isBusy ? foe : null;
		game.allies.push(ally);
		game.strikeFoe(foe, { power: 1, direction: { x: 0, y: -1 } });
		return {
			happened: game.takeEvents().map((event) => event.kind),
			learned: game.progress.pending.endurance,
			life: 50 - foe.life,
		};
	}

	test("a foe an animal is fighting loses more life, and it is seen and learned from", () => {
		let blessed = hit("cernunnos", "wolf");
		expect(blessed.life - hit("tyr", "wolf").life).toBeGreaterThanOrEqual(CERNUNNOS.bite * 0.9);
		expect(blessed.happened).toContain("hunted");
		expect(blessed.learned).toBeGreaterThan(0);
	});

	test("an animal busy with nobody, or an ally that is no animal, adds nothing", () => {
		let plain = hit("tyr", "wolf").life;
		expect(hit("cernunnos", "wolf", false).life).toBeCloseTo(plain, 5);
		expect(hit("cernunnos", "warrior").life).toBeCloseTo(plain, 5);
	});
});

describe("Odin", () => {
	/** The life a hit with the weapon takes some seconds after a rune reached the foe, or without one. */
	function hit(god: GodId, { isRuned = true, wait = 0 } = {}) {
		let { foe, game } = caster("blast-rune", god);
		if (isRuned) inscribe(game, foe);
		run(game, wait);
		foe.life = 50;
		game.takeEvents();
		strikeFoe(game, foe, { power: 1, direction: { x: 0, y: -1 } });
		let happened = game.takeEvents().map((event) => event.kind);
		return { foe, game, happened, life: 50 - foe.life };
	}

	test("a rune marks the foe it reaches, and a rune never spends the mark", () => {
		let { foe, game } = caster("blast-rune", "odin");
		expect(taken({ foe, game })).toBeGreaterThan(0);
		expect(runedFor(foe)).toBeGreaterThan(0);
		let other = caster("blast-rune", "tyr");
		taken(other);
		expect(runedFor(other.foe)).toBe(0);
	});

	test("the next hit takes more life, spends the mark and teaches magic", () => {
		let { foe, game, happened, life } = hit("odin");
		expect(life - hit("tyr").life).toBeGreaterThanOrEqual(ODIN.bite * 0.9);
		expect(happened).toContain("read");
		expect(game.progress.pending.magic).toBeGreaterThan(0);
		expect(runedFor(foe)).toBe(0);
	});

	test("without a rune, or too late, it is as it was", () => {
		let plain = hit("tyr").life;
		expect(hit("odin", { isRuned: false }).life).toBeCloseTo(plain, 5);
		expect(hit("odin", { wait: ODIN.time + 0.2 }).life).toBeCloseTo(plain, 5);
	});

	test("another rune gains nothing from the mark", () => {
		let marked = caster("blast-rune", "odin");
		inscribe(marked.game, marked.foe);
		expect(taken(marked)).toBeCloseTo(taken(caster("blast-rune", "tyr")), 5);
	});
});

describe("Loki", () => {
	/** The ways a foe can have its mind on anybody but the character, or not. */
	const WAYS = {
		watching: () => undefined,
		decoyed: (game: Game, foe: Foe) => {
			let decoy = createAlly("decoy", { x: foe.x + 30, y: foe.y }, { life: 5 });
			game.allies.push(decoy);
			mindOf(foe).quarry = decoy;
		},
		lost: (_: Game, foe: Foe) => {
			mindOf(foe).lost = 3;
		},
		confused: (_: Game, foe: Foe) => {
			mindOf(foe).confused = {
				left: 3,
				at: null,
				blows: { power: 1, bite: 1, spell: "confusion" },
				dizzy: 0,
			};
		},
	} as const;

	/** The life a hit takes from a foe in one of those ways, and what it set off. */
	function hit(god: GodId, way: keyof typeof WAYS, isAwake = true) {
		let { foe, game } = caster("decoy", god);
		if (!isAwake) foe.action = { kind: "idle", time: 0 };
		WAYS[way](game, foe);
		strikeFoe(game, foe, { power: 1, direction: { x: 0, y: -1 } });
		return {
			happened: game.takeEvents().map((event) => event.kind),
			learned: game.progress.pending.agility,
			life: 50 - foe.life,
		};
	}

	test.each(["decoyed", "lost", "confused"] as const)("a foe that is %s loses more life", (way) => {
		let blessed = hit("loki", way);
		expect(blessed.life - hit("tyr", way).life).toBeGreaterThanOrEqual(LOKI.bite * 0.9);
		expect(blessed.happened).toContain("tricked");
		expect(blessed.learned).toBeGreaterThan(hit("tyr", way).learned);
	});

	test("one that watches the character, or has noticed nobody, loses what it always did", () => {
		expect(hit("loki", "watching").life).toBeCloseTo(hit("tyr", "watching").life, 5);
		expect(hit("loki", "lost", false).life).toBeCloseTo(hit("tyr", "lost", false).life, 5);
	});
});

describe("Hephaestus", () => {
	/** The condition left in a worn weapon after a hit that a foe survives or not, enchanted or cold. */
	function struck(god: GodId, { isEnchanted = true, life = 50 } = {}) {
		let { foe, game } = caster("enchanted-edge", god, life);
		let hammer = { ...plainWeapon("hammer", "iron", "hammer"), condition: 0.5 };
		game.progress.gear.right = hammer;
		if (isEnchanted) {
			let boon = { spell: "enchanted-edge", power: 1, effects: new Set<never>() } as const;
			bestow(game.hero, { ...boon, length: 9, uses: 9 });
		}
		strikeFoe(game, foe, { power: 1, direction: { x: 0, y: -1 } });
		let happened = game.takeEvents().map((event) => event.kind);
		return { condition: hammer.condition, happened, learned: game.progress.pending.strength };
	}

	test("an enchanted weapon wears less, and a cold one as much as ever", () => {
		let plain = struck("tyr").condition;
		expect(plain).toBeLessThan(0.5);
		expect(struck("hephaestus").condition).toBeGreaterThan(plain);
		expect(struck("hephaestus", { isEnchanted: false }).condition).toBeCloseTo(plain, 8);
	});

	test("a foe that falls mends it a little, and teaches strength", () => {
		let fallen = struck("hephaestus", { life: 0.01 });
		expect(fallen.condition).toBeGreaterThan(0.5);
		expect(fallen.condition).toBeLessThanOrEqual(0.5 + HEPHAESTUS.mends * 1.5);
		expect(fallen.happened).toContain("tempered");
		expect(fallen.learned).toBeGreaterThan(struck("tyr", { life: 0.01 }).learned);
		let cold = struck("hephaestus", { isEnchanted: false, life: 0.01 });
		expect(cold.happened).not.toContain("tempered");
	});
});

describe("Poseidon", () => {
	/** The mana left after some hits in a row on a foe, soaked or dry. */
	function drawn(god: GodId, { hits = 1, isWet = true, wait = 0 } = {}) {
		let { foe, game } = caster("water-jet", god);
		game.magic.mana = 5;
		for (let hit = 0; hit < hits; hit++) {
			if (isWet) soak(foe, 3);
			strikeFoe(game, foe, { power: 1, direction: { x: 0, y: -1 } });
			if (wait > 0) game.hero.ebbing = Math.max(0, (game.hero.ebbing ?? 0) - wait);
		}
		let happened = game.takeEvents().map((event) => event.kind);
		let back = game.magic.mana - 5;
		return { back, happened, learned: game.progress.pending.dexterity };
	}

	test("a hit on a soaked foe gives mana back, and teaches dexterity", () => {
		let wet = drawn("poseidon");
		expect(wet.back).toBeCloseTo(POSEIDON.mana, 5);
		expect(wet.happened).toContain("refreshed");
		expect(wet.learned).toBeGreaterThan(drawn("tyr").learned);
		expect(drawn("poseidon", { isWet: false }).back).toBe(0);
		expect(drawn("tyr").back).toBe(0);
	});

	test("many hits at once give it once, until a moment goes by", () => {
		expect(drawn("poseidon", { hits: 5 }).back).toBeCloseTo(POSEIDON.mana, 5);
		expect(drawn("poseidon", { hits: 2, wait: POSEIDON.again }).back).toBeCloseTo(
			POSEIDON.mana * 2,
			5,
		);
	});

	test("the jet that soaks a foe gives nothing, and the next one does", () => {
		let { foe, game } = caster("water-jet", "poseidon");
		game.magic.mana = 100;
		let jet = () => {
			Object.assign(foe, { x: 160, y: 110, action: { kind: "rest", time: 0, length: 60 } });
			let cast = run(game, 0.05, { controls: { spells: [true, false, false] } });
			return [...cast, ...run(game, 1.2)];
		};
		expect(jet()).not.toContain("refreshed");
		expect(jet()).toContain("refreshed");
	});

	test("all it gives while a foe stays soaked is less than the jet that soaked it cost", () => {
		for (let [level, seconds] of [
			[1, SOAKED.brief],
			[5, SOAKED.long],
		] as const) {
			let times = Math.floor((seconds - 0.01) / POSEIDON.again) + 1;
			expect(times * POSEIDON.mana).toBeLessThan(statsAt("water-jet", level).mana);
		}
	});
});
