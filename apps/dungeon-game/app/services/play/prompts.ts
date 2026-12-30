/**
 * What the button does next to who or what is near, in words.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import type { Game } from "~/app/services/game/engine";

import { wearable } from "~/app/services/game/finds";
import { isLair } from "~/app/services/game/floor";
import { HOUSES, isHouse } from "~/app/services/game/neighborhood/places";
import { needsAlms } from "~/app/services/game/trade";

import { helpableOf } from "./company-view";
import { itemName, rankedName } from "./items";
import { isOfWorld, worldPrompt } from "./world-words";

/** The prompt where the character is, or null when there is nothing to use. */
export function promptText(t: I18n["t"], engine: Game): string | null {
	let helpable = helpableOf(engine);
	if (helpable !== null) return t("company.help", { name: t(`people.${helpable.who}.name`) });
	if (engine.listener() !== null) return t("prompts.talk");
	let near = engine.nearby();
	if (near === null) return null;
	if (isOfWorld(near)) return worldPrompt(t, near);
	let { kind } = near;
	if (kind === "loot") {
		return near.item === undefined ? null : t("prompts.loot", { item: rankedName(t, near.item) });
	}
	let { floor } = engine;
	if (kind === "stairs-down" && floor > 0) return t("prompts.deeper", { floor: floor + 1 });
	if (kind === "stairs-up" && floor > 1) return t("prompts.shallower", { floor: floor - 1 });
	if (kind === "lair-stairs") return t(isLair(engine.room) ? "prompts.lairUp" : "prompts.lairDown");
	if (kind === "door") {
		if (engine.place !== "town") return t("prompts.exit");
		let building = near.building;
		let isOpen = building !== undefined && engine.opens(building);
		return t(isOpen ? "prompts.enter" : "prompts.knock");
	}
	if (kind === "counter") {
		let { building } = engine;
		if (building === "bank") {
			return t("prompts.counter", { name: t("economy.keepers.bank.name") });
		}
		if (isHouse(building))
			return t(building === HOUSES.kitchen ? "prompts.kitchen" : "prompts.barber");
		if (building === "workshop") return t("prompts.artisans");
		return building === null || building === "church"
			? null
			: t("prompts.counter", { name: t(`trade.keepers.${building}.name`) });
	}
	if (kind === "high-altar" && needsAlms(engine.progress)) return t("prompts.alms");
	if (kind === "statue") {
		let { god } = engine.progress;
		if (god === null) return t("prompts.statueNone");
		return t("prompts.statue", { god: t(`gods.${god}.name`) });
	}
	return t(`prompts.${kind}`);
}

/** The offer to put on at once what the character has just picked up, or null without one. */
export function wearText(t: I18n["t"], engine: Game): string | null {
	let item = wearable(engine);
	return item === null ? null : t("prompts.wear", { item: itemName(t, item) });
}
