/**
 * What the page says about the dungeon and its story while the game goes on: what the button does next
 * to each thing in it, the short news of the way down, and the stories the town tells.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import type { Game } from "~/app/services/game/engine";
import type { Fixture, GameEvent, Speech } from "~/app/services/game/types";
import type { WorldFixture } from "~/app/services/game/world/types";

import type { Use } from "./touch-view";

/** What each thing of the dungeon looks like on the button that uses it. */
export const WORLD_USES: Readonly<Record<WorldFixture["kind"], Use>> = {
	merchant: "talk",
	repairer: "talk",
	carrier: "talk",
	shelter: "sleep",
	shrine: "pray",
	fallen: "use",
	grave: "use",
	carving: "use",
	note: "use",
	teller: "talk",
	barricade: "use",
	"abyss-door": "use",
	guardian: "talk",
};

/** Whether something to use is of the dungeon's own, instead of what every place has. */
export function isOfWorld(fixture: Fixture | WorldFixture): fixture is WorldFixture {
	return fixture.kind in WORLD_USES;
}

/** The prompt next to something of the dungeon. */
export function worldPrompt(t: I18n["t"], { god, kind }: WorldFixture): string {
	if (kind !== "shrine") return t(`story.prompts.${kind}`);
	return t("story.prompts.shrine", { god: god === undefined ? "" : t(`gods.${god}.name`) });
}

/** What reaching a floor says: people, a city, or a stratum where it begins. Null for one like the last. */
function arrivalText({ floor, room }: Game): ((t: I18n["t"]) => string) | null {
	if (room.world === undefined) return null;
	let { kind, stratum } = room.world;
	if (kind === "city") return (t) => t("story.notices.city", { floor });
	if (kind === "safe") return (t) => t("story.notices.safe", { floor });
	if (kind === "camp") return null;
	return (t) => t("story.notices.stratum", { floor, name: t(`story.strata.${stratum}.name`) });
}

/** The words for an event of the dungeon, or null for the ones told elsewhere or by themselves. */
export function worldNotice(
	engine: Game,
	{ kind }: Pick<GameEvent, "kind">,
): ((t: I18n["t"]) => string) | null {
	switch (kind) {
		case "arrived":
			return arrivalText(engine);
		case "shut":
		case "unshut":
		case "boss":
		case "sheltered":
		case "unblessed":
			return (t) => t(`story.notices.${kind}`);
		case "guarded":
			return (t) => t("world.notices.guarded");
		case "boss-gone":
			return (t) => t("story.notices.bossGone");
		case "spores":
			return (t) => t("story.notices.poisoned");
		case "blessed": {
			let { god: own, world } = engine.progress;
			let god = world.blessing?.god;
			if (god === undefined) return null;
			let key = god === own ? ("blessedOwn" as const) : ("blessed" as const);
			return (t) => t(`story.notices.${key}`, { god: t(`gods.${god}.name`) });
		}
		default:
			return null;
	}
}

/** The story somebody of the town tells instead of their own line, or null when it is their own. */
export function legendOf(t: I18n["t"], { fragment }: Speech): string | null {
	return fragment === undefined ? null : t(`story.fragments.${fragment}.text`);
}
