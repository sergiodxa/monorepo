/**
 * The providers owner: the one place schools and clinics are grouped into the providers that run
 * them. Each day it gives every new school or clinic a provider of its own, run by whoever owns
 * the building, and drops buildings that are gone, so every seat and bed has exactly one operator.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Rect } from "./geometry";
import type { Owner } from "./system";
import type { Building, Provider } from "./types";
import type { World } from "./world";

import { givesCare } from "./care-kinds";
import { capabilitiesOf } from "./technology";

/** The service a provider gives, and the capability that marks its buildings. */
export type ProviderKind = Provider["kind"];

/** What the providers owner is asked to do. */
export interface ProviderRequest {
	/** Brings `service`'s providers in line with the buildings that give it. */
	kind: "sync";
	service: ProviderKind;
}

/** Whether `building` gives `service`. */
export function givesService(
	world: World,
	building: { type: string; technology?: ReadonlyArray<string> },
	service: ProviderKind,
): boolean {
	let capabilities = capabilitiesOf(building, world.content);
	return service === "education" ? (capabilities.education ?? 0) > 0 : givesCare(capabilities);
}

/**
 * Every building's provider, built in one pass over the providers so a loop over many buildings
 * looks each one up in constant time.
 */
export function providersByBuilding(world: World): Map<string, Provider> {
	let index = new Map<string, Provider>();
	for (let provider of Object.values(world.data.providers)) {
		for (let building of provider.buildings)
			if (!index.has(building)) index.set(building, provider);
	}
	return index;
}

/** The provider running `building`, if any. */
export function providerOf(world: World, building: string): Provider | undefined {
	return Object.values(world.data.providers).find((provider) =>
		provider.buildings.includes(building),
	);
}

/**
 * Applies provider requests and answers with how many providers of the service exist. A new
 * provider is public when a government's account owns its building, private otherwise, and is
 * regulated by that government or the player's.
 */
export const providers: Owner<ProviderRequest, number> = {
	name: "providers",
	owns: ["providers"],
	resolve(world, { service }) {
		let state = world.data.providers;
		let members = new Set<string>();
		for (let provider of Object.values(state)) {
			if (provider.kind !== service) continue;
			let kept = provider.buildings.filter((id) => {
				let building = world.data.buildings[id];
				return building !== undefined && givesService(world, building, service);
			});
			if (kept.length === 0) {
				delete state[provider.id];
				world.changes.push({ type: "provider-removed", id: provider.id });
				continue;
			}
			if (kept.length < provider.buildings.length) {
				provider.buildings = kept;
				world.changes.push({ type: "provider", provider: structuredClone(provider) });
			}
			for (let id of provider.buildings) members.add(id);
		}
		for (let building of world.buildings()) {
			if (members.has(building.id) || !givesService(world, building, service)) continue;
			let campus = service === "health" ? campusOf(world, building) : undefined;
			if (campus !== undefined) {
				campus.buildings.push(building.id);
				members.add(building.id);
				world.changes.push({ type: "provider", provider: structuredClone(campus) });
				continue;
			}
			let government = Object.values(world.data.governments).find(
				(candidate) => candidate.account === building.owner,
			);
			let id = `prov-${building.id}`;
			let founded: Provider = {
				id,
				kind: service,
				account: building.owner,
				operator: government === undefined ? "private" : "public",
				regulator: government?.id ?? world.data.player.government,
				buildings: [building.id],
				founded: world.data.time,
			};
			state[id] = founded;
			members.add(building.id);
			world.changes.push({ type: "provider", provider: structuredClone(founded) });
		}
		return Object.values(state).filter((provider) => provider.kind === service).length;
	},
};

/** Tiles between two buildings' footprints within which they share one campus. */
export const CAMPUS_TILES = 3;

/**
 * The health provider a new health building joins: the first whose buildings stand within
 * `CAMPUS_TILES` of it under the same owner, so a hospital grows by adding modules beside it and
 * its modules count each other as one hospital.
 */
function campusOf(world: World, building: Building): Provider | undefined {
	return Object.values(world.data.providers).find(
		(provider) =>
			provider.kind === "health" &&
			provider.account === building.owner &&
			provider.buildings.some((id) => {
				let other = world.data.buildings[id];
				return other !== undefined && gap(other, building) <= CAMPUS_TILES;
			}),
	);
}

/** Empty tiles between two footprints along the axis that separates them most. */
function gap(a: Rect, b: Rect): number {
	let dx = Math.max(a.x - (b.x + b.width), b.x - (a.x + a.width), 0);
	let dy = Math.max(a.y - (b.y + b.height), b.y - (a.y + a.height), 0);
	return Math.max(dx, dy);
}
