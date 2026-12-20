/**
 * The rules a scenario must meet to found a city: one playable territory, one government the
 * player acts as, one funder, unique ids and no reference to a territory or government it lacks.
 * Content loading refuses a scenario that breaks one, so founding never meets a broken one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import type { Scenario } from "~/app/services/simulation/scenario";

import type { ContentErrorCode } from "./schema";

import { ContentError } from "./schema";

/**
 * Checks `scenario`, named `id` in error paths, and returns it unchanged, or the first rule it
 * breaks with the path to the offending field.
 */
export function validateScenario<Value extends Scenario>(
	id: string,
	scenario: Value,
): Result<Value, ContentError> {
	let refuse = (code: ContentErrorCode, path: string, message: string) =>
		failure(new ContentError(code, `scenarios.${id}${path}`, message));

	let territories = new Set<string>();
	for (let [index, territory] of scenario.territories.entries()) {
		if (territories.has(territory.id)) {
			return refuse("duplicate-id", `.territories.${index}`, `Two territories are ${territory.id}`);
		}
		territories.add(territory.id);
	}
	for (let [index, territory] of scenario.territories.entries()) {
		if (territory.parent !== null && !territories.has(territory.parent)) {
			return refuse(
				"unknown-reference",
				`.territories.${index}.parent`,
				`${territory.id} lies in ${territory.parent}, which the scenario lacks`,
			);
		}
	}
	let governments = new Set<string>();
	for (let [index, government] of scenario.governments.entries()) {
		if (governments.has(government.id)) {
			return refuse(
				"duplicate-id",
				`.governments.${index}`,
				`Two governments are ${government.id}`,
			);
		}
		governments.add(government.id);
	}
	for (let [index, government] of scenario.governments.entries()) {
		if (!territories.has(government.jurisdiction)) {
			return refuse(
				"unknown-reference",
				`.governments.${index}.jurisdiction`,
				`${government.id} governs ${government.jurisdiction}, which the scenario lacks`,
			);
		}
		let stranger = (government.members ?? []).find((member) => !governments.has(member));
		if (stranger !== undefined) {
			return refuse(
				"unknown-reference",
				`.governments.${index}.members`,
				`${government.id} names ${stranger} as a member, which the scenario lacks`,
			);
		}
	}
	let playable = scenario.territories.filter((territory) => territory.playable === true);
	if (playable.length !== 1) {
		return refuse("missing-playable", ".territories", "Mark exactly one territory playable");
	}
	let players = scenario.governments.filter((government) => government.player === true);
	if (players.length !== 1) {
		return refuse("missing-player", ".governments", "Mark exactly one government as the player's");
	}
	if (!scenario.governments.some((government) => government.funder === true)) {
		return refuse("missing-funder", ".governments", "Mark a government as the funder");
	}
	return success(scenario);
}
