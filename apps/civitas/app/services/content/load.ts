/**
 * Merges content packs into the one content set a world reads. The order is fixed by the packs
 * themselves, core first and then by what each requires, never by the order they were imported,
 * so two players with the same packs always play by the same rules.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { DensityTier } from "~/app/services/simulation/catalog";

import { ZONE } from "~/app/services/simulation/catalog";
import { QUALIFICATIONS } from "~/app/services/simulation/qualifications";

import type { BuildingTypeData, ContentKind, ContentPack, ScenarioData } from "./schema";

import { validateScenario } from "./scenario";
import { CONTENT_KINDS, ContentError } from "./schema";

/** The merged content of a set of packs, frozen. */
export interface ContentSet {
	/** The packs it was built from, in load order. */
	packs: ReadonlyArray<{ id: string; version: string }>;
	buildings: Readonly<Record<string, BuildingTypeData>>;
	scenarios: Readonly<Record<string, ScenarioData>>;
	/** Density tiers, lowest first; a tile's density is its tier's index here. */
	densities: ReadonlyArray<DensityTier>;
	/** Each kind's renamed ids, mapped to the entry that now holds them. */
	aliases: Readonly<Record<ContentKind, Readonly<Record<string, string>>>>;
}

/**
 * Loads `packs` in their deterministic order, applies every override, and returns the merged
 * set, or the first reason the set cannot load. `core` must be among them.
 */
export function loadContent(packs: ReadonlyArray<ContentPack>): Result<ContentSet, ContentError> {
	let byId = new Map<string, ContentPack>();
	for (let pack of packs) {
		if (byId.has(pack.id)) {
			return refuse("duplicate-pack", pack.id, `Pack ${pack.id} is loaded twice`);
		}
		byId.set(pack.id, pack);
	}
	if (!byId.has("core")) return refuse("missing-requirement", "core", "The core pack is missing");
	for (let pack of packs) {
		for (let requirement of pack.requires ?? []) {
			let required = byId.get(requirement.id);
			if (required === undefined || !satisfies(required.version, requirement.version)) {
				let found = required === undefined ? "none" : required.version;
				return refuse(
					"missing-requirement",
					`${pack.id}: requires.${requirement.id}`,
					`${pack.id} needs ${requirement.id} ${requirement.version}, and found ${found}`,
				);
			}
		}
	}
	let order = loadOrder(byId);
	if (order instanceof ContentError) return failure(order);

	let merged = { buildings: {}, scenarios: {} } as Record<ContentKind, Record<string, Entry>>;
	let aliases = { buildings: {}, scenarios: {} } as Record<ContentKind, Record<string, string>>;
	let definedBy = new Map<string, string>();
	for (let pack of order) {
		for (let kind of CONTENT_KINDS) {
			for (let [id, entry] of Object.entries(pack[kind] ?? {})) {
				let key = `${kind}.${id}`;
				let other = definedBy.get(key);
				if (other !== undefined) {
					return refuse("duplicate-entry", `${pack.id}: ${key}`, `${other} already defines ${id}`);
				}
				definedBy.set(key, pack.id);
				merged[kind][id] = structuredClone(entry);
				for (let alias of entry.aliases ?? []) aliases[kind][alias] = id;
			}
		}
	}
	let overridden = applyOverrides(order, byId, merged, definedBy);
	if (overridden !== null) return failure(overridden);
	for (let [id, scenario] of Object.entries(merged.scenarios as Record<string, ScenarioData>)) {
		let checked = validateScenario(id, scenario);
		if (isFailure(checked)) return checked;
	}
	for (let [id, building] of Object.entries(merged.buildings as Record<string, BuildingTypeData>)) {
		let problem = postsProblem(building.posts);
		if (problem !== null) return refuse("invalid-posts", `buildings.${id}.posts`, problem);
	}
	let listed = [...order].reverse().find((pack) => pack.densities !== undefined);
	let densities = structuredClone(listed?.densities ?? []);
	let problem = densityProblem(densities);
	if (problem !== null)
		return refuse("invalid-densities", `${listed?.id ?? "core"}: densities`, problem);

	return success(
		deepFreeze({
			packs: order.map((pack) => ({ id: pack.id, version: pack.version })),
			buildings: merged.buildings as Record<string, BuildingTypeData>,
			scenarios: merged.scenarios as Record<string, ScenarioData>,
			densities,
			aliases,
		}),
	);
}

/**
 * Why a type's posts cannot be filled, or null: each must name a known qualification, and
 * together they cover at most all of its jobs.
 */
function postsProblem(posts: Readonly<Record<string, number>> | undefined): string | null {
	if (posts === undefined) return null;
	let unknown = Object.keys(posts).find((id) => QUALIFICATIONS[id] === undefined);
	if (unknown !== undefined) return `No qualification ${unknown}`;
	let total = Object.values(posts).reduce((sum, share) => sum + share, 0);
	return total > 1 ? "Posts cover more than all of its jobs" : null;
}

/**
 * Why a tier list cannot be played, or null: ids must be unique, floor limits must rise with
 * only the last tier unlimited, and every zone must take at least one tier.
 */
function densityProblem(densities: ReadonlyArray<DensityTier>): string | null {
	let ids = new Set(densities.map((tier) => tier.id));
	if (ids.size !== densities.length) return "Density tier ids repeat";
	for (let [index, tier] of densities.entries()) {
		let previous = densities[index - 1];
		if (previous === undefined) continue;
		if (previous.maxFloors === null) return `${previous.id} has no floor limit, so it must be last`;
		if (tier.maxFloors !== null && tier.maxFloors <= previous.maxFloors) {
			return `${tier.id} must allow more floors than ${previous.id}`;
		}
	}
	for (let zone of [ZONE.residential, ZONE.commercial, ZONE.industrial, ZONE.mixed]) {
		if (!densities.some((tier) => tier.zones.includes(zone)))
			return `Zone ${zone} takes no density tier`;
	}
	return null;
}

/** One entry of any kind, as the merge handles it. */
type Entry = (BuildingTypeData | ScenarioData) & Record<string, unknown>;

/**
 * Core, then the other packs so that each comes after every pack it requires, choosing among the
 * packs ready to load the one whose id sorts first by code point.
 */
function loadOrder(byId: Map<string, ContentPack>): ContentPack[] | ContentError {
	let order: ContentPack[] = [];
	let placed = new Set<string>();
	let remaining = [...byId.values()];
	while (remaining.length > 0) {
		let ready = remaining
			.filter((pack) => (pack.requires ?? []).every((each) => placed.has(each.id)))
			.sort((a, b) => rank(a) - rank(b) || compareCodePoints(a.id, b.id));
		let next = ready[0];
		if (next === undefined) {
			let ids = remaining.map((pack) => pack.id).sort(compareCodePoints);
			return new ContentError(
				"requirement-cycle",
				ids.join(", "),
				"These packs require each other",
			);
		}
		order.push(next);
		placed.add(next.id);
		remaining = remaining.filter((pack) => pack !== next);
	}
	return order;
}

/** Core loads before any other pack that is ready. */
function rank(pack: ContentPack): number {
	return pack.id === "core" ? 0 : 1;
}

/** Orders strings by code point, the same in every locale. */
function compareCodePoints(a: string, b: string): number {
	if (a === b) return 0;
	return a < b ? -1 : 1;
}

/**
 * Applies every pack's overrides in load order. A pack overrides only entries of a pack it
 * requires; `capabilities` merge key by key, other fields replace, and `null` removes a field.
 * Two packs setting the same field conflict unless one requires the other, when the dependant,
 * which loads later, wins.
 */
function applyOverrides(
	order: ReadonlyArray<ContentPack>,
	byId: Map<string, ContentPack>,
	merged: Record<ContentKind, Record<string, Entry>>,
	definedBy: Map<string, string>,
): ContentError | null {
	let setBy = new Map<string, string>();
	for (let pack of order) {
		let required = new Set((pack.requires ?? []).map((each) => each.id));
		for (let kind of CONTENT_KINDS) {
			for (let [id, changes] of Object.entries(pack.overrides?.[kind] ?? {})) {
				let path = `${pack.id}: overrides.${kind}.${id}`;
				let owner = definedBy.get(`${kind}.${id}`);
				let entry = merged[kind][id];
				if (owner === undefined || entry === undefined) {
					return new ContentError("unknown-entry", path, `No pack defines ${kind} ${id}`);
				}
				if (!required.has(owner)) {
					return new ContentError(
						"override-without-requirement",
						path,
						`${pack.id} overrides ${id} from ${owner} without requiring it`,
					);
				}
				for (let field of fieldsOf(changes)) {
					let previous = setBy.get(`${kind}.${id}.${field}`);
					if (previous !== undefined && !requiresTransitively(byId, pack.id, previous)) {
						return new ContentError(
							"override-conflict",
							`${path}.${field}`,
							`${pack.id} and ${previous} both change ${field}`,
						);
					}
					setBy.set(`${kind}.${id}.${field}`, pack.id);
				}
				merge(entry, changes);
			}
		}
	}
	return null;
}

/** The fields an override sets, with each capability as its own field. */
function fieldsOf(changes: Record<string, unknown>): string[] {
	let fields: string[] = [];
	for (let [field, value] of Object.entries(changes)) {
		if (field === "capabilities" && typeof value === "object" && value !== null) {
			for (let key of Object.keys(value)) fields.push(`capabilities.${key}`);
		} else fields.push(field);
	}
	return fields;
}

/** Applies one override's fields to an entry in place. */
function merge(entry: Record<string, unknown>, changes: Record<string, unknown>) {
	for (let [field, value] of Object.entries(changes)) {
		if (field === "capabilities" && typeof value === "object" && value !== null) {
			let capabilities = (entry.capabilities ?? {}) as Record<string, unknown>;
			merge(capabilities, value as Record<string, unknown>);
			entry.capabilities = capabilities;
		} else if (value === null) delete entry[field];
		else entry[field] = structuredClone(value);
	}
}

/** Whether `pack` requires `other`, directly or through the packs it requires. */
function requiresTransitively(byId: Map<string, ContentPack>, pack: string, other: string) {
	let seen = new Set<string>();
	let queue = [pack];
	while (queue.length > 0) {
		let id = queue.pop() as string;
		for (let requirement of byId.get(id)?.requires ?? []) {
			if (requirement.id === other) return true;
			if (seen.has(requirement.id)) continue;
			seen.add(requirement.id);
			queue.push(requirement.id);
		}
	}
	return false;
}

/**
 * Whether `version` meets `range`: `*` for any, `^x.y.z` for the same major (the same minor
 * below 1.0), or an exact version.
 */
export function satisfies(version: string, range: string): boolean {
	if (range === "*") return true;
	if (!range.startsWith("^")) return version === range;
	let [major = 0, minor = 0, patch = 0] = range.slice(1).split(".").map(Number);
	let [hasMajor = 0, hasMinor = 0, hasPatch = 0] =
		version.split("-")[0]?.split(".").map(Number) ?? [];
	if (hasMajor !== major) return false;
	if (major === 0 && hasMinor !== minor) return false;
	if (hasMinor !== minor) return hasMinor > minor;
	return hasPatch >= patch;
}

/** Freezes a value and everything it holds, so the content a world reads never changes. */
export function deepFreeze<Value>(value: Value): Value {
	if (typeof value === "object" && value !== null && !Object.isFrozen(value)) {
		Object.freeze(value);
		for (let child of Object.values(value)) deepFreeze(child);
	}
	return value;
}

/** A refusal with its code, where it was found and why. */
function refuse<Value>(
	code: ContentError["code"],
	path: string,
	message: string,
): Result<Value, ContentError> {
	return failure(new ContentError(code, path, message));
}
