/**
 * Rubbish in the river: what blows and washes off the streets beside it, far more where waste
 * waits uncollected, drifting downstream a little each day until a barrier and its crew lift it
 * out. The banks it strews lose value, so collecting waste and keeping the river clean pay.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { World } from "./world";

import { homeDistricts } from "./catchment";
import { riverColumnBeside, riverCourse, RIVERSIDE_METRES } from "./river-quality";
import { sanitationModelled } from "./sewerage";
import { HOME_KG_PER_RESIDENT } from "./waste";
import { districtOf } from "./zones";

/** Share of what a riverside district throws away a day that ends up in the river regardless. */
export const LITTER_SHARE = 0.001;

/** Share of the waste waiting uncollected in a riverside district that washes in each day. */
export const BACKLOG_WASHED_SHARE = 0.01;

/** Share of a stretch's rubbish the current carries on to the next each day; the rest snags. */
export const DRIFT_SHARE = 0.03;

/** Share of the rubbish on the stretches it tends that a barrier's crew lifts out each day. */
export const BARRIER_CLEARS = 0.5;

/** kg on a 100 m stretch at which its banks read strewn and cost the most. */
export const STREWN_KG = 1_000;

/** kg on a 100 m stretch below which nobody notices it. */
export const NOTICED_KG = 50;

/** How a stretch's banks look by the rubbish on them. */
export type RubbishLevel = "clean" | "littered" | "strewn";

/** How the banks of a stretch holding `kg` of rubbish look. */
export function rubbishLevel(kg: number): RubbishLevel {
	if (kg < NOTICED_KG) return "clean";
	if (kg < STREWN_KG) return "littered";
	return "strewn";
}

/**
 * The share of the worst a stretch's banks suffer from `kg` of rubbish: none until it is
 * noticed, rising evenly to all of it once strewn.
 */
export function rubbishShare(kg: number): number {
	return Math.max(0, Math.min(1, (kg - NOTICED_KG) / (STREWN_KG - NOTICED_KG)));
}

/** Each world's districts within reach of the river, with the stretches beside each. */
const NEAR = new WeakMap<object, Map<number, number[]>>();

/**
 * The districts with any tile within `RIVERSIDE_METRES` of the river, each with the stretches
 * its riverside part borders, kept while the river's course is unchanged.
 */
function riversideDistricts(world: World): Map<number, number[]> {
	let course = riverCourse(world);
	let cached = NEAR.get(course);
	if (cached !== undefined) return cached;
	let reach = Math.round(RIVERSIDE_METRES / world.data.config.tileSizeMeters);
	let chunk = world.layers.transport.chunkSize;
	let { width, height } = world.data.config;
	let sets = new Map<number, Set<number>>();
	for (let tile of course.tiles) {
		let stretch = Math.floor((tile.x - course.start) / course.span);
		let left = Math.max(0, tile.x - reach);
		let right = Math.min(width - 1, tile.x + reach);
		let top = Math.max(0, tile.y - reach);
		let bottom = Math.min(height - 1, tile.y + reach);
		for (let y = top - (top % chunk); y <= bottom; y += chunk) {
			for (let x = left - (left % chunk); x <= right; x += chunk) {
				let district = districtOf(world, { x, y });
				let stretches = sets.get(district) ?? new Set();
				stretches.add(stretch);
				sets.set(district, stretches);
			}
		}
	}
	let near = new Map(
		[...sets].map(([district, set]) => [district, [...set].sort((a, b) => a - b)]),
	);
	NEAR.set(course, near);
	return near;
}

/** kg of rubbish reaching each stretch today from the riverside districts' streets. */
function rubbishIn(world: World, reaches: number): number[] {
	let added: number[] = Array.from({ length: reaches }, () => 0);
	let near = riversideDistricts(world);
	let residents = homeDistricts(world);
	let backlog = world.data.waste?.backlog ?? {};
	for (let [district, stretches] of near) {
		let litter = (residents.get(district) ?? 0) * HOME_KG_PER_RESIDENT * LITTER_SHARE;
		let washed = (backlog[String(district)] ?? 0) * 1_000 * BACKLOG_WASHED_SHARE;
		let each = (litter + washed) / stretches.length;
		for (let stretch of stretches) added[stretch] = (added[stretch] ?? 0) + each;
	}
	return added;
}

/** The share of each stretch's rubbish the barriers on it leave there each day. */
function barrierKept(world: World, reaches: number): number[] {
	let kept: number[] = Array.from({ length: reaches }, () => 1);
	let course = riverCourse(world);
	for (let building of world.buildings()) {
		let tends = world.content.buildings[building.type]?.catchesRubbish;
		if (tends === undefined || building.status !== "operating") continue;
		let column = riverColumnBeside(world, building);
		if (column === null) continue;
		let at = Math.floor((column - course.start) / course.span);
		let jobs = world.content.buildings[building.type]?.capabilities.jobs ?? 0;
		let staffed = jobs > 0 ? Math.min(1, building.workers / jobs) : 1;
		for (let reach = Math.max(0, at - tends + 1); reach <= at; reach++) {
			kept[reach] = (kept[reach] ?? 1) * (1 - BARRIER_CLEARS * staffed);
		}
	}
	return kept;
}

/**
 * Moves the river's rubbish one day on: streets beside it add theirs, the current carries a
 * little of each stretch on to the next and out past the last, and barriers' crews lift out
 * their share. Runs after the river's water, on the stretches it keeps.
 */
export function rubbishDay(world: World): void {
	let quality = world.data.riverQuality;
	if (quality === undefined || !sanitationModelled(world)) return;
	let reaches = quality.bod.length;
	let added = rubbishIn(world, reaches);
	let kept = barrierKept(world, reaches);
	let before = quality.rubbish ?? [];
	let rubbish: number[] = [];
	let arriving = 0;
	for (let reach = 0; reach < reaches; reach++) {
		let here = (before[reach] ?? 0) + arriving + (added[reach] ?? 0);
		arriving = here * DRIFT_SHARE;
		let stays = (here - arriving) * (kept[reach] ?? 1);
		rubbish.push(stays < 0.01 ? 0 : stays);
	}
	if (rubbish.every((kg) => kg === 0) && quality.rubbish === undefined) return;
	quality.rubbish = rubbish;
}

/**
 * kg of rubbish on the stretch of river at column `x`; null where the game keeps no river
 * quality or no river runs.
 */
export function rubbishAt(world: World, x: number): number | null {
	let quality = world.data.riverQuality;
	if (quality === undefined) return null;
	let course = riverCourse(world);
	let last = quality.bod.length - 1;
	let reach = Math.max(0, Math.min(last, Math.floor((x - course.start) / course.span)));
	return quality.rubbish?.[reach] ?? 0;
}
