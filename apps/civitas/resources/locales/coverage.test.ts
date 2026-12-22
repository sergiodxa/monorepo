/**
 * Every name the engine hands the page has a translation: each catalog id reaches a message
 * rather than its English fallback, and the Spanish bundle writes its own text for every message
 * except the few words both languages share.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, test } from "vitest";

import { coreContent } from "~/app/services/content/core";
import { CARE_KINDS } from "~/app/services/simulation/care-kinds";
import { ZONE } from "~/app/services/simulation/catalog";
import { POLICIES } from "~/app/services/simulation/policies";
import { ROAD_DESIGNS } from "~/app/services/simulation/roads";
import { SETTINGS } from "~/app/services/simulation/settings";
import { NETWORKS } from "~/app/services/simulation/utility-networks";
import { hasMessage } from "~/resources/components/game/names";

import en from "./en";
import es from "./es";

/**
 * Spanish messages that read the same as the English ones on purpose: units, symbols, proper
 * names and words both languages spell alike. Keyed by dotted path.
 */
const SAME_IN_BOTH = new Set<string>([
	"advisors.people.environment.name",
	"advisors.people.planning.name",
	"advisors.people.politics.name",
	"advisors.people.services.name",
	"advisors.people.streets.name",
	"advisors.people.treasury.name",
	"advisors.people.utilities.name",
	"inspector.heading",
	"streets.code.ns",
	"streets.code.diagonal",
	"streets.kinds.diagonal",
	"streets.full",
	"streets.named",
	"streets.abbreviated",
	"language.en",
	"language.es",
	"networks.internet",
	"options.growthPace.normal",
	"toolCard.contract",
	"zoneNames.industrial",
]);

/** Every dotted key the page builds from catalog content, one per id it can show. */
function catalogKeys(): string[] {
	let content = coreContent();
	let keys: string[] = [];
	for (let id of Object.keys(content.buildings)) keys.push(`buildings.${id}`);
	for (let tier of content.densities) keys.push(`density.tiers.${tier.id}`);
	for (let network of NETWORKS) {
		keys.push(`networks.${network.id}`);
		for (let design of network.designs) keys.push(`networkDesigns.${design.id}`);
	}
	for (let id of Object.keys(ROAD_DESIGNS)) keys.push(`roadDesigns.${id}`);
	for (let zone of Object.keys(ZONE)) if (zone !== "none") keys.push(`zoneNames.${zone}`);
	for (let kind of CARE_KINDS) keys.push(`engine.careKinds.${kind}`);
	for (let setting of SETTINGS) {
		keys.push(`settings.${setting.key}`, `settingGroups.${setting.group}`);
		if (setting.kind === "choice") {
			for (let option of setting.options) keys.push(`options.${setting.key}.${option}`);
		}
	}
	for (let [id, policy] of Object.entries(POLICIES)) {
		keys.push(`policies.catalog.${id.replace("/", ".")}.name`, `policies.mechanisms.${policy.key}`);
		for (let [name, parameter] of Object.entries(policy.parameters)) {
			keys.push(`policies.parameters.${name}`, `policies.units.${parameter.unit}`);
		}
	}
	return [...new Set([...keys, ...ledgerReasons()])];
}

/** The engine's source folder, read for the ledger reasons its transfers name. */
const ENGINE = join(import.meta.dirname, "../../app/services");

/**
 * Every ledger reason the engine writes: the last literal argument of each `transfer(` call and
 * the values of its `*_REASONS` tables, the ids the treasury view names a flow by.
 */
function ledgerReasons(): string[] {
	let reasons = new Set<string>();
	for (let file of readdirSync(ENGINE, { recursive: true, encoding: "utf8" })) {
		if (!file.endsWith(".ts") || file.endsWith(".test.ts")) continue;
		let source = readFileSync(join(ENGINE, file), "utf8");
		for (let match of source.matchAll(/transfer\([^;]*?,\s*"([a-z][a-z-]+)",?\s*\)/g)) {
			reasons.add(match[1] ?? "");
		}
		for (let table of source.matchAll(/_REASONS\b[^=]*=\s*\{([^}]*)\}/g)) {
			for (let value of (table[1] ?? "").matchAll(/"([a-z][a-z-]+)"/g)) reasons.add(value[1] ?? "");
		}
	}
	return [...reasons].map((reason) => `engine.reasons.${reason}`);
}

/** Whether `text` holds words once its placeholders and units are set aside. */
function hasWords(text: string): boolean {
	return /[a-z]{3}/i.test(text.replaceAll(/\{[^}]*\}/g, "").replaceAll(/\.(input|match)\b/g, ""));
}

/**
 * Walks a bundle depth first.
 *
 * @yields Each string leaf of `node` with its dotted path.
 */
function* leaves(node: unknown, path: string[] = []): Generator<[string, string]> {
	if (typeof node === "string") {
		yield [path.join("."), node];
		return;
	}
	if (typeof node !== "object" || node === null) return;
	for (let [key, value] of Object.entries(node)) yield* leaves(value, [...path, key]);
}

/** The string at dotted `path` in `bundle`, or undefined. */
function at(bundle: unknown, path: string): unknown {
	let node = bundle;
	for (let segment of path.split(".")) {
		if (typeof node !== "object" || node === null) return undefined;
		node = (node as Record<string, unknown>)[segment];
	}
	return node;
}

describe("locale coverage", () => {
	test("every catalog id the page names has a message", () => {
		expect(catalogKeys().filter((key) => !hasMessage(key))).toEqual([]);
	});

	test("Spanish writes its own text for every message with words in it", () => {
		let copied = [...leaves(en)]
			.filter(([path, text]) => hasWords(text) && at(es, path) === text)
			.map(([path]) => path)
			.filter((path) => !SAME_IN_BOTH.has(path));
		expect(copied).toEqual([]);
	});
});
