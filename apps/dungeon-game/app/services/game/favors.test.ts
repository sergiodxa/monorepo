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
import { AMATERASU, CERNUNNOS, HADES, HURT, MORRIGAN, PACHAMAMA, SHU } from "./balance";
import { hurt, strikeHero } from "./strikes";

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
