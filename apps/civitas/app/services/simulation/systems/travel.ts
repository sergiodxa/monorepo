/**
 * A large city's travel times between districts, measured a few districts each hour from a
 * saved snapshot of its road costs, so no tick stalls and a save and load measures the same.
 * A smaller city skips it: its readers measure every district at once, on demand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { System } from "../system";
import type { World } from "../world";

import { HOUR } from "../calendar";
import { measureTravelRows, rollingTravel, TRAVEL_WORK, travelSnapshot } from "../zones";

/** Measures the next districts' travel times every hour, ahead of every system that reads them. */
export const travel: System = {
	name: "travel",
	interval: HOUR,
	owns: ["travel"],
	phases: {
		/**
		 * Starts a measurement from a fresh snapshot when none is under way, measures the hour's
		 * share of its districts, and hands it to readers once every district is measured.
		 */
		declare(ctx) {
			advanceTravel(ctx.world);
		},
	},
};

/**
 * One hour of measuring. A first measurement is used at once. A road network that changed size
 * while less than half its districts were measured restarts the measurement from a fresh
 * snapshot, once, so a new road shows within about one measurement and every measurement ends
 * within one and a half, however often roads change.
 */
export function advanceTravel(world: World) {
	if (!rollingTravel(world)) {
		if (world.data.travel !== undefined) world.data.travel = undefined;
		return;
	}
	let state = world.data.travel ?? { measured: null, next: null, cursor: 0 };
	world.data.travel = state;
	if (state.measured === null) state.measured = travelSnapshot(world);
	let segments = Object.keys(world.data.roads.segments).length;
	let nodes = Object.keys(world.data.roads.nodes).length;
	let next = state.next;
	let count = next?.sources.length ?? 0;
	let changed = next !== null && (next.segments !== segments || next.nodes !== nodes);
	let restart = changed && state.cursor * 2 < count && state.restarted !== true;
	if (next === null || restart) {
		state.restarted = restart ? true : undefined;
		next = travelSnapshot(world);
		state.next = next;
		state.cursor = 0;
		count = next.sources.length;
	}
	let rows = Math.max(1, Math.floor(TRAVEL_WORK.hourly / Math.max(1, next.nodes)));
	let end = Math.min(count, state.cursor + rows);
	measureTravelRows(next, state.cursor, end);
	state.cursor = end;
	if (state.cursor < count) return;
	state.measured = next;
	state.next = null;
	state.cursor = 0;
	state.restarted = undefined;
}
