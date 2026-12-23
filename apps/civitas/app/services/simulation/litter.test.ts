/**
 * Street litter: dirt that settles where people walk and clears with sweeping, a habit taught
 * over years only where children sit in working schools, the campaign's payback, and a month of
 * litter paid for by the city.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import type { MechanismKey } from "./policies";
import type { Building } from "./types";
import type { World } from "./world";

import {
	CAMPAIGN_PER_RESIDENT_YEAR,
	campaignPaysIn,
	crowding,
	HABIT_TAUGHT,
	HABIT_UNTAUGHT,
	habitTarget,
	littering,
	litterMonth,
	nextDirt,
	nextHabit,
	SWEEPING_COVERAGE,
} from "./litter";
import { PRESETS } from "./settings";
import { districtOf } from "./zones";

/** A small Realistic world, which simulates litter. */
function littered(): World {
	return createSmallWorld({ settings: PRESETS.realistic }, { trackChanges: false }).world;
}

/** Puts an operating building with `residents` at (x, y). */
function home(world: World, x: number, y: number, residents: number): Building {
	let building: Building = {
		id: world.nextId("b"),
		type: "house",
		x,
		y,
		width: 1,
		height: 1,
		owner: world.data.city.businesses,
		status: "operating",
		network: 0,
		connected: true,
		service: { electricity: 1, water: 1 },
		residents,
		workers: 0,
	};
	world.addBuilding(building);
	return building;
}

/** Sets the city's policy for `key` to `policy`. */
function enact(world: World, key: MechanismKey, policy: string): void {
	let city = world.data.governments[world.data.player.government];
	if (city === undefined) throw new TypeError("missing city");
	city.policies[key] = { policy, parameters: {}, enactedAt: 0 };
}

/** `months` of `step` applied to `start`. */
function after<Value>(months: number, start: Value, step: (value: Value) => Value): Value {
	let value = start;
	for (let month = 0; month < months; month++) value = step(value);
	return value;
}

describe("dirt", () => {
	test("standard sweeping keeps a crowded street clean, and none lets it settle with the crowd", () => {
		let crowded = crowding(20_000);
		let swept = after(24, 0, (dirt) => nextDirt(dirt, crowded, 1, SWEEPING_COVERAGE.standard));
		let unswept = after(24, 0, (dirt) => nextDirt(dirt, crowded, 1, SWEEPING_COVERAGE.none));

		expect(swept).toBe(0);
		expect(unswept).toBeCloseTo(crowded, 2);
	});

	test("a thin suburb barely shows litter even unswept", () => {
		let suburb = after(24, 0, (dirt) => nextDirt(dirt, crowding(200), 1, SWEEPING_COVERAGE.none));

		expect(suburb).toBeLessThan(0.1);
	});

	test("a littered street gathers more, and full sweeping brings it back within months", () => {
		let crowded = crowding(20_000);
		let basic = after(36, 0, (dirt) => nextDirt(dirt, crowded, 1, SWEEPING_COVERAGE.basic));
		let fed = nextDirt(0.8, crowded, 1, SWEEPING_COVERAGE.basic);
		let calm = nextDirt(0.2, crowded, 1, SWEEPING_COVERAGE.basic);
		let recovered = after(6, basic, (dirt) =>
			nextDirt(dirt, crowded, 1, SWEEPING_COVERAGE.intensive),
		);

		expect(fed - 0.8).toBeGreaterThan(calm - 0.2 - 0.3);
		expect(nextDirt(0.5, crowded, 1, 0.5)).toBeGreaterThan(nextDirt(0.5, crowded, 0.5, 0.5));
		expect(recovered).toBeLessThan(basic * 0.1);
	});
});

describe("habit", () => {
	test("a taught habit drops 60% less litter and a worn one up to 60% more", () => {
		expect(littering(HABIT_UNTAUGHT)).toBe(1);
		expect(littering(HABIT_TAUGHT)).toBeCloseTo(0.4);
		expect(littering(0)).toBeCloseTo(1.6);
	});

	test("rises halfway to what schools teach in five years and falls halfway in eight", () => {
		let risen = after(60, HABIT_UNTAUGHT, (habit) => nextHabit(habit, HABIT_TAUGHT));
		let fallen = after(96, HABIT_UNTAUGHT, (habit) => nextHabit(habit, 0.2));

		expect(risen).toBeCloseTo((HABIT_UNTAUGHT + HABIT_TAUGHT) / 2);
		expect(fallen).toBeCloseTo((HABIT_UNTAUGHT + 0.2) / 2);
	});

	test("a campaign teaches only children who sit in a school, and litter wears the habit down", () => {
		let world = littered();
		world.data.stats.education = {
			...world.data.stats.education,
			students: 1_000,
			enrolled: 1_000,
		};
		let schooled = habitTarget(world, true, 0);
		world.data.stats.education.enrolled = 0;

		expect(schooled).toBeCloseTo(HABIT_TAUGHT);
		expect(habitTarget(world, true, 0)).toBe(HABIT_UNTAUGHT);
		expect(habitTarget(world, false, 0.5)).toBeLessThan(HABIT_UNTAUGHT);
	});
});

describe("campaign", () => {
	test("pays back in a big city after years, and never where sweeping costs next to nothing", () => {
		let campaign = (residents: number) => (residents * CAMPAIGN_PER_RESIDENT_YEAR) / 12;
		let city = campaignPaysIn(HABIT_UNTAUGHT, HABIT_TAUGHT, 1_500_000, campaign(1_000_000));
		let town = campaignPaysIn(HABIT_UNTAUGHT, HABIT_TAUGHT, 3_000, campaign(5_000));

		expect(city).toBeGreaterThan(5 * 12);
		expect(city).toBeLessThan(10 * 12);
		expect(town).toBeNull();
		expect(campaignPaysIn(HABIT_UNTAUGHT, HABIT_TAUGHT, 0, 800)).toBeNull();
	});
});

describe("a month of litter", () => {
	test("is swept by default, paid by the city, and settles where people live", () => {
		let world = littered();
		home(world, 10, 10, 30_000);
		let account = world.data.governments[world.data.player.government]!.account;
		let before = world.balance(account);

		let report = litterMonth(world);

		expect(report?.sweeping).toBe("basic");
		expect(report?.costs.sweeping).toBeGreaterThan(0);
		expect(world.balance(account)).toBeLessThan(before);
		expect(Object.keys(world.data.litter?.dirt ?? {})).not.toHaveLength(0);
		let district = Object.values(report?.coverage ?? {})[0];
		expect(district?.sweeping.have).toBeCloseTo((district?.sweeping.need ?? 0) / 2, 0);
		expect(district?.bins.have).toBe(district?.bins.need);
		expect(report?.levelCosts.sweeping.basic).toBeCloseTo(report?.costs.sweeping ?? 0);
		expect(report?.levelCosts.sweeping.standard).toBeCloseTo(2 * (report?.costs.sweeping ?? 0));
		expect(report?.levelCosts.bins.few.monthly).toBeLessThan(
			report?.levelCosts.bins.many.monthly ?? 0,
		);
	});

	test("names the busiest street of the dirtiest district, under-swept with no sweeping", () => {
		let world = littered();
		home(world, 10, 10, 30_000);
		enact(world, "street-sweeping", "street-sweeping/none");

		let report = after(12, litterMonth(world), () => litterMonth(world));

		expect(report?.dirtiest?.cause ?? "no road").toMatch(/under-swept|no road/);
		expect(report?.share).toBeGreaterThan(0.3);
		expect(report?.dirtiest?.sweptEveryDays ?? null).toBeNull();
		for (let value of Object.values(report?.segments ?? {})) {
			expect(value).toBeLessThanOrEqual(Math.max(...Object.values(report?.dirt ?? {})) + 0.005);
		}
	});

	test("keeps no state in a game without litter", () => {
		let world = littered();
		world.data.config.settings = { ...world.data.config.settings, streetLitter: "off" };
		world.data.litter = { dirt: { "1": 0.5 }, habit: 0.5, bins: 3 };

		expect(litterMonth(world)).toBeNull();
		expect(world.data.litter).toBeUndefined();
	});
});

describe("a district's own levels", () => {
	/** A Realistic simulation with two crowded districts and no city sweeping. */
	function twoDistricts() {
		let sim = createSmallWorld({ settings: PRESETS.realistic }, { trackChanges: false });
		let world = sim.world;
		home(world, 10, 10, 20_000);
		home(world, 40, 40, 20_000);
		enact(world, "street-sweeping", "street-sweeping/none");
		return { sim, world, swept: districtOf(world, { x: 10, y: 10 }) };
	}

	test("keeps one district swept while the rest of the city goes unswept, and pays for its crews", () => {
		let { sim, world, swept } = twoDistricts();
		let other = districtOf(world, { x: 40, y: 40 });

		let result = sim.execute({
			type: "set-litter-level",
			actor: sim.player,
			district: swept,
			sweeping: "intensive",
		});
		let report = after(12, litterMonth(world), () => litterMonth(world));

		expect(isFailure(result)).toBe(false);
		expect(report?.dirt[String(swept)] ?? 0).toBe(0);
		expect(report?.dirt[String(other)]).toBeGreaterThan(0.3);
		expect(report?.costs.sweeping).toBeGreaterThan(0);
		expect(report?.coverage[String(swept)]?.sweeping).toMatchObject({
			level: "intensive",
			own: true,
		});
		expect(report?.coverage[String(other)]?.sweeping).toMatchObject({ level: "none", own: false });
		expect(typeof report?.coverage[String(swept)]?.neighbourhood).toBe("string");
	});

	test("follows the city again once both levels go back to it", () => {
		let { sim, world, swept } = twoDistricts();
		let set = { type: "set-litter-level", actor: sim.player, district: swept } as const;

		sim.execute({ ...set, sweeping: "standard", bins: "many" });
		sim.execute({ ...set, sweeping: null });
		let binsOnly = structuredClone(world.data.litter?.districts);
		sim.execute({ ...set, bins: null });

		expect(binsOnly).toEqual({ [String(swept)]: { bins: "many" } });
		expect(world.data.litter?.districts).toBeUndefined();
	});

	test("prices every city level for the districts that follow it, leaving the others as set", () => {
		let { sim, world, swept } = twoDistricts();
		sim.execute({
			type: "set-litter-level",
			actor: sim.player,
			district: swept,
			sweeping: "standard",
		});

		let report = litterMonth(world);

		expect(report?.levelCosts.sweeping.none).toBeCloseTo(report?.costs.sweeping ?? 0);
		expect(report?.levelCosts.sweeping.standard).toBeGreaterThan(
			2 * (report?.costs.sweeping ?? 0) * 0.9,
		);
		expect(report?.coverage[String(swept)]?.costs.sweeping.standard).toBeCloseTo(
			report?.costs.sweeping ?? 0,
		);
	});

	test("are refused off the map, at a level the city does not offer, and in a game without litter", () => {
		let { sim, world, swept } = twoDistricts();
		let set = { type: "set-litter-level", actor: sim.player } as const;

		let offMap = sim.execute({ ...set, district: 1_000_000, sweeping: "basic" });
		let unknown = sim.execute({ ...set, district: swept, bins: "golden" as "many" });
		world.data.config.settings = { ...world.data.config.settings, streetLitter: "off" };
		let off = sim.execute({ ...set, district: swept, sweeping: "basic" });

		expect(isFailure(offMap) && offMap.error.code).toBe("invalid-litter-level");
		expect(isFailure(unknown) && unknown.error.code).toBe("invalid-litter-level");
		expect(isFailure(off) && off.error.code).toBe("litter-off");
	});
});
