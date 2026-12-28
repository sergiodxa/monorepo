/**
 * The companions in a fight, played through its steps: when they join it and when they only defend, what each
 * way of fighting does, openings and team blows, how they look after themselves, and what they leave to the
 * character.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Fighter } from "../../../test/foes";
import type { Companion } from "../allies/state";
import type { Game } from "../engine";
import type { GuildmateId } from "../guildmates/cast";
import type { Foe, GameEvent, Vector } from "../types";

import { createFight, firstFoe, run } from "../../../test/foes";
import { ALONE } from "../allies/balance";
import { callAlly } from "../allies/company";
import { strikeAlly } from "../allies/hits";
import { chooseQuarry, wholeOfAlly } from "../allies/state";
import { FIXED_STEP } from "../balance";
import { NO_CONTROLS } from "../engine";
import { createFoe } from "../foes/create";
import { mindOf } from "../foes/mind";
import { GUILDMATES } from "../guildmates/cast";
import { alert, hurt } from "../strikes";

import { BOSS_LIFE, JOINS, KNEELING, LEAVES, OPENING, SIGNATURE, TEAM_BLOW } from "./balance";
import { hitWithCompanion } from "./blows";
import { COMPANIONS, WAYS } from "./cast";
import { companionsOf, faceBoss } from "./company";
import { isFighting, stepCompany } from "./fight";
import { createCompanion } from "./mate";
import { noCompany } from "./state";

/** Somebody of each way of fighting. */
const ONE_OF_EACH = WAYS.map((way) => [
	way,
	GUILDMATES.find((who) => COMPANIONS[who].way === way)!,
]) as [string, GuildmateId][];

/** Has somebody hired stand beside the character. */
function join(game: Game, who: GuildmateId, at: Vector = { x: 180, y: 160 }): Companion {
	game.progress.company = {
		...noCompany(),
		...game.progress.company,
		hired: [...game.progress.company.hired, { who, day: game.progress.day, advance: 0 } as never],
	};
	let ally = createCompanion(who, at, "test");
	game.allies.push(ally);
	return ally;
}

/** A fight beside somebody. */
function fightWith(who: GuildmateId, foes: Fighter[], at?: Vector, floor = 5) {
	let game = createFight(foes, { floor });
	return { game, ally: join(game, who, at) };
}

/** Lands a cut of the character's own on a foe, which leaves it with most of its life. */
function cut(game: Game, foe: Foe, power = 0.01, bite = 0.5): void {
	hurt(game, foe, { power, direction: { x: 0, y: -1 } }, 0, { bite, harm: "melee" });
}

/** Leaves a foe standing where it is, with life for any number of hits. */
function hold(foe: Foe): void {
	foe.life = 1000;
	foe.armor.condition = 0;
	foe.action = { kind: "stagger", time: 0, length: 600, push: { x: 0, y: 0 } };
}

/** Plays some seconds with the character striking the foe often enough to keep the companions in the fight. */
function fightOn(
	game: Game,
	seconds: number,
	{ until, each }: { until?: () => boolean; each?: () => void } = {},
): GameEvent[] {
	let events: GameEvent[] = [];
	for (let time = 0; time < seconds && until?.() !== true; time += FIXED_STEP) {
		game.struckIn = game.room;
		game.leftAlone = 0;
		game.quiet = 0;
		game.unready = 0;
		each?.();
		game.step(NO_CONTROLS);
		events.push(...game.takeEvents());
	}
	return events;
}

describe("joining a fight", () => {
	test("waits for the character to strike first, and never wakes who sleeps", () => {
		let { game, ally } = fightWith("adventurer-1", ["skeleton"], { x: 100, y: 120 });
		let foe = firstFoe(game);
		foe.action = { kind: "idle", time: 0 };
		run(game, 4);
		expect(foe.action.kind).toBe("idle");
		expect(isFighting(game)).toBe(false);
		expect(ally.target).toBeNull();
	});

	test("goes for the foe once the character has struck", () => {
		let { game, ally } = fightWith("adventurer-1", ["skeleton"], { x: 100, y: 120 });
		let foe = firstFoe(game);
		hold(foe);
		cut(game, foe);
		run(game, 1);
		expect(isFighting(game)).toBe(true);
		expect(ally.target).toBe(foe);
	});

	test("goes back to only defending when the character stops striking", () => {
		let { game, ally } = fightWith("adventurer-1", ["skeleton"], { x: 100, y: 120 });
		let foe = firstFoe(game);
		hold(foe);
		cut(game, foe);
		run(game, JOINS.grace - 0.5);
		expect(isFighting(game)).toBe(true);
		run(game, 2.5);
		let { life } = foe;
		run(game, 4);
		expect(isFighting(game)).toBe(false);
		expect(ally.target).toBeNull();
		expect(foe.life).toBe(life);
	});

	test("stays in the fight while the character prepares the next hit, up to a limit", () => {
		let { game } = fightWith("adventurer-1", ["skeleton"], { x: 100, y: 120 });
		let foe = firstFoe(game);
		hold(foe);
		cut(game, foe);
		run(game, JOINS.grace - 0.5);
		let draw = (seconds: number) => {
			for (let time = 0; time < seconds; time += FIXED_STEP) {
				game.hero.action = {
					kind: "charge",
					time,
					hand: "right",
					weapon: "bow",
					isHeavy: false,
				};
				stepCompany(game, FIXED_STEP);
				game.quiet += FIXED_STEP;
			}
		};
		draw(1.5);
		expect(game.quiet).toBeGreaterThan(JOINS.grace);
		expect(isFighting(game)).toBe(true);
		draw(ALONE.grace);
		expect(isFighting(game)).toBe(false);
	});

	test("the hits of an ally of a spell keep them in the fight, and use no opening", () => {
		let { game, ally } = fightWith("adventurer-1", ["skeleton"], { x: 100, y: 120 });
		let foe = firstFoe(game);
		hold(foe);
		alert(game);
		callAlly(game, "warrior", { x: foe.x + 16, y: foe.y + 10 }, { isWoven: false, level: 9 });
		let called = game.allies.find(({ kind }) => kind === "warrior")!;
		let isIn = false;
		for (let time = 0; time < 6 && !isIn; time += FIXED_STEP) {
			run(game, FIXED_STEP);
			isIn = isFighting(game);
		}
		expect(isIn).toBe(true);
		run(game, 1);
		expect(ally.target).toBe(foe);

		for (let time = 0; time < ALONE.grace + 2; time++) {
			hurt(game, foe, { power: 0.01, direction: { x: 0, y: -1 } }, 0, { harm: "ally" });
			run(game, 1);
			expect(isFighting(game)).toBe(true);
		}
		expect(game.leftAlone).toBeGreaterThan(ALONE.grace);
		expect(called.life).toBeLessThan(1);
	});

	test("a chant counts as preparing a hit", () => {
		let { game } = fightWith("adventurer-1", ["skeleton"], { x: 100, y: 120 });
		hold(firstFoe(game));
		game.magic.chant = { slot: 0, spell: "meteor", time: 0, length: 1.5 };
		stepCompany(game, 1);
		expect(game.unready).toBe(0);
		game.magic.chant = null;
		stepCompany(game, 1);
		expect(game.unready).toBe(1);
	});

	test("a blow in one room does not begin the fight of the next", () => {
		let { game } = fightWith("adventurer-1", ["skeleton"]);
		cut(game, firstFoe(game));
		expect(isFighting(game)).toBe(true);
		game.rooms.push({ ...game.room, id: 1, foes: [] });
		game.current = 1;
		expect(isFighting(game)).toBe(false);
	});
});

describe("the ways of fighting", () => {
	test.each(ONE_OF_EACH)("a %s hurts a foe on their own", (_, who) => {
		let { game } = fightWith(who, [{ species: "skeleton", at: { x: 160, y: 80 } }]);
		let foe = firstFoe(game);
		hold(foe);
		fightOn(game, 8);
		expect(foe.life).toBeLessThan(1000);
	});

	test.each(ONE_OF_EACH)("a %s uses their move, and it leaves a foe open", (_, who) => {
		let { game, ally } = fightWith(who, [{ species: "skeleton", at: { x: 160, y: 100 } }]);
		let foe = firstFoe(game);
		hold(foe);
		let events = fightOn(game, 14, { until: () => mindOf(foe).opened !== null });
		let signal = events.findIndex(({ kind }) => kind === "companion-signal");
		expect(signal).toBeGreaterThanOrEqual(0);
		expect(events.slice(signal)).toContainEqual(
			expect.objectContaining({ kind: "opened-foe", who }),
		);
		expect(mindOf(foe).opened).toMatchObject({ by: who, left: OPENING.lasts[0] });
		expect(ally.mate.waits).toBeGreaterThan(SIGNATURE.waits.from - 1);
	});

	test("a guard calls the foes that anybody else would leave to the character", () => {
		let quarryBeside = (who: GuildmateId) => {
			let { game, ally } = fightWith(who, [{ species: "skeleton", at: { x: 160, y: 80 } }]);
			Object.assign(game.hero, { x: 160, y: 130 });
			Object.assign(ally, { x: 160, y: 35 });
			return chooseQuarry(game, firstFoe(game), game.hero) === ally;
		};
		expect(quarryBeside("adventurer-1")).toBe(true);
		expect(quarryBeside("adventurer-2")).toBe(false);
	});

	test("whoever shoots keeps away from the foes", () => {
		for (let who of ["adventurer-2", "adventurer-10"] as const) {
			let { game, ally } = fightWith(who, [{ species: "skeleton", at: { x: 160, y: 90 } }], {
				x: 160,
				y: 112,
			});
			hold(firstFoe(game));
			fightOn(game, 3);
			expect(Math.hypot(ally.x - 160, ally.y - 90)).toBeGreaterThan(38);
		}
	});

	test("the helper of a caller goes for the foe and comes back", () => {
		let { game, ally } = fightWith("adventurer-14", [
			{ species: "skeleton", at: { x: 160, y: 80 } },
		]);
		let foe = firstFoe(game);
		hold(foe);
		let nearest = Infinity;
		let near = () => {
			let { x, y } = ally.mate.helper!;
			nearest = Math.min(nearest, Math.hypot(x - foe.x, y - foe.y));
		};
		fightOn(game, 5, { each: near });
		expect(nearest).toBeLessThan(20);
		game.room.foes = [];
		run(game, 3);
		let { x, y } = ally.mate.helper!;
		expect(Math.hypot(x - ally.x, y - ally.y)).toBeLessThan(24);
	});

	test("their shield stops most of a blow from the front", () => {
		let hitFrom = (facing: "down" | "up") => {
			let { game, ally } = fightWith("adventurer-1", []);
			ally.facing = facing;
			strikeAlly(game, ally, { power: 1, direction: { x: 0, y: -1 } }, null);
			return 1 - ally.life;
		};
		expect(hitFrom("down")).toBeLessThan(hitFrom("up") * 0.5);
	});

	test("their life grows with the deepest floor of the character", () => {
		let { game, ally } = fightWith("adventurer-1", []);
		game.progress.deepest = 1;
		let first = wholeOfAlly(game, ally);
		game.progress.deepest = 40;
		expect(wholeOfAlly(game, ally)).toBeGreaterThan(first * 2);
	});
});

describe("openings", () => {
	/** An open foe, the companion who opened it, and how much of its life a cut takes. */
	function openFoe() {
		let { game, ally } = fightWith("adventurer-1", ["skeleton"]);
		let foe = firstFoe(game);
		hold(foe);
		hitWithCompanion(game, ally, foe, { direction: { x: 0, y: -1 }, isOpener: true });
		game.takeEvents();
		return { game, foe };
	}

	/** The life a cut takes from a foe. */
	function takenBy(game: Game, foe: Foe, bite = 1): number {
		let { life } = foe;
		cut(game, foe, 0.01, bite);
		return life - foe.life;
	}

	test("the character's next hit is a team blow, which spends the opening", () => {
		let { game, foe } = openFoe();
		let first = takenBy(game, foe);
		expect(game.takeEvents()).toContainEqual(
			expect.objectContaining({ kind: "team-blow", who: "adventurer-1" }),
		);
		let second = takenBy(game, foe);
		expect(first / second).toBeCloseTo(TEAM_BLOW.power, 5);
		expect(game.takeEvents().map(({ kind }) => kind)).not.toContain("team-blow");
	});

	test("a hit too light keeps the opening for a better one", () => {
		let { game, foe } = openFoe();
		takenBy(game, foe, TEAM_BLOW.least / 2);
		expect(mindOf(foe).opened).not.toBeNull();
	});

	test("closes by itself in a moment", () => {
		let { game, foe } = openFoe();
		run(game, OPENING.lasts[0] + 0.1);
		expect(mindOf(foe).opened).toBeNull();
	});

	test("what another companion or an ally does never spends it", () => {
		let { game, foe } = openFoe();
		let other = join(game, "adventurer-5");
		hitWithCompanion(game, other, foe, { direction: { x: 0, y: -1 } });
		hurt(game, foe, { power: 0.01, direction: { x: 0, y: -1 } }, 0, { harm: "ally" });
		expect(mindOf(foe).opened).not.toBeNull();
	});

	test("lasts longer with whoever trusts the character", () => {
		let { game, ally } = fightWith("adventurer-1", ["skeleton"]);
		let foe = firstFoe(game);
		hold(foe);
		game.progress.company.trips = [{ who: "adventurer-1", count: 50 }];
		hitWithCompanion(game, ally, foe, { direction: { x: 0, y: -1 }, isOpener: true });
		expect(mindOf(foe).opened!.left).toBe(OPENING.lasts[3]);
	});
});

describe("looking after themselves", () => {
	test("most of the arrows on their way are dodged", () => {
		let dodged = 0;
		for (let seed = 0; seed < 30; seed++) {
			let { game } = fightWith("adventurer-5", []);
			let ally = createCompanion("adventurer-5", { x: 180, y: 160 }, `dodge-${seed}`);
			game.allies = [ally];
			game.arrows = [
				{ x: 180, y: 90, velocity: { x: 0, y: 130 }, power: 1, returned: false, strong: false },
			];
			run(game, 1.2);
			if (ally.life === 1) dodged++;
		}
		expect(dodged).toBeGreaterThan(15);
		expect(dodged).toBeLessThan(30);
	});

	test("nobody stays in front of a drawn bow", () => {
		let { game, ally } = fightWith("adventurer-1", [], { x: 160, y: 120 });
		Object.assign(game.hero, { x: 160, y: 165, facing: "up" });
		for (let time = 0; time < 1; time += FIXED_STEP) {
			game.hero.action = {
				kind: "charge",
				time: 0.1,
				hand: "right",
				weapon: "bow",
				isHeavy: false,
			};
			game.step(NO_CONTROLS);
		}
		expect(Math.abs(ally.x - 160)).toBeGreaterThan(8);
	});
});

describe("on their knees", () => {
	/** Somebody brought to their knees beside the character. */
	function kneeling() {
		let { game, ally } = fightWith("adventurer-1", [], { x: 170, y: 165 });
		strikeAlly(game, ally, { power: 1e6, direction: { x: 0, y: -1 } }, null);
		return { game, ally };
	}

	test("nobody dies: they kneel and hold out", () => {
		let { game, ally } = kneeling();
		expect(ally.action.kind).toBe("kneel");
		expect(run(game, 5)).toContain("knelt");
		expect(game.allies).toContain(ally);
	});

	test("the foes leave whoever kneels alone", () => {
		let { game, ally } = kneeling();
		let foe = createFoe(1, "skeleton", { x: 172, y: 150 }, { floor: 5 });
		expect(chooseQuarry(game, foe, game.hero)).toBe(game.hero);
		strikeAlly(game, ally, { power: 1, direction: { x: 0, y: -1 } }, foe);
		expect(ally.action.kind).toBe("kneel");
	});

	test("holding the button beside them helps them up, once", () => {
		let { game, ally } = kneeling();
		let events = run(game, KNEELING.helps + 0.1, { controls: { dodge: true } });
		expect(events).toContain("helped-up");
		expect(events).not.toContain("dodge");
		expect(ally.action.kind).toBe("free");
		expect(ally.life).toBeCloseTo(KNEELING.life, 1);
		ally.safe = 0;
		strikeAlly(game, ally, { power: 1e6, direction: { x: 0, y: -1 } }, null);
		expect(game.allies).not.toContain(ally);
		expect(run(game, 0.1)).toContain("companion-left");
	});

	test("letting go early starts it over, and a direction rolls as ever", () => {
		let { game, ally } = kneeling();
		run(game, KNEELING.helps * 0.7, { controls: { dodge: true } });
		expect(game.helping).toMatchObject({ who: "adventurer-1" });
		run(game, 0.1);
		expect(game.helping).toBeNull();
		run(game, KNEELING.helps * 0.7, { controls: { dodge: true } });
		expect(ally.action.kind).toBe("kneel");
		run(game, 0.1);
		let events = run(game, 0.1, { controls: { dodge: true, move: { x: -1, y: 0 } } });
		expect(events).toContain("dodge");
	});

	test("whoever nobody helps goes back to the Guild to rest", () => {
		let { game, ally } = kneeling();
		run(game, KNEELING.lasts + 0.5);
		expect(game.allies).not.toContain(ally);
		let { hired, resting } = game.progress.company;
		expect(hired).toEqual([]);
		expect(resting).toMatchObject([{ who: "adventurer-1" }]);
	});
});

describe("what they leave to the character", () => {
	test("a boss and a foe of the mission are never finished by them", () => {
		for (let isMission of [true, false]) {
			let species = isMission ? ("skeleton" as const) : ("minotaur" as const);
			let { game, ally } = fightWith("adventurer-1", [{ species, at: { x: 160, y: 90 } }]);
			let foe = firstFoe(game);
			foe.isMission = isMission;
			foe.action = { kind: "hunt", time: 0 };
			foe.life = mindOf(foe).whole * 0.2;
			for (let hit = 0; hit < 400; hit++) {
				hitWithCompanion(game, ally, foe, { direction: { x: 0, y: -1 } });
			}
			expect(foe.life).toBeGreaterThan(0);
			expect(foe.life / mindOf(foe).whole).toBeLessThanOrEqual(LEAVES.life + 0.01);
		}
	});

	test("a foe they finish teaches part of what one of the character's does, and still leaves its crystals", () => {
		let learned = (isOwn: boolean) => {
			let { game, ally } = fightWith("adventurer-1", ["skeleton"]);
			let foe = firstFoe(game);
			foe.action = { kind: "hunt", time: 0 };
			foe.armor.condition = 0;
			let total = 0;
			game.train = (_, points) => {
				total += points;
			};
			for (let hit = 0; hit < 60 && game.room.foes.includes(foe) && foe.life > 0; hit++) {
				if (isOwn) cut(game, foe, 1, 1);
				else hitWithCompanion(game, ally, foe, { direction: { x: 0, y: -1 } });
			}
			expect(foe.life).toBe(0);
			expect(game.room.crystals.length).toBeGreaterThan(0);
			return total;
		};
		let own = learned(true);
		let theirs = learned(false);
		expect(theirs).toBeGreaterThan(0);
		expect(theirs).toBeLessThan(Math.max(own, 12));
	});

	test("nothing they do reaches the god of the character", () => {
		let { game, ally } = fightWith("adventurer-20", ["skeleton"]);
		game.progress.god = "tyr";
		let before = structuredClone(game.progress.growth.record);
		let foe = firstFoe(game);
		foe.action = { kind: "hunt", time: 0 };
		foe.armor.condition = 0;
		for (let hit = 0; hit < 3; hit++) {
			hitWithCompanion(game, ally, foe, { direction: { x: 0, y: -1 } });
		}
		run(game, 8);
		expect(game.progress.growth.record.deeds).toEqual(before.deeds);
		expect(game.progress.growth.record.feats).toEqual(before.feats);
	});
});

describe("bosses", () => {
	test("have more life for each companion, counted once", () => {
		let { game } = fightWith("adventurer-1", [{ species: "minotaur", at: { x: 160, y: 90 } }]);
		let foe = firstFoe(game);
		let { life } = foe;
		faceBoss(game);
		faceBoss(game);
		expect(foe.life / life).toBeCloseTo(1 + BOSS_LIFE, 5);
		join(game, "adventurer-2");
		faceBoss(game);
		expect(foe.life / life).toBeCloseTo(1 + 2 * BOSS_LIFE, 5);
		expect(foe.life).toBeCloseTo(mindOf(foe).whole, 5);
	});

	test("stay open for less, and are never stunned", () => {
		let { game, ally } = fightWith("adventurer-1", [
			{ species: "minotaur", at: { x: 160, y: 90 } },
		]);
		let foe = firstFoe(game);
		foe.action = { kind: "hunt", time: 0 };
		hitWithCompanion(game, ally, foe, { direction: { x: 0, y: -1 }, isOpener: true });
		expect(mindOf(foe).opened!.left).toBeCloseTo(OPENING.lasts[0] * OPENING.boss, 5);
		let { action } = firstFoe(game);
		expect(action.kind === "stagger" ? action.length : 0).toBeLessThan(1);
	});
});

describe("the places beside the character", () => {
	test("are never taken from the companions nor from the allies of the spells", () => {
		let { game } = fightWith("adventurer-1", []);
		join(game, "adventurer-2");
		let from = { isWoven: false, level: 1 };
		callAlly(game, "warrior", { x: 120, y: 120 }, from);
		callAlly(game, "archer", { x: 140, y: 120 }, from);
		callAlly(game, "mage", { x: 160, y: 120 }, from);
		expect(game.allies.map(({ kind }) => kind)).toEqual([
			"companion",
			"companion",
			"warrior",
			"archer",
			"mage",
		]);
		expect(companionsOf(game)).toHaveLength(2);
	});
});
