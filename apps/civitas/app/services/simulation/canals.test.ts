/**
 * Specifies canals: a stage dug from water along a drawn path, priced by the earth cut, its lined
 * banks and the province's permit; an inlet's still water fouling over months until a second
 * mouth lets it flow; streets refusing it by name; and sea water carrying salt inland.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import type { Command } from "./commands";
import type { Simulation } from "./engine";
import type { Point } from "./geometry";

import { DAY } from "./calendar";
import {
	CANAL_BANK_PER_METRE,
	CANAL_PERMIT_FEE,
	seaCanalMetres,
	STILL_BOD,
	STILL_DAYS,
	stillBod,
} from "./canals";
import { ROAD, TERRAIN, VEGETATION } from "./catalog";
import { isWater } from "./elevation";
import { rectTiles } from "./geometry";
import { HAULAGE_FACTOR } from "./ground-shaping";
import { toCentavos } from "./money";
import { waterBodBeside } from "./river-quality";

/**
 * The small world as grass at 4 steps, keeping its motorway along row 16, with a river at 2
 * steps across rows 22 and 23 and the sea across rows 29 to 31.
 */
function riverside(): Simulation {
	let sim = createSmallWorld();
	sim.world.data.aquifers = [];
	let treasury = sim.world.data.accounts["a-g-ar-caba"];
	if (treasury !== undefined) treasury.balance = toCentavos(100_000_000);
	let { width, height } = sim.world.data.config;
	for (let tile of rectTiles({ x: 0, y: 0, width, height })) {
		let road = sim.world.layers.transport.get(tile) !== ROAD.none;
		let river = tile.y === 22 || tile.y === 23;
		let sea = tile.y >= 29;
		sim.world.setTile("terrain", tile, river || sea ? TERRAIN.water : TERRAIN.grass);
		let level = 4;
		if (river) level = 2;
		if (sea) level = 0;
		sim.world.setTile("elevation", tile, level);
		sim.world.setTile("vegetation", tile, VEGETATION.none);
		if (!road) sim.world.setTile("transport", tile, ROAD.none);
	}
	for (let building of sim.world.buildings()) sim.world.removeBuilding(building.id);
	return sim;
}

/** A canal command for the player along `path`, two tiles across. */
function dig(sim: Simulation, path: Point[]): Command {
	return { type: "dig-canal", actor: sim.player, path, width: 2 };
}

describe("canals", () => {
	test("an inlet from the river is dug a step below it, priced by cut, banks and permit", () => {
		let sim = riverside();
		let path = [
			{ x: 20, y: 21 },
			{ x: 20, y: 18 },
		];
		let preview = sim.preview(dig(sim, path));
		if (isFailure(preview)) throw new Error(JSON.stringify(preview.error));

		let { tileSizeMeters, elevationStep, prices } = sim.world.data.config;
		let cut = 8 * 3 * elevationStep * tileSizeMeters ** 2;
		let bank = 10 * tileSizeMeters;
		expect(preview.data.tiles).toHaveLength(8);
		expect(preview.data.canal).toMatchObject({ level: 1, mouths: 1, still: true, cut, bank });
		expect(preview.data.canal?.salty).toBe(false);
		expect(preview.data.cost).toBe(
			toCentavos(
				cut * prices.earthworks * HAULAGE_FACTOR + bank * CANAL_BANK_PER_METRE + CANAL_PERMIT_FEE,
			),
		);

		expect(isSuccess(sim.execute(dig(sim, path)))).toBe(true);
		expect(isWater(sim.world, { x: 21, y: 18 })).toBe(true);
		expect(sim.world.layers.elevation.get({ x: 21, y: 18 })).toBe(1);
		expect(sim.world.data.canals).toEqual([
			expect.objectContaining({ mouths: 1, stillSince: sim.world.data.time }),
		]);
	});

	test("a second stage reaching the river again joins the inlet, which then flows", () => {
		let sim = riverside();
		expect(
			isSuccess(
				sim.execute(
					dig(sim, [
						{ x: 20, y: 21 },
						{ x: 20, y: 18 },
					]),
				),
			),
		).toBe(true);
		let onward = dig(sim, [
			{ x: 20, y: 18 },
			{ x: 30, y: 18 },
			{ x: 30, y: 21 },
		]);
		let preview = sim.preview(onward);
		if (isFailure(preview)) throw new Error(JSON.stringify(preview.error));
		expect(preview.data.canal).toMatchObject({ mouths: 1, still: false, level: 1 });
		expect(preview.data.canal?.joins).toHaveLength(1);

		expect(isSuccess(sim.execute(onward))).toBe(true);
		let [canal] = sim.world.data.canals ?? [];
		expect(sim.world.data.canals).toHaveLength(1);
		expect(canal?.mouths).toBe(2);
		expect(canal?.stillSince).toBeUndefined();
	});

	test("a street in the way is named, and a path touching no water is refused", () => {
		let sim = riverside();
		let crossing = sim.preview(
			dig(sim, [
				{ x: 8, y: 21 },
				{ x: 8, y: 12 },
			]),
		);
		if (!isFailure(crossing)) throw new Error("a canal across the motorway was accepted");
		expect(crossing.error.code).toBe("occupied");
		expect(crossing.error.reason).toMatchObject({
			id: "command.canal-crosses-street",
			params: { street: "EO3", x: 8, y: 16 },
		});

		let dry = sim.preview(
			dig(sim, [
				{ x: 40, y: 5 },
				{ x: 40, y: 10 },
			]),
		);
		if (!isFailure(dry)) throw new Error("a canal away from water was accepted");
		expect(dry.error.reason.id).toBe("command.canal-no-water");
	});

	test("an inlet's still water fouls over months, from the water at its mouth, and its banks feel it", () => {
		let sim = riverside();
		expect(
			isSuccess(
				sim.execute(
					dig(sim, [
						{ x: 20, y: 21 },
						{ x: 20, y: 18 },
					]),
				),
			),
		).toBe(true);
		let canal = sim.world.data.canals?.[0];
		if (canal === undefined) throw new Error("no canal");
		expect(stillBod(sim.world, canal, 2)).toBeCloseTo(2, 9);
		sim.world.data.time += STILL_DAYS * DAY;
		expect(stillBod(sim.world, canal, 2)).toBeCloseTo(2 + (STILL_BOD - 2) * (1 - Math.exp(-1)), 9);
		sim.world.data.time += 5 * STILL_DAYS * DAY;
		expect(stillBod(sim.world, canal, 2)).toBeGreaterThan(19.8);
		let bank = { x: 22, y: 18, width: 2, height: 2 };
		expect(waterBodBeside(sim.world, bank)).toBeCloseTo(stillBod(sim.world, canal, 2) ?? 0, 9);
	});

	test("an inlet from the sea stands at sea level and carries salt inland", () => {
		let sim = riverside();
		expect(seaCanalMetres(sim.world, { x: 40, y: 20 })).toBeNull();
		let inlet = dig(sim, [
			{ x: 40, y: 28 },
			{ x: 40, y: 25 },
		]);
		let preview = sim.preview(inlet);
		if (isFailure(preview)) throw new Error(JSON.stringify(preview.error));
		expect(preview.data.canal).toMatchObject({ level: 0, salty: true, still: true });

		expect(isSuccess(sim.execute(inlet))).toBe(true);
		let metres = seaCanalMetres(sim.world, { x: 40, y: 20 });
		let { tileSizeMeters } = sim.world.data.config;
		expect(metres).toBeCloseTo(Math.hypot(0.5, 5.5) * tileSizeMeters, 6);
	});
});
