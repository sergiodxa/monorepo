/**
 * The working tree engine's identity: a fingerprint of the results it produces, its protocol and
 * its features. Comparing it with the newest archived engine tells whether a release changes what
 * games play like, and so must be frozen as a new engine before it ships.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { isFailure } from "@sdxc/result";

import { MONTH } from "~/app/services/simulation/calendar";
import { Simulation } from "~/app/services/simulation/engine";
import { ENGINE_FEATURES } from "~/app/services/simulation/handshake";
import { randomCommand } from "~/app/services/simulation/invariants";
import { buildStarterUtilities, layoutStarterCity } from "~/app/services/simulation/layouts";
import { PROTOCOL_VERSION } from "~/app/services/simulation/protocol";

import type { ArchivedEngine } from "./catalog";

/** What an engine is, as far as a save is concerned. */
export interface EngineIdentity {
	protocol: number;
	fingerprint: string;
	features: string[];
}

/** How the working tree's engine compares with the archive. */
export interface ArchiveComparison {
	/** `unarchived` before the first freeze, `current` when the newest engine matches. */
	status: "unarchived" | "current" | "changed";
	newest: ArchivedEngine | null;
	/** What differs from the newest engine, in words. */
	changes: string[];
}

/** Seeds of the canonical runs; each founds the starter city and plays random commands. */
const FINGERPRINT_SEEDS = ["fingerprint-1", "fingerprint-2"];

/** Simulated months each canonical run lasts, long enough for every system to run many times. */
const FINGERPRINT_MONTHS = 24;

/** Most ticks waited between two commands of a canonical run. */
const FINGERPRINT_WAIT = 72;

/** The working tree's engine identity. */
export async function currentIdentity(): Promise<EngineIdentity> {
	return {
		protocol: PROTOCOL_VERSION,
		fingerprint: await fingerprint(),
		features: [...ENGINE_FEATURES].sort(),
	};
}

/**
 * SHA-256 of the canonical runs' final states as JSON with sorted keys. Any change to a rule, a
 * coefficient, the content or the save format changes it; a change that leaves every result
 * alone, such as a faster equivalent, keeps it.
 */
export async function fingerprint(): Promise<string> {
	let states = FINGERPRINT_SEEDS.map((seed) => canonicalRun(seed).snapshot());
	let bytes = new TextEncoder().encode(canonicalJson(states));
	let digest = await crypto.subtle.digest("SHA-256", bytes);
	return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** The starter city founded from `seed`, played with random commands and waits. */
function canonicalRun(seed: string): Simulation {
	let random = createRandom(`fingerprint:${seed}`);
	let sim = Simulation.create({ width: 48, height: 32, seed }, { trackChanges: false });
	let layout = layoutStarterCity(sim);
	if (!isFailure(layout)) buildStarterUtilities(sim, layout.data);
	let end = FINGERPRINT_MONTHS * MONTH;
	while (sim.world.data.time < end) {
		sim.execute(randomCommand(sim.world, random));
		sim.advanceTo(
			Math.min(
				end,
				sim.world.data.time +
					random.int(1, FINGERPRINT_WAIT) * sim.world.data.config.minutesPerTick,
			),
		);
	}
	return sim;
}

/** `value` as JSON with every object's keys sorted, so equal states serialize equally. */
export function canonicalJson(value: unknown): string {
	return JSON.stringify(value, (_, entry: unknown) => {
		if (entry === null || typeof entry !== "object" || Array.isArray(entry)) return entry;
		let sorted = Object.keys(entry).sort();
		return Object.fromEntries(sorted.map((key) => [key, (entry as Record<string, unknown>)[key]]));
	});
}

/** How `current` compares with the newest engine in `archive`. */
export function compareWithArchive(
	archive: ReadonlyArray<ArchivedEngine>,
	current: EngineIdentity,
): ArchiveComparison {
	let newest = archive.at(-1) ?? null;
	if (newest === null) return { status: "unarchived", newest, changes: [] };
	let changes: string[] = [];
	if (newest.fingerprint !== current.fingerprint) changes.push("its results changed");
	if (newest.protocol !== current.protocol) {
		changes.push(`its protocol went from ${newest.protocol} to ${current.protocol}`);
	}
	let features = [...newest.features].sort().join(", ");
	if (features !== current.features.join(", ")) {
		changes.push(`its features went from [${features}] to [${current.features.join(", ")}]`);
	}
	return { status: changes.length === 0 ? "current" : "changed", newest, changes };
}
